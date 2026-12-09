import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { Redis } from "ioredis";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
  console.error("REDIS_URL is not set in apps/engine/.env");
  process.exit(1);
}

const client = new Redis(redisUrl, {
  maxRetriesPerRequest: 2,
  connectTimeout: 8000,
});

try {
  const beforeSize = await client.dbsize();
  await client.flushdb();
  const afterSize = await client.dbsize();
  console.log(`Cleared Redis DB (${beforeSize} -> ${afterSize} keys)`);
} finally {
  await client.quit();
}
