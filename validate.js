import { readFileSync, statSync } from "node:fs";
import { keys, validate, paths } from "./src/schema.js";
const read = (p) => JSON.parse(readFileSync("public/" + p + ".json", "utf8"));
for (const d of [
  validate(Object.fromEntries(keys.map((k) => [k, read("data/" + k)]))),
  validate(read("demo/index")),
]) {
  for (const p of paths(d))
    if (!statSync("public/" + p).isFile()) throw Error(p);
  for (const l of d.lectures)
    if (l.lesson||l.pdf.startsWith("content/"))
      read("content/lectures/" + l.id + "/lecture");
}
for(const l of read("data/lectures").filter(x=>x.lesson)){
 if(!statSync("public/lessons/"+l.id+".js").isFile())throw Error(l.id)
}
