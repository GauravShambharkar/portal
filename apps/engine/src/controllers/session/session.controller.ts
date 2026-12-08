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
import { authService } from "../../services/auth/auth.service.js";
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

export function getIndex(_req: Request, res: Response): void {
  const webUrl = process.env.PORTAL_WEB_URL?.replace(/\/+$/, "");
  if (webUrl) {
    res.redirect(302, webUrl);
    return;
  }

  res.status(200).json(
    new ApiResponse(200, {
      service: "portal-engine",
      status: "ok",
    }),
  );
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

  const webUrl = process.env.PORTAL_WEB_URL?.replace(/\/+$/, "");
  if (webUrl) {
    res.redirect(302, `${webUrl}/${encodeURIComponent(userParsed.data)}`);
    return;
  }

  await listUserSessions(req, res, next);
}

export async function listUserSessions(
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
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((s) => ({
        userId: s.userId,
        sessionId: s.sessionId,
        rootId: s.rootId,
        rootName: s.rootName,
        revision: s.revision,
        status: s.status,
        diagnostics: s.diagnostics,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      }));

    res.status(200).json(new ApiResponse(200, { userId, sessions }));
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
    if (!parsed.data.userId) {
      next(new ApiError(401, "User ID is required. Register at Portal to get your User ID."));
      return;
    }
    const registeredUser = await authService.getUserByUserId(parsed.data.userId);
    if (!registeredUser) {
      next(new ApiError(401, "Unregistered or revoked User ID. Please register first."));
      return;
    }

    const session = await sessionManager.createSession({
      ...parsed.data,
      userId: registeredUser.userId,
    });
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
          previewUrl: `${baseUrl}/preview/${session.sessionId}`,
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
  const userParsed = req.params.userId
    ? userIdSchema.safeParse(req.params.userId)
    : null;
  const idParsed = sessionIdSchema.safeParse(req.params.id);
  if ((userParsed && !userParsed.success) || !idParsed.success) {
    next(new ApiError(400, "Invalid preview URL"));
    return;
  }

  try {
    const html = await sessionManager.getPreviewHtml(
      idParsed.data,
      userParsed?.data,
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
