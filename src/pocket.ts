import { isDay, isRecent, type Quote, type Point } from "./finance.ts";
import { pair } from "./market.ts";
import { maxDrawdown } from "./labs.ts";
export type AlertRule = {
  direction: "buy" | "sell";
  threshold: number;
  gap: number;
  qty: number;
  budget: number;
};
export type Prefs = {
  friend: number;
  rule?: AlertRule;
  monthDay?: number;
  reviewed?: string;
  spread?: number;
  habit: number;
  days: string[];
  start: string;
};
export const pocketKey = "sv-pocket-v1";
const whole = (x: number, min = 0, max = 1e12) => Number.isSafeInteger(x) && x >= min && x <= max;
export const validRule = (r: AlertRule) =>
  !!r &&
  ["buy", "sell"].includes(r.direction) &&
  whole(r.threshold, 1e6, 1e9) &&
  whole(r.gap, 0, 1e9) &&
  whole(r.qty * 2, 1, 20000) &&
  whole(r.budget);
export const habits = [
  {
    title: "30 ngày để dành",
    period: 1,
    n: 30,
    task: "Dành một khoản vừa sức hoặc xem lại ngân sách.",
  },
  {
    title: "52 tuần tích lũy",
    period: 7,
    n: 52,
    task: "Cuối mỗi tuần, kiểm tra khoản dành dụm và điều chỉnh kế hoạch.",
  },
  {
    title: "7 ngày học cùng Bông",
    period: 1,
    n: 7,
    task: "Đọc một bài hoặc làm lại một câu hỏi bạn từng hiểu sai.",
  },
];
export const defaults = (today: string): Prefs => ({ friend: 0, habit: 0, days: [], start: today });
export function slot(start: string, date: string, habit: number) {
  return Math.floor((Date.parse(date) - Date.parse(start)) / (86400000 * habits[habit].period));
}
export function readPrefs(raw: string | null, today: string): Prefs {
  if (!raw) return defaults(today);
  try {
    const p = JSON.parse(raw) as Prefs;
    if (
      !p ||
      !whole(p.friend, 0, 4) ||
      (p.monthDay !== undefined && !whole(p.monthDay, 1, 28)) ||
      (p.spread !== undefined && !whole(p.spread, 0, 999999999)) ||
      (p.reviewed !== undefined &&
        (!p.monthDay ||
          typeof p.reviewed !== "string" ||
          !isDay(p.reviewed + "-01") ||
          p.reviewed > today.slice(0, 7))) ||
      !whole(p.habit, 0, habits.length - 1) ||
      !isDay(p.start) ||
      p.start > today ||
      (p.rule !== undefined && !validRule(p.rule)) ||
      !Array.isArray(p.days) ||
      p.days.length > habits[p.habit].n
    )
      throw Error();
    const seen = new Set<number>();
    for (const d of p.days) {
      const i = slot(p.start, d, p.habit);
      if (!isDay(d) || d > today || i < 0 || i >= habits[p.habit].n || seen.has(i)) throw Error();
      seen.add(i);
    }
    return p;
  } catch {
    return defaults(today);
  }
}
export function markDay(p: Prefs, today: string) {
  const i = slot(p.start, today, p.habit);
  if (i < 0 || i >= habits[p.habit].n || p.days.some((d) => slot(p.start, d, p.habit) === i))
    return p;
  return { ...p, days: [...p.days, today] };
}
export function verified(q: Quote | undefined, now: number, ttl: number): q is Quote {
  return (
    !!q &&
    q.id === "PQ" &&
    q.check === "match" &&
    ["phuquygroup.vn", "banggia.phuquygroup.vn"].includes(q.source) &&
    !!pair(q.buy, q.sell) &&
    q.buy >= 1e6 &&
    q.sell < 1e9 &&
    isRecent(q, now, Math.min(ttl, 30))
  );
}
export function inspect(q: Quote | undefined, r: AlertRule, now: number, ttl: number) {
  if (!validRule(r) || !verified(q, now, ttl)) return null;
  const buying = r.direction === "buy";
  const amount = Math.round((buying ? q.sell : q.buy) * r.qty);
  const tests = [buying ? q.sell < r.threshold : q.buy >= r.threshold, q.sell - q.buy <= r.gap];
  if (buying && r.budget > 0) tests.push(amount <= r.budget);
  return { amount, tests, hit: tests.every(Boolean), at: q.asOf };
}
export const clockVN = (t: number) => new Date(t + 25200000).toISOString().slice(11, 16);

export type Play = {
  index: number;
  cash: number;
  qty: number;
  fees: number;
  values: number[];
  history: string[];
};
export const capital = 100000000;
export const initialPlay = (): Play => ({
  index: 0,
  cash: capital,
  qty: 0,
  fees: 0,
  values: [capital],
  history: [],
});
export const worth = (s: Play, p: Point, fee: number) =>
  s.cash + Math.round(s.qty * p.buy) - Math.round((Math.round(s.qty * p.buy) * fee) / 100);
