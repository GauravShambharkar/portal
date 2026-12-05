import type { NextFunction, Request, Response } from "express";
import { ApiError } from "@repo/shared";
import { sessionManager } from "../../services/session/sessionManager.service.js";

export async function requireSessionToken(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const sessionId = String(req.params.id ?? "");
  const headerToken =
    req.header("x-portal-token") ??
    req.header("authorization")?.replace(/^Bearer\s+/i, "");

  if (!headerToken) {
    next(new ApiError(401, "Missing capability token"));
    return;
  }

  try {
    const isValid = await sessionManager.verifyCapabilityToken(
      sessionId,
      headerToken,
    );
    if (!isValid) {
      next(new ApiError(403, "Invalid capability token for session"));
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}
