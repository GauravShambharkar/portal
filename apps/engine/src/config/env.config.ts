import path from "node:path";
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const defaultHost =
  process.env.PORTAL_HOST ??
  (process.env.PORT ? "0.0.0.0" : "127.0.0.1");

const defaultPort = process.env.PORTAL_PORT ?? process.env.PORT ?? "4173";

const defaultDataDir =
  process.env.PORTAL_DATA_DIR ??
  (process.env.VERCEL === "1"
    ? "/tmp/portal-data"
    : path.resolve(process.cwd(), "portal-data"));

const publicUrl = process.env.PORTAL_PUBLIC_URL || undefined;
const redisTcpUrl = process.env.REDIS_URL || undefined;
const redisUrl =
  process.env.UPSTASH_REDIS_REST_URL ||
  process.env.KV_REST_API_URL ||
  undefined;
const redisToken =
  process.env.UPSTASH_REDIS_REST_TOKEN ||
  process.env.KV_REST_API_TOKEN ||
  undefined;

const envSchema = z.object({
  PORTAL_HOST: z.string().default(defaultHost),
  PORTAL_PORT: z.coerce.number().int().min(1).max(65535).default(Number(defaultPort)),
  PORTAL_DATA_DIR: z.string().default(defaultDataDir),
  PORTAL_PUBLIC_URL: z.string().url().optional(),
  REDIS_URL: z.string().min(1).optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  MONGODB_URI: z.string().min(1).optional(),
  PORTAL_AUTH_SECRET: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM: z.string().min(1).optional(),
});

const parsed = envSchema.safeParse({
  PORTAL_HOST: defaultHost,
  PORTAL_PORT: defaultPort,
  PORTAL_DATA_DIR: defaultDataDir,
  PORTAL_PUBLIC_URL: publicUrl,
  REDIS_URL: redisTcpUrl,
  UPSTASH_REDIS_REST_URL: redisUrl,
  UPSTASH_REDIS_REST_TOKEN: redisToken,
  MONGODB_URI: process.env.MONGODB_URI || undefined,
  PORTAL_AUTH_SECRET: process.env.PORTAL_AUTH_SECRET || undefined,
  RESEND_API_KEY: process.env.RESEND_API_KEY || undefined,
  RESEND_FROM: process.env.RESEND_FROM || undefined,
});

if (!parsed.success) {
  console.error("Invalid engine environment configuration:", parsed.error.flatten());
  process.exit(1);
}

export const envConfig = parsed.data;