export function advance(
  s: Play,
  rows: Point[],
  act: "buy" | "sell" | "wait",
  qty: number,
  fee: number,
  stock: boolean,
) {
  const index = s.index + 1,
    p = rows[index];
  if (!p || !pair(p.buy, p.sell) || !Number.isFinite(fee) || fee < 0 || fee > 10)
    throw Error("Hết kỳ hoặc phí không hợp lệ.");
  const units = act === "wait" ? 0 : act === "buy" ? qty : -qty;
  if (act !== "wait" && !(stock ? whole(qty, 1, 1e6) : whole(2 * qty, 1, 20000)))
    throw Error(stock ? "Nhập số cổ phiếu nguyên dương." : "Nhập số chỉ theo bước 0,5.");
  if (s.qty + units < 0) throw Error("Lượng bán vượt số đang giữ.");
  const amount = Math.round(Math.abs(units) * (units > 0 ? p.sell : p.buy));
  const commission = Math.round((amount * fee) / 100);
  const execute = s.cash - (units > 0 ? amount : -amount) - commission >= 0;
  const next = {
    ...s,
    index,
    cash: execute ? s.cash - (units > 0 ? amount : -amount) - commission : s.cash,
    qty: s.qty + (execute ? units : 0),
    fees: s.fees + (execute ? commission : 0),
  };
  const label = !execute
    ? "Không đủ tiền tại mốc mới, bỏ lượt"
    : units === 0
      ? "Đứng ngoài"
      : (units > 0 ? "Mua " : "Bán ") +
        qty.toLocaleString("vi-VN") +
        (stock ? " CP" : " chỉ") +
        " · " +
        amount.toLocaleString("vi-VN") +
        " ₫ · phí " +
        commission.toLocaleString("vi-VN") +
        " ₫";
  return {
    ...next,
    history: [p.date + " · " + label, ...s.history],
    values: [...s.values, worth(next, p, fee)],
  };
}
export function performance(s: Play, rows: Point[], fee: number, stock: boolean) {
  const cost = rows[1]?.sell;
  const size = stock ? 1 : 0.5;
  let units = cost ? Math.floor(capital / (size * cost * (1 + fee / 100))) * size : 0;
  const spent = (q: number) =>
    Math.round(q * cost) + Math.round((Math.round(q * cost) * fee) / 100);
  if (units > 0 && spent(units) > capital) units -= size;
  const passive =
    s.index > 0
      ? worth({ ...s, qty: units, cash: capital - spent(units) }, rows[s.index], fee)
      : capital;
  return { passive, drawdown: maxDrawdown(s.values), gain: s.values[s.index] - capital };
}
// Level payment at end of month. Optional single prepayment immediately after installment k.
export function mortgage(
  principal: number,
  annual: number,
  months: number,
  k: number,
  extra: number,
  penalty: number,
) {
  if (
    !whole(principal, 1) ||
    !whole(months, 1, 480) ||
    !whole(k, 1, months) ||
    !whole(extra) ||
    ![annual, penalty].every((n) => Number.isFinite(n) && n >= 0 && n <= 100)
  )
    throw Error();
  const r = annual / 1200;
  const payment =
    r === 0 ? principal / months : (principal * r) / -Math.expm1(-months * Math.log1p(r));
  let owed = principal,
    interest = 0,
    paidEarly = 0,
    term = 0;
  for (let t = 1; t <= months && owed > 1e-6; t++) {
    const charge = owed * r;
    interest += charge;
    owed = Math.max(0, owed + charge - payment);
    if (t === k && t < months) {
      paidEarly = Math.min(extra, owed);
      owed -= paidEarly;
    }
    term = t;
  }
  const fee = (paidEarly * penalty) / 100;
  return {
    payment,
    paidEarly,
    fee,
    interest,
    term,
    saved: months * payment - principal - interest - fee,
  };
}
export function versus(
  cap: number,
  ask: number,
  exitBid: number,
  months: number,
  yearly: number,
  fees: number,
  lot: number,
) {
  if (
    !whole(cap, 1) ||
    !whole(ask, 1, 1e9) ||
    !whole(exitBid, 1, 1e9) ||
    !whole(months, 1, 360) ||
    ![0.5, 1].includes(lot) ||
    !whole(fees) ||
    fees >= cap ||
    !Number.isFinite(yearly) ||
    yearly < 0 ||
    yearly > 30
  )
    throw Error();
  const qty = Math.floor((cap - fees) / (lot * ask)) * lot;
  const left = qty ? cap - fees - Math.round(qty * ask) : cap;
  const deposit = cap * (1 + yearly / 100) ** (months / 12);
  return {
    qty,
    left,
    deposit,
    gold: left + Math.round(qty * exitBid),
    equal: qty ? Math.ceil((deposit - left) / qty) : null,
  };
}
