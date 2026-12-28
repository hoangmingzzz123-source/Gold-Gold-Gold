// Generate the standalone Scriptable download from the same game used by Today.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const read = (name, encoding = "utf8") =>
  readFileSync(new URL("../" + name, import.meta.url), encoding);
const source = (name) => read("src/cat/" + name + ".js").replace("export function ", "function ");
export function widgetSource() {
  const page = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Mèo Thần Tài</title><style>${read("src/cat/theme.css")}</style></head>
<body>${read("src/cat/view.html")}
<script>
${source("model")}
${source("mount")}
mountCat(document, catGame(), "data:image/webp;base64,__ATLAS__", true);
</script></body></html>`;
  return read("scripts/MeoThanTai.template")
    .replace("__MODEL__", () => source("model"))
    .replace("__PAGE__", () => JSON.stringify(page))
    .replace("__ART__", () => read("public/bong.webp", "base64"));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL("../public/MeoThanTai.js", import.meta.url), widgetSource());
}
