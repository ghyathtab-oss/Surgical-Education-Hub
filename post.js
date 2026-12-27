import fs from "node:fs";
const records = fs
  .readdirSync("public/data")
  .filter((name) => name.endsWith(".json"));
fs.writeFileSync(
  "dist/catalogue.json",
  JSON.stringify(
    Object.fromEntries(
      records.map((name) => [
        name.slice(0, -5),
        JSON.parse(fs.readFileSync("public/data/" + name, "utf8")),
      ]),
    ),
  ),
);
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter((p) => fs.statSync("dist/" + p).isFile());
if (files.reduce((n, p) => n + fs.statSync("dist/" + p).size, 0) >= 999900000)
  throw Error("Pages size limit");
fs.writeFileSync(
  "dist/sw.js",
  fs
    .readFileSync("sw.js", "utf8")
    .replace(
      "SHELL_FILES",
      JSON.stringify([
        "./",
        ...files.filter(
          (p) =>
            !p.startsWith("pdf-assets/cmaps/") &&
            !p.startsWith("demo/") &&
            !p.startsWith("content/") &&
            !p.startsWith("licenses/"),
        ),
      ]),
    )
    .replace("BUILD_ID", Date.now()),
);
// Start the masthead and catalogue requests before IndexedDB finishes opening.
const asset = (prefix) =>
  "./" + files.find((p) => p.startsWith("assets/" + prefix));
const mobile = asset("surgery-mobile-");
const desktop =
  "./" +
  files.find((p) => p.startsWith("assets/surgery-") && !p.includes("-mobile-"));
const page = fs.readFileSync("dist/index.html", "utf8");
fs.writeFileSync(
  "dist/index.html",
  page.replace(
    "<title>",
    `<link rel="preload" as="image" imagesrcset="${mobile} 820w, ${desktop} 1774w" imagesizes="(max-width: 660px) 95vw, 680px" fetchpriority="high">
<link rel="preload" as="font" type="font/woff2" crossorigin href="${asset("ibm-plex-sans-arabic-arabic-600")}">
<link rel="preload" href="./catalogue.json" as="fetch" crossorigin>
<title>`,
  ),
);
// Leave the illustrated masthead mounted while loading the interactive controls.
const built = fs.readFileSync("dist/index.html", "utf8");
const boot = `<div id="view"><section class="mast" id="boot">
<img class="engraving" alt="" srcset="${mobile} 820w, ${desktop} 1774w" sizes="(max-width: 660px) 95vw, 680px" src="${desktop}" fetchpriority="high">
<div class="mastCopy" aria-busy="true"><div class="kicker">مكتبة الجراحة العامّة</div><h1 dir="ltr">Surgical Education <span>Hub</span></h1><div class="loading-line"></div><div class="numbers">جارٍ فتح المكتبة…</div></div></section></div>`;
fs.writeFileSync(
  "dist/index.html",
  built
    .replace("<body>", '<body><script src="./boot.js"></script>')
    .replace(/<main>.*?<\/main>/s, "<main>" + boot + "</main>"),
);
// Inline the small shared stylesheet so the masthead paints without a second round trip.
const entry = fs.readFileSync("dist/index.html", "utf8");
const css = fs
  .readFileSync(
    "dist/" +
      files.find((f) => f.startsWith("assets/index-") && f.endsWith(".css")),
    "utf8",
  )
  .replaceAll("url(./", "url(./assets/");
fs.writeFileSync(
  "dist/index.html",
  entry
    .replace(/<link rel="stylesheet"[^>]*>/, () => "<style>" + css + "</style>")
    .replace('<script src="./boot.js"></script>', "")
    .replace("<title>", '<script async src="./boot.js"></script><title>'),
);
