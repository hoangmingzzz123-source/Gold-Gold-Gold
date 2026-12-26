import assert from "node:assert/strict";
import test from "node:test";
import { advise, indicators, trade, replay, validGoal, initial, dayVN } from "../src/finance.ts";
import { parseStockSeries, parseSeries, parseOfficial, datesBefore } from "../src/data.ts";
import { parseGold, fresh, getGold, parseStocks } from "../src/market.ts";
const now = Date.parse("2026-12-26T10:15:00+07:00");
const quote = { id: "PQ", buy: 12850000, sell: 13200000, asOf: now, check: "match" };
const goal = { ...initial, held: 1, budget: 13200000 };
const matches = (q = {}, g = {}, failed = false) =>
  advise({ ...quote, ...q }, { ...goal, ...g }, now, 30, failed).ok;
test("strict ceiling, inclusive priority, inclusive spread", () => {
  assert.equal(matches(), true);
  assert.match(advise(quote, goal, now, 30).title, /ưu tiên/);
  assert.equal(matches({ buy: 13050000, sell: 13400000 }, { budget: 2e7 }), false);
  assert.equal(matches({ buy: 13050000, sell: 13399999 }, { budget: 2e7 }), true);
  assert.equal(matches({ buy: 12849999 }), false);
});
test("no suggestion for old, future, mismatched, manual or failed quotes", () => {
  for (const check of ["single", "manual", "archive", "different-time", "board", "conflict"])
    assert.equal(matches({ check }), false);
  for (const asOf of [now - 1800000, now + 1, NaN, 0]) assert.equal(matches({ asOf }), false);
  assert.equal(matches({ id: "PQHN24NTT" }), false);
  assert.equal(matches({ buy: 1.4e7 }), false);
  assert.equal(matches({}, {}, true), false);
  assert.equal(advise({ ...quote, asOf: now - 12 * 3600000 }, goal, now, 1440).ok, false);
  assert.equal(advise(undefined, goal, now, 30).ok, false);
});
test("no assumptions on holdings, budget or target", () => {
  for (const g of [
    { held: null },
    { budget: null },
    { budget: 13199999 },
    { held: 3 },
    { target: 1 },
    { held: -1 },
  ])
    assert.equal(matches({}, g), false);
  assert.equal(validGoal({ ...initial, limit: 1 }), false);
  assert.equal(validGoal({ ...initial, held: 0, cost: 500 }), false);
  assert.equal(validGoal({ ...goal, budget: Infinity }), false);
  assert.equal(validGoal(initial), true);
});
test("cost after both fees differs from breakeven percentage", () => {
  const t = trade({ buy: 12000000, sell: 12500000 }, 2, "chi", 200000);
  assert.equal(t.pay, 25000000);
  assert.equal(t.receive, 24000000);
  assert.equal(t.loss, 1200000);
  assert.equal(t.lossPct, 4.8);
  assert.equal(t.breakeven, 5);
  for (const n of [0, -1, NaN, Infinity]) assert.equal(trade(quote, n, "chi", 0), null);
  assert.equal(trade(quote, 1, "chi", -1), null);
});
test("Wilder RSI handles flat, rising, falling, mixed and short windows", () => {
  const up = Array.from({ length: 15 }, (_, k) => k + 1);
  assert.equal(indicators(up).rsi, 100);
  assert.equal(indicators(up.reverse()).rsi, 0);
  assert.equal(indicators(up.slice(0, 14)).rsi, null);
  assert.equal(indicators(Array(20).fill(5)).rsi, null);
  const mixed = Array.from({ length: 15 }, (_, i) => 10 + (i % 2));
  assert.equal(indicators(mixed).rsi, 50);
  assert.ok(Math.abs(indicators([...mixed, 11]).rsi - (100 * (0.5 * 13 + 1)) / 14) < 0.00001);
});
test("SMA200 uses last 200 only", () => {
  const prices = Array.from({ length: 201 }, (_, i) => i + 1);
  assert.equal(indicators(prices).sma, 101.5);
  assert.equal(indicators(prices.slice(0, 199)).sma, null);
  assert.equal(indicators([...prices, NaN]).sma, null);
});
test("weekly simulation pays ask, liquidates bid, rejects missing dates", () => {
  const data = datesBefore("2026-01-02", 8).map((date, i) => ({
    date,
    buy: 90 + i,
    sell: 100 + i,
  }));
  const result = replay(data);
  assert.equal(result.spent, 207);
  assert.equal(result.value, 194);
  assert.equal(result.pnl, -13);
  data.splice(2, 1);
  assert.equal(replay(data), null);
});
test("VN midnight and calendar arithmetic", () => {
  assert.equal(dayVN(Date.parse("2026-01-01T17:00Z")), "2026-01-02");
  assert.deepEqual(datesBefore("2024-03-02", 2), ["2024-02-29", "2024-03-01"]);
  for (const ttl of [0, 1.5, 1441, Infinity]) assert.equal(fresh(now, ttl, now), false);
});
test("archive excludes current day and wrong products", () => {
  const prices = { SJ9999: { buy: 120000000, sell: 123000000 } };
  const d = {
    type: "SJ9999",
    success: true,
    history: ["2026-12-26", "2026-12-25", "2026-02-31"].map((date) => ({ date, prices })),
  };
  assert.deepEqual(parseSeries(d, "SJ9999", dayVN(now)), [
    { date: "2026-12-25", buy: 12000000, sell: 12300000 },
  ]);
  assert.throws(() => parseSeries(d, "PQ", dayVN(now)));
});
test("adjusted price is separate from quote; reject malformed time", () => {
  const d = {
    code: "FPT",
    date: "2026-01-01",
    type: "STOCK",
    adClose: 45.5,
    close: 50,
    time: "25:00:00",
  };
  assert.equal(parseStockSeries({ data: [d] }, "FPT", dayVN(now))[0].sell, 45500);
  assert.deepEqual(parseStocks({ data: [d] }, ["FPT"]), []);
  assert.deepEqual(parseStockSeries({ data: [d] }, "MWG", dayVN(now)), []);
});
test("official response must have recognized source and valid bid", () => {
  assert.throws(() => parseOfficial(quote, now));
  assert.throws(() => parseOfficial({ ...quote, source: "phuquygroup.vn", buy: -1 }, now));
});
test("newer fallback wins over stale feed", async (t) => {
  const feed = (at) => ({
    success: true,
    data: [{ type_code: "SJ9999", buy: 120000000, sell: 123000000, update_time: at }],
  });
  t.mock.method(globalThis, "fetch", async (url) =>
    Response.json(feed(Date.now() - (url.includes("kind=gold") ? 3600000 : 1000))),
  );
  assert.equal((await getGold()).source, "giavang.now");
  assert.throws(() =>
    parseGold(
      {
        ...feed(now),
        data: [{ type_code: "SJ9999", buy: 1285000, sell: 1300000, update_time: now }],
      },
      "test",
      now,
    ),
  );
});
