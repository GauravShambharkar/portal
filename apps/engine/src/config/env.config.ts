import path from "node:path";
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  PORTAL_HOST: z.string().default("127.0.0.1"),
  PORTAL_PORT: z.coerce.number().int().min(1).max(65535).default(4173),
  PORTAL_DATA_DIR: z
    .string()
    .default(path.resolve(process.cwd(), "portal-data")),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid engine environment configuration:", parsed.error.flatten());
  process.exit(1);
}

export const envConfig = parsed.data;
