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

  function setStatus(text, state) {
    if (statusEl) {
      statusEl.textContent = text;
      statusEl.setAttribute("data-state", state);
    }
    if (dotEl) {
      dotEl.setAttribute("data-state", state);
    }
  }

  var currentMode = "full";
  var currentPresetWidth = 0;

  function applyScale(mode, customWidth) {
    if (!frameEl || !stageEl) return;
    currentMode = mode;
    if (customWidth) currentPresetWidth = customWidth;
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

  window.addEventListener("resize", function () {
    if (currentMode === "full" || currentMode === "fit") {
      applyScale(currentMode, currentPresetWidth);
    }
  });

  applyScale("full");

  if (toggleBtn && modalEl) {
    toggleBtn.addEventListener("click", function () {
      var isHidden = modalEl.hasAttribute("hidden");
      if (isHidden) {
        modalEl.removeAttribute("hidden");
      } else {
        modalEl.setAttribute("hidden", "");
      }
    });
  }

  if (closeBtn && modalEl) {
    closeBtn.addEventListener("click", function () {
      modalEl.setAttribute("hidden", "");
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modalEl && !modalEl.hasAttribute("hidden")) {
      modalEl.setAttribute("hidden", "");
    }
  });

  modeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var mode = btn.getAttribute("data-portal-mode");
      applyScale(mode);
    });
  });

  presetButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var w = Number(btn.getAttribute("data-portal-preset"));
      applyScale("preset", w);
    });
  });

  function connectWs() {
    var proto = location.protocol === "https:" ? "wss:" : "ws:";
    var ws = new WebSocket(proto + "//" + location.host + "/ws?sessionId=" + encodeURIComponent(sessionId));

    ws.addEventListener("open", function () {
      setStatus("Live · rev " + currentRevision, "live");
    });

    ws.addEventListener("message", function (event) {
      try {
        var msg = JSON.parse(event.data);
        if (msg.sessionId !== sessionId) return;
        if (msg.type === "preview.rendered" && typeof msg.revision === "number" && msg.revision > currentRevision) {
          location.reload();
        } else if (msg.type === "preview.stop") {
          setStatus("Stopped · last rev " + currentRevision, "stopped");
        } else if (msg.type === "preview.error") {
          setStatus("Error · showing rev " + currentRevision, "error");
        }
      } catch (e) {
        // ignore malformed message
      }
    });

    ws.addEventListener("close", function () {
      setStatus("Disconnected · showing rev " + currentRevision, "disconnected");
      setTimeout(connectWs, 2000);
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
      ? `<span class="portal-badge portal-badge-warn">${options.diagnosticsCount} diagnostic(s)</span>`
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
      font-size: 13px;
      color: #f3f4f6;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 10px;
    }
    .portal-modal {
      width: 300px;
      background: #1a1d24;
      border: 1px solid #2b303b;
      border-radius: 12px;
      padding: 14px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .portal-modal[hidden] {
      display: none;
    }
    .portal-modal-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }
    .portal-title { font-weight: 600; color: #ffffff; font-size: 14px; }
    .portal-dims { color: #9ca3af; font-size: 12px; font-variant-numeric: tabular-nums; margin-top: 2px; }
    .portal-close {
      background: transparent;
      border: 0;
      color: #9ca3af;
      cursor: pointer;
      font-size: 16px;
      line-height: 1;
      padding: 2px 4px;
    }
    .portal-close:hover { color: #ffffff; }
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
      background: #252a34;
      color: #e5e7eb;
      border: 1px solid #363c4a;
      border-radius: 6px;
      padding: 6px 8px;
      font-size: 12px;
      cursor: pointer;
      text-align: center;
    }
    .portal-btn:hover { background: #313846; }
    .portal-badge {
      padding: 3px 8px;
      border-radius: 999px;
      font-size: 11px;
      background: #252a34;
      color: #d1d5db;
    }
    .portal-badge[data-state="live"] { background: #064e3b; color: #6ee7b7; }
    .portal-badge[data-state="disconnected"],
    .portal-badge[data-state="stopped"] { background: #78350f; color: #fcd34d; }
    .portal-badge[data-state="error"] { background: #7f1d1d; color: #fca5a5; }
    .portal-badge-warn { background: #78350f; color: #fde68a; }
    .portal-fab {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #1a1d24;
      color: #f3f4f6;
      border: 1px solid #2b303b;
      border-radius: 999px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    }
    .portal-fab:hover { background: #252a34; }
    .portal-fab-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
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
    <div id="portal-modal" class="portal-modal" role="dialog" aria-label="Portal Preview Settings" hidden>
      <div class="portal-modal-header">
        <div>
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
        <button type="button" class="portal-btn" data-portal-mode="full">Full Width (100%)</button>
        <button type="button" class="portal-btn" data-portal-mode="actual">Actual Size</button>
        <button type="button" class="portal-btn" data-portal-mode="fit">Fit</button>
        <button type="button" class="portal-btn" data-portal-preset="1440">Desktop (1440)</button>
        <button type="button" class="portal-btn" data-portal-preset="768">Tablet (768)</button>
        <button type="button" class="portal-btn" data-portal-preset="390">Mobile (390)</button>
      </div>
    </div>
    <button id="portal-fab-toggle" class="portal-fab" type="button" aria-label="Toggle Portal Settings">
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
