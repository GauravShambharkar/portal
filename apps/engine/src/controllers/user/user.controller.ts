import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { ApiError, ApiResponse, userIdSchema } from "@repo/shared";
import { authService } from "../../services/auth/auth.service.js";

const createUserBodySchema = z.object({
  clerkId: z.string().trim().min(1).max(128).optional(),
  name: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email("Enter a valid email address"),
});

const syncClerkUserBodySchema = z.object({
  clerkId: z.string().trim().min(1, "clerkId is required").max(128),
  email: z.string().trim().email("Enter a valid email address"),
  name: z.string().trim().min(1).max(80).optional(),
});

const updateUserBodySchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    email: z.string().trim().email("Enter a valid email address").optional(),
  })
  .refine(
    (val) => Boolean(val.name || val.email),
    "At least one field (name, email) is required",
  );

export async function syncClerkUserRecord(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const parsed = syncClerkUserBodySchema.safeParse(req.body);
  if (!parsed.success) {
    next(
      new ApiError(
        400,
        parsed.error.issues[0]?.message || "Invalid Clerk user payload",
      ),
    );
    return;
  }

  try {
    const user = await authService.syncClerkUser(parsed.data);
    res.status(200).json(new ApiResponse(200, { user }, "User synced"));
  } catch (err) {
    next(err);
  }
}

export async function createUserRecord(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const parsed = createUserBodySchema.safeParse(req.body);
  if (!parsed.success) {
    next(
      new ApiError(
        400,
        parsed.error.issues[0]?.message || "Invalid user payload",
      ),
    );
    return;
  }

  try {
    const user = await authService.register(parsed.data);
    res.status(201).json(new ApiResponse(201, { user }, "User created"));
  } catch (err) {
    next(err);
  }
}

export async function listUserRecords(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const users = await authService.listUsers();
    res.status(200).json(new ApiResponse(200, { users }));
  } catch (err) {
    next(err);
  }
}

export async function getUserRecord(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const parsed = userIdSchema.safeParse(req.params.userId);
  if (!parsed.success) {
    next(new ApiError(404, "User not found"));
    return;
  }

  try {
    const user = await authService.getUserByUserId(parsed.data);
    if (!user) {
      next(new ApiError(404, "User not found"));
      return;
    }
    res.status(200).json(new ApiResponse(200, { user }));
  } catch (err) {
    next(err);
  }
}

export async function updateUserRecord(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const idParsed = userIdSchema.safeParse(req.params.userId);
  if (!idParsed.success) {
    next(new ApiError(404, "User not found"));
    return;
  }

  const bodyParsed = updateUserBodySchema.safeParse(req.body);
  if (!bodyParsed.success) {
    next(
      new ApiError(
        400,
        bodyParsed.error.issues[0]?.message || "Invalid update payload",
      ),
    );
    return;
  }

  try {
    const user = await authService.updateUser(idParsed.data, bodyParsed.data);
    if (!user) {
      next(new ApiError(404, "User not found"));
      return;
    }
    res.status(200).json(new ApiResponse(200, { user }, "User updated"));
  } catch (err) {
    next(err);
  }
}

export async function deleteUserRecord(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const idParsed = userIdSchema.safeParse(req.params.userId);
  if (!idParsed.success) {
    next(new ApiError(404, "User not found"));
    return;
  }

  try {
    const deleted = await authService.deleteUser(idParsed.data);
    if (!deleted) {
      next(new ApiError(404, "User not found"));
      return;
    }
    res.status(200).json(new ApiResponse(200, { deleted: true }, "User deleted"));
  } catch (err) {
    next(err);
  }
}
