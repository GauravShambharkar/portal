import { readFile } from "node:fs/promises";
import path from "node:path";
import { createZip } from "./zip";

const PUBLIC_ENGINE_URL = "https://portal-api-ykx7.onrender.com";
const PUBLIC_APP_URL = "https://liveportalui.vercel.app";

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function injectProfileToken(html: string, profileToken: string): string {
  // Strip any profile token/id baked in at build time so every download carries
  // the profile token of the user who is downloading it.
  const cleaned = html
    .replace(
      /\s*<meta\s+name=["'](?:portal-(?:user|profile)-(?:id|token)|profileId|profileToken|token)["'][^>]*>/gi,
      "",
    )
    .replace(
      /\s*<script>\s*window\.__PORTAL_PROFILE_TOKEN__\s*=\s*[^<]*<\/script>/gi,
      "",
    );
  const metaTag = `<meta name="portal-profile-token" content="${escapeHtmlAttr(profileToken)}" />`;
  const serialized = JSON.stringify(profileToken)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
  const scriptTag = `<script>window.__PORTAL_PROFILE_TOKEN__=${serialized};</script>`;
  const injection = `  ${metaTag}\n  ${scriptTag}`;
  if (/<\/head>/i.test(cleaned)) {
    return cleaned.replace(/<\/head>/i, `${injection}\n</head>`);
  }
  return `${injection}\n${cleaned}`;
}

async function loadPluginDist(): Promise<{
  code: Buffer;
  uiHtml: string;
} | null> {
  const candidates = [
    process.env.PORTAL_PLUGIN_DIST_DIR,
    path.resolve(process.cwd(), "../plugin/dist"),
    path.resolve(process.cwd(), "plugin/dist"),
    path.resolve(process.cwd(), "apps/plugin/dist"),
    path.resolve(process.cwd(), "../apps/plugin/dist"),
    path.resolve(process.cwd(), "../../plugin/dist"),
    path.resolve(process.cwd(), "../../apps/plugin/dist"),
  ].filter((dir): dir is string => Boolean(dir));

  for (const dir of candidates) {
    try {
      const [code, uiHtml] = await Promise.all([
        readFile(path.join(dir, "code.js")),
        readFile(path.join(dir, "ui.html"), "utf8"),
      ]);
      return { code, uiHtml };
    } catch {
      // try the next candidate location
    }
  }
  return null;
}

export async function buildPluginArchive(
  profileToken: string,
): Promise<Buffer | null> {
  const dist = await loadPluginDist();
  if (!dist) return null;

  // Figma validates manifest.json strictly and rejects unknown top-level keys
  // (e.g. userId/profileId/profileToken), so the profile token is embedded into
  // the bundled src/ui.html instead and read automatically by the plugin UI.
  const manifest = {
    name: "Portal",
    id: "1711364551533923555",
    api: "1.0.0",
    main: "src/code.js",
    ui: "src/ui.html",
    editorType: ["figma"],
    documentAccess: "dynamic-page",
    networkAccess: {
      allowedDomains: [PUBLIC_APP_URL, PUBLIC_ENGINE_URL],
      devAllowedDomains: ["http://localhost:4173"],
      reasoning:
        "Portal connects to the cloud preview engine to render live browser previews.",
    },
  };

  const uiHtml = injectProfileToken(dist.uiHtml, profileToken);

  return createZip([
    {
      name: "manifest.json",
      data: `${JSON.stringify(manifest, null, 2)}\n`,
    },
    {
      name: "src/code.js",
      data: dist.code,
    },
    {
      name: "src/ui.html",
      data: uiHtml,
    },
  ]);
}
