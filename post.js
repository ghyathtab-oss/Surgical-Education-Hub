import fs from "node:fs";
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
