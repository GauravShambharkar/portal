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
    body { margin: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fafafa; color: #111827; min-height: 100vh; padding: 48px 20px; }
    .container { max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .brand { display: flex; flex-direction: column; gap: 2px; }
    h1 { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; }
    .sub { margin: 0; font-size: 13px; color: #6b7280; }
    .engine-pill { display: inline-flex; align-items: center; gap: 7px; background: #ffffff; border: 1px solid rgba(17, 24, 39, 0.08); border-radius: 9999px; padding: 6px 12px; font-size: 12px; font-weight: 500; color: #059669; box-shadow: 0 1px 2px rgba(17, 24, 39, 0.04); }
    .dot { width: 7px; height: 7px; border-radius: 9999px; background: #10b981; }
    .card { background: #ffffff; border: 1px solid rgba(17, 24, 39, 0.08); border-radius: 16px; padding: 24px; box-shadow: 0 2px 8px rgba(17, 24, 39, 0.03); }
    .card-title { font-size: 15px; font-weight: 600; margin-bottom: 6px; }
    .card-desc { margin: 0 0 16px; font-size: 13px; color: #6b7280; line-height: 1.55; }
    .card-desc code { background: #f3f4f6; color: #111827; padding: 1px 5px; border-radius: 5px; font-size: 11px; }
    .steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .step { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 10px; background: #f9fafb; font-size: 12px; color: #374151; }
    .step-num { width: 20px; height: 20px; border-radius: 9999px; background: #111827; color: #ffffff; font-size: 11px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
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
      <div class="card-title">Private Figma-to-Browser Live Previews</div>
      <p class="card-desc">
        Each Figma user receives a private workspace URL (<code>/${"{userId}"}/preview/...</code>) so your designs are isolated from other visitors.
        In <strong>Figma Desktop</strong>, open <strong>Plugins &rarr; Development &rarr; Import plugin from manifest...</strong> and select <code>apps/plugin/manifest.json</code> (or search <strong>Portal</strong> in Figma Plugins).
      </p>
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
                    <button type="button" class="remove-pill" data-remove-session="${escapeHtml(s.sessionId)}">Remove</button>
                    <a class="open-pill" href="/${encodeURIComponent(userId)}/preview/${encodeURIComponent(s.sessionId)}">Open &rarr;</a>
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
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fafafa; color: #111827; min-height: 100vh; padding: 48px 20px; }
    .container { max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .brand { display: flex; flex-direction: column; gap: 2px; }
    h1 { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; }
    .sub { margin: 0; font-size: 13px; color: #6b7280; font-variant-numeric: tabular-nums; }
    .engine-pill { display: inline-flex; align-items: center; gap: 7px; background: #ffffff; border: 1px solid rgba(17, 24, 39, 0.08); border-radius: 9999px; padding: 6px 12px; font-size: 12px; font-weight: 500; color: #059669; box-shadow: 0 1px 2px rgba(17, 24, 39, 0.04); }
    .dot { width: 7px; height: 7px; border-radius: 9999px; background: #10b981; }
    .section-title { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; margin: 0; }
    .session-list { display: flex; flex-direction: column; gap: 8px; }
    .session-card { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; background: #ffffff; border: 1px solid rgba(17, 24, 39, 0.08); border-radius: 14px; color: inherit; box-shadow: 0 1px 3px rgba(17, 24, 39, 0.03); transition: transform 150ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 150ms ease, border-color 150ms ease; }
    .session-card:hover { transform: translateY(-1px); border-color: rgba(17, 24, 39, 0.16); box-shadow: 0 6px 18px rgba(17, 24, 39, 0.06); }
    .session-info { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
    .session-name { font-size: 14px; font-weight: 600; color: #111827; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .session-meta { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #6b7280; }
    .badge { padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 500; background: #f3f4f6; color: #4b5563; }
    .badge[data-state="live"] { background: #ecfdf5; color: #059669; }
    .badge[data-state="stopped"], .badge[data-state="stale"] { background: #fffbeb; color: #d97706; }
    .badge[data-state="error"] { background: #fef2f2; color: #dc2626; }
    .open-pill { flex-shrink: 0; padding: 6px 12px; border-radius: 9999px; background: #111827; color: #ffffff; font-size: 12px; font-weight: 500; text-decoration: none; }
    .card-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .remove-pill { padding: 6px 12px; border-radius: 9999px; background: #ffffff; color: #dc2626; border: 1px solid rgba(220, 38, 38, 0.22); font-size: 12px; font-weight: 500; cursor: pointer; transition: background-color 140ms ease, border-color 140ms ease; }
    .remove-pill:hover { background: #fef2f2; border-color: rgba(220, 38, 38, 0.4); }
    .remove-pill:disabled { opacity: 0.5; cursor: not-allowed; }
    .section-bar { display: flex; align-items: center; justify-content: space-between; margin: 0 0 8px 2px; }
    .clear-btn { background: transparent; border: 0; color: #6b7280; font-size: 12px; font-weight: 500; cursor: pointer; padding: 2px 6px; border-radius: 9999px; }
    .clear-btn:hover { color: #dc2626; background: #fef2f2; }
    .empty { background: #ffffff; border: 1px solid rgba(17, 24, 39, 0.08); border-radius: 16px; padding: 24px; box-shadow: 0 2px 8px rgba(17, 24, 39, 0.03); }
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
        ${sessions.length > 0 ? '<button type="button" id="clear-all-btn" class="clear-btn">Clear All</button>' : ""}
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
      document.addEventListener("click", function (e) {
        var btn = e.target && e.target.closest ? e.target.closest("[data-remove-session]") : null;
        if (!btn) return;
        var id = btn.getAttribute("data-remove-session");
        if (!id) return;
        btn.disabled = true;
        btn.textContent = "Removing...";
        fetch("/api/sessions/" + encodeURIComponent(id), { method: "DELETE" })
          .then(function (res) {
            if (!res.ok) throw new Error("Failed");
            var card = btn.closest(".session-card");
            if (card) card.remove();
            updateCount();
          })
          .catch(function () {
            btn.disabled = false;
            btn.textContent = "Remove";
          });
      });
      var clearBtn = document.getElementById("clear-all-btn");
      if (clearBtn) {
        clearBtn.addEventListener("click", function () {
          var cards = Array.prototype.slice.call(document.querySelectorAll(".session-card"));
          if (cards.length === 0) return;
          clearBtn.disabled = true;
          clearBtn.textContent = "Clearing...";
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
        "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:;",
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
