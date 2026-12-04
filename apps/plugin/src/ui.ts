import { parseFigmaExtractionToIr, type RawFigmaNode } from "@repo/figma-parser";

const ENGINE_URL = "http://localhost:4173";

interface ActiveSession {
  sessionId: string;
  capabilityToken: string;
  previewUrl: string;
  rootId: string;
  rootName: string;
  revision: number;
}

interface ExtractedAsset {
  id: string;
  kind: "image" | "svg";
  mimeType: "image/png" | "image/jpeg" | "image/webp" | "image/svg+xml";
  width?: number;
  height?: number;
  dataBase64: string;
}

const statusEl = document.getElementById("engine-status");
const selectionEl = document.getElementById("selection-info");
const startBtn = document.getElementById("start-preview") as HTMLButtonElement | null;
const retryBtn = document.getElementById("retry-connect") as HTMLButtonElement | null;
const previewLinkBox = document.getElementById("preview-link-box");
const previewLinkEl = document.getElementById("preview-link") as HTMLAnchorElement | null;
const syncStatusEl = document.getElementById("sync-status");

let currentSelection: {
  status: string;
  rootId?: string;
  rootName?: string;
  width?: number;
  height?: number;
  message?: string;
} | null = null;
let activeSession: ActiveSession | null = null;
let engineConnected = false;

function setSyncStatus(text: string) {
  if (syncStatusEl) syncStatusEl.textContent = text;
}

async function checkEngineHealth() {
  if (!statusEl) return;
  try {
    const res = await fetch(`${ENGINE_URL}/health`);
    if (res.ok) {
      engineConnected = true;
      statusEl.textContent = "Connected to local Portal engine";
      statusEl.dataset.state = "connected";
    } else {
      engineConnected = false;
      statusEl.textContent = "Portal engine returned an error";
      statusEl.dataset.state = "disconnected";
    }
  } catch {
    engineConnected = false;
    statusEl.textContent = "Disconnected — start local Portal engine";
    statusEl.dataset.state = "disconnected";
  }
  updateStartButton();
}

function updateStartButton() {
  if (!startBtn) return;
  startBtn.disabled = !(engineConnected && currentSelection?.status === "ready");
}

async function startPreviewFlow() {
  if (!currentSelection || currentSelection.status !== "ready" || !currentSelection.rootId) {
    return;
  }

  try {
    setSyncStatus("Creating preview session...");
    const createRes = await fetch(`${ENGINE_URL}/api/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rootId: currentSelection.rootId,
        rootName: currentSelection.rootName ?? "Untitled Frame",
      }),
    });
    if (!createRes.ok) {
      throw new Error(`Failed to create session (${createRes.status})`);
    }
    const createdJson = (await createRes.json()) as {
      data: {
        sessionId: string;
        capabilityToken: string;
        previewUrl: string;
      };
    };

    activeSession = {
      sessionId: createdJson.data.sessionId,
      capabilityToken: createdJson.data.capabilityToken,
      previewUrl: createdJson.data.previewUrl,
      rootId: currentSelection.rootId,
      rootName: currentSelection.rootName ?? "Untitled Frame",
      revision: 0,
    };

    setSyncStatus("Extracting Figma nodes & assets...");
    parent.postMessage(
      { pluginMessage: { type: "preview.extract", rootId: activeSession.rootId } },
      "*",
    );
  } catch (err) {
    setSyncStatus(
      `Error: ${err instanceof Error ? err.message : "Failed to start preview"}`,
    );
  }
}

async function handleExtractedPayload(msg: {
  fileKey?: string;
  root: RawFigmaNode;
  assets: ExtractedAsset[];
}) {
  if (!activeSession) return;
  const session = activeSession;

  try {
    if (msg.assets.length > 0) {
      setSyncStatus(`Uploading ${msg.assets.length} asset(s)...`);
      for (const asset of msg.assets) {
        const assetRes = await fetch(
          `${ENGINE_URL}/api/sessions/${session.sessionId}/assets`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Portal-Token": session.capabilityToken,
            },
            body: JSON.stringify({
              assetId: asset.id,
              mimeType: asset.mimeType,
              dataBase64: asset.dataBase64,
            }),
          },
        );
        if (!assetRes.ok) {
          throw new Error(`Asset upload failed for ${asset.id}`);
        }
      }
    }

    setSyncStatus("Rendering browser preview...");
    const nextRevision = session.revision + 1;
    const irSnapshot = parseFigmaExtractionToIr({
      sessionId: session.sessionId,
      revision: nextRevision,
      fileKey: msg.fileKey,
      root: msg.root,
      assets: msg.assets.map((a) => ({
        id: a.id,
        kind: a.kind,
        mimeType: a.mimeType,
        width: a.width,
        height: a.height,
      })),
    });

    const snapRes = await fetch(
      `${ENGINE_URL}/api/sessions/${session.sessionId}/snapshot`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Portal-Token": session.capabilityToken,
        },
        body: JSON.stringify({
          revision: nextRevision,
          payload: irSnapshot,
        }),
      },
    );

    if (!snapRes.ok) {
      let detail = `Snapshot failed (${snapRes.status})`;
      try {
        const errBody = (await snapRes.json()) as {
          message?: string;
          errors?: unknown[];
        };
        if (errBody.message) {
          detail = `${errBody.message} (${snapRes.status})`;
        }
      } catch {
        // ignore JSON parse error
      }
      throw new Error(detail);
    }

    session.revision = nextRevision;
    const diagCount = irSnapshot.diagnostics?.length ?? 0;
    setSyncStatus(
      diagCount > 0
        ? `Live (rev ${nextRevision}) · ${diagCount} diagnostic(s)`
        : `Live (rev ${nextRevision})`,
    );

    if (previewLinkBox && previewLinkEl) {
      previewLinkEl.href = session.previewUrl;
      previewLinkEl.textContent = session.previewUrl;
      previewLinkBox.hidden = false;
    }
  } catch (err) {
    setSyncStatus(
      `Error: ${err instanceof Error ? err.message : "Failed to render snapshot"}`,
    );
  }
}

startBtn?.addEventListener("click", () => {
  void startPreviewFlow();
});

retryBtn?.addEventListener("click", () => {
  void checkEngineHealth();
});

window.onmessage = (event: MessageEvent) => {
  const msg = event.data?.pluginMessage;
  if (!msg) return;

  if (msg.type === "selection.changed" && selectionEl) {
    currentSelection = msg.selection;
    if (msg.selection.status === "ready") {
      selectionEl.textContent = `${msg.selection.rootName} (${msg.selection.width} × ${msg.selection.height})`;
    } else {
      selectionEl.textContent = msg.selection.message;
    }
    updateStartButton();
  } else if (msg.type === "preview.extracted") {
    void handleExtractedPayload(msg);
  } else if (msg.type === "preview.extractError") {
    setSyncStatus(`Extraction error: ${msg.message}`);
  }
};

parent.postMessage({ pluginMessage: { type: "plugin.init" } }, "*");
void checkEngineHealth();
