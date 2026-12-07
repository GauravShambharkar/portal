import { escapeHtml } from "@repo/renderer";

export function renderLandingPage(displayHost: string): string {
  const safeHost = escapeHtml(displayHost);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Portal — Live Browser Previews for Figma</title>
  <script type="module" src="https://ui-sdk.dev/web.js"></script>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
      --bg: #ffffff;
      --surface: #f7f7f8;
      --ink: #111827;
      --ink-secondary: #4b5563;
      --ink-muted: #6b7280;
      --ring:
        0px 0px 0px 1px oklch(0 0 0 / 0.06),
        0px 1px 2px -1px oklch(0 0 0 / 0.06),
        0px 2px 4px 0px oklch(0 0 0 / 0.04);
      --ring-hover:
        0px 0px 0px 1px oklch(0 0 0 / 0.1),
        0px 2px 6px -1px oklch(0 0 0 / 0.08),
        0px 4px 10px 0px oklch(0 0 0 / 0.05);
    }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .page {
      max-width: 960px;
      margin: 0 auto;
      padding: 28px 24px 64px;
      display: flex;
      flex-direction: column;
      gap: 48px;
    }
    .nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: var(--ink);
    }
    .brand-mark {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: var(--ink);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .brand-title {
      font-size: 14px;
      font-weight: 600;
      letter-spacing: -0.01em;
    }
    .nav-right {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .pill-status {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px;
      border-radius: 9999px;
      background: var(--surface);
      border: 1px solid transparent;
      box-shadow: var(--ring);
      font-size: 12px;
      font-weight: 500;
      color: #059669;
    }
    .pill-dot {
      width: 6px;
      height: 6px;
      border-radius: 9999px;
      background: #10b981;
    }
    .btn-ghost {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border-radius: 9999px;
      background: var(--bg);
      color: var(--ink);
      border: 1px solid transparent;
      box-shadow: var(--ring);
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      transition: box-shadow 140ms var(--ease-out), transform 140ms var(--ease-out);
    }
    @media (hover: hover) and (pointer: fine) {
      .btn-ghost:hover { box-shadow: var(--ring-hover); }
    }
    .btn-ghost:active { transform: scale(0.97); }

    .popover-panel {
      width: 280px;
      background: var(--bg);
      border: 1px solid transparent;
      border-radius: 18px;
      padding: 12px;
      box-shadow:
        0px 0px 0px 1px oklch(0 0 0 / 0.06),
        0px 16px 36px oklch(0 0 0 / 0.12);
      display: flex;
      flex-direction: column;
      gap: 8px;
      overscroll-behavior: contain;
      transform-origin: var(--transform-origin, top right);
      transition: opacity 200ms var(--ease-out), transform 220ms var(--ease-out);
      z-index: 50;
    }
    .popover-panel[data-starting-style] {
      opacity: 0;
      transform: translateY(-4px) scale(0.95);
    }
    .popover-panel[data-ending-style] {
      opacity: 0;
      transform: translateY(-2px) scale(0.96);
      transition-duration: 140ms;
    }
    .popover-title { font-size: 13px; font-weight: 600; color: var(--ink); }
    .popover-desc { font-size: 12px; color: var(--ink-secondary); line-height: 1.5; }
    .popover-desc code { background: var(--surface); padding: 1px 5px; border-radius: 5px; font-size: 11px; }

    .split {
      display: grid;
      grid-template-columns: 1.05fr 0.95fr;
      gap: 36px;
      align-items: center;
    }
    @media (max-width: 780px) {
      .split { grid-template-columns: 1fr; gap: 28px; }
    }
    .hero-copy {
      display: flex;
      flex-direction: column;
      gap: 16px;
      align-items: flex-start;
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 9999px;
      background: var(--surface);
      border: 1px solid transparent;
      box-shadow: 0 0 0 1px oklch(0 0 0 / 0.05);
      font-size: 11px;
      font-weight: 500;
      color: var(--ink-secondary);
    }
    .hero-copy h1 {
      margin: 0;
      font-size: clamp(28px, 4vw, 40px);
      font-weight: 600;
      letter-spacing: -0.035em;
      line-height: 1.08;
      color: var(--ink);
    }
    .hero-copy p {
      margin: 0;
      font-size: 15px;
      line-height: 1.6;
      color: var(--ink-secondary);
      max-width: 440px;
    }
    .hero-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 4px;
    }
    ui-button { display: contents; }
    .btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding-block: 8px;
      padding-inline-start: 16px;
      padding-inline-end: 14px;
      border-radius: 9999px;
      background: var(--ink);
      color: #ffffff;
      border: 1px solid transparent;
      font-family: inherit;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      transition: transform 140ms var(--ease-out), opacity 140ms ease;
    }
    @media (hover: hover) and (pointer: fine) {
      .btn-primary:not(:disabled):hover { opacity: 0.9; }
    }
    .btn-primary:not(:disabled):active { transform: scale(0.97); }
    ui-button:not([data-pending]) [data-show="pending"],
    ui-button[data-pending] [data-show="idle"] { display: none; }

    .host-tag {
      font-size: 12px;
      color: var(--ink-muted);
      font-variant-numeric: tabular-nums;
    }

    .workbench {
      background: var(--surface);
      border: 1px solid transparent;
      box-shadow: var(--ring);
      border-radius: 22px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .tab-list {
      display: inline-flex;
      gap: 4px;
      padding: 3px;
      border-radius: 9999px;
      background: oklch(0 0 0 / 0.04);
      align-self: flex-start;
    }
    ui-tab { display: contents; }
    .tab-btn {
      padding: 5px 12px;
      border-radius: 9999px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--ink-muted);
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      transition: color 140ms ease, background-color 140ms ease, transform 140ms var(--ease-out);
    }
    .tab-btn:active { transform: scale(0.97); }
    ui-tab[data-selected] .tab-btn {
      background: var(--bg);
      color: var(--ink);
      box-shadow: var(--ring);
    }
    .workbench-panel {
      background: var(--bg);
      border: 1px solid transparent;
      box-shadow: var(--ring);
      border-radius: 12px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .workbench-panel[hidden] { display: none; }
    .flow-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }
    .flow-num {
      width: 20px;
      height: 20px;
      border-radius: 9999px;
      background: var(--surface);
      box-shadow: 0 0 0 1px oklch(0 0 0 / 0.08);
      color: var(--ink);
      font-size: 11px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .flow-title { font-size: 13px; font-weight: 600; color: var(--ink); }
    .flow-desc { font-size: 12px; color: var(--ink-muted); line-height: 1.45; margin-top: 2px; }
    .flow-desc code { background: var(--surface); color: var(--ink); padding: 1px 5px; border-radius: 5px; font-size: 11px; }

    .metrics {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }
    @media (max-width: 680px) {
      .metrics { grid-template-columns: 1fr; }
    }
    .metric-card {
      background: var(--surface);
      border: 1px solid transparent;
      box-shadow: var(--ring);
      border-radius: 16px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .metric-label { font-size: 12px; font-weight: 600; color: var(--ink); }
    .metric-copy { font-size: 12px; color: var(--ink-muted); line-height: 1.45; }

    @media (prefers-reduced-motion: reduce) {
      .popover-panel, .btn-ghost, .btn-primary, .tab-btn { transition: opacity 140ms ease; }
      .btn-ghost:active, .btn-primary:active, .tab-btn:active { transform: none; }
      .popover-panel[data-starting-style], .popover-panel[data-ending-style] { transform: none; }
    }
  </style>
</head>
<body>
  <div class="page">
    <nav class="nav" aria-label="Primary">
      <a class="brand" href="/">
        <span class="brand-mark" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" vector-effect="non-scaling-stroke" />
            <path d="M6 6h4v4H6z" vector-effect="non-scaling-stroke" />
          </svg>
        </span>
        <span class="brand-title">Portal</span>
      </a>
      <div class="nav-right">
        <span class="pill-status">
          <span class="pill-dot"></span>
          <span>Live Engine</span>
        </span>
        <ui-popover>
          <ui-popover-trigger>
            <button type="button" class="btn-ghost">Privacy</button>
          </ui-popover-trigger>
          <ui-popover-content class="popover-panel" side="bottom" align="end" hidden>
            <ui-popover-title class="popover-title">Isolated Workspaces</ui-popover-title>
            <ui-popover-description class="popover-desc">
              Each Figma Desktop installation generates a random <code>userId</code> stored locally. Previews are served at <code>/{userId}/preview/{sessionId}</code> and never listed publicly.
            </ui-popover-description>
          </ui-popover-content>
        </ui-popover>
      </div>
    </nav>

    <section class="split">
      <div class="hero-copy">
        <span class="eyebrow">Figma Plugin &rarr; Real Browser DOM</span>
        <h1>See your Figma frames as real HTML &amp; CSS.</h1>
        <p>
          Select any frame or section in Figma Desktop, launch Portal, and inspect real typography, flex layout, gradients, and SVGs at a private URL.
        </p>
        <div class="hero-actions">
          <ui-button id="copy-manifest-btn" pending-announcement="Copied manifest path">
            <button type="button" class="btn-primary">
              <span data-show="idle">Copy manifest path</span>
              <span data-show="pending">Copied</span>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="5" y="5" width="8.5" height="8.5" rx="2" vector-effect="non-scaling-stroke" />
                <path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2H3.5A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5" vector-effect="non-scaling-stroke" />
              </svg>
            </button>
          </ui-button>
          <span class="host-tag">${safeHost}</span>
        </div>
      </div>

      <div class="workbench">
        <ui-tabs default-value="setup">
          <ui-tab-list class="tab-list" aria-label="Portal guide">
            <ui-tab value="setup"><button type="button" class="tab-btn">Figma Setup</button></ui-tab>
            <ui-tab value="sync"><button type="button" class="tab-btn">Live Sync</button></ui-tab>
          </ui-tab-list>
          <ui-tab-panel value="setup" class="workbench-panel">
            <div class="flow-row">
              <span class="flow-num">1</span>
              <div>
                <div class="flow-title">Import in Figma Desktop</div>
                <div class="flow-desc">Open <strong>Plugins &rarr; Development &rarr; Import plugin from manifest...</strong> and pick <code>apps/plugin/manifest.json</code>.</div>
              </div>
            </div>
            <div class="flow-row">
              <span class="flow-num">2</span>
              <div>
                <div class="flow-title">Select a Frame or Section</div>
                <div class="flow-desc">Portal validates the selection and shows its dimensions in the compact plugin bar.</div>
              </div>
            </div>
            <div class="flow-row">
              <span class="flow-num">3</span>
              <div>
                <div class="flow-title">Open Private Preview</div>
                <div class="flow-desc">Click <strong>Preview</strong> to render real HTML/CSS at your private <code>/{userId}/preview/...</code> link.</div>
              </div>
            </div>
          </ui-tab-panel>
          <ui-tab-panel value="sync" class="workbench-panel" hidden>
            <div class="flow-row">
              <span class="flow-num">1</span>
              <div>
                <div class="flow-title">Keep Plugin Open</div>
                <div class="flow-desc">Edits inside your active root frame are debounced and pushed automatically while the plugin window stays open.</div>
              </div>
            </div>
            <div class="flow-row">
              <span class="flow-num">2</span>
              <div>
                <div class="flow-title">Inspect Viewport Sizes</div>
                <div class="flow-desc">Use the bottom-right <strong>Portal</strong> pill to toggle Full (100%), Actual Size, Fit, Desktop, Tablet, and Mobile.</div>
              </div>
            </div>
            <div class="flow-row">
              <span class="flow-num">3</span>
              <div>
                <div class="flow-title">Use Auto Layout</div>
                <div class="flow-desc">Horizontal and vertical flex frames map directly to CSS Flexbox for the cleanest responsive behavior.</div>
              </div>
            </div>
          </ui-tab-panel>
        </ui-tabs>
      </div>
    </section>

    <section class="metrics" aria-label="Capabilities">
      <div class="metric-card">
        <div class="metric-label">Hybrid HTML/CSS + SVG</div>
        <div class="metric-copy">Text, Flexbox auto layout, gradients, shadows, and crisp exported vector SVGs.</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Private Per-User URLs</div>
        <div class="metric-copy">Each user gets an isolated workspace ID so designs never leak to other visitors.</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Local &amp; Cloud Ready</div>
        <div class="metric-copy">Connects to your local engine when running, or falls back to the cloud preview server.</div>
      </div>
    </section>
  </div>

  <script>
    (function () {
      var copyBtn = document.getElementById("copy-manifest-btn");
      if (copyBtn) {
        copyBtn.addEventListener("action", function (e) {
          var task = (navigator.clipboard && navigator.clipboard.writeText
            ? navigator.clipboard.writeText("apps/plugin/manifest.json")
            : Promise.resolve()
          ).then(function () {
            return new Promise(function (resolve) { setTimeout(resolve, 1200); });
          });
          if (e.detail && typeof e.detail.waitUntil === "function") {
            e.detail.waitUntil(task);
          }
        });
      }
    })();
  </script>
</body>
</html>`;
}
