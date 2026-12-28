import { isDay } from "./finance.ts";
export type Mark = { date: string; bid: number; fee: number; buyer: string };
export type Lot = {
  id: string;
  asset: "gold" | "stock";
  name: string;
  shop: string;
  qty: number;
  date: string;
  ask: number;
  fee: number;
  note: string;
  goal: string;
  watch?: number;
  hold: boolean;
  marks: Mark[];
  sale?: Mark;
};
export type Target = { id: string; name: string; amount: number; date: string };
export type Review = {
  id: string;
  name: string;
  date: string;
  days: 7 | 30;
  ask: number;
  fee: number;
  note: string;
  exit?: Mark;
};
export type Deposit = { id: string; name: string; shop: string; date: string; amount: number };
export type Book = {
  deposits?: Deposit[];
  v: 1;
  lots: Lot[];
  targets: Target[];
  reviews: Review[];
};
export const emptyBook = (): Book => ({ v: 1, lots: [], targets: [], reviews: [] });
export const dayShift = (date: string, n: number) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
export const due = (r: Review) => dayShift(r.date, r.days);
export const id = () => crypto.randomUUID();
export const cost = (l: Lot) => Math.round(l.qty * l.ask) + l.fee;
export const net = (q: number, m: Mark) => Math.round(q * m.bid) - m.fee;
export const lastMark = (l: Lot, d: string) => l.marks.find((m) => m.date === d);
export const heldOn = (l: Lot, d: string) => l.date <= d && (!l.sale || l.sale.date > d);
export const total = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
const num = (n: number, min = 0, max = 1e12) => Number.isSafeInteger(n) && n >= min && n <= max;
const text = (s: string, max = 64, optional = false) =>
  typeof s === "string" &&
  s.length <= max &&
  (optional || s.trim().length > 0) &&
  !/[\u0000-\u001f]/.test(s);
const day = (s: string) =>
  typeof s === "string" && s >= "1900-01-01" && s <= "2200-12-31" && isDay(s);
const tag = (s: string) => typeof s === "string" && /^[a-zA-Z0-9-]{1,64}$/.test(s);
const group = (a: { id: string }[], cap: number) =>
  Array.isArray(a) &&
  a.length <= cap &&
  a.every((x) => x && tag(x.id)) &&
  new Set(a.map((x) => x.id)).size === a.length;
const markOK = (m: Mark, q: number, from: string, to: string) =>
  !!m &&
  day(m.date) &&
  m.date >= from &&
  m.date <= to &&
  num(m.bid, 1, 1e9) &&
  num(m.fee) &&
  text(m.buyer) &&
  net(q, m) >= 0 &&
  net(q, m) <= 1e12;
