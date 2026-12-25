import fs from "node:fs";
import path from "node:path";

const htmlPath = path.resolve("src/ui.html");
const jsPath = path.resolve("dist/ui.js");
const outPath = path.resolve("dist/ui.html");
const configPath = path.resolve("portal.config.json");

function readProfileIdFromConfig() {
  if (process.env.PORTAL_PROFILE_ID?.trim()) {
    return process.env.PORTAL_PROFILE_ID.trim();
  }
  if (process.env.PORTAL_USER_ID?.trim()) {
    return process.env.PORTAL_USER_ID.trim();
  }

  if (fs.existsSync(configPath)) {
    try {
      const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
      const value = config.profileId ?? config.userId;
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
    } catch (err) {
      console.warn(`Could not read ${path.basename(configPath)}:`, err.message);
    }
  }

  return "";
}

let injectedProfileId = readProfileIdFromConfig();
if (injectedProfileId && !/^u-[a-f0-9]{32,}$/.test(injectedProfileId)) {
  console.warn(
    `Ignoring invalid Portal profileId "${injectedProfileId}" (expected u-<64 hex>).`,
  );
  injectedProfileId = "";
}

const html = fs.readFileSync(htmlPath, "utf8");
const js = fs.readFileSync(jsPath, "utf8");

// Figma does not expose custom manifest fields to plugin code, so the profileId
// has to be baked into the UI bundle at build/download time.
const metaTag = injectedProfileId
  ? `\n  <meta name="portal-profile-id" content="${injectedProfileId}" />`
  : "";
const htmlWithProfileId = html.replace("<head>", `<head>${metaTag}`);

// Escape closing script tags inside bundled JS so HTML parser never terminates <script> early
const safeJs = js.replace(/<\/script/gi, "<\\/script");

const inlined = htmlWithProfileId.replace(
  '<script src="../dist/ui.js"></script>',
  () => `<script>\n${safeJs}\n</script>`,
);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, inlined, "utf8");
console.log(
  injectedProfileId
    ? `Bundled dist/ui.html with injected Portal profileId (${injectedProfileId.slice(0, 8)}…)`
    : "Bundled dist/ui.html safely",
);
