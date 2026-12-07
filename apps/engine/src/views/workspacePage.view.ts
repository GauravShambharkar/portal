import { escapeHtml } from "@repo/renderer";
import type { SessionRecord } from "../repositories/session/sessionStore.repository.js";

export function renderWorkspacePage(
  userId: string,
  displayHost: string,
  sessions: SessionRecord[],
): string {
  const safeUserId = escapeHtml(userId);
  const safeHost = escapeHtml(displayHost);

  const listHtml =
    sessions.length === 0
      ? `<div class="empty">
          <div class="empty-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" vector-effect="non-scaling-stroke" />
              <path d="M5.5 8h5M8 5.5v5" vector-effect="non-scaling-stroke" />
            </svg>
          </div>
          <div class="empty-title">No preview sessions yet</div>
          <p class="empty-desc">Open the <strong>Portal</strong> plugin in Figma Desktop, select a Frame or Section, and click <strong>Preview</strong>.</p>
          <a class="btn-ghost" href="/">Setup Guide</a>
        </div>`
      : `<div class="session-list" id="session-list">${sessions
          .map(
            (s) =>
              `<div class="session-card" data-session-id="${escapeHtml(s.sessionId)}">
                <div class="session-info">
                  <div class="session-name">${escapeHtml(s.rootName)}</div>
                  <div class="session-meta">
                    <span class="badge" data-state="${escapeHtml(s.status)}">${escapeHtml(s.status)}</span>
                    <span>rev ${s.revision}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>${escapeHtml(s.sessionId)}</span>
                  </div>
                </div>
                <div class="card-actions">
                  <ui-button pending-announcement="Removing">
                    <button type="button" class="btn-danger" data-remove-session="${escapeHtml(s.sessionId)}">
                      <span data-show="idle">Remove</span>
                      <span data-show="pending">Removing...</span>
                    </button>
                  </ui-button>
                  <a class="btn-open" href="/${encodeURIComponent(userId)}/preview/${encodeURIComponent(s.sessionId)}">
                    <span>Open</span>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" vector-effect="non-scaling-stroke" />
                    </svg>
                  </a>
                </div>
              </div>`,
          )
          .join("")}</div>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Portal — Workspace ${safeUserId}</title>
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
      max-width: 760px;
      margin: 0 auto;
      padding: 28px 24px 64px;
      display: flex;
      flex-direction: column;
      gap: 32px;
    }
    .nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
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
    .brand-title { font-size: 14px; font-weight: 600; letter-spacing: -0.01em; }
    .nav-right { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .user-chip {
      padding: 5px 11px;
      border-radius: 9999px;
      background: var(--surface);
      border: 1px solid transparent;
      box-shadow: var(--ring);
      font-size: 12px;
      font-weight: 500;
      color: var(--ink-secondary);
      font-variant-numeric: tabular-nums;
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
    .pill-dot { width: 6px; height: 6px; border-radius: 9999px; background: #10b981; }

    .workspace-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .workspace-head h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
      letter-spacing: -0.03em;
      line-height: 1.15;
    }
    .workspace-sub {
      margin: 4px 0 0;
      font-size: 13px;
      color: var(--ink-muted);
      font-variant-numeric: tabular-nums;
    }
    .head-actions {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .count-pill {
      padding: 5px 11px;
      border-radius: 9999px;
      background: var(--surface);
      border: 1px solid transparent;
      box-shadow: var(--ring);
      font-size: 12px;
      font-weight: 500;
      color: var(--ink-secondary);
      font-variant-numeric: tabular-nums;
    }
    .clear-btn {
      padding: 5px 12px;
      border-radius: 9999px;
      background: var(--bg);
      color: #dc2626;
      border: 1px solid transparent;
      box-shadow: 0 0 0 1px oklch(0.55 0.22 25 / 0.22);
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      transition: background-color 140ms ease, box-shadow 140ms ease, transform 140ms var(--ease-out);
    }
    @media (hover: hover) and (pointer: fine) {
      .clear-btn:hover {
        background: #fef2f2;
        box-shadow: 0 0 0 1px oklch(0.55 0.22 25 / 0.38);
      }
    }
    .clear-btn:active { transform: scale(0.97); }

    .surface {
      background: var(--surface);
      border: 1px solid transparent;
      box-shadow: var(--ring);
      border-radius: 22px;
      padding: 10px;
    }
    .session-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .session-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 12px 14px;
      background: var(--bg);
      border: 1px solid transparent;
      box-shadow: var(--ring);
      border-radius: 12px;
      transition: transform 160ms var(--ease-out), box-shadow 160ms ease;
    }
    @media (hover: hover) and (pointer: fine) {
      .session-card:hover {
        transform: translateY(-1px);
        box-shadow: var(--ring-hover);
      }
    }
    .session-info {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .session-name {
      font-size: 14px;
      font-weight: 600;
      color: var(--ink);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .session-meta {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--ink-muted);
      font-variant-numeric: tabular-nums;
      flex-wrap: wrap;
    }
    .badge {
      padding: 2px 8px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 500;
      background: #f3f4f6;
      color: #4b5563;
    }
    .badge[data-state="live"] { background: #ecfdf5; color: #059669; }
    .badge[data-state="stopped"],
    .badge[data-state="stale"] { background: #fffbeb; color: #d97706; }
    .badge[data-state="error"] { background: #fef2f2; color: #dc2626; }

    .card-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    ui-button { display: contents; }
    .btn-danger {
      padding: 6px 12px;
      border-radius: 9999px;
      background: var(--bg);
      color: #dc2626;
      border: 1px solid transparent;
      box-shadow: 0 0 0 1px oklch(0.55 0.22 25 / 0.2);
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      transition: background-color 140ms ease, box-shadow 140ms ease, transform 140ms var(--ease-out);
    }
    @media (hover: hover) and (pointer: fine) {
      .btn-danger:not(:disabled):hover {
        background: #fef2f2;
        box-shadow: 0 0 0 1px oklch(0.55 0.22 25 / 0.36);
      }
    }
    .btn-danger:not(:disabled):active { transform: scale(0.97); }
    .btn-danger:disabled,
    ui-button[data-pending] .btn-danger {
      opacity: 0.5;
      cursor: not-allowed;
    }
    ui-button:not([data-pending]) [data-show="pending"],
    ui-button[data-pending] [data-show="idle"] { display: none; }

    .btn-open {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding-block: 6px;
      padding-inline-start: 14px;
      padding-inline-end: 12px;
      border-radius: 9999px;
      background: var(--ink);
      color: #ffffff;
      border: 1px solid transparent;
      font-size: 12px;
      font-weight: 500;
      text-decoration: none;
      -webkit-tap-highlight-color: transparent;
      transition: opacity 140ms ease, transform 140ms var(--ease-out);
    }
    @media (hover: hover) and (pointer: fine) {
      .btn-open:hover { opacity: 0.9; }
    }
    .btn-open:active { transform: scale(0.97); }

    .btn-ghost {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border-radius: 9999px;
      background: var(--bg);
      color: var(--ink);
      border: 1px solid transparent;
      box-shadow: var(--ring);
      font-size: 12px;
      font-weight: 500;
      text-decoration: none;
      -webkit-tap-highlight-color: transparent;
      transition: box-shadow 140ms var(--ease-out), transform 140ms var(--ease-out);
    }
    @media (hover: hover) and (pointer: fine) {
      .btn-ghost:hover { box-shadow: var(--ring-hover); }
    }
    .btn-ghost:active { transform: scale(0.97); }

    .empty {
      background: var(--bg);
      border: 1px solid transparent;
      box-shadow: var(--ring);
      border-radius: 12px;
      padding: 32px 20px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .empty-icon {
      width: 40px;
      height: 40px;
      border-radius: 9999px;
      background: var(--surface);
      color: var(--ink-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .empty-title { font-size: 15px; font-weight: 600; color: var(--ink); }
    .empty-desc { margin: 0 0 6px; font-size: 13px; color: var(--ink-muted); max-width: 360px; line-height: 1.5; }

    .dialog-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(17, 24, 39, 0.4);
      backdrop-filter: blur(2px);
      z-index: 9998;
      transition: opacity 160ms var(--ease-out);
    }
    .dialog-backdrop[data-starting-style] { opacity: 0; }
    .dialog-backdrop[data-ending-style] { opacity: 0; transition-duration: 120ms; }
    .dialog-content {
      position: fixed;
      top: 50%;
      left: 50%;
      transform-origin: center;
      transform: translate(-50%, -50%) scale(1);
      width: min(380px, calc(100vw - 32px));
      max-height: calc(100vh - 32px);
      overflow-y: auto;
      overscroll-behavior: contain;
      background: var(--bg);
      border: 1px solid transparent;
      border-radius: 22px;
      padding: 18px;
      box-shadow: 0 0 0 1px oklch(0 0 0 / 0.06), 0 20px 48px oklch(0 0 0 / 0.18);
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      transition: opacity 200ms var(--ease-out), transform 220ms var(--ease-out);
    }
    .dialog-content[data-starting-style] { opacity: 0; transform: translate(-50%, -48%) scale(0.95); }
    .dialog-content[data-ending-style] { opacity: 0; transform: translate(-50%, -49%) scale(0.96); transition-duration: 140ms; }
    .dialog-title { font-size: 15px; font-weight: 600; color: var(--ink); margin: 0; }
    .dialog-desc { font-size: 13px; color: var(--ink-muted); margin: 0; line-height: 1.5; }
    .dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
    .dialog-cancel, .dialog-confirm {
      padding: 6px 14px;
      border-radius: 9999px;
      border: 1px solid transparent;
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      transition: transform 140ms var(--ease-out), opacity 140ms ease;
    }
    .dialog-cancel { background: var(--surface); color: var(--ink); }
    .dialog-confirm { background: #dc2626; color: #ffffff; }
    .dialog-cancel:active, .dialog-confirm:active { transform: scale(0.97); }

    @media (prefers-reduced-motion: reduce) {
      .session-card, .btn-danger, .btn-open, .btn-ghost, .clear-btn, .dialog-backdrop, .dialog-content, .dialog-cancel, .dialog-confirm { transition: opacity 140ms ease; }
      .session-card:hover, .btn-danger:active, .btn-open:active, .btn-ghost:active, .clear-btn:active, .dialog-cancel:active, .dialog-confirm:active { transform: none; }
      .dialog-content[data-starting-style], .dialog-content[data-ending-style] { transform: translate(-50%, -50%); }
    }
  </style>
</head>
<body>
  <div class="page">
    <nav class="nav" aria-label="Workspace">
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
        <span class="user-chip">${safeUserId}</span>
        <span class="pill-status">
          <span class="pill-dot"></span>
          <span>Workspace Active</span>
        </span>
      </div>
    </nav>

    <header class="workspace-head">
      <div>
        <h1>Your Preview Sessions</h1>
        <p class="workspace-sub">${safeHost}/${safeUserId}</p>
      </div>
      <div class="head-actions">
        <span id="sessions-count" class="count-pill">${sessions.length} session${sessions.length === 1 ? "" : "s"}</span>
        ${
          sessions.length > 0
            ? `<ui-alert-dialog id="clear-all-dialog">
                <ui-alert-dialog-trigger>
                  <button type="button" id="clear-all-btn" class="clear-btn">Clear All</button>
                </ui-alert-dialog-trigger>
                <ui-alert-dialog-backdrop class="dialog-backdrop" hidden></ui-alert-dialog-backdrop>
                <ui-alert-dialog-content class="dialog-content" hidden>
                  <ui-alert-dialog-title class="dialog-title">Clear all sessions?</ui-alert-dialog-title>
                  <ui-alert-dialog-description class="dialog-desc">This permanently removes all preview sessions from your workspace.</ui-alert-dialog-description>
                  <div class="dialog-actions">
                    <ui-alert-dialog-close><button type="button" class="dialog-cancel">Cancel</button></ui-alert-dialog-close>
                    <ui-alert-dialog-close value="confirm"><button type="button" class="dialog-confirm">Clear All</button></ui-alert-dialog-close>
                  </div>
                </ui-alert-dialog-content>
              </ui-alert-dialog>`
            : ""
        }
      </div>
    </header>

    <section class="surface" aria-label="Sessions">
      <div id="sessions-container">
        ${listHtml}
      </div>
    </section>
  </div>

  <script>
    (function () {
      function updateCount() {
        var cards = document.querySelectorAll(".session-card");
        var countEl = document.getElementById("sessions-count");
        if (countEl) {
          countEl.textContent = cards.length + " session" + (cards.length === 1 ? "" : "s");
        }
        if (cards.length === 0) location.reload();
      }
      document.querySelectorAll("ui-button").forEach(function (uiBtn) {
        uiBtn.addEventListener("action", function (e) {
          var inner = uiBtn.querySelector("[data-remove-session]");
          if (!inner) return;
          var id = inner.getAttribute("data-remove-session");
          if (!id) return;
          var task = fetch("/api/sessions/" + encodeURIComponent(id), { method: "DELETE" })
            .then(function (res) {
              if (!res.ok) throw new Error("Failed");
              var card = uiBtn.closest(".session-card");
              if (card) card.remove();
              updateCount();
            });
          if (e.detail && typeof e.detail.waitUntil === "function") {
            e.detail.waitUntil(task);
          }
        });
      });
      var clearDialog = document.getElementById("clear-all-dialog");
      if (clearDialog) {
        clearDialog.addEventListener("close", function (e) {
          if (!e.detail || e.detail.value !== "confirm") return;
          var cards = Array.prototype.slice.call(document.querySelectorAll(".session-card"));
          if (cards.length === 0) return;
          Promise.all(cards.map(function (c) {
            return fetch("/api/sessions/" + encodeURIComponent(c.getAttribute("data-session-id")), { method: "DELETE" });
          })).then(function () { location.reload(); });
        });
      }
    })();
  </script>
</body>
</html>`;
}
