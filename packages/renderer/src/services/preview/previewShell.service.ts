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

// Portal orb mark derived from apps/web/public/portalsvg.svg. The rings are
// thinned out and the stroke widened so the mark stays legible at 16–18px.
const PORTAL_MARK_SVG = `<svg class="portal-mark" viewBox="0 0 735 658" width="20" height="18" fill="none" aria-hidden="true" focusable="false">
  <g stroke="currentColor" stroke-width="26" stroke-linecap="round">
    <ellipse cx="367.5" cy="77.37" rx="186.97" ry="38.68" />
    <ellipse cx="367.5" cy="167.63" rx="315.92" ry="51.58" />
    <ellipse cx="367.5" cy="270.79" rx="367.5" ry="51.58" />
    <ellipse cx="367.5" cy="490" rx="315.92" ry="51.58" />
    <ellipse cx="367.5" cy="580.26" rx="186.97" ry="38.68" />
  </g>
</svg>`;

export function buildPreviewRuntimeJs(sessionId: string, revision: number): string {
  const safeSession = JSON.stringify(sessionId);
  return `(function () {
  var sessionId = ${safeSession};
  var currentRevision = ${revision};
  var statusEl = document.getElementById("portal-status-pill");
  var stageEl = document.getElementById("portal-stage");
  var frameEl = document.getElementById("portal-frame");
  var toggleGroup = document.getElementById("portal-mode-group");

  var currentMode = "full";
  var currentPresetWidth = 0;

  function setStatus(text, state) {
    if (statusEl) {
      statusEl.textContent = text;
      statusEl.setAttribute("data-state", state);
    }
  }

  function setStageOverflow(mode) {
    if (!stageEl) return;
    var allowHorizontalScroll =
      mode === "actual" || String(mode).indexOf("preset:") === 0;
    stageEl.setAttribute("data-overflow", allowHorizontalScroll ? "scroll" : "clip");
    stageEl.style.overflowX = allowHorizontalScroll ? "auto" : "hidden";
    if (!allowHorizontalScroll) stageEl.scrollLeft = 0;
  }

  function fitZoomToStage(availW, origW) {
    if (!frameEl) return;
    var applied = Number(frameEl.style.zoom) || 1;
    if (!isFinite(applied) || applied <= 0) applied = 1;
    var renderedW = frameEl.getBoundingClientRect().width || origW * applied;
    if (renderedW <= availW + 0.5) return;
    var corrected = applied * (availW / renderedW);
    frameEl.style.zoom = Math.max(0.05, corrected).toFixed(4);
  }

  function applyScaleValue(val) {
    if (!frameEl || !stageEl || !val) return;
    var origW = Number(frameEl.getAttribute("data-width")) || 1440;
    var availW = Math.max(
      320,
      Math.min(
        stageEl.clientWidth || window.innerWidth,
        document.documentElement.clientWidth || window.innerWidth,
      ),
    );

    setStageOverflow(val);
    frameEl.style.transform = "none";
    frameEl.style.zoom = "1";

    if (val === "fit") {
      currentMode = "fit";
      var fitScale = Math.min(1, availW / origW);
      frameEl.style.width = origW + "px";
      frameEl.style.zoom = fitScale.toFixed(4);
    } else if (val === "actual") {
      currentMode = "actual";
      frameEl.style.width = origW + "px";
    } else if (val.indexOf("preset:") === 0) {
      currentMode = "preset";
      currentPresetWidth = Number(val.slice(7)) || 1440;
      frameEl.style.width = currentPresetWidth + "px";
    } else {
      currentMode = "full";
      var fullScale = availW / origW;
      frameEl.style.width = origW + "px";
      frameEl.style.zoom = fullScale.toFixed(4);
      fitZoomToStage(availW, origW);
    }
  }

  if (toggleGroup) {
    toggleGroup.addEventListener("valuechange", function (event) {
      var nextVal = event.detail && event.detail.value;
      var picked = Array.isArray(nextVal) ? nextVal[nextVal.length - 1] : nextVal;
      if (picked) {
        applyScaleValue(String(picked));
      } else {
        event.preventDefault();
      }
    });
  }

  window.addEventListener("resize", function () {
    if (currentMode === "full" || currentMode === "fit") {
      applyScaleValue(currentMode);
    }
  });

  applyScaleValue("full");
  requestAnimationFrame(function () {
    applyScaleValue(currentMode);
  });
  window.addEventListener("load", function () {
    applyScaleValue(currentMode);
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      applyScaleValue(currentMode);
    }).catch(function () {});
  }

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
  <script type="module" src="https://ui-sdk.dev/web.js"></script>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      background: #ffffff;
      overflow-x: hidden;
      overscroll-behavior-x: none;
    }
    .portal-stage {
      margin: 0;
      padding: 0;
      width: 100%;
      min-height: 100vh;
      overflow-x: hidden;
      overscroll-behavior-x: contain;
    }
    .portal-stage[data-overflow="scroll"] {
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
      color: #f9fafb;
      --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
      --portal-ink: #f9fafb;
      --portal-ink-muted: oklch(1 0 0 / 0.64);
      --portal-surface: linear-gradient(180deg, rgba(16, 32, 70, 0.96) 0%, rgba(11, 20, 36, 0.98) 100%);
      --portal-chip: oklch(1 0 0 / 0.07);
      --portal-chip-hover: oklch(1 0 0 / 0.14);
      --portal-ring:
        0px 0px 0px 1px oklch(1 0 0 / 0.12),
        0px 1px 2px -1px oklch(0 0 0 / 0.4),
        0px 2px 4px 0px oklch(0 0 0 / 0.25);
      --portal-ring-hover:
        0px 0px 0px 1px oklch(1 0 0 / 0.2),
        0px 2px 6px -1px oklch(0 0 0 / 0.45),
        0px 4px 10px 0px oklch(0 0 0 / 0.3);
    }
    .portal-modal {
      width: 276px;
      max-height: calc(100vh - 88px);
      overflow-y: auto;
      overscroll-behavior: contain;
      background: var(--portal-surface);
      color: var(--portal-ink);
      border: 1px solid transparent;
      border-radius: 22px;
      padding: 12px;
      box-shadow:
        0px 0px 0px 1px oklch(1 0 0 / 0.14),
        0px 24px 56px oklch(0 0 0 / 0.55),
        0px 2px 6px oklch(0 0 0 / 0.18);
      -webkit-backdrop-filter: blur(20px);
      backdrop-filter: blur(20px);
      display: flex;
      flex-direction: column;
      gap: 10px;
      transform-origin: var(--transform-origin, bottom right);
      transition: opacity 200ms var(--ease-out),
                  transform 220ms var(--ease-out);
    }
    .portal-modal[data-starting-style] {
      opacity: 0;
      transform: translateY(6px) scale(0.95);
    }
    .portal-modal[data-ending-style] {
      opacity: 0;
      transform: translateY(4px) scale(0.96);
      transition-duration: 140ms;
    }
    .portal-modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-inline-start: 4px;
    }
    .portal-title {
      display: block;
      font-weight: 600;
      color: var(--portal-ink);
      font-size: 13px;
      line-height: 1.25;
      letter-spacing: -0.01em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .portal-dims {
      display: block;
      color: var(--portal-ink-muted);
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      margin-top: 2px;
    }
    .portal-close {
      width: 26px;
      height: 26px;
      border-radius: 9999px;
      background: var(--portal-chip);
      border: 1px solid transparent;
      color: var(--portal-ink-muted);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      -webkit-tap-highlight-color: transparent;
      box-shadow: var(--portal-ring);
      transition: background-color 140ms ease, color 140ms ease, transform 140ms var(--ease-out);
    }
    @media (hover: hover) and (pointer: fine) {
      .portal-close:hover {
        background: var(--portal-chip-hover);
        color: var(--portal-ink);
      }
    }
    .portal-close:active {
      transform: scale(0.95);
    }
    .portal-status-row {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      padding-inline-start: 4px;
    }
    .portal-controls {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }
    .portal-controls ui-toggle {
      display: contents;
    }
    .portal-btn {
      background: var(--portal-chip);
      color: var(--portal-ink);
      border: 1px solid transparent;
      box-shadow: var(--portal-ring);
      border-radius: 9999px;
      padding: 6px 10px;
      font-size: 11px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
      text-align: center;
      -webkit-tap-highlight-color: transparent;
      transition: background-color 140ms ease, box-shadow 140ms ease, color 140ms ease, transform 140ms var(--ease-out);
    }
    @media (hover: hover) and (pointer: fine) {
      .portal-btn:hover {
        background: var(--portal-chip-hover);
        color: var(--portal-ink);
        box-shadow: var(--portal-ring-hover);
      }
    }
    .portal-btn:active {
      transform: scale(0.97);
    }
    ui-toggle[data-pressed] .portal-btn {
      background: #ffffff;
      color: #0b1424;
      font-weight: 600;
      box-shadow:
        inset 0 1px 0 oklch(1 0 0 / 0.7),
        0px 0px 0px 1px oklch(0 0 0 / 0.14),
        0px 2px 4px -1px oklch(0 0 0 / 0.18);
    }
    .portal-badge {
      padding: 3px 8px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      background: oklch(1 0 0 / 0.08);
      color: var(--portal-ink-muted);
      box-shadow: 0px 0px 0px 1px oklch(1 0 0 / 0.1);
    }
    .portal-badge[data-state="live"] { background: oklch(1 0 0 / 0.1); color: #f9fafb; box-shadow: 0px 0px 0px 1px oklch(1 0 0 / 0.14); }
    .portal-badge[data-state="disconnected"],
    .portal-badge[data-state="stopped"] { background: #fffbeb; color: #d97706; box-shadow: 0px 0px 0px 1px oklch(0.7 0.16 80 / 0.2); }
    .portal-badge[data-state="error"] { background: #fef2f2; color: #dc2626; box-shadow: 0px 0px 0px 1px oklch(0.55 0.22 25 / 0.2); }
    .portal-badge-warn { background: #fffbeb; color: #b45309; }
    .portal-fab {
      position: relative;
      overflow: hidden;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      background: linear-gradient(180deg, #262629 0%, #111827 100%);
      color: #f9fafb;
      border: 1px solid transparent;
      border-radius: 9999px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: -0.01em;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      box-shadow:
        inset 0 1px 0 oklch(1 0 0 / 0.1),
        0px 0px 0px 1px oklch(0 0 0 / 0.14),
        0px 2px 4px -1px oklch(0 0 0 / 0.18);
      transition: transform 160ms var(--ease-out), box-shadow 160ms ease;
    }
    .portal-fab > * {
      position: relative;
      z-index: 1;
    }
    .portal-fab::after {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(
        110deg,
        transparent 20%,
        oklch(1 0 0 / 0.16) 50%,
        transparent 80%
      );
      transform: translateX(-120%);
      animation: portal-sheen 3s var(--ease-out) infinite;
      pointer-events: none;
    }
    @keyframes portal-sheen {
      0% { transform: translateX(-120%); }
      55%, 100% { transform: translateX(120%); }
    }
    @media (hover: hover) and (pointer: fine) {
      .portal-fab:hover {
        transform: translateY(-1px);
        box-shadow:
          inset 0 1px 0 oklch(1 0 0 / 0.12),
          0px 0px 0px 1px oklch(1 0 0 / 0.18),
          0px 10px 28px oklch(0 0 0 / 0.28),
          0px 2px 4px oklch(0 0 0 / 0.12);
      }
    }
    .portal-fab:active {
      transform: scale(0.97);
    }
    @media (prefers-reduced-motion: reduce) {
      .portal-modal,
      .portal-fab,
      .portal-btn,
      .portal-close {
        transition: opacity 150ms ease;
      }
      .portal-modal[data-starting-style],
      .portal-modal[data-ending-style],
      .portal-fab:active,
      .portal-btn:active,
      .portal-close:active {
        transform: none;
      }
      .portal-fab::after {
        animation: none;
      }
    }
    .portal-mark {
      display: block;
      flex-shrink: 0;
      color: #f9fafb;
      opacity: 0.95;
    }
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
    <ui-popover>
      <ui-popover-trigger>
        <button id="portal-fab-toggle" class="portal-fab" type="button" aria-label="Toggle Portal Settings">
          ${PORTAL_MARK_SVG}
          <span>Portal</span>
        </button>
      </ui-popover-trigger>
      <ui-popover-content id="portal-modal" class="portal-modal" side="top" align="end" hidden>
        <div class="portal-modal-header">
          <div style="min-width: 0;">
            <ui-popover-title class="portal-title">${safeTitle}</ui-popover-title>
            <ui-popover-description class="portal-dims">${options.frameWidth} &times; ${options.frameHeight}</ui-popover-description>
          </div>
          <ui-popover-close>
            <button id="portal-modal-close" class="portal-close" type="button" aria-label="Close">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" vector-effect="non-scaling-stroke" />
              </svg>
            </button>
          </ui-popover-close>
        </div>
        <div class="portal-status-row">
          <span id="portal-status-pill" class="portal-badge" data-state="live">Live &middot; rev ${options.revision}</span>
          ${diagnosticsBadge}
        </div>
        <ui-toggle-group id="portal-mode-group" class="portal-controls" default-value="full" aria-label="Preview viewport mode">
          <ui-toggle value="full"><button type="button" class="portal-btn">Full (100%)</button></ui-toggle>
          <ui-toggle value="actual"><button type="button" class="portal-btn">Actual Size</button></ui-toggle>
          <ui-toggle value="fit"><button type="button" class="portal-btn">Fit</button></ui-toggle>
          <ui-toggle value="preset:1440"><button type="button" class="portal-btn">Desktop</button></ui-toggle>
          <ui-toggle value="preset:768"><button type="button" class="portal-btn">Tablet</button></ui-toggle>
          <ui-toggle value="preset:390"><button type="button" class="portal-btn">Mobile</button></ui-toggle>
        </ui-toggle-group>
      </ui-popover-content>
    </ui-popover>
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
