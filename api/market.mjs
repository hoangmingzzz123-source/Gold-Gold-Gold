// Same-origin adapter for a closed set of public feeds, with bounded page sizes.
const products = new Set([
  "SJL1L10",
  "SJ9999",
  "DOHNL",
  "DOHCML",
  "DOJINHTV",
  "PQHN24NTT",
  "PQHNVM",
  "BTSJC",
  "BT9999NTT",
  "VIETTINMSJC",
  "VNGSJC",
]);
const sources = {
  gold: "https://www.vang.today/api/prices",
  backup: "https://giavang.now/api/prices",
  fx: "https://open.er-api.com/v6/latest/USD",
};
export function upstream(kind, id) {
  if (Object.hasOwn(sources, kind) && !id) return sources[kind];
  if (kind === "historyBackup" && products.has(id))
    return sources.backup + "?type=" + id + "&days=30";
  if (kind === "history" && products.has(id)) return sources.gold + "?type=" + id + "&days=30";
  if (kind === "quotes" || kind === "sessions") {
    const codes = id.split(",");
    if (
      codes.length > (kind === "sessions" ? 1 : 8) ||
      codes.some((code) => !/^[A-Z0-9]{1,10}$/.test(code))
    )
      return null;
    const query = new URLSearchParams({
      q: "code:" + codes.join(","),
      sort: "date:desc",
      size: String(kind === "sessions" ? 250 : codes.length === 1 ? 1 : codes.length * 4),
    });
    return "https://api-finfo.vndirect.com.vn/v4/stock_prices?" + query;
  }
  return null;
}
export default async function market(req, res) {
  const q = new URL(req.url, "http://localhost").searchParams;
  const kind = q.get("kind") || "";
  const source = upstream(kind, q.get("id") || "");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (!source || req.method !== "GET" || q.size > 2) {
    res.statusCode = req.method === "GET" ? 400 : 405;
    res.end("{}");
    return;
  }
  try {
    const r = await fetch(source, {
      signal: AbortSignal.timeout(kind.startsWith("history") ? 8800 : 6000),
      redirect: "error",
    });
    if (!r.ok) throw Error("Feed unavailable");
    const d = await r.json();
    const content = JSON.stringify(d);
    if (content.length > 500000) throw Error("Over size");
    res.setHeader(
      "Cache-Control",
      "public, max-age=0, s-maxage=" + (kind === "sessions" || kind === "history" ? 900 : 60),
    );
    res.end(content);
  } catch {
    res.statusCode = 502;
    res.end("{}");
  }
}
