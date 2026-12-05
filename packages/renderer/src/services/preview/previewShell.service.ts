import { escapeHtml } from "../../utils/html/escapeHtml.util.js";

export interface PreviewShellOptions {
  sessionId: string;
  revision: number;
  title: string;
  frameWidth: number;
  frameHeight: number;
  bodyHtml: string;
  css: string;
  googleFontsUrls?: string[];
  diagnosticsCount?: number;
}

export interface RenderedOutput {
  html: string;
  css: string;
  runtimeJs: string;
}

export function buildPreviewRuntimeJs(sessionId: string, revision: number): string {
  const safeSession = JSON.stringify(sessionId);
  return `(function () {
  var sessionId = ${safeSession};
  var currentRevision = ${revision};
  var statusEl = document.getElementById("portal-status-pill");
  var dotEl = document.getElementById("portal-fab-dot");
  var stageEl = document.getElementById("portal-stage");
  var frameEl = document.getElementById("portal-frame");
  var modalEl = document.getElementById("portal-modal");
  var toggleBtn = document.getElementById("portal-fab-toggle");
  var closeBtn = document.getElementById("portal-modal-close");
  var modeButtons = document.querySelectorAll("[data-portal-mode]");
  var presetButtons = document.querySelectorAll("[data-portal-preset]");

  var currentMode = "full";
  var currentPresetWidth = 0;

  function setStatus(text, state) {
    if (statusEl) {
      statusEl.textContent = text;
      statusEl.setAttribute("data-state", state);
    }
    if (dotEl) {
      dotEl.setAttribute("data-state", state);
    }
  }

  function updateActiveButton(activeBtn) {
    modeButtons.forEach(function (b) { b.removeAttribute("data-active"); });
    presetButtons.forEach(function (b) { b.removeAttribute("data-active"); });
    if (activeBtn) activeBtn.setAttribute("data-active", "true");
  }

  function applyScale(mode, customWidth, activeBtn) {
    if (!frameEl || !stageEl) return;
    currentMode = mode;
    if (customWidth) currentPresetWidth = customWidth;
    if (activeBtn) updateActiveButton(activeBtn);
    var origW = Number(frameEl.getAttribute("data-width")) || 1440;
    frameEl.style.transform = "none";
    frameEl.style.zoom = "1";

    if (mode === "fit") {
      var availW = Math.max(320, stageEl.clientWidth);
      var fitScale = Math.min(1, availW / origW);
      frameEl.style.width = origW + "px";
      frameEl.style.zoom = fitScale.toFixed(4);
    } else if (mode === "actual") {
      frameEl.style.width = origW + "px";
    } else if (mode === "preset" && customWidth) {
      frameEl.style.width = customWidth + "px";
    } else {
      var fullScale = stageEl.clientWidth / origW;
      frameEl.style.width = origW + "px";
      frameEl.style.zoom = fullScale.toFixed(4);
    }
  }

  function setModalOpen(open) {
    if (!modalEl || !toggleBtn) return;
    modalEl.setAttribute("data-open", open ? "true" : "false");
    modalEl.setAttribute("aria-hidden", open ? "false" : "true");
    toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (toggleBtn && modalEl) {
    toggleBtn.addEventListener("click", function () {
      var isOpen = modalEl.getAttribute("data-open") === "true";
      setModalOpen(!isOpen);
    });
  }

  if (closeBtn && modalEl) {
    closeBtn.addEventListener("click", function () {
      setModalOpen(false);
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modalEl && modalEl.getAttribute("data-open") === "true") {
      setModalOpen(false);
    }
  });

  document.addEventListener("click", function (e) {
    if (!modalEl || !toggleBtn) return;
    if (modalEl.getAttribute("data-open") !== "true") return;
    var widget = modalEl.parentElement;
    if (widget && !widget.contains(e.target)) {
      setModalOpen(false);
    }
  });

  modeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var mode = btn.getAttribute("data-portal-mode");
      applyScale(mode, 0, btn);
    });
  });

  presetButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var w = Number(btn.getAttribute("data-portal-preset"));
      applyScale("preset", w, btn);
    });
  });

  window.addEventListener("resize", function () {
    if (currentMode === "full" || currentMode === "fit") {
      applyScale(currentMode, currentPresetWidth);
    }
  });

  var defaultBtn = document.querySelector('[data-portal-mode="full"]');
  applyScale("full", 0, defaultBtn);

  var pollTimer = null;

  function startHttpPolling() {
    if (pollTimer) return;
    pollTimer = setInterval(function () {
      fetch("/api/sessions/" + encodeURIComponent(sessionId))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (json) {
          if (!json || !json.data) return;
          if (typeof json.data.revision === "number" && json.data.revision > currentRevision) {
            location.reload();
          } else if (json.data.status === "live") {
            setStatus("Live · rev " + currentRevision, "live");
          } else if (json.data.status === "stopped") {
            setStatus("Stopped · rev " + currentRevision, "stopped");
          }
        })
        .catch(function () {});
    }, 2500);
  }

  function connectWs() {
    var proto = location.protocol === "https:" ? "wss:" : "ws:";
    var ws = new WebSocket(proto + "//" + location.host + "/ws?sessionId=" + encodeURIComponent(sessionId));

    ws.addEventListener("open", function () {
      setStatus("Live · rev " + currentRevision, "live");
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    });

    ws.addEventListener("message", function (event) {
      try {
        var msg = JSON.parse(event.data);
        if (msg.sessionId !== sessionId) return;
        if (msg.type === "preview.rendered" && typeof msg.revision === "number" && msg.revision > currentRevision) {
          location.reload();
        } else if (msg.type === "preview.stop") {
          setStatus("Stopped · rev " + currentRevision, "stopped");
        } else if (msg.type === "preview.error") {
          setStatus("Error · rev " + currentRevision, "error");
        }
      } catch (e) {
        // ignore malformed message
      }
    });

    ws.addEventListener("close", function () {
      startHttpPolling();
    });

    ws.addEventListener("error", function () {
      startHttpPolling();
    });
  }

  connectWs();
})();
`;
}

