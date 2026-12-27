// After the normal build, pack the locally reviewed interactive lectures for offline reading.
import { build } from "esbuild";
import fs from "node:fs";
const read = (p) => fs.readFileSync(p, "utf8");
const entries = (dir) => fs.readdirSync(dir);
const data = Object.fromEntries(
  entries("public/data").map((f) => [
    f.slice(0, -5),
    JSON.parse(read("public/data/" + f)),
  ]),
);
data.lectures = data.lectures.filter((l) => l.lesson && !l.hidden);
const resources = {},
  html = {};
for (const { id, lesson } of data.lectures) html[id] = read("public/" + lesson);
for (const file of [
  "mermaid.min.js",
  "bridge.js",
  "lesson.css",
  ...data.lectures.map((x) => x.id + ".js"),
]) {
  resources[file] =
    "data:" +
    (file.endsWith("css") ? "text/css" : "text/javascript") +
    ";base64," +
    fs.readFileSync("public/lessons/" + file).toString("base64");
}
const css = read(
  "dist/assets/" + entries("dist/assets").find((f) => f.endsWith(".css")),
).replace(
  /url\(\.\/([\w.-]+\.woff2)\)/g,
  (_, f) =>
    "url(data:font/woff2;base64," +
    fs.readFileSync("dist/assets/" + f).toString("base64") +
    ")",
);
const result = await build({
  entryPoints: ["src/app.js"],
  bundle: true,
  loader: { ".webp": "dataurl" },
  minify: true,
  write: false,
  format: "esm",
  target: "es2022",
  define: { "import.meta.env.PROD": "false" },
  plugins: [
    {
      name: "reader-only",
      setup(b) {
        b.onResolve({ filter: /\.css$|^\.\/(admin|pdf)$/ }, (a) => ({
          path: a.path,
          namespace: "skip",
        }));
        b.onLoad({ filter: /.*/, namespace: "skip" }, () => ({
          contents: "export default {}",
          loader: "js",
        }));
      },
    },
  ],
});
const script =
  "window.HubPack=" +
  JSON.stringify({ data, resources, html }) +
  ";" +
  result.outputFiles[0].text;
fs.writeFileSync(
  "Surgical-Education-Hub.html",
  '<!doctype html><html dir="rtl" lang="ar"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Surgical Education Hub</title><style>' +
    css +
    '</style><body><header></header><aside></aside><main>جارٍ فتح المكتبة…</main><footer></footer><dialog></dialog><output role="status"></output><script type="module">' +
    script.replace(/<\/script/gi, "<\\/script") +
    "</script></body></html>",
);
