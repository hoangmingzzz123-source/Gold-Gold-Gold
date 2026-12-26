import assert from "node:assert/strict";
import test from "node:test";
import { datesBefore } from "../src/data.ts";
import { initial } from "../src/finance.ts";
import { drift, forecast } from "../src/forecast.ts";
import { evaluate } from "../src/timing.ts";

const today = "2026-12-26";
const now = Date.parse(today + "T10:00:00+07:00");
const prices = (n, buy, sell = buy) =>
  datesBefore(today, n).map((date, i) => ({ date, buy: buy(i), sell: sell(i) }));
const rising = prices(
  21,
  (i) => 12700000 + 10000 * i,
  (i) => 13000000 + 10000 * i,
);
const falling = prices(
  21,
  (i) => 13100000 - 10000 * i,
  (i) => 13400000 - 10000 * i,
);
const quote = {
  id: "PQ",
  source: "phuquygroup.vn",
  buy: 12900000,
  sell: 13200000,
  asOf: now,
  check: "match",
};
const goal = { ...initial, held: 1, cost: 12800000, budget: 14000000 };
const ring = (history, sell = false, g = {}, q = {}, extra = {}) =>
  evaluate(
    { kind: "gold", code: "PQ", qty: 1, sell },
    { history, gold: { ...quote, ...q }, ...extra },
    { ...goal, ...g },
    30,
    now,
  );

test("Drift uses n-1 increments, unrounded estimates and valid inputs", () => {
  assert.equal(drift(13000000, 13300000, 7, 3), 13450000);
  assert.equal(drift(100, 99, 7, 3), 98.5);
  for (const args of [
    [0, 2, 3, 1],
    [100, 1, 2, 1],
    [1, 2, 1, 3],
    [1, 2, 7, 0],
    [NaN, 2, 5, 1],
    [1, Infinity, 2, 1],
    [1, 2, 3, 1.5],
  ])
    assert.equal(drift(...args), null);
});

test("gold uses the correct side, 3 calendar days and paired historical errors", () => {
  const rows = prices(
    21,
    (i) => 12700000 + 10000 * i,
    (i) => 13400000 - 10000 * i,
  );
  for (const sell of [false, true]) {
    const f = forecast(rows, today, false, sell);
    assert.equal(f.until, "2026-12-28");
    assert.equal(f.estimate, sell ? 12930000 : 13170000);
    assert.equal(f.direction, sell ? "up" : "down");
    assert.deepEqual([f.mae, f.naive, f.count, f.directional, f.correct], [0, 30000, 12, 12, 12]);
  }
});

test("today and future observations cannot change the projection or the backtest", () => {
  const extra = [today, "2026-12-27"].map((date) => ({ date, buy: 1, sell: 1 }));
  assert.deepEqual(
    forecast([...rising, ...extra], today, false, false),
    forecast(rising, today, false, false),
  );
  // Through day seven only 100 was known. At day ten both models miss by 20.
  const f = forecast(
    prices(10, (i) => (i < 7 ? 100 : 120)),
    today,
    false,
    false,
  );
  assert.deepEqual([f.count, f.mae, f.naive, f.directional, f.reason], [1, 20, 20, 0, "few"]);
});

test("no direction for missing or stale data, implausible pairs or duplicate dates", () => {
  for (const rows of [
    [],
    rising.slice(-6),
    rising.slice(0, -1),
    rising.filter((_, i) => i !== 17),
    [...rising, rising.at(-1)],
    rising.toReversed(),
    [...rising.slice(0, -1), { ...rising.at(-1), buy: 15000000 }],
  ]) {
    assert.equal(forecast(rows, today, false, false), null);
  }
  assert.equal(forecast(rising, "invalid", false, false), null);
  const gap = forecast(
    rising.filter((_, i) => i !== 10),
    today,
    false,
    false,
  );
  assert.equal(gap.count, 2);
  assert.equal(gap.reason, "few");
});

