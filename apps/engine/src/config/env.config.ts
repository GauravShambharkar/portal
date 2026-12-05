import path from "node:path";
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const defaultHost =
  process.env.PORTAL_HOST ??
  (process.env.RENDER || process.env.PORT ? "0.0.0.0" : "127.0.0.1");

const defaultPort = process.env.PORTAL_PORT ?? process.env.PORT ?? "4173";

const defaultDataDir =
  process.env.PORTAL_DATA_DIR ??
  (process.env.VERCEL === "1"
    ? "/tmp/portal-data"
    : path.resolve(process.cwd(), "portal-data"));

const envSchema = z.object({
  PORTAL_HOST: z.string().default(defaultHost),
  PORTAL_PORT: z.coerce.number().int().min(1).max(65535).default(Number(defaultPort)),
  PORTAL_DATA_DIR: z.string().default(defaultDataDir),
  PORTAL_PUBLIC_URL: z.string().url().optional(),
});

const publicUrl =
  process.env.PORTAL_PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || undefined;

const parsed = envSchema.safeParse({
  PORTAL_HOST: defaultHost,
  PORTAL_PORT: defaultPort,
  PORTAL_DATA_DIR: defaultDataDir,
  PORTAL_PUBLIC_URL: publicUrl,
});

if (!parsed.success) {
  console.error("Invalid engine environment configuration:", parsed.error.flatten());
  process.exit(1);
}

export const envConfig = parsed.data;
