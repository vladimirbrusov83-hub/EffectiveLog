// Runs after `next build`: writes out/sw.js with every file in out/ listed for
// precaching and a VERSION that changes whenever any of them does. See the
// comment at the top of public/sw.js.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const OUT = new URL("../out/", import.meta.url).pathname;
const SKIP = new Set(["sw.js", "404.html", "404/index.html"]);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const hash = createHash("sha256");
const urls = [];
let bytes = 0;
for (const file of walk(OUT).sort()) {
  const rel = relative(OUT, file).split(sep).join("/");
  if (SKIP.has(rel) || rel.endsWith(".map")) continue;
  const data = readFileSync(file);
  hash.update(rel).update(data);
  bytes += data.length;
  // out/log/index.html is served at /log/ — cache it under that address.
  urls.push("/" + rel.replace(/(^|\/)index\.html$/, "$1"));
}

const version = hash.digest("hex").slice(0, 12);
const template = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
const sw = template
  .replace('const VERSION = "dev";', `const VERSION = "${version}";`)
  .replace("const PRECACHE = [];", `const PRECACHE = ${JSON.stringify(urls, null, 0)};`);
if (sw === template) throw new Error("build-sw: placeholders not found in public/sw.js");
writeFileSync(join(OUT, "sw.js"), sw);
console.log(`sw.js ${version} — ${urls.length} files, ${(bytes / 1e6).toFixed(1)} MB precached`);
