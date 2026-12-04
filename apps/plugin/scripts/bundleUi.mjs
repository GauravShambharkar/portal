import fs from "node:fs";
import path from "node:path";

const htmlPath = path.resolve("src/ui.html");
const jsPath = path.resolve("dist/ui.js");
const outPath = path.resolve("dist/ui.html");

const html = fs.readFileSync(htmlPath, "utf8");
const js = fs.readFileSync(jsPath, "utf8");

// Escape closing script tags inside bundled JS so HTML parser never terminates <script> early
const safeJs = js.replace(/<\/script/gi, "<\\/script");

const inlined = html.replace(
  '<script src="../dist/ui.js"></script>',
  () => `<script>\n${safeJs}\n</script>`,
);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, inlined, "utf8");
console.log("Bundled dist/ui.html safely");
