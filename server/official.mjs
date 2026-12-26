// Only parse the exact retail product and unit. Never infer Phú Quý from ticker prefixes.
const title = "Nhẫn tròn Phú Quý 999.9";
const clean = (s) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
export const vnDay = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 10);
const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
export function archiveDate(value, now) {
  if (!datePattern.test(value)) return false;
  const date = Date.parse(value + "T00:00:00+07:00");
  const end = Date.parse(vnDay(now) + "T00:00:00+07:00");
  return (
    Number.isFinite(date) && vnDay(date) === value && date < end && end - date <= 30 * 86400000
  );
}
export function readTable(html, kind, now, date) {
  const second = kind === "retail";
  const stamp = second
    ? clean(html).match(/Giá Cập Nhật Lần Cuối Vào Lúc (\d\d:\d\d) (\d\d)\/(\d\d)\/(\d{4})/i)
    : clean(html).match(/Giá vàng cập nhật lần cuối lúc (\d\d:\d\d) (\d\d)\/(\d\d)\/(\d{4})/i);
  let asOf;
  if (date) {
    if (
      !archiveDate(date, now) ||
      !clean(html).includes("Giá vàng ngày " + date.split("-").reverse().join("/"))
    )
      throw Error("Wrong archive date");
  } else {
    if (!stamp) throw Error("Missing time");
    const [, clock, d, m, y] = stamp;
    asOf = Date.parse(y + "-" + m + "-" + d + "T" + clock + ":00+07:00");
    if (!Number.isFinite(asOf) || asOf > now || vnDay(asOf) !== y + "-" + m + "-" + d)
      throw Error("Invalid time");
  }
  const found = [];
  for (const [table] of html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)) {
    const header = clean(table.split(/<tbody\b/i)[0]).toLowerCase();
    if (
      !header.includes(
        second
          ? "mua lẻ (đơn vị: đồng/chỉ) bán lẻ (đơn vị: đồng/chỉ)"
          : "mua vào (vnđ/chỉ) bán ra (vnđ/chỉ)",
      )
    )
      continue;
    for (const [row] of table.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)) {
      const cells = [...row.matchAll(/<td\b[^>]*>[\s\S]*?<\/td>/gi)].map((x) => x[0]);
      const i = cells.findIndex((c) => clean(c) === title);
      if (i < 0) continue;
      const values = cells.slice(i + 1, i + 3);
      if (
        values.length !== 2 ||
        !values[0].includes(second ? "text-buy" : "buy-price") ||
        !values[1].includes(second ? "text-sell" : "sell-price")
      )
        throw Error("Wrong order");
      const [buy, sell] = values
        .map(clean)
        .map((n) => (/^\d{1,3}(,\d{3}){2}$/.test(n) ? Number(n.replaceAll(",", "")) : NaN));
      if (!(buy >= 1000000 && sell >= buy && sell < 1e9)) throw Error("Invalid prices");
      found.push({ buy, sell, asOf, date });
    }
  }
  if (found.length !== 1) throw Error("Ambiguous product");
  return found[0];
}
async function request(url, kind, date) {
  const res = await fetch(url, { signal: AbortSignal.timeout(7800), redirect: "error" });
  if (!res.ok) throw Error("Upstream unavailable");
  const html = await res.text();
  if (html.length > 500000) throw Error("Unexpected page");
  return readTable(html, kind, Date.now(), date);
}
export async function current() {
  const [primary, retail] = await Promise.allSettled([
    request("https://phuquygroup.vn/", "main"),
    request("https://banggia.phuquygroup.vn/", "retail"),
  ]);
  if (primary.status === "rejected" && retail.status === "rejected") throw Error("No price");
  if (primary.status === "rejected")
    return { ...retail.value, source: "banggia.phuquygroup.vn", check: "single" };
  const a = primary.value;
  const b = retail.status === "fulfilled" ? retail.value : null;
  const check = !b
    ? "single"
    : a.buy !== b.buy || a.sell !== b.sell
      ? "conflict"
      : a.asOf !== b.asOf
        ? "different-time"
        : "match";
  return { ...a, source: "phuquygroup.vn", check };
}
export const historical = (date) =>
  request("https://phuquygroup.vn/XemLai?date=" + encodeURIComponent(date), "archive", date);
