import { archiveDate, current, historical } from "../server/official.mjs";
const pending = new Map();
export default async function prices(req, res) {
  const url = new URL(req.url, "http://localhost");
  const date = url.searchParams.get("date");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (
    req.method !== "GET" ||
    (url.search && (!date || !archiveDate(date, Date.now()) || url.search !== "?date=" + date))
  ) {
    res.statusCode = req.method === "GET" ? 400 : 405;
    res.end("{}");
    return;
  }
  try {
    if (!pending.has(date))
      pending.set(
        date,
        (date ? historical(date) : current()).finally(() => pending.delete(date)),
      );
    const result = await pending.get(date);
    res.setHeader(
      "Cache-Control",
      date ? "public, max-age=3600, s-maxage=21600" : "public, max-age=0, s-maxage=60",
    );
    res.end(JSON.stringify(result));
  } catch {
    res.statusCode = 502;
    res.end("{}");
  }
}
