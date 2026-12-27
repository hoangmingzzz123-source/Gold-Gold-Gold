import { fresh, pair, total, factors } from "./market.ts";

export const dayVN = (ms: number) => new Date(ms + 25200000).toISOString().slice(0, 10);
export const fmt = (v: number, places = 2) =>
  Number.isFinite(v) ? v.toLocaleString("vi-VN", { maximumFractionDigits: places }) : "—";
export const money = (v: number) => fmt(v, 0) + " ₫";
export const stamp = (ms: number) =>
  new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(ms);
export const shortDate = (date: string) => date.slice(8) + "/" + date.slice(5, 7);
export const isDay = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
export type Point = { date: string; buy: number; sell: number };
export type Quote = {
  id: string;
  name: string;
  buy: number;
  sell: number;
  asOf: number;
  source: string;
  check: "match" | "conflict" | "different-time" | "single" | "manual" | "board" | "archive";
};
export type Goal = {
  target: number;
  held: number | null;
  budget: number | null;
  cost: number | null;
  limit: number;
  priority: number;
  gap: number;
};
export const initial: Goal = {
  target: 3,
  held: null,
  budget: null,
  cost: null,
  limit: 13400000,
  priority: 13200000,
  gap: 350000,
};
export function validGoal(g: Goal) {
  const valid = (v: number | null) =>
    v === null || (Number.isSafeInteger(v) && v >= 0 && v <= 1e12);
  return (
    !!g &&
    typeof g.target === "number" &&
    Number.isInteger(g.target * 2) &&
    g.target > 0 &&
    g.target <= 10000 &&
    (g.held === null ||
      (typeof g.held === "number" &&
        Number.isInteger(g.held * 2) &&
        g.held >= 0 &&
        g.held <= 10000)) &&
    valid(g.budget) &&
    valid(g.cost) &&
    (g.cost === null || (!!g.held && g.cost > 0)) &&
    [g.limit, g.priority, g.gap].every((v) => v !== null && valid(v)) &&
    g.limit > g.priority &&
    g.priority >= 1e6 &&
    g.limit < 1e9
  );
}
export function isRecent(q: Quote, now: number, ttl: number) {
  return fresh(q.asOf, ttl, now) && dayVN(q.asOf) === dayVN(now);
}
export const stepQty = (g: Goal) => (g.target - (g.held ?? 0) === 0.5 ? 0.5 : 1);
export function advise(q: Quote | undefined, g: Goal, now: number, ttl: number, failed = false) {
  const reply = (title: string, detail: string, ok = false) => ({ title, detail, ok });
  if (!validGoal(g)) return reply("Kiểm tra kế hoạch", "Các mốc giá hoặc số lượng chưa hợp lệ.");
  if (g.held !== null && g.held >= g.target)
    return reply(
      "Đã đủ mục tiêu",
      "Số chỉ đã mua đạt mục tiêu. Không còn lượt mua theo kế hoạch này.",
    );
  if (!q || q.id !== "PQ" || !pair(q.buy, q.sell) || q.buy < 1e6 || q.sell >= 1e9 || failed)
    return reply("Chờ bảng giá Phú Quý", "Tải lại hoặc kiểm tra giá nhẫn trên trang của Phú Quý.");
  if (q.check === "conflict")
    return reply(
      "Hai bảng giá khác nhau",
      "Chưa thể đối chiếu. Hãy kiểm tra trực tiếp với Phú Quý.",
    );
  if (q.check === "archive" || !isRecent(q, now, ttl))
    return reply("Cần báo giá mới", "Giá đã quá hạn hoặc khác ngày. Chỉ dùng để xem lại chi phí.");
  const diff = q.sell - q.buy;
  if (q.check !== "match")
    return reply(
      "Cần đối chiếu giá",
      q.check === "manual"
        ? "Giá nhập tay chỉ dùng để tính thử."
        : "Hai bảng niêm yết chưa cùng giá và thời điểm.",
    );
  if (q.sell >= g.limit || diff > g.gap)
    return reply(
      "Chưa đạt điều kiện",
      [
        q.sell >= g.limit
          ? q.sell === g.limit
            ? "Giá bán đang bằng mức trần, cần thấp hơn."
            : "Giá bán cao hơn trần " + money(q.sell - g.limit) + "."
          : "",
        diff > g.gap ? "Chênh lệch vượt mức cho phép " + money(diff - g.gap) + "/chỉ." : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
  if (g.held === null || g.budget === null)
    return reply(
      "Đã khớp ngưỡng giá",
      "Điền số chỉ đã mua và ngân sách còn lại trước khi tính lượt tiếp theo.",
    );
  const qty = stepQty(g),
    outlay = Math.round(q.sell * qty);
  if (g.budget < outlay)
    return reply(
      "Chưa đủ ngân sách",
      "Còn thiếu " + money(outlay - g.budget) + " để mua " + fmt(qty) + " chỉ, chưa gồm phí.",
    );
  return reply(
    q.sell <= g.priority ? "Đạt mức ưu tiên" : "Trong vùng theo dõi",
    "Có thể cân nhắc " +
      fmt(qty) +
      " chỉ theo kế hoạch. Còn " +
      money(g.budget - outlay) +
      " trước phí. Kiểm tra lại giá và tình trạng còn hàng.",
    true,
  );
}
export function trade(
  q: Pick<Quote, "buy" | "sell">,
  qty: number,
  unit: keyof typeof factors,
  fees: number,
) {
  if (!pair(q.buy, q.sell) || !Number.isSafeInteger(fees) || fees < 0 || fees > 1e12) return null;
  const pay = total(q.sell, qty, unit),
    receive = total(q.buy, qty, unit);
  if (!pay || !receive || !Number.isSafeInteger(pay + fees)) return null;
  const loss = pay - receive + fees;
  const breakPrice = Math.ceil((pay + fees) / (qty * factors[unit]));
  return {
    pay,
    receive,
    loss,
    breakPrice,
    lossPct: (loss / pay) * 100,
    breakeven: (loss / receive) * 100,
  };
}
export function indicators(values: number[]) {
  if (!values.every((n) => Number.isFinite(n) && n > 0)) return { sma: null, rsi: null };
  const sma = values.length >= 200 ? values.slice(-200).reduce((a, b) => a + b, 0) / 200 : null;
  if (values.length < 15) return { sma, rsi: null };
  let up = 0,
    down = 0;
  for (let i = 1; i < values.length; i++) {
    const delta = values[i] - values[i - 1];
    const gain = Math.max(0, delta),
      loss = Math.max(0, -delta);
    if (i <= 14) {
      up += gain / 14;
      down += loss / 14;
    } else {
      up = (up * 13 + gain) / 14;
      down = (down * 13 + loss) / 14;
    }
  }
  return { sma, rsi: up + down === 0 ? null : (100 * up) / (up + down) };
}
export function replay(series: Point[], step = 7) {
  if (
    !series.length ||
    !Number.isInteger(step) ||
    step < 1 ||
    series.some(
      (p, i) =>
        !isDay(p.date) ||
        !pair(p.buy, p.sell) ||
        (i > 0 && Date.parse(p.date) - Date.parse(series[i - 1].date) !== 86400000),
    )
  )
    return null;
  const orders = series.filter((_, i) => i % step === 0);
  const spent = orders.reduce((sum, p) => sum + p.sell, 0);
  const value = orders.length * series[series.length - 1].buy;
  return { orders, spent, value, pnl: value - spent };
}

export function stockTrade(shares: number, price: number, cost: number, fees: number) {
  if (
    ![shares, price, cost, fees].every((v) => Number.isSafeInteger(v) && v >= 0) ||
    shares === 0 ||
    price === 0
  )
    return null;
  const gross = price * shares,
    basis = cost * shares;
  if (![gross, basis, basis + fees].every(Number.isSafeInteger)) return null;
  const net = gross - fees;
  return {
    gross,
    net,
    pnl: cost ? net - basis : null,
    breakPrice: cost ? Math.ceil((basis + fees) / shares) : null,
  };
}

export function convertGold(usd: number, fx: number) {
  const amount = (usd * fx) / factors.oz;
  return usd > 0 && fx > 0 && Number.isSafeInteger(Math.round(amount)) && amount >= 0.5
    ? amount
    : null;
}
