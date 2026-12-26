import { isDay, type Point, type Goal } from "./finance.ts";
import { pair } from "./market.ts";
const age = (a: string, b: string) => (Date.parse(a) - Date.parse(b)) / 86400000;
export function clean(rows: Point[], stock: boolean) {
  return rows.every(
    (r, i) =>
      isDay(r.date) &&
      pair(r.buy, r.sell) &&
      (!stock || r.buy === r.sell) &&
      (!i || (r.date > rows[i - 1].date && age(r.date, rows[i - 1].date) <= (stock ? 7 : 1))),
  );
}
export function reference(rows: Point[], date: string, stock: boolean, sell: boolean) {
  const n = stock ? 20 : 7,
    period = rows.slice(-n);
  if (!isDay(date) || period.length !== n || !clean(period, stock)) return null;
  const gap = age(date, period[n - 1].date);
  if (gap <= 0 || gap > (stock ? 7 : 1) || age(date, period[0].date) > (stock ? 45 : 7))
    return null;
  const sum = period.reduce((s, p) => s + (sell ? p.buy : p.sell), 0);
  return Number.isSafeInteger(sum) ? sum / n : null;
}
export const atLevel = (price: number, average: number, sell: boolean) =>
  sell ? price >= average : price <= average;
export type Outcome = { signal: string; entry: string; exit: string; met: boolean; change: number };
export function audit(rows: Point[], market: "stock" | "gold" | "PQ", sell: boolean, goal?: Goal) {
  const stock = market === "stock",
    pq = market === "PQ",
    lag = stock ? 5 : 7,
    start = pq ? 0 : stock ? 20 : 7;
  const windows: Outcome[] = [];
  if (pq && (sell || !goal)) return null;
  if (rows.some((p, i) => !isDay(p.date) || (i && p.date <= rows[i - 1].date))) return null;
  // Fixed non-overlapping periods. Commit to the decision before observing the next price.
  for (let t = start; t + 1 + lag < rows.length; t += lag + 1) {
    const signal = rows[t],
      avg = pq ? null : reference(rows.slice(t - start, t), signal.date, stock, sell);
    if (!clean(rows.slice(t, t + lag + 2), stock) || (!pq && !avg)) continue;
    const met = pq
      ? signal.sell < goal!.limit && signal.sell - signal.buy <= goal!.gap
      : atLevel(sell ? signal.buy : signal.sell, avg!, sell);
    const entry = rows[t + 1],
      exit = rows[t + 1 + lag];
    // Selling is compared with holding and selling later, never short selling.
    const change = sell ? (entry.buy - exit.buy) / entry.buy : (exit.buy - entry.sell) / entry.sell;
    windows.push({ signal: signal.date, entry: entry.date, exit: exit.date, met, change });
  }
  if (!windows.length) return null;
  const selected = windows.filter((w) => w.met),
    wins = (w: Outcome[]) => w.filter((v) => v.change > 0).length;
  const hits = wins(selected),
    count = selected.length,
    baseline = wins(windows),
    total = windows.length;
  const rate = count ? hits / count : null,
    mean = count ? selected.reduce((n, p) => n + p.change, 0) / count : null;
  return {
    windows,
    lag,
    hits,
    count,
    rate,
    mean,
    baseline,
    total,
    enough: count >= 20,
    caution: count < 20 || rate === null || rate <= baseline / total || mean === null || mean <= 0,
  };
}
