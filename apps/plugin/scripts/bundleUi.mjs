import fs from "node:fs";
import path from "node:path";

const htmlPath = path.resolve("src/ui.html");
const jsPath = path.resolve("dist/ui.js");
const outPath = path.resolve("dist/ui.html");
const configPath = path.resolve("portal.config.json");

function readProfileTokenFromConfig() {
  if (process.env.PORTAL_PROFILE_TOKEN?.trim()) {
    return process.env.PORTAL_PROFILE_TOKEN.trim();
  }
  if (process.env.PORTAL_PROFILE_ID?.trim()) {
    return process.env.PORTAL_PROFILE_ID.trim();
  }
  if (process.env.PORTAL_USER_ID?.trim()) {
    return process.env.PORTAL_USER_ID.trim();
  }

  if (fs.existsSync(configPath)) {
    try {
      const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
      const value = config.profileToken ?? config.profileId ?? config.userId;
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
    } catch (err) {
      console.warn(`Could not read ${path.basename(configPath)}:`, err.message);
    }
  }

  return "";
}

let injectedProfileToken = readProfileTokenFromConfig();
if (injectedProfileToken && !/^[a-zA-Z0-9_-]{3,128}$/.test(injectedProfileToken)) {
  console.warn(
    `Ignoring invalid Portal profileToken "${injectedProfileToken}" (expected 3-128 chars of [a-zA-Z0-9_-]).`,
  );
  injectedProfileToken = "";
}

const html = fs.readFileSync(htmlPath, "utf8");
const js = fs.readFileSync(jsPath, "utf8");

// Figma does not expose custom manifest fields to plugin code, so the profile
// token has to be baked into the UI bundle at build/download time.
const serializedToken = JSON.stringify(injectedProfileToken)
  .replace(/</g, "\\u003c")
  .replace(/>/g, "\\u003e")
  .replace(/&/g, "\\u0026");
const injectedHead = injectedProfileToken
  ? `\n  <meta name="portal-profile-token" content="${injectedProfileToken}" />\n  <script>window.__PORTAL_PROFILE_TOKEN__=${serializedToken};</script>`
  : "";
const htmlWithProfileToken = html.replace("<head>", `<head>${injectedHead}`);

// Escape closing script tags inside bundled JS so HTML parser never terminates <script> early
const safeJs = js.replace(/<\/script/gi, "<\\/script");

const inlined = htmlWithProfileToken.replace(
  '<script src="../dist/ui.js"></script>',
  () => `<script>\n${safeJs}\n</script>`,
);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, inlined, "utf8");
console.log(
  injectedProfileToken
    ? `Bundled dist/ui.html with injected Portal profileToken (${injectedProfileToken.slice(0, 8)}…)`
    : "Bundled dist/ui.html safely",
);
