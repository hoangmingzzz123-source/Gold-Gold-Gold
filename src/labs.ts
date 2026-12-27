export type Path = [string, number[]];
export type Case = [string, string, string[], number, string];
export type Workbook = { paths: Path[]; cases: Case[]; stories?: import("./Manga").Story[] };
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

// Positive magnitude. Cash on day zero counts as the first peak.
export function maxDrawdown(values: number[]) {
  if (!values.length || !(values[0] > 0) || values.some((n) => !Number.isFinite(n) || n < 0))
    throw RangeError();
  let peak = values[0],
    max = 0;
  for (const value of values) {
    peak = Math.max(value, peak);
    max = Math.max(max, 1 - value / peak);
  }
  return max;
}
export type Scenario = {
  capital: number;
  start: number;
  spread: number;
  limit: number;
  up: number;
  down: number;
  chance: number;
  lot: number;
};
export const sample: Scenario = {
  capital: 40e6,
  start: 132e5,
  spread: 35e4,
  limit: 129e5,
  up: 4,
  down: 4,
  chance: 50,
  lot: 0.5,
};
export function simulate(
  { capital, start, spread, limit, up, down, chance, lot }: Scenario,
  seed = 42,
) {
  if (
    ![capital, start, spread, limit, up, down, chance].every(Number.isSafeInteger) ||
    Math.min(capital, start, limit) < 1 ||
    Math.max(capital, start, limit) > 1e12 ||
    Math.min(spread, up, down, chance) < 0 ||
    chance > 100 ||
    Math.max(up, down) > 25 ||
    ![0.5, 1].includes(lot)
  )
    throw RangeError();
  // Simulate one year, starting today. Reject even a hypothetical all-down path with nonpositive bid.
  const move = (price: number, rate: number) => Math.round((price * (100 + rate)) / 100);
  let low = start;
  for (let i = 0; i < 12; i++) low = move(low, -down);
  if (low <= spread) throw RangeError();
  // Reproducible common random numbers for all policies. Never used for authentication.
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const samples = ["Mua một lần", "Chia đều", "Chờ giá"].map((name) => ({
    name,
    final: [] as number[],
    loss: [] as number[],
    idle: 0,
  }));
  for (let i = 0; i < 1000; i++) {
    let ask = start;
    const prices: number[] = [];
    for (let t = 0; t < 12; t++) {
      prices.push(ask);
      ask = move(ask, random() * 100 < chance ? up : -down);
    }
    const { rows, upfront, reserve, last } = compareGold(prices, capital, spread, lot);
    const trigger = prices.findIndex((p) => p <= limit);
    const qty = trigger === -1 ? 0 : Math.floor(capital / (prices[trigger] * lot)) * lot;
    const cash = qty ? capital - qty * prices[trigger] : capital;
    const end = ask - spread;
    const paths = [
      [...rows.map((r) => r.once), reserve + end * upfront],
      [...rows.map((r) => r.monthly), last.cash + end * last.qty],
      [...rows.map((r, t) => (t < trigger ? capital : cash + qty * r.bid)), cash + end * qty],
    ];
    const sizes = [upfront, last.qty, qty];
    paths.forEach((path, j) => {
      samples[j].final.push(path.at(-1)!);
      samples[j].loss.push(maxDrawdown([capital, ...path]));
      if (!sizes[j]) samples[j].idle++;
    });
  }
  return samples.map(({ name, final, loss, idle }) => {
    final.sort((a, b) => a - b);
    loss.sort((a, b) => a - b);
    const median = (xs: number[]) => (xs[499] + xs[500]) / 2;
    return {
      name,
      idle,
      low: final[99],
      median: median(final),
      high: final[899],
      below: final.filter((v) => v < capital).length,
      drawdown: median(loss),
    };
  });
}
