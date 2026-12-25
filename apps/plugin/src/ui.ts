import "@ui-sdk/web/button";
import { parseFigmaExtractionToIr, type RawFigmaNode } from "@repo/figma-parser";

const LOCAL_ENGINE_URLS = ["http://localhost:4173"];
const CLOUD_ENGINE_URL = "https://portal-api-ykx7.onrender.com";
const CLOUD_HEALTH_TIMEOUTS_MS = [12_000, 20_000, 28_000];
const CLOUD_RETRY_DELAY_MS = 1_200;
const PROFILE_TOKEN_PATTERN = /^[a-zA-Z0-9_-]{3,128}$/;
const INJECTED_PROFILE_TOKEN = readInjectedProfileToken();
let ENGINE_URL = CLOUD_ENGINE_URL;

function readInjectedProfileToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const windowToken = (
    window as unknown as { __PORTAL_PROFILE_TOKEN__?: unknown }
  ).__PORTAL_PROFILE_TOKEN__;
  const value =
    (typeof windowToken === "string" && windowToken.trim()) ||
    (typeof document !== "undefined"
      ? document
          .querySelector(
            'meta[name="portal-profile-token"], meta[name="portal-profile-id"], meta[name="portal-user-id"], meta[name="profileToken"], meta[name="token"]',
          )
          ?.getAttribute("content")
          ?.trim()
      : "") ||
    "";
  return PROFILE_TOKEN_PATTERN.test(value) ? value : undefined;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  init?: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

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
// True when the active profile ID came from the downloaded bundle's injected
// profileId. In that case it is baked into dist/ui.html and revoking is disabled.
let profileIdManagedByManifest = false;

function setSyncStatus(text: string) {
  if (syncStatusEl) syncStatusEl.textContent = text;
}

let healthCheckPromise: Promise<boolean> | null = null;
let autoRetryTimer: ReturnType<typeof setTimeout> | null = null;
let autoRetryCount = 0;

async function runHealthCheck(): Promise<boolean> {
  if (!statusEl || !statusTextEl) return false;
  statusEl.dataset.state = "checking";
  statusTextEl.textContent = "Connecting...";
  if (retryBtn) retryBtn.disabled = true;

  try {
    for (const localUrl of LOCAL_ENGINE_URLS) {
      try {
        const localRes = await fetchWithTimeout(`${localUrl}/health`, 1_500);
        if (localRes.ok) {
          ENGINE_URL = localUrl;
          engineConnected = true;
          statusTextEl.textContent = "Local";
          statusEl.dataset.state = "connected";
          return true;
        }
      } catch {
        // try next local host or fall back to cloud engine
      }
    }

    // Render's free tier sleeps. A cold start can take 30-50s, so make a few
    // patient attempts instead of failing on the first 10s timeout.
    for (let attempt = 0; attempt < CLOUD_HEALTH_TIMEOUTS_MS.length; attempt += 1) {
      statusTextEl.textContent =
        attempt === 0
          ? "Waking server..."
          : `Waking server... (${attempt + 1}/${CLOUD_HEALTH_TIMEOUTS_MS.length})`;
      try {
        const cloudRes = await fetchWithTimeout(
          `${CLOUD_ENGINE_URL}/health`,
          CLOUD_HEALTH_TIMEOUTS_MS[attempt],
        );
        if (cloudRes.ok) {
          ENGINE_URL = CLOUD_ENGINE_URL;
          engineConnected = true;
          statusTextEl.textContent = "Connected";
          statusEl.dataset.state = "connected";
          autoRetryCount = 0;
          return true;
        }
      } catch {
        // retry below
      }
      if (attempt < CLOUD_HEALTH_TIMEOUTS_MS.length - 1) {
        await sleep(CLOUD_RETRY_DELAY_MS * (attempt + 1));
      }
    }

    engineConnected = false;
    statusTextEl.textContent = "Server asleep · Retry";
    statusEl.dataset.state = "disconnected";
    return false;
  } finally {
    if (retryBtn) retryBtn.disabled = false;
    updateButtons();
    if (engineConnected && portalUserId) {
      void validateStoredUserId();
    }
  }
}

function checkEngineHealth(): Promise<boolean> {
  if (healthCheckPromise) return healthCheckPromise;
  healthCheckPromise = runHealthCheck().finally(() => {
    healthCheckPromise = null;
  });
  return healthCheckPromise;
}

function scheduleAutoRetry(): void {
  if (autoRetryTimer || engineConnected || autoRetryCount >= 2) return;
  autoRetryCount += 1;
  autoRetryTimer = setTimeout(() => {
    autoRetryTimer = null;
    void checkEngineHealth().then((ok) => {
      if (!ok) scheduleAutoRetry();
    });
  }, 4_000);
}