test("flat, underperforming or small projections remain inconclusive", () => {
  const flat = forecast(
    prices(21, () => 100),
    today,
    false,
    false,
  );
  assert.equal(flat.reason, "baseline");
  assert.equal(flat.directional, 0);
  const noisy = forecast(
    prices(21, (i) => 100 + (i % 5)),
    today,
    false,
    false,
  );
  assert.ok(noisy.mae > noisy.naive);
  assert.equal(noisy.direction, "uncertain");
  const small = forecast(
    prices(21, (i) => 100 + Math.min(14, i)),
    today,
    false,
    false,
  );
  assert.ok(small.mae < small.naive);
  assert.equal(small.reason, "noise");
  assert.equal(small.direction, "uncertain");
});
test("stock uses 20 adjusted closes and five subsequent observations, with at least 30 checks", () => {
  const rows = prices(54, (i) => 50000 + 100 * i);
  const f = forecast(rows, today, true, false);
  assert.deepEqual(
    [f.n, f.h, f.until, f.count, f.estimate, f.naive, f.mae, f.direction],
    [20, 5, null, 30, 55800, 500, 0, "up"],
  );
  assert.equal(forecast(rows.slice(1), today, true, true).reason, "few");
  assert.equal(forecast(rows.slice(-19), today, true, true), null);
  assert.equal(forecast(rising, today, true, true), null);
  assert.equal(forecast(rows, "2027-01-05", true, true), null);
});
test("an eligible plan can be delayed only when the projection also improves on the current quote", () => {
  for (const sell of [false, true]) {
    const wait = sell ? rising : falling;
    const result = ring(wait, sell);
    assert.equal(result.defer, true);
    assert.equal(result.matched, false);
    assert.match(result.timing, /niêm yết kế tiếp/);
    const favorable = ring(wait, sell, {}, sell ? { buy: 12930000 } : { sell: 13170000 });
    assert.equal(favorable.defer, false);
    assert.equal(favorable.matched, true);
    assert.match(favorable.timing, /10:30/);
    assert.equal(ring(wait, sell, {}, {}, { checkingHistory: true }).matched, false);
  }
});
test("a forecast never overrides a budget, holdings, an expired quote, or the selected product", () => {
  for (const r of [
    ring(rising, false, { budget: 100 }),
    ring(falling, true, { held: 0, cost: null }),
    ring(rising, false, { held: 3 }),
    ring(falling, true, {}, { asOf: now - 1800000 }),
    ring(falling, false, {}, { check: "conflict" }),
  ]) {
    assert.ok(r.trend);
    assert.equal(r.matched, false);
    assert.equal(r.defer, false);
    assert.ok(r.timing.length > 0);
  }
  for (const q of [{ id: "SJ9999" }, { check: "manual" }, { check: "archive" }])
    assert.equal(ring(rising, false, {}, q).trend, null);
  assert.equal(ring(rising, false, {}, {}, { archive: true }).trend, null);
  assert.equal(ring(rising, false, {}, {}, { gold: undefined }).trend, null);
});
test("stock reference is converted to the trade scale and is withheld without adjusted prices", () => {
  const check = (adjusted) =>
    evaluate(
      { kind: "stock", code: "FPT", qty: 100, sell: false },
      {
        stock: { code: "FPT", price: 40000, adjusted, asOf: now, time: "10:00" },
        history: prices(60, () => 25000),
      },
      initial,
      30,
      now,
    );
  assert.equal(check(20000).value, 4000000);
  assert.match(check(20000).next, /50\.000/);
  for (const v of [undefined, null, 0, -10, NaN]) {
    assert.match(check(v).title, /Cần giá điều chỉnh/);
    assert.doesNotMatch(check(v).next, /25\.000/);
  }
});
test("review clock respects seconds, local midnight and quote expiry", () => {
  const at = Date.parse(today + "T23:55:07+07:00");
  const check = (asOf, clock) =>
    evaluate(
      { kind: "gold", code: "PQ", qty: 1, sell: false },
      { gold: { ...quote, asOf }, history: rising },
      goal,
      30,
      clock,
    );
  assert.match(check(now + 7000, now + 7000).timing, /10:30:07/);
  assert.match(check(at, at).timing, /nửa đêm/);
  assert.equal(check(at, at + 5 * 60000).matched, false);
});
