// Assemble la version HTML autonome : un seul fichier, sans serveur ni installation.
// Usage : npm run build:html  →  ../3afak.html
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";

const core = await build({
  entryPoints: ["lib/standalone.ts"],
  bundle: true,
  format: "iife",
  globalName: "A3",
  minify: true,
  target: "es2019",
  write: false,
});

const icon = readFileSync("public/icon.svg", "utf8").replace(/\s+/g, " ").trim();
const html = readFileSync("standalone/template.html", "utf8")
  .replace("__CSS__", () => readFileSync("app/globals.css", "utf8"))
  .replace("__CORE__", () => core.outputFiles[0].text.replace(/<\/script/gi, "<\\/script"))
  .replaceAll("__ICON_URI__", encodeURIComponent(icon));

writeFileSync("../3afak.html", html);
console.log(`3afak.html écrit (${Math.round(html.length / 1024)} Ko)`);
