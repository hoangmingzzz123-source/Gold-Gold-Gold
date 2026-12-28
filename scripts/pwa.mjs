// Full web build only. Never put responses from market/Plus APIs or user data in the cache.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const assets = readdirSync("dist/assets")
  .filter((x) => /\.(js|css|woff2)$/.test(x))
  .map((x) => "/assets/" + x);
const icons = readdirSync("dist")
  .filter((x) => /\.(svg|png|webmanifest|webp)$/.test(x) && !x.startsWith("story-"))
  .map((x) => "/" + x);
const files = ["/", ...assets, ...icons];
const worker = readFileSync("scripts/shell.js", "utf8");
const hash = createHash("sha256").update(worker);
for (const url of files)
  hash.update(url).update(readFileSync(url === "/" ? "dist/index.html" : "dist" + url));
writeFileSync(
  "dist/sw.js",
  worker
    .replace("__RELEASE__", hash.digest("hex").slice(0, 20))
    .replace("__SHELL__", JSON.stringify(files)),
);