// Validate the same boundaries before import and before every change.
export function validate(b: Book, today: string) {
  if (!b || b.v !== 1 || !group(b.lots, 500) || !group(b.targets, 50) || !group(b.reviews, 200))
    throw Error(
      "Sổ không đúng phiên bản, trùng mã hoặc vượt giới hạn 500 lô, 50 mục tiêu, 200 ghi chú.",
    );
  if (
    b.deposits !== undefined &&
    (!group(b.deposits, 200) ||
      !b.deposits.every(
        (d) => text(d.name) && text(d.shop) && day(d.date) && d.date <= today && num(d.amount, 1),
      ))
  )
    throw Error("Kiểm tra số dư tiết kiệm, tối đa 200 dòng.");
  if (!b.targets.every((t) => text(t.name) && num(t.amount, 1) && day(t.date)))
    throw Error("Kiểm tra lại tên, số tiền và ngày của mục tiêu.");
  if (
    !b.reviews.every(
      (r) =>
        text(r.name) &&
        day(r.date) &&
        r.date <= today &&
        [7, 30].includes(r.days) &&
        num(r.ask, 1, 1e9) &&
        num(r.fee) &&
        text(r.note, 240) &&
        (r.exit === undefined || markOK(r.exit, 1, due(r), today)),
    )
  )
    throw Error("Kiểm tra giá, phí, lý do và ngày xem lại.");
  for (const l of b.lots) {
    if (
      !text(l.name) ||
      !text(l.shop) ||
      !text(l.note, 240, true) ||
      typeof l.hold !== "boolean" ||
      !(l.goal === "" || b.targets.some((g) => g.id === l.goal))
    )
      throw Error("Điền tên, nơi mua và chọn mục tiêu hợp lệ.");
    if (l.watch !== undefined && !num(l.watch, 1, 1e9)) throw Error("Kiểm tra ngưỡng giá.");
    if (
      !day(l.date) ||
      l.date > today ||
      !num(l.ask, 1, 1e9) ||
      !num(l.fee) ||
      !(l.asset === "gold"
        ? num(l.qty * 2, 1, 20000)
        : l.asset === "stock" && num(l.qty, 1, 1e6)) ||
      cost(l) > 1e12
    )
      throw Error(
        "Ngày mua không được ở tương lai. Kiểm tra định lượng, giá và phí. Tối đa 1.000 tỷ đồng mỗi lô.",
      );
    if (l.sale !== undefined && !markOK(l.sale, l.qty, l.date, today))
      throw Error("Kiểm tra giá bán, phí và ngày bán sau khi mua.");
    if (
      !Array.isArray(l.marks) ||
      l.marks.length > 366 ||
      !l.marks.every((m) => markOK(m, l.qty, l.date, l.sale?.date ?? today)) ||
      new Set(l.marks.map((m) => m.date)).size !== l.marks.length
    )
      throw Error(
        "Giá thu lại phải nằm trong kỳ nắm giữ, mỗi ngày một giá, tối đa 366 mốc mỗi món. Phí không vượt số thu.",
      );
  }
  return b;
}
export function monthReport(lots: Lot[], end: string) {
  const start = end.slice(0, 7) + "-01",
    prev = dayShift(start, -1);
  const bought = lots.filter((l) => l.date >= start && l.date <= end);
  const sold = lots.filter((l) => l.sale && l.sale.date >= start && l.sale.date <= end);
  const missing: { l: Lot; date: string }[] = [];
  function value(d: string) {
    const list = lots.filter((l) => heldOn(l, d));
    const marked = list.map((l) => {
      const m = lastMark(l, d);
      if (!m) {
        missing.push({ l, date: d });
        return null;
      }
      return net(l.qty, m);
    });
    return marked.includes(null) ? null : total(marked as number[]);
  }
  const open = value(prev),
    close = value(end),
    spent = total(bought.map(cost)),
    received = total(sold.map((l) => net(l.qty, l.sale!)));
  const result = open === null || close === null ? null : close - open - spent + received;
  return { start, end, prev, open, close, spent, received, result, missing };
}
export function summary(lots: Lot[], date: string) {
  const active = lots.filter((l) => heldOn(l, date)),
    sold = lots.filter((l) => l.sale && l.sale.date <= date);
  const basis = total(active.map(cost)),
    realized = total(sold.map((l) => net(l.qty, l.sale!) - cost(l)));
  const marked = active.filter((l) => lastMark(l, date));
  const proceeds = total(marked.map((l) => net(l.qty, lastMark(l, date)!)));
  const missing = active.length - marked.length;
  return {
    active,
    sold,
    basis,
    realized,
    missing,
    worth: missing ? null : proceeds,
    floating: missing ? null : proceeds - basis,
  };
}
const groupKey = (lot: Lot) => JSON.stringify([lot.asset, lot.name, lot.shop]);
export function groupHoldings(active: Lot[]) {
  const groups = new Map<
    string,
    { first: Lot; key: string; qty: number; basis: number; count: number }
  >();
  for (const l of active) {
    const key = groupKey(l);
    const row = groups.get(key) ?? { first: l, key, qty: 0, basis: 0, count: 0 };
    row.qty += l.qty;
    row.basis += cost(l);
    row.count++;
    groups.set(key, row);
  }
  return [...groups.values()];
}
export const matchingLots = (lots: Lot[], selected: Lot) =>
  lots.filter((x) => !x.sale && groupKey(x) === groupKey(selected));
