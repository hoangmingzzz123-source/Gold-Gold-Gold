import assert from "node:assert/strict";
import test from "node:test";
import { audit, reference } from "../src/validation.ts";
import { stockTrade, convertGold, initial, trade } from "../src/finance.ts";
import { datesBefore } from "../src/data.ts";
import { evaluate } from "../src/timing.ts";
import { parseStocks } from "../src/market.ts";

const series = (n = 27) =>
  datesBefore("2026-12-25", n).map((date) => ({ date, buy: 100, sell: 100 }));
test("reference omits the signal date and rejects missing gold days", () => {
  const a = series(7);
  assert.equal(reference(a, "2026-12-25", false, false), 100);
  assert.equal(reference(a, "2026-12-24", false, false), null);
  a[0].date = "2026-12-01";
  assert.equal(reference(a, "2026-12-25", false, false), null);
});
test("stock decision precedes entry by one session and exit by six", () => {
  const a = series();
  a[20].buy = a[20].sell = 90;
  a[21].buy = a[21].sell = 110;
  const r = audit(a, "stock", false);
  assert.equal(r.count, 1);
  assert.equal(r.hits, 0);
  assert.equal(r.windows[0].change, -10 / 110);
  assert.equal(r.windows[0].entry, a[21].date);
  a[26].buy = a[26].sell = 121;
  const higher = audit(a, "stock", false);
  assert.equal(higher.count, 1);
  assert.equal(higher.hits, 1);
  assert.equal(higher.rate, 1);
  assert.equal(higher.enough, false);
  assert.equal(higher.caution, true);
  assert.equal(audit(a.slice(0, 26), "stock", false), null);
});
test("non-overlap, no double counting flat prices as wins", () => {
  const a = series(45),
    r = audit(a, "stock", false);
  assert.equal(r.count, 4);
  assert.equal(r.hits, 0);
  assert.equal(r.windows[0].exit, r.windows[1].signal);
  assert.ok(r.windows[1].entry > r.windows[0].exit);
  assert.equal(audit(a, "stock", true).hits, 0);
});
test("selling now vs waiting in a declining market", () => {
  const a = series();
  a[26].buy = a[26].sell = 80;
  assert.equal(audit(a, "stock", true).mean, 0.2);
  assert.equal(audit(a, "stock", false).mean, -0.2);
  a[20].buy = a[20].sell = 110;
  assert.equal(audit(a, "stock", false).rate, null);
  assert.equal(audit(a, "stock", true).hits, 1);
});
test("exclude duplicate dates, invalid prices, long breaks and torn series", () => {
  const a = series();
  a[5].date = a[4].date;
  assert.equal(audit(a, "stock", false), null);
  const b = series();
  b[22].buy = NaN;
  assert.equal(audit(b, "stock", false), null);
  const c = series(37);
  c.splice(21, 10);
  assert.equal(audit(c, "stock", false), null);
});
test("gold pays the ask then exits at bid, including the spread", () => {
  const a = series(16).map((p) => ({ ...p, buy: 97 }));
  a[15].sell = 102;
  a[15].buy = 99;
  assert.equal(audit(a, "gold", false).mean, -0.01);
  assert.equal(audit(a, "gold", false).hits, 0);
  assert.equal(audit(a, "gold", true).hits, 0);
  assert.equal(audit(a, "PQ", true, initial), null);
});
test("PQ audit respects strict price ceiling and inclusive spread", () => {
  const a = series(9).map((p) => ({ ...p, buy: 13050000, sell: 13400000 }));
  assert.equal(audit(a, "PQ", false, initial).count, 0);
  a[0].buy--;
  a[0].sell--;
  assert.equal(audit(a, "PQ", false, initial).count, 1);
  a[0].buy--;
  assert.equal(audit(a, "PQ", false, initial).count, 0);
});
test("match on adjusted close, calculate cash with original quote", () => {
  const row = {
    code: "FPT",
    type: "STOCK",
    date: "2026-12-25",
    time: "10:00:00",
    close: 0.2,
    adClose: 0.09,
  };
  const order = { kind: "stock", qty: 10, sell: false, code: "FPT" };
  const check = (x) => {
    const stock = parseStocks({ data: [x] }, ["FPT"])[0];
    return evaluate(order, { stock, history: series(20) }, initial, 30, stock.asOf);
  };
  const r = check(row);
  assert.equal(r.value, 2000);
  assert.match(r.title, /thấp hơn trung bình/);
  assert.match(check({ ...row, adClose: null }).title, /Cần giá điều chỉnh/);
});
test("net proceeds and cost include each fee once and reject unsafe amounts", () => {
  assert.deepEqual(stockTrade(100, 51000, 50000, 15000), {
    gross: 5100000,
    net: 5085000,
    pnl: 85000,
    breakPrice: 50150,
  });
  assert.equal(stockTrade(3, 100, 80, 1).breakPrice, 81);
  assert.equal(stockTrade(1, 100, 0, 1).pnl, null);
  for (const n of [0, -2, 1.5, Infinity, Number.MAX_SAFE_INTEGER])
    assert.equal(stockTrade(n, 20, 15, 2), null);
  assert.equal(trade({ buy: 12000000, sell: 12500000 }, 2, "chi", 200000).breakPrice, 12600000);
});
test("troy ounce converts to a chi and rejects invalid factors", () => {
  assert.equal(Math.round(convertGold(3110.34768, 25000)), 9375000);
  for (const n of [0, NaN, Infinity, -1]) assert.equal(convertGold(2000, n), null);
});
