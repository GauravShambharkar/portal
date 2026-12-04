import type { NextFunction, Request, Response } from "express";
import { ApiError } from "@repo/shared";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors,
    });
    return;
  }

  const message =
    err instanceof Error ? err.message : "Internal server error";
  res.status(500).json({
    success: false,
    statusCode: 500,
    message,
    errors: [],
  });
}