export function buildPreviewDocument(options: PreviewShellOptions): RenderedOutput {
  const safeTitle = escapeHtml(options.title);
  const safeSessionId = escapeHtml(options.sessionId);
  const runtimeJs = buildPreviewRuntimeJs(options.sessionId, options.revision);
  const diagnosticsBadge =
    options.diagnosticsCount && options.diagnosticsCount > 0
      ? `<span class="portal-badge portal-badge-warn">${options.diagnosticsCount} note(s)</span>`
      : "";
  const fontsLink =
    options.googleFontsUrls && options.googleFontsUrls.length > 0
      ? `<link rel="preconnect" href="https://fonts.googleapis.com" />\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n  ${options.googleFontsUrls
          .map((u) => `<link rel="stylesheet" href="${escapeHtml(u)}" />`)
          .join("\n  ")}`
      : "";

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle} — Portal Preview</title>
  ${fontsLink}
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      background: #ffffff;
    }
    .portal-stage {
      margin: 0;
      padding: 0;
      width: 100%;
      min-height: 100vh;
      overflow-x: auto;
    }
    .portal-frame {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111827;
      width: ${options.frameWidth}px;
      min-height: ${options.frameHeight}px;
      overflow: hidden;
    }
    .portal-widget {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 99999;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 12px;
      color: #111827;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
      pointer-events: none;
    }
    .portal-modal {
      width: 272px;
      background: #ffffff;
      border: 1px solid rgba(17, 24, 39, 0.08);
      border-radius: 16px;
      padding: 12px;
      box-shadow: 0 12px 32px rgba(17, 24, 39, 0.12), 0 2px 6px rgba(17, 24, 39, 0.04);
      display: flex;
      flex-direction: column;
      gap: 10px;
      opacity: 0;
      transform: translateY(8px) scale(0.96);
      transform-origin: bottom right;
      pointer-events: none;
      visibility: hidden;
      transition: opacity 180ms cubic-bezier(0.16, 1, 0.3, 1),
                  transform 200ms cubic-bezier(0.16, 1, 0.3, 1),
                  visibility 200ms;
    }
    .portal-modal[data-open="true"] {
      opacity: 1;
      transform: translateY(0) scale(1);
      pointer-events: auto;
      visibility: visible;
    }
    .portal-modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .portal-title {
      font-weight: 600;
      color: #111827;
      font-size: 13px;
      line-height: 1.25;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .portal-dims {
      color: #6b7280;
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      margin-top: 2px;
    }
    .portal-close {
      width: 24px;
      height: 24px;
      border-radius: 9999px;
      background: #f3f4f6;
      border: 0;
      color: #6b7280;
      cursor: pointer;
      font-size: 14px;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: background-color 140ms ease, color 140ms ease;
    }
    .portal-close:hover {
      background: #e5e7eb;
      color: #111827;
    }
    .portal-status-row {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .portal-controls {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }
    .portal-btn {
      background: #f9fafb;
      color: #374151;
      border: 1px solid rgba(17, 24, 39, 0.08);
      border-radius: 9999px;
      padding: 6px 10px;
      font-size: 11px;
      font-weight: 500;
      cursor: pointer;
      text-align: center;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease;
    }
    .portal-btn:hover {
      background: #f3f4f6;
      color: #111827;
    }
    .portal-btn:active {
      transform: scale(0.97);
    }
    .portal-btn[data-active="true"] {
      background: #111827;
      color: #ffffff;
      border-color: #111827;
    }
    .portal-badge {
      padding: 3px 8px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 500;
      background: #f3f4f6;
      color: #4b5563;
    }
    .portal-badge[data-state="live"] { background: #ecfdf5; color: #059669; }
    .portal-badge[data-state="disconnected"],
    .portal-badge[data-state="stopped"] { background: #fffbeb; color: #d97706; }
    .portal-badge[data-state="error"] { background: #fef2f2; color: #dc2626; }
    .portal-badge-warn { background: #fffbeb; color: #b45309; }
    .portal-fab {
      pointer-events: auto;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      background: #ffffff;
      color: #111827;
      border: 1px solid rgba(17, 24, 39, 0.08);
      border-radius: 9999px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 8px 24px rgba(17, 24, 39, 0.12), 0 1px 3px rgba(17, 24, 39, 0.06);
      transition: transform 160ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 160ms ease;
    }
    .portal-fab:hover {
      transform: translateY(-1px);
      box-shadow: 0 10px 28px rgba(17, 24, 39, 0.16), 0 2px 4px rgba(17, 24, 39, 0.06);
    }
    .portal-fab:active {
      transform: scale(0.97);
    }
    .portal-fab-dot {
      width: 7px;
      height: 7px;
      border-radius: 9999px;
      background: #10b981;
    }
    .portal-fab-dot[data-state="disconnected"],
    .portal-fab-dot[data-state="stopped"] { background: #f59e0b; }
    .portal-fab-dot[data-state="error"] { background: #ef4444; }
    ${options.css}
  </style>
</head>
<body>
  <main id="portal-stage" class="portal-stage">
    <div id="portal-frame" class="portal-frame" data-width="${options.frameWidth}" data-height="${options.frameHeight}">
      ${options.bodyHtml}
    </div>
  </main>

  <aside class="portal-widget" data-session-id="${safeSessionId}">
    <div id="portal-modal" class="portal-modal" role="dialog" aria-label="Portal Preview Settings" data-open="false" aria-hidden="true">
      <div class="portal-modal-header">
        <div style="min-width: 0;">
          <div class="portal-title">${safeTitle}</div>
          <div class="portal-dims">${options.frameWidth} &times; ${options.frameHeight}</div>
        </div>
        <button id="portal-modal-close" class="portal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="portal-status-row">
        <span id="portal-status-pill" class="portal-badge" data-state="live">Live &middot; rev ${options.revision}</span>
        ${diagnosticsBadge}
      </div>
      <div class="portal-controls">
        <button type="button" class="portal-btn" data-portal-mode="full">Full (100%)</button>
        <button type="button" class="portal-btn" data-portal-mode="actual">Actual Size</button>
        <button type="button" class="portal-btn" data-portal-mode="fit">Fit</button>
        <button type="button" class="portal-btn" data-portal-preset="1440">Desktop</button>
        <button type="button" class="portal-btn" data-portal-preset="768">Tablet</button>
        <button type="button" class="portal-btn" data-portal-preset="390">Mobile</button>
      </div>
    </div>
    <button id="portal-fab-toggle" class="portal-fab" type="button" aria-expanded="false" aria-label="Toggle Portal Settings">
      <span id="portal-fab-dot" class="portal-fab-dot" data-state="live"></span>
      <span>Portal</span>
    </button>
  </aside>

  <script>${runtimeJs}</script>
</body>
</html>`;

  return {
    html,
    css: options.css,
    runtimeJs,
  };
}
