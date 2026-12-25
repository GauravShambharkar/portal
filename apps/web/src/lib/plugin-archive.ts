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
  const cleaned = html.replace(
    /\s*<meta\s+name=["'](?:portal-(?:user|profile)-(?:id|token)|profileId|profileToken|token)["'][^>]*>/gi,
    "",
  );
  const metaTag = `<meta name="portal-profile-token" content="${escapeHtmlAttr(profileToken)}" />`;
  if (/<\/head>/i.test(cleaned)) {
    return cleaned.replace(/<\/head>/i, `  ${metaTag}\n</head>`);
  }
  return `${metaTag}\n${cleaned}`;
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
  // the bundled dist/ui.html instead and read automatically by the plugin UI.
  const manifest = {
    name: "Portal",
    id: "1711364551533923555",
    api: "1.0.0",
    main: "dist/code.js",
    ui: "dist/ui.html",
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
      name: "dist/code.js",
      data: dist.code,
    },
    {
      name: "dist/ui.html",
      data: uiHtml,
    },
  ]);
}
