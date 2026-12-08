import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { ApiError, ApiResponse } from "@repo/shared";
import { authService } from "../../services/auth/auth.service.js";

const COOKIE_NAME = "portal_auth";
const COOKIE_MAX_AGE_SEC = 7 * 24 * 60 * 60;

const sendVerificationSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

const verifyEmailSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit verification code"),
  password: z.string().min(6).max(128).optional(),
  name: z.string().trim().min(2).max(80).optional(),
});

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters").max(128).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

function readCookie(req: Request, name: string): string | undefined {
  const raw = req.headers.cookie;
  if (!raw) return undefined;
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return undefined;
}

function setAuthCookie(req: Request, res: Response, token: string): void {
  const isSecure =
    req.protocol === "https" ||
    req.get("x-forwarded-proto") === "https" ||
    process.env.NODE_ENV === "production";
  const attrs = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    `Max-Age=${COOKIE_MAX_AGE_SEC}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (isSecure) attrs.push("Secure");
  res.setHeader("Set-Cookie", attrs.join("; "));
}

function clearAuthCookie(res: Response): void {
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`,
  );
}

export async function sendVerificationCode(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const parsed = sendVerificationSchema.safeParse(req.body);
  if (!parsed.success) {
    next(
      new ApiError(
        400,
        parsed.error.issues[0]?.message || "Enter a valid email address",
      ),
    );
    return;
  }

  try {
    const result = await authService.sendVerification(parsed.data.email);
    res
      .status(200)
      .json(new ApiResponse(200, result, "Verification code sent"));
  } catch (err) {
    next(err);
  }
}

export async function verifyEmailAndSignIn(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const parsed = verifyEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    next(
      new ApiError(
        400,
        parsed.error.issues[0]?.message || "Invalid verification details",
      ),
    );
    return;
  }

  try {
    const user = await authService.verifyEmail(parsed.data);
    const token = authService.signToken(user);
    setAuthCookie(req, res, token);
    res
      .status(200)
      .json(new ApiResponse(200, { user, token }, "Email verified"));
  } catch (err) {
    next(err);
  }
}

export async function registerUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message || "Invalid registration details";
    next(new ApiError(400, firstIssue));
    return;
  }

  try {
    const user = await authService.register(parsed.data);
    const token = authService.signToken(user);
    setAuthCookie(req, res, token);
    res.status(201).json(new ApiResponse(201, { user, token }, "Account created"));
  } catch (err) {
    next(err);
  }
}

export async function loginUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message || "Invalid login credentials";
    next(new ApiError(400, firstIssue));
    return;
  }

  try {
    const user = await authService.login(parsed.data);
    const token = authService.signToken(user);
    setAuthCookie(req, res, token);
    res.status(200).json(new ApiResponse(200, { user, token }, "Signed in"));
  } catch (err) {
    next(err);
  }
}

export async function getCurrentUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const bearer = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice(7).trim()
    : undefined;
  const token = bearer || readCookie(req, COOKIE_NAME);
  const decoded = authService.verifyToken(token);
  if (!decoded) {
    res
      .status(401)
      .json(new ApiResponse(401, { user: null }, "Not authenticated"));
    return;
  }

  try {
    const user = await authService.getUserByUserId(decoded.userId);
    if (!user) {
      res
        .status(401)
        .json(new ApiResponse(401, { user: null }, "Not authenticated"));
      return;
    }
    res.status(200).json(new ApiResponse(200, { user }));
  } catch (err) {
    next(err);
  }
}

export function logoutUser(_req: Request, res: Response): void {
  clearAuthCookie(res);
  res.status(200).json(new ApiResponse(200, { ok: true }, "Signed out"));
}
