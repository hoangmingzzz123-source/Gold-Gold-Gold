import { readFileSync, readdirSync, existsSync, writeFileSync, rmSync } from "node:fs";
import { strict as assert } from "node:assert";
const dir = "dist-academy";
for (const f of readdirSync(dir)) if (/^story-\d+\.webp$/.test(f)) rmSync(dir + "/" + f);
for (const file of [
  "so-vang.webmanifest",
  "SoVangWidget.js",
  "MeoThanTai.js",
  "bong.webp",
  "party.webp",
])
  rmSync(dir + "/" + file, { force: true });
writeFileSync(
  dir + "/index.html",
  readFileSync(dir + "/index.html", "utf8").replace(/<link rel="manifest"[^>]*>/g, ""),
);
const files = readdirSync(dir + "/assets").filter((file) => file.endsWith(".js"));
const js = files.map((file) => readFileSync(dir + "/assets/" + file, "utf8")).join("\n");
assert.ok(files.length > 0);
assert.match(js, /Chiếc nhẫn vừa mua/);
assert.match(js, /Chiếc chìa khóa bí mật/);
assert.doesNotMatch(
  js,
  /\/api\/plus|\/api\/market|\/api\/phu-quy|open\.er-api\.com|localStorage|sessionStorage|api\.openai\.com|generativelanguage\.googleapis\.com|Chỉnh kế hoạch|Xem gợi ý/,
);
assert.equal(existsSync(dir + "/api"), false);
const cfg = JSON.parse(readFileSync("vercel.json", "utf8"));
delete cfg.functions;
delete cfg.buildCommand;
const csp = cfg.headers[0].headers.find((header) => header.key === "Content-Security-Policy");
csp.value = csp.value.replace(/connect-src [^;]+/, "connect-src 'none'");
assert.ok(csp.value.includes("connect-src 'none'"));
writeFileSync(dir + "/vercel.json", JSON.stringify(cfg, null, 2));
console.log("Bản học tập tĩnh đã qua kiểm tra. Chỉ phân phối nội dung thư mục dist-academy.");
