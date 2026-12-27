export type Path = [string, number[]];
export type Case = [string, string, string[], number, string];
export type Workbook = { paths: Path[]; cases: Case[] };
export function compareGold(prices: number[], capital: number, spread: number, lot: number) {
  if (
    !prices.length ||
    ![0.5, 1].includes(lot) ||
    capital < 0 ||
    spread < 0 ||
    ![capital, spread, ...prices].every(Number.isSafeInteger) ||
    prices.some((p) => p <= spread)
  )
    throw RangeError();
  let cash = capital,
    qty = 0;
  const upfront = Math.floor(capital / (prices[0] * lot)) * lot;
  const reserve = capital - upfront * prices[0];
  const rows = prices.map((ask, i) => {
    const budget = Math.floor((capital * (i + 1)) / prices.length) - (capital - cash);
    const bought = Math.floor(budget / (ask * lot)) * lot;
    qty += bought;
    cash -= bought * ask;
    const bid = ask - spread;
    return {
      ask,
      bid,
      bought,
      qty,
      cash,
      once: reserve + upfront * bid,
      monthly: cash + qty * bid,
    };
  });
  return { rows, upfront, reserve, last: rows[rows.length - 1] };
}
export function plan(
  target: number,
  seed: number,
  monthly: number,
  months: number,
  rate: number,
  inflation: number,
) {
  if (
    ![target, seed, monthly, months, rate, inflation].every(Number.isFinite) ||
    Math.min(target, seed, monthly, inflation) < 0 ||
    rate <= -100 ||
    !Number.isInteger(months) ||
    months < 1 ||
    months > 360
  )
    throw RangeError();
  const r = Math.expm1(Math.log1p(rate / 100) / 12);
  const factor = r === 0 ? months : Math.expm1(Math.log1p(r) * months) / r;
  const end = seed * (1 + r) ** months;
  const cost = target * (1 + inflation / 100) ** (months / 12);
  const value = end + monthly * factor;
  return {
    cost,
    value,
    gap: value - cost,
    need: Math.max(0, Math.ceil((cost - end) / factor - 1e-7)),
  };
}
export function stress(
  cash: number,
  gold: number,
  shares: number,
  changeG: number,
  changeS: number,
  expense: number,
) {
  if (
    ![cash, gold, shares, changeG, changeS, expense].every(Number.isFinite) ||
    Math.min(cash, gold, shares, expense) < 0 ||
    Math.min(changeG, changeS) < -100
  )
    throw RangeError();
  const before = cash + gold + shares;
  const delta = (changeG * gold + changeS * shares) / 100;
  const after = before + delta;
  return {
    before,
    after,
    delta,
    short: Math.max(0, expense - cash),
    remaining: after - expense,
    rebound: delta < 0 && after > 0 ? (-100 * delta) / after : null,
  };
}
