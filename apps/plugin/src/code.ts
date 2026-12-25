import { extractFigmaNodeTree } from "./extractors/figma/nodeExtractor.extractor.js";

figma.showUI(__html__, { width: 264, height: 300, themeColors: true });

let activeRootId: string | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let isExtracting = false;
let pendingReextract = false;
let documentChangeRegistered = false;

const PROFILE_TOKEN_STORAGE_KEY = "portalProfileToken";
const LEGACY_USER_ID_STORAGE_KEY = "portalUserId";

async function getStoredPortalToken(): Promise<string | null> {
  for (const key of [PROFILE_TOKEN_STORAGE_KEY, LEGACY_USER_ID_STORAGE_KEY]) {
    const existing = await figma.clientStorage.getAsync(key);
    if (typeof existing === "string" && /^u-[a-f0-9]{32,}$/.test(existing)) {
      return existing;
    }
  }
  return null;
}

function readSelectionSummary() {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    return {
      status: "no_selection",
      message: "Select a frame or section to preview.",
    };
  }
  if (selection.length > 1) {
    return {
      status: "invalid_selection",
      message: "Select a single frame or section.",
    };
  }
  const node = selection[0];
  if (
    node.type !== "FRAME" &&
    node.type !== "SECTION" &&
    node.type !== "COMPONENT" &&
    node.type !== "INSTANCE"
  ) {
    return {
      status: "invalid_selection",
      message: `Unsupported node type "${node.type}". Select a Frame, Section, or Component.`,
    };
  }
  return {
    status: "ready",
    rootId: node.id,
    rootName: node.name,
    width: Math.round(node.width),
    height: Math.round(node.height),
  };
}

function isNodeInsideActiveRoot(
  node: BaseNode | RemovedNode | null,
  rootId: string,
): boolean {
  let current: BaseNode | RemovedNode | null = node;
  while (current) {
    if (current.id === rootId) return true;
    current = "parent" in current ? current.parent : null;
  }
  return false;
}

async function extractAndPost(rootId: string, isUpdate: boolean) {
  if (isExtracting) {
    pendingReextract = true;
    return;
  }
  isExtracting = true;

  try {
    const targetNode = await figma.getNodeByIdAsync(rootId);
    if (!targetNode || targetNode.type === "DOCUMENT" || targetNode.type === "PAGE") {
      activeRootId = null;
      figma.ui.postMessage({
        type: "preview.extractError",
        message: "Active preview root was deleted or is no longer accessible.",
      });
      return;
    }

    const extracted = await extractFigmaNodeTree(targetNode as SceneNode);
    figma.ui.postMessage({
      type: "preview.extracted",
      isUpdate,
      fileKey: figma.fileKey,
      root: extracted.root,
      assets: extracted.assets,
    });
  } catch (err) {
    figma.ui.postMessage({
      type: "preview.extractError",
      message:
        err instanceof Error ? err.message : "Failed to extract Figma node tree.",
    });
  } finally {
    isExtracting = false;
    if (pendingReextract && activeRootId) {
      pendingReextract = false;
      void extractAndPost(activeRootId, true);
    }
  }
}

async function ensureDocumentChangeListener() {
  if (documentChangeRegistered) return;
  documentChangeRegistered = true;

  await figma.loadAllPagesAsync();
  figma.on("documentchange", (event) => {
    if (!activeRootId) return;
    const rootId = activeRootId;

    const affectsRoot = event.documentChanges.some((change) => {
      if (change.type === "DELETE" && change.id === rootId) {
        return true;
      }
      if ("node" in change && change.node) {
        return isNodeInsideActiveRoot(change.node, rootId);
      }
      return true;
    });

    if (!affectsRoot) return;

    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (activeRootId) {
        void extractAndPost(activeRootId, true);
      }
    }, 250);
  });
}

figma.on("selectionchange", () => {
  figma.ui.postMessage({
    type: "selection.changed",
    selection: readSelectionSummary(),
  });
});

figma.ui.onmessage = async (msg: {
  type: string;
  rootId?: string;
  height?: number;
  userId?: string;
}) => {
  if (msg.type === "ui.resize" && typeof msg.height === "number") {
    figma.ui.resize(264, Math.min(460, Math.max(180, Math.ceil(msg.height))));
    return;
  }

  if (msg.type === "plugin.init") {
    const userId = await getStoredPortalToken();
    figma.ui.postMessage({
      type: "user.ready",
      userId,
    });
    figma.ui.postMessage({
      type: "selection.changed",
      selection: readSelectionSummary(),
    });
    return;
  }

  if (msg.type === "user.save" && typeof msg.userId === "string") {
    await figma.clientStorage.setAsync(PROFILE_TOKEN_STORAGE_KEY, msg.userId);
    await figma.clientStorage.setAsync(LEGACY_USER_ID_STORAGE_KEY, msg.userId);
    return;
  }

  if (msg.type === "user.revoke") {
    activeRootId = null;
    if (debounceTimer) clearTimeout(debounceTimer);
    await figma.clientStorage.deleteAsync(PROFILE_TOKEN_STORAGE_KEY);
    await figma.clientStorage.deleteAsync(LEGACY_USER_ID_STORAGE_KEY);
    return;
  }

  if (msg.type === "preview.stop") {
    activeRootId = null;
    if (debounceTimer) clearTimeout(debounceTimer);
    return;
  }

  if (msg.type === "preview.extract") {
    const targetId = msg.rootId ?? figma.currentPage.selection[0]?.id;
    if (!targetId) {
      figma.ui.postMessage({
        type: "preview.extractError",
        message: "No preview root selected.",
      });
      return;
    }

    activeRootId = targetId;
    await ensureDocumentChangeListener();
    await extractAndPost(targetId, false);
  }
};