function renderUserLockState() {
  const hasUser = Boolean(portalUserId);

  // Keep one flex row: [masked Profile Token input] [Lock or Revoke].
  if (authUnlockedEl) authUnlockedEl.hidden = false;
  if (authLockedEl) authLockedEl.hidden = true;
  if (lockUserUiBtn) (lockUserUiBtn as HTMLElement).hidden = hasUser;
  if (revokeUserBtn) revokeUserBtn.hidden = !hasUser;

  if (userIdInputEl) {
    userIdInputEl.type = "password";
    userIdInputEl.readOnly = hasUser;
    if (hasUser && portalUserId && !userIdInputEl.value) {
      userIdInputEl.value = portalUserId;
    }
  }
  if (lockedUserLabelEl && portalUserId) {
    lockedUserLabelEl.textContent = profileIdManagedByManifest
      ? "Profile Token linked"
      : `Locked · ${portalUserId.slice(0, 8)}…${portalUserId.slice(-4)}`;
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
    setSyncStatus("Paste your registered Profile Token from Portal first.");
    return;
  }
  if (!PROFILE_TOKEN_PATTERN.test(candidate)) {
    setSyncStatus("Invalid Profile Token format. Copy it from your Portal profile.");
    return;
  }

  try {
    setSyncStatus("Verifying Profile Token...");
    let res = await fetchWithTimeout(
      `${ENGINE_URL}/api/users/${encodeURIComponent(candidate)}`,
      8_000,
    );
    if (res.status === 404 && ENGINE_URL !== CLOUD_ENGINE_URL) {
      try {
        const cloudRes = await fetchWithTimeout(
          `${CLOUD_ENGINE_URL}/api/users/${encodeURIComponent(candidate)}`,
          12_000,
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
        setSyncStatus("Profile Token not found · Register on Portal first");
      }
      return;
    }
    portalUserId = candidate;
    profileIdManagedByManifest = candidate === INJECTED_PROFILE_TOKEN;
    parent.postMessage(
      { pluginMessage: { type: "user.save", userId: candidate } },
      "*",
    );
    renderUserLockState();
    updateButtons();
    setSyncStatus("Profile Token locked · Ready to preview");
  } catch {
    setSyncStatus("Unable to reach Portal right now · Check connection");
  }
}

async function validateStoredUserId(): Promise<void> {
  if (!engineConnected || !portalUserId) return;
  const candidate = portalUserId;
  try {
    let res = await fetchWithTimeout(
      `${ENGINE_URL}/api/users/${encodeURIComponent(candidate)}`,
      8_000,
    );
    if (res.status === 404 && ENGINE_URL !== CLOUD_ENGINE_URL) {
      try {
        const cloudRes = await fetchWithTimeout(
          `${CLOUD_ENGINE_URL}/api/users/${encodeURIComponent(candidate)}`,
          12_000,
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

    if (res.status === 404) {
      setSyncStatus("Profile Token not found · Register on Portal first");
      return;
    }
    if (!res.ok) {
      if (res.status >= 500) {
        setSyncStatus("Service temporarily unavailable · Try again shortly");
      }
      return;
    }
    if (!activeSession) {
      setSyncStatus(
        profileIdManagedByManifest
          ? "Profile Token linked automatically · Ready to preview"
          : "Profile Token locked · Ready to preview",
      );
    }
  } catch {
    // ignore transient network check errors
  }
}

function revokeLockedUserId(message = "Profile Token revoked · Enter a valid Profile Token") {
  if (activeSession) {
    void stopPreviewFlow();
  }
  portalUserId = undefined;
  profileIdManagedByManifest = false;
  if (userIdInputEl) {
    userIdInputEl.value = "";
    userIdInputEl.readOnly = false;
  }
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
        if (profileIdManagedByManifest) {
          // Keep the downloaded profile token; it may just be a transient
          // engine/user-sync mismatch. The user can still Revoke manually.
          setSyncStatus(
            "Profile Token not recognized by server · Check connection and Retry",
          );
          activeSession = null;
          finishStartPending();
          return;
        }
        revokeLockedUserId("Please lock a registered Profile Token to continue");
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
  autoRetryCount = 0;
  const p = checkEngineHealth().then((ok) => {
    if (!ok) scheduleAutoRetry();
  });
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
    const storedUserId =
      typeof msg.userId === "string" && PROFILE_TOKEN_PATTERN.test(msg.userId)
        ? msg.userId
        : undefined;
    // A profileId baked in at download time is authoritative; a stale manual
    // lock from an earlier download must not override it.
    portalUserId = INJECTED_PROFILE_TOKEN ?? storedUserId;
    profileIdManagedByManifest = Boolean(INJECTED_PROFILE_TOKEN);
    if (INJECTED_PROFILE_TOKEN && userIdInputEl) {
      userIdInputEl.value = INJECTED_PROFILE_TOKEN;
    }
    if (INJECTED_PROFILE_TOKEN && storedUserId !== INJECTED_PROFILE_TOKEN) {
      // Persist it so the sandbox can keep using it even if the meta tag is
      // removed later.
      parent.postMessage(
        { pluginMessage: { type: "user.save", userId: INJECTED_PROFILE_TOKEN } },
        "*",
      );
    }
    renderUserLockState();
    updateButtons();
    if (!portalUserId) {
      setSyncStatus("Enter your registered Profile Token to start");
    } else if (profileIdManagedByManifest) {
      setSyncStatus("Profile Token linked automatically · Ready to preview");
      if (engineConnected) void validateStoredUserId();
    } else if (engineConnected) {
      void validateStoredUserId();
    } else {
      setSyncStatus("Profile Token loaded · Connecting...");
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
void checkEngineHealth().then((ok) => {
  if (!ok) scheduleAutoRetry();
});
