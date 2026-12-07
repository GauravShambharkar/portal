import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.resolve(__dirname, "../..");

/** @type {import('next').NextConfig} */
const engineUrl = (
  process.env.PORTAL_ENGINE_URL ||
  process.env.NEXT_PUBLIC_PORTAL_ENGINE_URL ||
  "http://127.0.0.1:4242"
).replace(/\/+$/, "");

const nextConfig = {
  transpilePackages: ["@repo/shared"],
  outputFileTracingRoot: monorepoRoot,
  turbopack: {
    root: monorepoRoot,
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${engineUrl}/api/:path*`,
      },
      {
        source: "/health",
        destination: `${engineUrl}/health`,
      },
      {
        source: "/assets/:path*",
        destination: `${engineUrl}/assets/:path*`,
      },
      {
        source: "/:userId/preview/:path*",
        destination: `${engineUrl}/:userId/preview/:path*`,
      },
    ];
  },
};

export default nextConfig;
