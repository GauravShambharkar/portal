import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  ApiError,
  ApiResponse,
  createSessionSchema,
  sessionIdSchema,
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
    .max(128)
    .regex(/^[a-zA-Z0-9_-]+$/),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]),
  dataBase64: z.string().min(1).max(14_000_000),
});

export function getIndex(_req: Request, res: Response): void {
  const sessions = sessionManager.listSessions();
  const listHtml =
    sessions.length === 0
      ? "<p>No active preview sessions yet. Open the <strong>Portal</strong> plugin in Figma, select a Frame, and click <strong>Preview in Browser</strong>.</p>"
      : `<ul>${sessions
          .map(
            (s) =>
              `<li><a href="/preview/${encodeURIComponent(s.sessionId)}">${escapeHtml(s.rootName)}</a> (${escapeHtml(s.status)} &middot; rev ${s.revision})</li>`,
          )
          .join("")}</ul>`;

  res
    .status(200)
    .setHeader("Content-Type", "text/html; charset=utf-8")
    .send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Portal Local Engine</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 680px; margin: 48px auto; padding: 0 20px; color: #111827; }
    h1 { margin-bottom: 8px; }
    .meta { color: #6b7280; margin-bottom: 24px; }
    a { color: #2563eb; }
  </style>
</head>
<body>
  <h1>Portal Local Preview Engine</h1>
  <p class="meta">Running on http://${escapeHtml(envConfig.PORTAL_HOST)}:${envConfig.PORTAL_PORT}</p>
  <h2>Active Sessions</h2>
  ${listHtml}
</body>
</html>`);
}

export function getHealth(_req: Request, res: Response): void {
  res
    .status(200)
    .json(
      new ApiResponse(200, {
        status: "ok",
        host: envConfig.PORTAL_HOST,
        port: envConfig.PORTAL_PORT,
      }),
    );
}

export function createSession(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const parsed = createSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    next(new ApiError(400, "Invalid create session payload", [parsed.error.flatten()]));
    return;
  }

  const session = sessionManager.createSession(parsed.data);
  const baseUrl = `http://${envConfig.PORTAL_HOST}:${envConfig.PORTAL_PORT}`;
  const wsBaseUrl = `ws://${envConfig.PORTAL_HOST}:${envConfig.PORTAL_PORT}`;

  res.status(201).json(
    new ApiResponse(
      201,
      {
        sessionId: session.sessionId,
        previewUrl: `${baseUrl}/preview/${session.sessionId}`,
        wsUrl: `${wsBaseUrl}/ws?sessionId=${session.sessionId}`,
        capabilityToken: session.capabilityToken,
        revision: session.revision,
        status: session.status,
      },
      "Session created",
    ),
  );
}

export function getSessionStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const idParsed = sessionIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    next(new ApiError(400, "Invalid session ID"));
    return;
  }

  try {
    const session = sessionManager.getSession(idParsed.data);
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
    next(new ApiError(400, "Invalid revision payload", [bodyParsed.error.flatten()]));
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

export function stopSession(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const idParsed = sessionIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    next(new ApiError(400, "Invalid session ID"));
    return;
  }

  try {
    const stopped = sessionManager.stopSession(idParsed.data);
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

export async function servePreview(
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
    sessionManager.getSession(idParsed.data);
    const html = await sessionManager.storage.readPreviewHtml(idParsed.data);
    res
      .status(200)
      .setHeader("Content-Type", "text/html; charset=utf-8")
      .setHeader(
        "Content-Security-Policy",
        "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'self' 'unsafe-inline'; connect-src 'self' ws://127.0.0.1:* ws://localhost:*;",
      )
      .send(html);
  } catch (err) {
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
    next(new ApiError(400, "Invalid asset payload", [bodyParsed.error.flatten()]));
    return;
  }

  try {
    sessionManager.getSession(idParsed.data);
    const buffer = Buffer.from(bodyParsed.data.dataBase64, "base64");
    const fileName = await sessionManager.storage.saveAsset(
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
    const asset = await sessionManager.storage.resolveAssetFile(sessionId, assetId);
    res.status(200).type(asset.contentType).sendFile(asset.filePath);
  } catch (err) {
    next(err);
  }
}
