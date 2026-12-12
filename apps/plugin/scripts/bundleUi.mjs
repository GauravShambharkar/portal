import fs from "node:fs";
import path from "node:path";

const htmlPath = path.resolve("src/ui.html");
const jsPath = path.resolve("dist/ui.js");
const outPath = path.resolve("dist/ui.html");
const configPath = path.resolve("portal.config.json");
const manifestPath = path.resolve("manifest.json");

function readUserIdFromConfig() {
  if (process.env.PORTAL_USER_ID?.trim()) {
    return process.env.PORTAL_USER_ID.trim();
  }

  if (fs.existsSync(configPath)) {
    try {
      const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
      if (typeof config.userId === "string" && config.userId.trim()) {
        return config.userId.trim();
      }
    } catch (err) {
      console.warn(`Could not read ${path.basename(configPath)}:`, err.message);
    }
  }

  // Optional: allow the project manifest to carry the userId as a custom field.
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      if (typeof manifest.userId === "string" && manifest.userId.trim()) {
        return manifest.userId.trim();
      }
    } catch {
      // ignore malformed manifest; Figma will report its own errors
    }
  }

  return "";
}

let injectedUserId = readUserIdFromConfig();
if (injectedUserId && !/^u-[a-f0-9]{32,}$/.test(injectedUserId)) {
  console.warn(
    `Ignoring invalid Portal userId "${injectedUserId}" (expected u-<64 hex>).`,
  );
  injectedUserId = "";
}

const html = fs.readFileSync(htmlPath, "utf8");
const js = fs.readFileSync(jsPath, "utf8");

// Figma does not expose custom manifest fields to plugin code, so the userId
// has to be baked into the UI bundle at build time.
const metaTag = injectedUserId
  ? `\n  <meta name="portal-user-id" content="${injectedUserId}" />`
  : "";
const htmlWithUserId = html.replace("<head>", `<head>${metaTag}`);

// Escape closing script tags inside bundled JS so HTML parser never terminates <script> early
const safeJs = js.replace(/<\/script/gi, "<\\/script");

const inlined = htmlWithUserId.replace(
  '<script src="../dist/ui.js"></script>',
  () => `<script>\n${safeJs}\n</script>`,
);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, inlined, "utf8");
console.log(
  injectedUserId
    ? `Bundled dist/ui.html with injected Portal userId (${injectedUserId.slice(0, 8)}…)`
    : "Bundled dist/ui.html safely",
);