export function withMark(lots: Lot[], selected: Lot, m: Mark, batch: boolean) {
  const group = new Set(
    (batch ? matchingLots(lots, selected).filter((l) => l.date <= m.date) : [selected]).map(
      (l) => l.id,
    ),
  );
  let replaced = 0;
  const updated = lots.map((l) => {
    if (!group.has(l.id)) return l;
    if (lastMark(l, m.date)) replaced++;
    return { ...l, marks: [...l.marks.filter((x) => x.date !== m.date), m] };
  });
  return { lots: updated, count: group.size, replaced };
}
export function options(
  lots: Lot[],
  today: string,
  buyer: string,
  need: number,
  fee: number,
  byCount: boolean,
) {
  if (!num(need, 1) || !num(fee) || !buyer)
    throw Error("Chọn nơi thu mua, nhập số tiền dương và phí không âm.");
  const rows = lots.filter(
    (l) => l.asset === "gold" && !l.hold && heldOn(l, today) && lastMark(l, today)?.buyer === buyer,
  );
  if (rows.length > 16)
    throw Error("Tối đa 16 món mỗi lần tính. Đánh dấu giữ lại các món không muốn xét.");
  type Option = { items: Lot[]; qty: number; amount: number; gain: number };
  const best: Option[] = [];
  let high = 0;
  const compare = (a: Option, b: Option) =>
    (byCount ? a.items.length - b.items.length : a.qty - b.qty) ||
    a.amount - b.amount ||
    a.items.length - b.items.length ||
    a.qty - b.qty;
  function walk(i: number, items: Lot[], qty: number, amount: number, basis: number) {
    high = Math.max(high, amount);
    if (amount >= need) {
      best.push({ items: [...items], qty, amount, gain: amount - basis });
      best.sort(compare);
      if (best.length > 4) best.pop();
      return;
    }
    for (let j = i; j < rows.length; j++) {
      const l = rows[j];
      items.push(l);
      walk(j + 1, items, qty + l.qty, amount + net(l.qty, lastMark(l, today)!), basis + cost(l));
      items.pop();
    }
  }
  walk(0, [], 0, -fee, 0);
  return { best, rows, short: Math.max(0, need - high) };
}
// Only return XIRR for a conventional sequence with a unique root.
export function xirr(lots: Lot[], end: string) {
  const flows = new Map<string, number>();
  function add(d: string, a: number) {
    flows.set(d, (flows.get(d) ?? 0) + a);
  }
  for (const l of lots) {
    if (l.date > end) continue;
    add(l.date, -cost(l));
    if (l.sale && l.sale.date <= end) add(l.sale.date, net(l.qty, l.sale));
    else {
      const m = lastMark(l, end);
      if (!m) return null;
      add(end, net(l.qty, m));
    }
  }
  const f = [...flows].filter(([, v]) => v !== 0).sort(([a], [b]) => a.localeCompare(b));
  if (
    f.length < 2 ||
    f[0][1] >= 0 ||
    f.at(-1)![1] <= 0 ||
    f.some(([, v], i) => i > 0 && v < 0 && f[i - 1][1] > 0)
  )
    return null;
  const base = Date.parse(f[0][0]);
  if (Date.parse(f.at(-1)![0]) - base < 365 * 86400000) return null;
  const npv = (r: number) =>
    total(f.map(([date, n]) => n / (1 + r) ** ((Date.parse(date) - base) / 31536000000)));
  let lo = -0.9999,
    hi = 100;
  if (!(npv(lo) >= 0 && npv(hi) <= 0)) return null;
  for (let i = 0; i < 90; i++) {
    const mid = (lo + hi) / 2;
    if (npv(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
