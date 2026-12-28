// Serve only the compiled assets and the application routes on loopback.
import config from "./vercel.json" with { type: "json" };
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import prices from "./api/phu-quy.mjs";
import market from "./api/market.mjs";
import plus from "./api/plus.mjs";
const types = {
  webmanifest: "application/manifest+json",
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  css: "text/css",
  png: "image/png",
  webp: "image/webp",
  woff2: "font/woff2",
  svg: "image/svg+xml",
};
const port = Number(process.env.PORT || 4173);
const server = createServer(async (req, res) => {
  for (const header of config.headers[0].headers) res.setHeader(header.key, header.value);
  try {
    if (!["localhost:" + port, "127.0.0.1:" + port].includes(req.headers.host)) {
      res.writeHead(403).end();
      return;
    }
    const { pathname } = new URL(req.url, "http://localhost");
    if (pathname === "/api/phu-quy") return await prices(req, res);
    if (pathname === "/api/market") return await market(req, res);
    if (pathname === "/api/plus") return await plus(req, res);
    const file = pathname === "/" ? "/index.html" : pathname;
    if (
      req.method !== "GET" ||
      !/^\/(?:assets\/)?[\w-]+\.(html|webmanifest|js|css|woff2|webp|svg|png)$/.test(file)
    ) {
      res.writeHead(404).end();
      return;
    }
    const buf = await readFile(new URL("./dist" + file, import.meta.url));
    res
      .writeHead(200, {
        "Content-Type": types[file.split(".").at(-1)],
        "X-Content-Type-Options": "nosniff",
      })
      .end(buf);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(port, "127.0.0.1", () => console.log("Sổ Vàng · http://127.0.0.1:" + port));
