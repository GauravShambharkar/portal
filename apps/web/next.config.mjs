import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.resolve(__dirname, "../..");

const defaultEngineUrl =
  process.env.VERCEL === "1" || process.env.NODE_ENV === "production"
    ? "https://portal-api-ykx7.onrender.com"
    : "http://127.0.0.1:4173";

/** @type {import('next').NextConfig} */
const engineUrl = (
  process.env.PORTAL_ENGINE_URL ||
  process.env.NEXT_PUBLIC_PORTAL_ENGINE_URL ||
  defaultEngineUrl
).replace(/\/+$/, "");

const nextConfig = {
  transpilePackages: ["@repo/shared"],
  outputFileTracingRoot: monorepoRoot,
  outputFileTracingIncludes: {
    "/download-manifest": [
      "../plugin/dist/code.js",
      "../plugin/dist/ui.html",
    ],
  },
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
        source: "/preview/:path*",
        destination: `${engineUrl}/preview/:path*`,
      },
      {
        source: "/:userId/preview/:path*",
        destination: `${engineUrl}/:userId/preview/:path*`,
      },
    ];
  },
};

export default nextConfig;
