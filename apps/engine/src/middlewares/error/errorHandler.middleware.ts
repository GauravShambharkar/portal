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

  console.error("[Portal Engine Error]", err);

  const errName = err instanceof Error ? err.name : "";
  const errMsg = err instanceof Error ? err.message : "";
  const isDatabaseOrNetworkError =
    errName.includes("Mongo") ||
    errName.includes("Mongoose") ||
    errMsg.includes("Mongo") ||
    errMsg.includes("Redis");

  if (isDatabaseOrNetworkError) {
    res.status(503).json({
      success: false,
      statusCode: 503,
      message: "Service is temporarily unavailable. Please try again shortly.",
      errors: [],
    });
    return;
  }

  res.status(500).json({
    success: false,
    statusCode: 500,
    message: "Something went wrong. Please try again.",
    errors: [],
  });
}
