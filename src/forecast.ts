import { dayVN, fmt, isDay, money, type Point } from "./finance.ts";
import { clean } from "./validation.ts";

// Hyndman & Athanasopoulos, Forecasting: Principles and Practice, ch. 5.
// The choice of window, horizon and display safeguards belongs to this app.
export const methodURL = "https://otexts.com/fpp3/toolbox.html";
export const windowFor = (stock: boolean) => (stock ? 20 : 7);
export const horizonFor = (stock: boolean) => (stock ? 5 : 3);
export const minChecks = (stock: boolean) => (stock ? 30 : 10);
const days = (a: string, b: string) => (Date.parse(a) - Date.parse(b)) / 86400000;
export const dateLabel = (d: string) => d.split("-").reverse().join("/");
export function drift(first: number, last: number, n: number, h: number) {
  if (![first, last, n, h].every((x) => Number.isSafeInteger(x) && x > 0) || n < 2) return null;
  const estimate = last + h * ((last - first) / (n - 1));
  return estimate >= 1 && Number.isSafeInteger(Math.round(estimate)) ? estimate : null;
}

export function forecast(rows: Point[], today: string, stock: boolean, sell: boolean) {
  if (!isDay(today)) return null;
  const past = rows.filter((p) => p.date < today);
  const n = windowFor(stock),
    h = horizonFor(stock);
  if (
    past.length < n ||
    past.some((p, i) => !isDay(p.date) || (i > 0 && p.date <= past[i - 1].date))
  )
    return null;
  const series = past.slice(-n),
    start = series[0],
    end = series[n - 1];
  const side = sell ? "buy" : "sell";
  if (
    !clean(series, stock) ||
    days(today, end.date) > (stock ? 7 : 1) ||
    days(today, start.date) > (stock ? 45 : n)
  )
    return null;
  const first = start[side],
    last = end[side];
  const estimate = drift(first, last, n, h);
  if (estimate === null) return null;
  // Roll by one observation. Each forecast sees exactly n prices through origin t.
  // The two models are scored against the same target, never a partial day.
  let count = 0,
    total = 0,
    baseline = 0,
    correct = 0,
    directional = 0;
  for (let t = n - 1; t + h < past.length; t++) {
    const from = t - n + 1;
    if (
      !clean(past.slice(from, t + h + 1), stock) ||
      (stock && days(past[t].date, past[from].date) > 44)
    )
      continue;
    const current = past[t][side],
      target = past[t + h][side];
    const trial = drift(past[from][side], current, n, h);
    if (trial === null) continue;
    count++;
    total += Math.abs(trial - target);
    baseline += Math.abs(current - target);
    if (trial !== current) {
      directional++;
      if (Math.sign(trial - current) === Math.sign(target - current)) correct++;
    }
  }
  const mae = count ? total / count : null,
    naive = count ? baseline / count : null;
  const delta = estimate - last;
  const reason =
    count < minChecks(stock) || mae === null || naive === null
      ? "few"
      : mae >= naive
        ? "baseline"
        : Math.abs(delta) <= mae
          ? "noise"
          : "clear";
  const direction = reason !== "clear" ? "uncertain" : delta > 0 ? "up" : "down";
  const horizon = h + (stock ? " phiên" : " ngày");
  return {
    stock,
    sell,
    n,
    h,
    first,
    last,
    estimate,
    delta,
    percent: (delta / last) * 100,
    mae,
    naive,
    count,
    correct,
    directional,
    reason,
    direction,
    horizon,
    start: start.date,
    end: end.date,
    until: stock ? null : dayVN(Date.parse(end.date) + h * 86400000),
    column: stock ? "Đóng cửa điều chỉnh" : sell ? "Cửa hàng mua vào" : "Cửa hàng bán ra",
    label:
      direction === "up"
        ? "Nghiêng tăng"
        : direction === "down"
          ? "Nghiêng giảm"
          : "Chưa rõ xu hướng",
  };
}
export type Projection = NonNullable<ReturnType<typeof forecast>>;
export const percent = (x: number) => (x > 0 ? "+" : "") + fmt(x, 2) + "%";
export function caveat(f: Projection) {
  switch (f.reason) {
    case "few":
      return "Cần ít nhất " + minChecks(f.stock) + " lần kiểm tra. Hiện có " + f.count + ".";
    case "baseline":
      return "Drift chưa giảm được sai số so với giữ nguyên giá cuối.";
    case "noise":
      return "Mức thay đổi dự kiến chưa vượt sai số tuyệt đối trung bình.";
    default:
      return "Drift có sai số thấp hơn đối chứng và mức thay đổi lớn hơn sai số trung bình.";
  }
}
export function workedExample(f: Projection) {
  return (
    money(f.last) +
    " + " +
    f.h +
    " × (" +
    fmt(f.last, 0) +
    " − " +
    fmt(f.first, 0) +
    ") ÷ " +
    (f.n - 1) +
    " ≈ " +
    money(f.estimate)
  );
}
