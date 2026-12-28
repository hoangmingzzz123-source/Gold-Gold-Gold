import { getJson, goldDefaults, record, pair, timestamp, parseGold } from "./market.ts";
import { dayVN, isDay, type Point, type Quote } from "./finance.ts";

export const pqName = "Nhẫn tròn Phú Quý 999.9";
export const catalog = [{ id: "PQ", name: pqName }, ...goldDefaults];
export const offline = typeof document !== "undefined" && !!document.getElementById("archived");
const snapshot = offline
  ? JSON.parse(document.getElementById("archived")?.textContent || "{}")
  : {};
export const sample = () => snapshot;
export function parseOfficial(d: unknown, now = Date.now()): Quote {
  if (
    !record(d) ||
    typeof d.buy !== "number" ||
    typeof d.sell !== "number" ||
    !pair(d.buy, d.sell) ||
    d.buy < 1e6 ||
    d.sell >= 1e9 ||
    (d.source !== "phuquygroup.vn" && d.source !== "banggia.phuquygroup.vn") ||
    typeof d.check !== "string" ||
    !["single", "match", "conflict", "different-time"].includes(d.check)
  )
    throw Error("Báo giá chưa xác định");
  return {
    id: "PQ",
    name: pqName,
    source: d.source,
    buy: d.buy,
    sell: d.sell,
    asOf: timestamp(d.asOf, now),
    check: offline ? "archive" : (d.check as Quote["check"]),
  };
}
export const official = async () =>
  parseOfficial(offline ? sample().pq : await getJson("/api/phu-quy", 10500));
export const storedBoard = () => parseGold(sample().board, "www.vang.today");
const cache = new Map<string, Promise<Point>>();
function dated(date: string) {
  if (cache.size > 35) cache.clear();
  if (!cache.has(date))
    cache.set(
      date,
      (async () => {
        const d = offline
          ? sample().history.find((x: Point) => x.date === date)
          : await getJson("/api/phu-quy?date=" + date, 9800);
        if (d?.date !== date || !pair(d.buy, d.sell) || d.buy < 1e6 || d.sell >= 1e9)
          throw Error("Bad archive");
        return { date, buy: d.buy, sell: d.sell };
      })().catch((e) => {
        cache.delete(date);
        throw e;
      }),
    );
  return cache.get(date)!;
}
export const datesBefore = (today: string, count: number) =>
  Array.from({ length: count }, (_, i) => dayVN(Date.parse(today) - (count - i) * 86400000));
export async function historyPQ(
  today: string,
  count: number,
  aborted: () => boolean,
  progress: (v: Point[]) => void,
) {
  const queue = datesBefore(today, count),
    rows: Point[] = [];
  let misses = 0;
  async function run() {
    while (queue.length && !aborted() && misses < 5) {
      try {
        rows.push(await dated(queue.pop()!));
        if (!aborted()) progress(rows.slice().sort((a, b) => a.date.localeCompare(b.date)));
      } catch {
        misses++;
      }
    }
  }
  await Promise.all([run(), run()]);
  if (!rows.length) throw Error("No history");
}
export function parseSeries(input: unknown, id: string, today: string) {
  if (
    !record(input) ||
    !goldDefaults.some((x) => x.id === id) ||
    input.success !== true ||
    input.type !== id ||
    !Array.isArray(input.history)
  )
    throw Error("Bad history");
  const map = new Map<string, Point>();
  for (const d of input.history) {
    const p = d?.prices?.[id];
    if (
      typeof d?.date !== "string" ||
      !isDay(d.date) ||
      d.date >= today ||
      !p ||
      !pair(p.buy, p.sell) ||
      p.buy < 1e7 ||
      p.sell >= 1e10 ||
      p.buy % 10 !== 0 ||
      p.sell % 10 !== 0 ||
      (p.currency && p.currency !== "VND")
    )
      continue;
    if (map.has(d.date)) throw Error("Duplicate day");
    map.set(d.date, { date: d.date, buy: p.buy / 10, sell: p.sell / 10 });
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}
const recent = new Map<string, { at: number; rows: Promise<{ data: Point[]; source: string }> }>();
async function fetchSeries(id: string, today: string) {
  for (const kind of ["history", "historyBackup"]) {
    try {
      const input = offline
        ? sample().other
        : await getJson("/api/market?kind=" + kind + "&id=" + encodeURIComponent(id), 10000);
      const data = parseSeries(input, id, today);
      if (data.length) return { data, source: kind === "history" ? "Vàng Today" : "giavang.now" };
    } catch {
      continue;
    }
  }
  throw Error("Missing history");
}
export function series(id: string, today: string, force = false) {
  const key = id + today;
  const found = recent.get(key);
  if (!force && found && Date.now() - found.at < 300000) return found.rows;
  const rows = fetchSeries(id, today).catch((error) => {
    recent.delete(key);
    throw error;
  });
  recent.set(key, { rows, at: Date.now() });
  return rows;
}
export function parseStockSeries(input: unknown, code: string, today: string) {
  if (!record(input) || !Array.isArray(input.data)) throw Error("Missing stock history");
  const map = new Map<string, Point>();
  for (const d of input.data) {
    if (
      !d ||
      d.code !== code ||
      d.type !== "STOCK" ||
      !isDay(d.date) ||
      d.date >= today ||
      !Number.isFinite(d.adClose) ||
      d.adClose <= 0
    )
      continue;
    if (map.has(d.date)) throw Error("Duplicate session");
    const price = Math.round(d.adClose * 1000);
    if (!Number.isSafeInteger(price) || price <= 0) continue;
    map.set(d.date, { date: d.date, buy: price, sell: price });
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}
export const stockSeries = async (code: string, today: string) =>
  parseStockSeries(
    offline
      ? sample().stockSeries
      : await getJson("/api/market?kind=sessions&id=" + encodeURIComponent(code)),
    code,
    today,
  );
