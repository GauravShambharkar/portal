import type { NextFunction, Request, Response } from "express";
import { ApiError } from "@repo/shared";
import { sessionManager } from "../../services/session/sessionManager.service.js";

export function requireSessionToken(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const sessionId = String(req.params.id ?? "");
  const headerToken =
    req.header("x-portal-token") ??
    req.header("authorization")?.replace(/^Bearer\s+/i, "");

  if (!headerToken) {
    next(new ApiError(401, "Missing capability token"));
    return;
  }

  const isValid = sessionManager.verifyCapabilityToken(sessionId, headerToken);
  if (!isValid) {
    next(new ApiError(403, "Invalid capability token for session"));
    return;
  }

  next();
}
