import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  ApiError,
  ApiResponse,
  createSessionSchema,
  sessionIdSchema,
  userIdSchema,
} from "@repo/shared";
import { escapeHtml } from "@repo/renderer";
import { envConfig } from "../../config/env.config.js";
import { sessionManager } from "../../services/session/sessionManager.service.js";

const submitRevisionBodySchema = z.object({
  revision: z.number().int().positive(),
  payload: z.unknown(),
});

const uploadAssetBodySchema = z.object({
  assetId: z
    .string()
    .min(1)
    .max(256)
    .regex(/^[a-zA-Z0-9_-]+$/),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]),
  dataBase64: z.string().min(1).max(14_000_000),
});

export function getIndex(req: Request, res: Response): void {
  const hostHeader = req.get("host");
  const displayHost =
    envConfig.PORTAL_PUBLIC_URL?.replace(/\/+$/, "") ??
    (hostHeader
      ? `${req.protocol}://${hostHeader}`
      : `http://${envConfig.PORTAL_HOST}:${envConfig.PORTAL_PORT}`);

  res
    .status(200)
    .setHeader("Content-Type", "text/html; charset=utf-8")
    .send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Portal — Figma Live Preview</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
      --shadow-border:
        0px 0px 0px 1px oklch(0 0 0 / 0.06),
        0px 1px 2px -1px oklch(0 0 0 / 0.06),
        0px 2px 4px 0px oklch(0 0 0 / 0.04);
    }
    body { margin: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fafafa; color: #111827; min-height: 100vh; padding: 48px 20px; -webkit-font-smoothing: antialiased; }
    .container { max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .brand { display: flex; flex-direction: column; gap: 2px; }
    h1 { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; }
    .sub { margin: 0; font-size: 13px; color: #6b7280; }
    .engine-pill { display: inline-flex; align-items: center; gap: 7px; background: #ffffff; border: 1px solid transparent; box-shadow: var(--shadow-border); border-radius: 9999px; padding: 6px 12px; font-size: 12px; font-weight: 500; color: #059669; }
    .dot { width: 7px; height: 7px; border-radius: 9999px; background: #10b981; }
    .card { background: #ffffff; border: 1px solid transparent; box-shadow: var(--shadow-border); border-radius: 26px; padding: 16px; }
    .card-body { padding: 4px 4px 14px; }
    .card-title { font-size: 15px; font-weight: 600; margin-bottom: 6px; }
    .card-desc { margin: 0; font-size: 13px; color: #6b7280; line-height: 1.55; }
    .card-desc code { background: #f3f4f6; color: #111827; padding: 1px 6px; border-radius: 6px; font-size: 11px; }
    .steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .step { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 10px; background: #f9fafb; border: 1px solid transparent; box-shadow: 0 0 0 1px oklch(0 0 0 / 0.04); font-size: 12px; color: #374151; opacity: 0; transform: translateY(6px); animation: stepIn 240ms var(--ease-out) forwards; }
    .step:nth-child(1) { animation-delay: 0ms; }
    .step:nth-child(2) { animation-delay: 45ms; }
    .step:nth-child(3) { animation-delay: 80ms; }
    @keyframes stepIn { to { opacity: 1; transform: translateY(0); } }
    @media (prefers-reduced-motion: reduce) {
      .step { opacity: 1; transform: none; animation: fadeIn 180ms ease; }
      @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    }
    .step-num { width: 20px; height: 20px; border-radius: 9999px; background: #111827; color: #ffffff; font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    @media (max-width: 560px) { .steps { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <main class="container">
    <header class="header">
      <div class="brand">
        <h1>Portal</h1>
        <p class="sub">${escapeHtml(displayHost)}</p>
      </div>
      <div class="engine-pill">
        <span class="dot"></span>
        <span>Engine Running</span>
      </div>
    </header>
    <div class="card">
      <div class="card-body">
        <div class="card-title">Private Figma-to-Browser Live Previews</div>
        <p class="card-desc">
          You will receive a private workspace URL (<code>/${"{userId}"}/preview/...</code>).
          In <strong>Figma Desktop</strong>, open <strong>Plugins &rarr; Development &rarr; Import plugin from manifest...</strong> and select <code>apps/plugin/manifest.json</code> (or search <strong>Portal</strong> in Figma Plugins).
        </p>
      </div>
      <div class="steps">
        <div class="step"><span class="step-num">1</span><span>Select a Frame in Figma</span></div>
        <div class="step"><span class="step-num">2</span><span>Click <strong>Preview</strong> in Portal</span></div>
        <div class="step"><span class="step-num">3</span><span>Open your private URL</span></div>
      </div>
    </div>
  </main>
</body>
</html>`);
}

export async function getUserIndex(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userParsed = userIdSchema.safeParse(req.params.userId);
  if (!userParsed.success) {
    next(new ApiError(404, "Workspace not found"));
    return;
  }

  const userId = userParsed.data;
  try {
    const rawSessions = await sessionManager.listSessions(userId);
    const sessions = rawSessions
      .slice()
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const hostHeader = req.get("host");
    const displayHost =
      envConfig.PORTAL_PUBLIC_URL?.replace(/\/+$/, "") ??
      (hostHeader
        ? `${req.protocol}://${hostHeader}`
        : `http://${envConfig.PORTAL_HOST}:${envConfig.PORTAL_PORT}`);

    const listHtml =
      sessions.length === 0
        ? `<div class="empty">
            <div class="empty-title">No active preview sessions</div>
            <p class="empty-desc">Open the <strong>Portal</strong> plugin in Figma Desktop, select any Frame or Section, and click <strong>Preview</strong>.</p>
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
                      <span>&middot;</span>
                      <span>${escapeHtml(s.sessionId)}</span>
                    </div>
                  </div>
                  <div class="card-actions">
                    <ui-button pending-announcement="Removing">
                      <button type="button" class="remove-pill" data-remove-session="${escapeHtml(s.sessionId)}">
                        <span data-show="idle">Remove</span>
                        <span data-show="pending">Removing...</span>
                      </button>
                    </ui-button>
                    <a class="open-pill" href="/${encodeURIComponent(userId)}/preview/${encodeURIComponent(s.sessionId)}">
                      <span>Open</span>
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" vector-effect="non-scaling-stroke" />
                      </svg>
                    </a>
                  </div>
                </div>`,
            )
            .join("")}</div>`;

    res
      .status(200)
      .setHeader("Content-Type", "text/html; charset=utf-8")
      .send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Portal — Workspace ${escapeHtml(userId)}</title>
  <script type="module" src="https://ui-sdk.dev/web.js"></script>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      --ease-out: cubic-bezier(0.23, 1, 0.3, 1);
      --shadow-border:
        0px 0px 0px 1px oklch(0 0 0 / 0.06),
        0px 1px 2px -1px oklch(0 0 0 / 0.06),
        0px 2px 4px 0px oklch(0 0 0 / 0.04);
      --shadow-border-hover:
        0px 0px 0px 1px oklch(0 0 0 / 0.08),
        0px 2px 4px -1px oklch(0 0 0 / 0.08),
        0px 4px 8px 0px oklch(0 0 0 / 0.06);
    }
    body { margin: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fafafa; color: #111827; min-height: 100vh; padding: 48px 20px; -webkit-font-smoothing: antialiased; }
    .container { max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .brand { display: flex; flex-direction: column; gap: 2px; }
    h1 { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; }
    .sub { margin: 0; font-size: 13px; color: #6b7280; font-variant-numeric: tabular-nums; }
    .engine-pill { display: inline-flex; align-items: center; gap: 7px; background: #ffffff; border: 1px solid transparent; box-shadow: var(--shadow-border); border-radius: 9999px; padding: 6px 12px; font-size: 12px; font-weight: 500; color: #059669; }
    .dot { width: 7px; height: 7px; border-radius: 9999px; background: #10b981; }
    .section-title { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; margin: 0; }
    .session-list { display: flex; flex-direction: column; gap: 8px; }
    .session-card { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; background: #ffffff; border: 1px solid transparent; box-shadow: var(--shadow-border); border-radius: 18px; color: inherit; transition: transform 160ms var(--ease-out), box-shadow 160ms ease; }
    @media (hover: hover) and (pointer: fine) {
      .session-card:hover { transform: translateY(-1px); box-shadow: var(--shadow-border-hover); }
    }
    .session-info { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
    .session-name { font-size: 14px; font-weight: 600; color: #111827; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .session-meta { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #6b7280; font-variant-numeric: tabular-nums; }
    .badge { padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 500; background: #f3f4f6; color: #4b5563; }
    .badge[data-state="live"] { background: #ecfdf5; color: #059669; }
    .badge[data-state="stopped"], .badge[data-state="stale"] { background: #fffbeb; color: #d97706; }
    .badge[data-state="error"] { background: #fef2f2; color: #dc2626; }
    .open-pill { flex-shrink: 0; display: inline-flex; align-items: center; gap: 5px; padding-block: 6px; padding-inline-start: 14px; padding-inline-end: 12px; border-radius: 9999px; border: 1px solid transparent; background: #111827; color: #ffffff; font-size: 12px; font-weight: 500; text-decoration: none; -webkit-tap-highlight-color: transparent; transition: opacity 140ms ease, transform 140ms var(--ease-out); }
    @media (hover: hover) and (pointer: fine) {
      .open-pill:hover { opacity: 0.9; }
    }
    .open-pill:active { transform: scale(0.97); }
    .card-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .remove-pill { padding: 6px 12px; border-radius: 9999px; background: #ffffff; color: #dc2626; border: 1px solid transparent; box-shadow: 0 0 0 1px oklch(0.55 0.22 25 / 0.22); font-size: 12px; font-weight: 500; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background-color 140ms ease, box-shadow 140ms ease, transform 140ms var(--ease-out); }
    @media (hover: hover) and (pointer: fine) {
      .remove-pill:hover { background: #fef2f2; box-shadow: 0 0 0 1px oklch(0.55 0.22 25 / 0.4); }
    }
    .remove-pill:not(:disabled):active { transform: scale(0.97); }
    .remove-pill:disabled, ui-button[data-pending] .remove-pill { opacity: 0.55; cursor: not-allowed; }
    ui-button:not([data-pending]) [data-show="pending"],
    ui-button[data-pending] [data-show="idle"] { display: none; }
    .dialog-backdrop { position: fixed; inset: 0; background: rgba(17, 24, 39, 0.4); backdrop-filter: blur(2px); z-index: 9998; transition: opacity 160ms var(--ease-out); }
    .dialog-backdrop[data-starting-style] { opacity: 0; }
    .dialog-backdrop[data-ending-style] { opacity: 0; transition-duration: 120ms; }
    .dialog-content { position: fixed; top: 50%; left: 50%; transform-origin: center; transform: translate(-50%, -50%) scale(1); width: min(380px, calc(100vw - 32px)); max-height: calc(100vh - 32px); overflow-y: auto; overscroll-behavior: contain; background: #ffffff; border: 1px solid transparent; border-radius: 22px; padding: 18px; box-shadow: 0 0 0 1px oklch(0 0 0 / 0.06), 0 20px 48px oklch(0 0 0 / 0.18); z-index: 9999; display: flex; flex-direction: column; gap: 10px; transition: opacity 200ms var(--ease-out), transform 220ms var(--ease-out); }
    .dialog-content[data-starting-style] { opacity: 0; transform: translate(-50%, -48%) scale(0.95); }
    .dialog-content[data-ending-style] { opacity: 0; transform: translate(-50%, -49%) scale(0.96); transition-duration: 140ms; }
    .dialog-title { font-size: 15px; font-weight: 600; color: #111827; margin: 0; }
    .dialog-desc { font-size: 13px; color: #6b7280; margin: 0; line-height: 1.5; }
    .dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
    .dialog-cancel { padding: 6px 14px; border-radius: 9999px; background: #f3f4f6; color: #111827; border: 1px solid transparent; font-size: 12px; font-weight: 500; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform 140ms var(--ease-out), background-color 140ms ease; }
    .dialog-confirm { padding: 6px 14px; border-radius: 9999px; background: #dc2626; color: #ffffff; border: 1px solid transparent; font-size: 12px; font-weight: 500; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform 140ms var(--ease-out), opacity 140ms ease; }
    .dialog-cancel:active, .dialog-confirm:active { transform: scale(0.97); }
    .section-bar { display: flex; align-items: center; justify-content: space-between; margin: 0 0 8px 2px; }
    .clear-btn { background: transparent; border: 1px solid transparent; color: #6b7280; font-size: 12px; font-weight: 500; cursor: pointer; padding: 3px 8px; border-radius: 9999px; -webkit-tap-highlight-color: transparent; transition: color 140ms ease, background-color 140ms ease, transform 140ms var(--ease-out); }
    @media (hover: hover) and (pointer: fine) {
      .clear-btn:hover { color: #dc2626; background: #fef2f2; }
    }
    .clear-btn:active { transform: scale(0.97); }
    @media (prefers-reduced-motion: reduce) {
      .session-card, .open-pill, .remove-pill, .dialog-backdrop, .dialog-content, .dialog-cancel, .dialog-confirm, .clear-btn { transition: opacity 150ms ease; }
      .session-card:hover, .open-pill:active, .remove-pill:active, .dialog-cancel:active, .dialog-confirm:active, .clear-btn:active { transform: none; }
      .dialog-content[data-starting-style], .dialog-content[data-ending-style] { transform: translate(-50%, -50%); }
    }
    .empty { background: #ffffff; border: 1px solid transparent; box-shadow: var(--shadow-border); border-radius: 20px; padding: 24px; }
    .empty-title { font-size: 15px; font-weight: 600; margin-bottom: 6px; }
    .empty-desc { margin: 0; font-size: 13px; color: #6b7280; line-height: 1.5; }
  </style>
</head>
<body>
  <main class="container">
    <header class="header">
      <div class="brand">
        <h1>Portal</h1>
        <p class="sub">${escapeHtml(displayHost)}/${escapeHtml(userId)}</p>
      </div>
      <div class="engine-pill">
        <span class="dot"></span>
        <span>Workspace Active</span>
      </div>
    </header>
    <section>
      <div class="section-bar">
        <div class="section-title" id="sessions-heading">Your Sessions (${sessions.length})</div>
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
      <div id="sessions-container">
        ${listHtml}
      </div>
    </section>
  </main>
  <script>
    (function () {
      function updateCount() {
        var cards = document.querySelectorAll(".session-card");
        var heading = document.getElementById("sessions-heading");
        if (heading) heading.textContent = "Your Sessions (" + cards.length + ")";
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
</html>`);
  } catch (err) {
    next(err);
  }
}

export function getHealth(_req: Request, res: Response): void {
  res.status(200).json(
    new ApiResponse(200, {
      status: "ok",
      host: envConfig.PORTAL_HOST,
      port: envConfig.PORTAL_PORT,
      store:
        envConfig.REDIS_URL ||
        (envConfig.UPSTASH_REDIS_REST_URL && envConfig.UPSTASH_REDIS_REST_TOKEN)
          ? "redis"
          : "local",
    }),
  );
}

export async function createSession(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const parsed = createSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    next(
      new ApiError(400, "Invalid create session payload", [
        parsed.error.flatten(),
      ]),
    );
    return;
  }

  try {
    const session = await sessionManager.createSession(parsed.data);
    const hostHeader = req.get("host");
    const baseUrl =
      envConfig.PORTAL_PUBLIC_URL?.replace(/\/+$/, "") ??
      (hostHeader
        ? `${req.protocol}://${hostHeader}`
        : `http://${envConfig.PORTAL_HOST}:${envConfig.PORTAL_PORT}`);
    const wsBaseUrl = baseUrl
      .replace(/^http:/i, "ws:")
      .replace(/^https:/i, "wss:");

    res.status(201).json(
      new ApiResponse(
        201,
        {
          userId: session.userId,
          sessionId: session.sessionId,
          previewUrl: `${baseUrl}/${session.userId}/preview/${session.sessionId}`,
          dashboardUrl: `${baseUrl}/${session.userId}`,
          wsUrl: `${wsBaseUrl}/ws?sessionId=${session.sessionId}`,
          capabilityToken: session.capabilityToken,
          revision: session.revision,
          status: session.status,
        },
        "Session created",
      ),
    );
  } catch (err) {
    next(err);
  }
}

export async function getSessionStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const idParsed = sessionIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    next(new ApiError(400, "Invalid session ID"));
    return;
  }

  try {
    const session = await sessionManager.getSession(idParsed.data);
    res.status(200).json(
      new ApiResponse(200, {
        sessionId: session.sessionId,
        rootId: session.rootId,
        rootName: session.rootName,
        revision: session.revision,
        status: session.status,
        diagnostics: session.diagnostics,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      }),
    );
  } catch (err) {
    next(err);
  }
}

export async function submitRevision(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const idParsed = sessionIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    next(new ApiError(400, "Invalid session ID"));
    return;
  }

  const bodyParsed = submitRevisionBodySchema.safeParse(req.body);
  if (!bodyParsed.success) {
    next(
      new ApiError(400, "Invalid revision payload", [
        bodyParsed.error.flatten(),
      ]),
    );
    return;
  }

  try {
    const updated = await sessionManager.applySnapshotOrUpdate(
      idParsed.data,
      bodyParsed.data.revision,
      bodyParsed.data.payload,
    );
    res.status(200).json(
      new ApiResponse(
        200,
        {
          sessionId: updated.sessionId,
          revision: updated.revision,
          status: updated.status,
          diagnostics: updated.diagnostics,
        },
        "Revision accepted",
      ),
    );
  } catch (err) {
    next(err);
  }
}

