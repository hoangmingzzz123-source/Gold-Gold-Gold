import test from "node:test";
import assert from "node:assert/strict";
import { getGold, getStocks, parseGold, pair, fresh, total, timestamp } from "../src/market.ts";
const now = Date.parse("2026-12-26T12:00:00+07:00");
const row = { type_code: "SJ9999", buy: 129000000, sell: 132000000, update_time: now / 1000 };
const api = { success: true, data: [row] };
test("documented payload, duplicate and XAU", () => {
  const feed = parseGold(
    {
      ...api,
      data: [row, { ...row, update_time: now / 1000 - 60 }, { ...row, type_code: "XAUUSD" }],
    },
    "test",
    now,
  );
  assert.equal(feed.rows.length, 1);
  assert.equal(feed.rows[0].asOf, now);
});
test("legacy map and VND only", () => {
  const input = {
    success: true,
    timestamp: now,
    prices: { SJ9999: { currency: "VND", buy: 100000000, sell: 110000000 } },
  };
  assert.equal(parseGold(input, "test", now).rows[0].sell, 110000000);
  input.prices.SJ9999.currency = "USD";
  assert.throws(() => parseGold(input, "test", now));
});
test("reject bad data, inverted prices and missing quote time", () => {
  for (const value of [NaN, Infinity, -1, 0, "42", row.sell + 1])
    assert.throws(() => parseGold({ ...api, data: [{ ...row, buy: value }] }, "test", now));
  for (const value of [null, undefined, NaN, 0, now + 1, -1])
    assert.throws(() => timestamp(value, now));
  assert.throws(() =>
    parseGold({ ...api, current_time: now, data: [{ ...row, update_time: null }] }, "test", now),
  );
  assert.throws(() => parseGold({}, "test"));
});
test("TTL and plan boundaries", () => {
  assert.equal(fresh(now - 1800000, 30, now), false);
});
test("costs and units", () => {
  assert.equal(pair(2, 1), null);
  assert.equal(pair(100, 125).breakEven, 25);
  assert.equal(pair(100, 125).loss, 20);
  assert.equal(total(100, 3, "chi"), 300);
  assert.equal(total(100, 1, "luong"), 1000);
  assert.equal(total(37500000, 1, "oz"), 311034768);
});
test("fallback reports actual source", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) =>
    Response.json(
      url.includes("kind=gold")
        ? {}
        : { ...api, data: [{ ...row, update_time: Date.now() - 100 }] },
    ),
  );
  assert.equal((await getGold()).source, "giavang.now");
});
test("stock dates, symbol and unit", async (t) => {
  const stock = { code: "FPT", type: "STOCK", date: "2024-02-29", close: 92.5 };
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ data: [{ ...stock, date: "2024-02-30", close: 1 }, stock] }),
  );
  assert.equal((await getStocks(["FPT"]))[0].price, 92500);
});
