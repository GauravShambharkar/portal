import { z } from "zod";
import { PROTOCOL_VERSION } from "../../types/protocol/protocol.type.js";

export const sessionIdSchema = z
  .string()
  .min(3)
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/, "Session ID must be alphanumeric with _ or -");

export const userIdSchema = z
  .string()
  .min(3)
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/, "User ID must be alphanumeric with _ or -")
  .refine(
    (val) =>
      val !== "api" &&
      val !== "health" &&
      val !== "assets" &&
      val !== "preview" &&
      val !== "ws",
    "Reserved user ID",
  );

export const protocolMessageTypeSchema = z.enum([
  "connection.hello",
  "connection.ready",
  "preview.start",
  "preview.snapshot",
  "preview.update",
  "preview.stop",
  "preview.rendered",
  "preview.error",
  "sync.status",
  "sync.requestFullSnapshot",
]);

export const protocolMessageSchema = z.object({
  protocolVersion: z.literal(PROTOCOL_VERSION),
  type: protocolMessageTypeSchema,
  sessionId: sessionIdSchema,
  revision: z.number().int().nonnegative(),
  requestId: z.string().min(1).max(128).optional(),
  payload: z.unknown().optional(),
  error: z
    .object({
      code: z.string().min(1),
      message: z.string().min(1),
      details: z.unknown().optional(),
    })
    .optional(),
});

export const createSessionSchema = z.object({
  userId: userIdSchema.optional(),
  rootId: z.string().min(1).max(128),
  rootName: z.string().min(1).max(256),
  sourceType: z.literal("figma").optional().default("figma"),
  fileKey: z.string().max(128).optional(),
});

export const fixtureRenderPayloadSchema = z.object({
  kind: z.literal("fixture"),
  html: z.string().min(1).max(2_000_000),
  css: z.string().max(1_000_000).optional().default(""),
  title: z.string().max(256).optional(),
  width: z.number().positive().max(20000).optional(),
  height: z.number().positive().max(20000).optional(),
});