export async function stopSession(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const idParsed = sessionIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    next(new ApiError(400, "Invalid session ID"));
    return;
  }

  try {
    const stopped = await sessionManager.stopSession(idParsed.data);
    res.status(200).json(
      new ApiResponse(
        200,
        {
          sessionId: stopped.sessionId,
          revision: stopped.revision,
          status: stopped.status,
        },
        "Session stopped",
      ),
    );
  } catch (err) {
    next(err);
  }
}

export async function deleteSession(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const idParsed = sessionIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    next(new ApiError(400, "Invalid session ID"));
    return;
  }

  try {
    await sessionManager.deleteSession(idParsed.data);
    res.status(200).json(
      new ApiResponse(
        200,
        { sessionId: idParsed.data },
        "Session removed",
      ),
    );
  } catch (err) {
    next(err);
  }
}

export async function servePreview(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const userParsed = userIdSchema.safeParse(req.params.userId);
  const idParsed = sessionIdSchema.safeParse(req.params.id);
  if (!userParsed.success || !idParsed.success) {
    next(new ApiError(400, "Invalid preview URL"));
    return;
  }

  try {
    const html = await sessionManager.getPreviewHtml(
      idParsed.data,
      userParsed.data,
    );
    res
      .status(200)
      .setHeader("Content-Type", "text/html; charset=utf-8")
      .setHeader(
        "Content-Security-Policy",
        "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://ui-sdk.dev; font-src 'self' https://fonts.gstatic.com data:; script-src 'self' 'unsafe-inline' https://ui-sdk.dev; connect-src 'self' ws: wss:;",
      )
      .send(html);
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 404) {
      res
        .status(404)
        .setHeader("Content-Type", "text/html; charset=utf-8")
        .send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Session Not Found — Portal</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #fafafa; color: #111827; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .card { max-width: 420px; background: #ffffff; border: 1px solid rgba(17,24,39,0.08); border-radius: 16px; padding: 24px; box-shadow: 0 8px 24px rgba(17,24,39,0.06); text-align: center; }
    h1 { margin: 0 0 8px; font-size: 18px; }
    p { margin: 0 0 18px; font-size: 13px; color: #6b7280; line-height: 1.5; }
    a { display: inline-block; padding: 8px 16px; border-radius: 9999px; background: #111827; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 500; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Preview session not found</h1>
    <p>This session (${escapeHtml(idParsed.data)}) has expired or the preview server restarted. Click <strong>Preview</strong> in the Portal Figma plugin to start a fresh session.</p>
    <a href="/">View Active Sessions</a>
  </div>
</body>
</html>`);
      return;
    }
    next(err);
  }
}

export async function uploadAsset(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const idParsed = sessionIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    next(new ApiError(400, "Invalid session ID"));
    return;
  }

  const bodyParsed = uploadAssetBodySchema.safeParse(req.body);
  if (!bodyParsed.success) {
    next(
      new ApiError(400, "Invalid asset payload", [bodyParsed.error.flatten()]),
    );
    return;
  }

  try {
    const buffer = Buffer.from(bodyParsed.data.dataBase64, "base64");
    const fileName = await sessionManager.saveAsset(
      idParsed.data,
      bodyParsed.data.assetId,
      bodyParsed.data.mimeType,
      buffer,
    );
    res.status(201).json(
      new ApiResponse(
        201,
        {
          assetId: bodyParsed.data.assetId,
          fileName,
          url: `/assets/${idParsed.data}/${bodyParsed.data.assetId}`,
        },
        "Asset uploaded",
      ),
    );
  } catch (err) {
    next(err);
  }
}

export async function serveAsset(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sessionId = String(req.params.sessionId ?? "");
    const assetId = String(req.params.assetId ?? "");
    const asset = await sessionManager.getAsset(sessionId, assetId);
    res.status(200).type(asset.contentType).send(asset.buffer);
  } catch (err) {
    next(err);
  }
}
