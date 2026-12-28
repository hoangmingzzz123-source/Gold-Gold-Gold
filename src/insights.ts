import { isDay, isRecent, dayVN, type Point, type Quote } from "./finance.ts";
import { pair } from "./market.ts";
import { verified } from "./pocket.ts";
import { cost, net, dayShift, type Lot } from "./ledger.ts";

export const rings = ["PQ", "SJ9999"];
export const bars = ["SJL1L10", "DOHNL", "DOHCML", "PQHNVM", "BTSJC", "VIETTINMSJC", "VNGSJC"];
const good = (p: Pick<Point, "buy" | "sell">) =>
  !!pair(p.buy, p.sell) && p.buy >= 1e6 && p.sell < 1e9;
export function comparePrices(
  rows: Quote[],
  ids: string[],
  buying: boolean,
  now: number,
  ttl: number,
  failed: boolean,
  pqFailed: boolean,
) {
  const eligible = rows.filter(
    (q) =>
      ids.includes(q.id) &&
      (q.id === "PQ"
        ? !pqFailed && verified(q, now, ttl)
        : !failed && q.check === "single" && good(q) && isRecent(q, now, Math.min(ttl, 30))),
  );
  const latest = Math.max(...eligible.map((q) => q.asOf));
  return eligible
    .filter((q) => latest - q.asOf <= 600000)
    .sort((a, b) => (buying ? a.sell - b.sell : b.buy - a.buy));
}
export function lotBalance(l: Lot, fee: number) {
  if (!Number.isSafeInteger(fee) || fee < 0 || fee > 1e12) throw Error("Phí không hợp lệ");
  // Proceeds round per lot to the nearest VND, halves up, as in net().
  return Math.ceil((2 * (cost(l) + fee) - 1) / (2 * l.qty));
}
export function goldFlow(lots: Lot[], today: string) {
  const gold = lots.filter((l) => l.asset === "gold");
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(today.slice(0, 7) + "-01");
    d.setUTCMonth(d.getUTCMonth() - i);
    const key = d.toISOString().slice(0, 7);
    const buys = gold.filter((l) => l.date.startsWith(key) && l.date <= today);
    const sales = gold.filter((l) => l.sale && l.sale.date.startsWith(key) && l.sale.date <= today);
    const sum = (list: Lot[], f: (l: Lot) => number) => list.reduce((a, x) => a + f(x), 0);
    return {
      key,
      bought: sum(buys, (l) => l.qty),
      sold: sum(sales, (l) => l.qty),
      paid: sum(buys, cost),
      collected: sum(sales, (l) => net(l.qty, l.sale!)),
      realized: sum(sales, (l) => net(l.qty, l.sale!) - cost(l)),
    };
  });
}
export function weekly(rows: Point[], today: string) {
  const map = new Map(rows.map((p) => [p.date, p]));
  if (!isDay(today) || map.size !== rows.length) return [];
  for (let offset = 1; offset <= 7; offset++) {
    const days = Array.from({ length: 4 }, (_, i) => dayShift(today, (i - 3) * 7 - offset));
    if (days.every((d) => map.has(d) && good(map.get(d)!))) return days.map((d) => map.get(d)!);
  }
  return [];
}
export function dca(rows: Point[], deposit: number, lot: number, fee: number, exitFee: number) {
  if (
    !rows.length ||
    rows.length > 60 ||
    !rows.every(good) ||
    ![0.5, 1].includes(lot) ||
    ![deposit, fee, exitFee].every((x) => Number.isSafeInteger(x) && x >= 0 && x <= 1e10) ||
    deposit === 0
  )
    throw Error("Kiểm tra tiền góp, phí và đơn giá.");
  let cash = 0,
    qty = 0,
    spent = 0,
    fees = 0;
  const steps = rows.map((p) => {
    cash += deposit;
    const units = Math.max(0, Math.floor((cash - fee) / (lot * p.sell))) * lot;
    const outlay = units ? Math.round(units * p.sell) + fee : 0;
    qty += units;
    cash -= outlay;
    spent += outlay;
    if (units) fees += fee;
    return { ...p, units, cash, outlay };
  });
  const contributed = rows.length * deposit;
  const proceeds = qty ? Math.round(qty * rows[rows.length - 1].buy) - exitFee : 0;
  if (proceeds < 0) throw Error("Phí bán cao hơn số thu.");
  return {
    steps,
    qty,
    spent,
    cash,
    fees,
    contributed,
    end: cash + proceeds,
    result: cash + proceeds - contributed,
    avg: qty ? spent / qty : null,
  };
}
export function movement(q: Quote | undefined, rows: Point[], now: number, ttl: number) {
  if (!verified(q, now, ttl)) return null;
  const today = dayVN(now);
  const prev = rows.find((p) => p.date === dayShift(today, -1));
  if (!prev || !good(prev)) return null;
  const diff = q.sell - prev.sell,
    bidDiff = q.buy - prev.buy;
  const week = Array.from({ length: 7 }, (_, i) =>
    rows.find((p) => p.date === dayShift(today, -1 - i)),
  );
  const avg = week.every((p) => p && good(p)) ? week.reduce((a, p) => a + p!.sell, 0) / 7 : null;
  return { diff, bidDiff, gapDiff: diff - bidDiff, pct: (diff / prev.sell) * 100, avg };
}
export function dueDate(today: string, day: number, done?: string) {
  if (!isDay(today) || !Number.isInteger(day) || day < 1 || day > 28)
    throw Error("Chọn ngày 1–28.");
  const d = new Date(today.slice(0, 7) + "-" + String(day).padStart(2, "0"));
  if (done === today.slice(0, 7)) d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString().slice(0, 10);
}
export function calendar(today: string, day: number, done?: string) {
  let date = dueDate(today, day, done);
  if (date < today) date = dueDate(today, day, today.slice(0, 7));
  const start = date.replaceAll("-", "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//So Vang//Plan//VI",
    "BEGIN:VEVENT",
    "UID:sv-review-" + day + "@local",
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
    "DTSTART;VALUE=DATE:" + start,
    "RRULE:FREQ=MONTHLY;COUNT=12",
    "SUMMARY:Xem lại kế hoạch tích lũy",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:PT9H",
    "DESCRIPTION:Xem lại kế hoạch",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
