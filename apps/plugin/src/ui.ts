import "@ui-sdk/web/button";
import { parseFigmaExtractionToIr, type RawFigmaNode } from "@repo/figma-parser";

const LOCAL_ENGINE_URLS = ["http://localhost:4173"];
const CLOUD_ENGINE_URL = "https://portal-api-ykx7.onrender.com";
let ENGINE_URL = CLOUD_ENGINE_URL;

interface ActiveSession {
  sessionId: string;
  capabilityToken: string;
  previewUrl: string;
  rootId: string;
  rootName: string;
  revision: number;
  uploadedAssets: Set<string>;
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
const statusTextEl = document.getElementById("engine-status-text");
const selectionEl = document.getElementById("selection-info");
const startBtn = document.getElementById("start-preview") as HTMLButtonElement | null;
const stopBtn = document.getElementById("stop-preview") as HTMLButtonElement | null;
const retryBtn = document.getElementById("retry-connect") as HTMLButtonElement | null;
const authUnlockedEl = document.getElementById("auth-unlocked");
const authLockedEl = document.getElementById("auth-locked");
const userIdInputEl = document.getElementById("userid-input") as HTMLInputElement | null;
const lockUserUiBtn = document.getElementById("lock-user-ui-btn");
const lockUserBtn = document.getElementById("lock-user-btn") as HTMLButtonElement | null;
const revokeUserBtn = document.getElementById("revoke-user-btn") as HTMLButtonElement | null;
const lockedUserLabelEl = document.getElementById("locked-user-label");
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
let isStartingPreview = false;
let resolveStartPending: (() => void) | null = null;
let portalUserId: string | undefined;

function setSyncStatus(text: string) {
  if (syncStatusEl) syncStatusEl.textContent = text;
}

async function checkEngineHealth() {
  if (!statusEl || !statusTextEl) return;
  statusEl.dataset.state = "checking";
  statusTextEl.textContent = "Connecting...";
  if (retryBtn) retryBtn.disabled = true;

  try {
    for (const localUrl of LOCAL_ENGINE_URLS) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 1200);
        const localRes = await fetch(`${localUrl}/health`, {
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (localRes.ok) {
          ENGINE_URL = localUrl;
          engineConnected = true;
          statusTextEl.textContent = "Local";
          statusEl.dataset.state = "connected";
          updateButtons();
          return;
        }
      } catch {
        // try next local host or fall back to cloud engine
      }
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const cloudRes = await fetch(`${CLOUD_ENGINE_URL}/health`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (cloudRes.ok) {
        ENGINE_URL = CLOUD_ENGINE_URL;
        engineConnected = true;
        statusTextEl.textContent = "Connected";
        statusEl.dataset.state = "connected";
      } else {
        engineConnected = false;
        statusTextEl.textContent = "Disconnected";
        statusEl.dataset.state = "disconnected";
      }
    } catch {
      engineConnected = false;
      statusTextEl.textContent = "Disconnected";
      statusEl.dataset.state = "disconnected";
    }
  } finally {
    if (retryBtn) retryBtn.disabled = false;
    updateButtons();
    if (engineConnected && portalUserId) {
      void validateStoredUserId();
    }
  }
}

function renderUserLockState() {
  const hasUser = Boolean(portalUserId);
  if (authUnlockedEl) authUnlockedEl.hidden = hasUser;
  if (authLockedEl) authLockedEl.hidden = !hasUser;
  if (lockedUserLabelEl && portalUserId) {
    lockedUserLabelEl.textContent = `Locked · ${portalUserId.slice(0, 8)}…${portalUserId.slice(-4)}`;
  }
}

function updateButtons() {
  if (startBtn) {
    startBtn.disabled = !(
      engineConnected &&
      Boolean(portalUserId) &&
      currentSelection?.status === "ready" &&
      !isStartingPreview
    );
  }
  if (stopBtn) {
    stopBtn.hidden = !activeSession;
  }
}

async function verifyAndLockUserId() {
  const candidate = userIdInputEl?.value.trim() ?? "";
  if (!candidate) {
    setSyncStatus("Paste your registered User ID from Portal first.");
    return;
  }
  if (!/^u-[a-f0-9]{32,}$/.test(candidate)) {
    setSyncStatus("Invalid User ID format. Copy it from your Portal profile.");
    return;
  }

  try {
    setSyncStatus("Verifying User ID...");
    let res = await fetch(
      `${ENGINE_URL}/api/users/${encodeURIComponent(candidate)}`,
    );
    if (res.status === 404 && ENGINE_URL !== CLOUD_ENGINE_URL) {
      try {
        const cloudRes = await fetch(
          `${CLOUD_ENGINE_URL}/api/users/${encodeURIComponent(candidate)}`,
        );
        if (cloudRes.ok) {
          res = cloudRes;
          ENGINE_URL = CLOUD_ENGINE_URL;
          if (statusTextEl) statusTextEl.textContent = "Connected";
          if (statusEl) statusEl.dataset.state = "connected";
        }
      } catch {
        // ignore cloud fallback error
      }
    }
    if (!res.ok) {
      if (res.status >= 500) {
        setSyncStatus("Service temporarily unavailable · Try again shortly");
      } else {
        setSyncStatus("User ID not found · Register on Portal first");
      }
      return;
    }
    portalUserId = candidate;
    if (userIdInputEl) userIdInputEl.value = "";
    parent.postMessage(
      { pluginMessage: { type: "user.save", userId: candidate } },
      "*",
    );
    renderUserLockState();
    updateButtons();
    setSyncStatus("User ID locked · Ready to preview");
  } catch {
    setSyncStatus("Unable to reach Portal right now · Check connection");
  }
}

async function validateStoredUserId() {
  if (!engineConnected || !portalUserId) return;
  try {
    let res = await fetch(
      `${ENGINE_URL}/api/users/${encodeURIComponent(portalUserId)}`,
    );
    if (res.status === 404 && ENGINE_URL !== CLOUD_ENGINE_URL) {
      try {
        const cloudRes = await fetch(
          `${CLOUD_ENGINE_URL}/api/users/${encodeURIComponent(portalUserId)}`,
        );
        if (cloudRes.ok) {
          res = cloudRes;
          ENGINE_URL = CLOUD_ENGINE_URL;
          if (statusTextEl) statusTextEl.textContent = "Connected";
          if (statusEl) statusEl.dataset.state = "connected";
        }
      } catch {
        // ignore cloud fallback errors
      }
    }
  } catch {
    // ignore transient network check errors
  }
}

function revokeLockedUserId(message = "User ID revoked · Enter a valid User ID") {
  if (activeSession) {
    void stopPreviewFlow();
  }
  portalUserId = undefined;
  parent.postMessage({ pluginMessage: { type: "user.revoke" } }, "*");
  renderUserLockState();
  updateButtons();
  setSyncStatus(message);
}

function finishStartPending() {
  isStartingPreview = false;
  if (resolveStartPending) {
    const fn = resolveStartPending;
    resolveStartPending = null;
    fn();
  }
  updateButtons();
}

async function startPreviewFlow() {
  if (
    isStartingPreview ||
    !currentSelection ||
    currentSelection.status !== "ready" ||
    !currentSelection.rootId
  ) {
    return;
  }

  isStartingPreview = true;
  updateButtons();

  const waitForExtraction = new Promise<void>((resolve) => {
    resolveStartPending = resolve;
  });

  try {
    setSyncStatus("Creating preview session...");
    const createRes = await fetch(`${ENGINE_URL}/api/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: portalUserId,
        rootId: currentSelection.rootId,
        rootName: currentSelection.rootName ?? "Untitled Frame",
      }),
    });
    if (!createRes.ok) {
      if (createRes.status === 401) {
        revokeLockedUserId("Please lock a registered User ID to continue");
        finishStartPending();
        return;
      }
      setSyncStatus("Unable to start preview right now · Please try again");
      activeSession = null;
      finishStartPending();
      return;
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
      uploadedAssets: new Set<string>(),
    };
    updateButtons();

    setSyncStatus("Extracting Figma nodes & assets...");
    parent.postMessage(
      { pluginMessage: { type: "preview.extract", rootId: activeSession.rootId } },
      "*",
    );
    await waitForExtraction;
  } catch {
    activeSession = null;
    setSyncStatus("Unable to start preview right now · Please try again");
    finishStartPending();
  }
}

async function stopPreviewFlow() {
  if (!activeSession) return;
  const session = activeSession;
  activeSession = null;
  updateButtons();

  parent.postMessage({ pluginMessage: { type: "preview.stop" } }, "*");
  try {
    await fetch(`${ENGINE_URL}/api/sessions/${session.sessionId}/stop`, {
      method: "POST",
      headers: { "X-Portal-Token": session.capabilityToken },
    });
  } catch {
    // ignore stop network errors
  }
  setSyncStatus("Stopped live sync");
}

async function handleExtractedPayload(msg: {
  isUpdate?: boolean;
  fileKey?: string;
  root: RawFigmaNode;
  assets: ExtractedAsset[];
}) {
  if (!activeSession) return;
  const session = activeSession;

  try {
    const newAssets = msg.assets.filter(
      (a) => Boolean(a.dataBase64) && !session.uploadedAssets.has(a.id),
    );
    if (newAssets.length > 0) {
      setSyncStatus(`Uploading ${newAssets.length} asset(s)...`);
      const BATCH_SIZE = 3;
      for (let i = 0; i < newAssets.length; i += BATCH_SIZE) {
        const batch = newAssets.slice(i, i + BATCH_SIZE);
        await Promise.all(
          batch.map(async (asset) => {
            const uploadOnce = () =>
              fetch(`${ENGINE_URL}/api/sessions/${session.sessionId}/assets`, {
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
              });

            let assetRes = await uploadOnce();
            if (!assetRes.ok && assetRes.status >= 500) {
              await new Promise((r) => setTimeout(r, 400));
              assetRes = await uploadOnce();
            }

            if (!assetRes.ok) {
              if (assetRes.status === 413) {
                throw new Error("An image or SVG asset is too large");
              }
              if (assetRes.status === 401 || assetRes.status === 404) {
                activeSession = null;
                updateButtons();
                throw new Error("Preview session expired · Click Preview again");
              }
              if (assetRes.status >= 500) {
                throw new Error(
                  "Storage is full or busy · Clear old sessions and retry",
                );
              }
              throw new Error("Could not upload design assets · Please try again");
            }
            session.uploadedAssets.add(asset.id);
          }),
        );
      }
    }

    setSyncStatus(msg.isUpdate ? "Syncing update..." : "Rendering browser preview...");
    const nextRevision = session.revision + 1;
    let irSnapshot: ReturnType<typeof parseFigmaExtractionToIr>;
    try {
      irSnapshot = parseFigmaExtractionToIr({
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
    } catch {
      throw new Error("Could not process selected frame · Try another frame");
    }

    const endpoint = msg.isUpdate ? "update" : "snapshot";
    const snapRes = await fetch(
      `${ENGINE_URL}/api/sessions/${session.sessionId}/${endpoint}`,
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
      if (snapRes.status === 404) {
        activeSession = null;
        updateButtons();
        throw new Error("Preview session expired · Click Preview again");
      }
      if (snapRes.status === 413) {
        throw new Error("Selected frame is too large · Try a smaller frame");
      }
      if (snapRes.status === 400) {
        throw new Error("Preview data rejected · Restart engine and try again");
      }
      throw new Error("Preview server is temporarily busy · Please try again");
    }

    session.revision = nextRevision;
    const diagCount = irSnapshot.diagnostics?.length ?? 0;
    setSyncStatus(
      diagCount > 0
        ? `Live (rev ${nextRevision}) · Auto-syncing · ${diagCount} diagnostic(s)`
        : `Live (rev ${nextRevision}) · Auto-syncing`,
    );

    if (previewLinkBox && previewLinkEl) {
      previewLinkEl.href = session.previewUrl;
      previewLinkEl.textContent = session.previewUrl;
      previewLinkBox.hidden = false;
    }
  } catch (err) {
    const friendly =
      err instanceof Error &&
      err.message &&
      !err.message.toLowerCase().includes("fetch") &&
      !err.message.toLowerCase().includes("network")
        ? err.message
        : "Lost connection to preview server · Click Retry";
    setSyncStatus(friendly);
  }
}

const startUiBtn = document.getElementById("start-ui-btn");
const stopUiBtn = document.getElementById("stop-ui-btn");
const retryUiBtn = document.getElementById("retry-ui-btn");

startUiBtn?.addEventListener("action", (event) => {
  const custom = event as CustomEvent<{ waitUntil?: (p: Promise<unknown>) => void }>;
  const p = startPreviewFlow();
  custom.detail?.waitUntil?.(p);
});

stopUiBtn?.addEventListener("action", (event) => {
  const custom = event as CustomEvent<{ waitUntil?: (p: Promise<unknown>) => void }>;
  const p = stopPreviewFlow();
  custom.detail?.waitUntil?.(p);
});

retryUiBtn?.addEventListener("action", (event) => {
  const custom = event as CustomEvent<{ waitUntil?: (p: Promise<unknown>) => void }>;
  const p = checkEngineHealth();
  custom.detail?.waitUntil?.(p);
});

lockUserUiBtn?.addEventListener("action", (event) => {
  const custom = event as CustomEvent<{ waitUntil?: (p: Promise<unknown>) => void }>;
  const p = verifyAndLockUserId();
  custom.detail?.waitUntil?.(p);
});

revokeUserBtn?.addEventListener("click", () => {
  revokeLockedUserId();
});

window.onmessage = (event: MessageEvent) => {
  const msg = event.data?.pluginMessage;
  if (!msg) return;

  if (msg.type === "user.ready") {
    portalUserId = typeof msg.userId === "string" ? msg.userId : undefined;
    renderUserLockState();
    updateButtons();
    if (!portalUserId) {
      setSyncStatus("Enter your registered User ID to start");
    } else if (engineConnected) {
      void validateStoredUserId();
    }
    return;
  }

  if (msg.type === "selection.changed" && selectionEl) {
    currentSelection = msg.selection;
    if (msg.selection.status === "ready") {
      selectionEl.textContent = `${msg.selection.rootName} (${msg.selection.width} × ${msg.selection.height})`;
    } else {
      selectionEl.textContent = msg.selection.message;
    }
    updateButtons();
  } else if (msg.type === "preview.extracted") {
    void handleExtractedPayload(msg).finally(() => finishStartPending());
  } else if (msg.type === "preview.extractError") {
    setSyncStatus(`Extraction error: ${msg.message}`);
    finishStartPending();
  }
};

function notifySize() {
  const height = document.body.scrollHeight;
  parent.postMessage({ pluginMessage: { type: "ui.resize", height } }, "*");
}

if (typeof ResizeObserver !== "undefined") {
  const ro = new ResizeObserver(() => notifySize());
  ro.observe(document.body);
}

notifySize();
parent.postMessage({ pluginMessage: { type: "plugin.init" } }, "*");
void checkEngineHealth();
