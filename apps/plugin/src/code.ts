import { extractFigmaNodeTree } from "./extractors/figma/nodeExtractor.extractor.js";

figma.showUI(__html__, { width: 340, height: 460, themeColors: true });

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

figma.on("selectionchange", () => {
  figma.ui.postMessage({
    type: "selection.changed",
    selection: readSelectionSummary(),
  });
});

figma.ui.onmessage = async (msg: { type: string; rootId?: string }) => {
  if (msg.type === "plugin.init") {
    figma.ui.postMessage({
      type: "selection.changed",
      selection: readSelectionSummary(),
    });
    return;
  }

  if (msg.type === "preview.extract") {
    const targetNode = msg.rootId
      ? await figma.getNodeByIdAsync(msg.rootId)
      : figma.currentPage.selection[0];

    if (!targetNode || targetNode.type === "DOCUMENT" || targetNode.type === "PAGE") {
      figma.ui.postMessage({
        type: "preview.extractError",
        message: "Selected preview root is no longer available.",
      });
      return;
    }

    try {
      const extracted = await extractFigmaNodeTree(targetNode as SceneNode);
      figma.ui.postMessage({
        type: "preview.extracted",
        fileKey: figma.fileKey,
        root: extracted.root,
        assets: extracted.assets,
      });
    } catch (err) {
      figma.ui.postMessage({
        type: "preview.extractError",
        message: err instanceof Error ? err.message : "Failed to extract Figma node tree.",
      });
    }
  }
};
