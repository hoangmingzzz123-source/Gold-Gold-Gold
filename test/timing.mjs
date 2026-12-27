import assert from "node:assert/strict";
import test from "node:test";
import { dayVN, initial } from "../src/finance.ts";
import { datesBefore } from "../src/data.ts";
import { evaluate, validOrder, snapshot } from "../src/timing.ts";
const now = Date.parse("2026-12-25T10:00:00+07:00");
const order = { kind: "gold", code: "PQ", qty: 1, sell: false };
const quote = {
  id: "PQ",
  source: "phuquygroup.vn",
  buy: 12850000,
  sell: 13200000,
  asOf: now,
  check: "match",
};
const goal = { ...initial, held: 1, cost: 12850000, budget: 13200000 };
const pq = (o = {}, q = {}, g = {}, extra = {}) =>
  evaluate(
    { ...order, ...o },
    { gold: { ...quote, ...q }, history: [], ...extra },
    { ...goal, ...g },
    30,
    now,
  );
const fpt = { ...order, kind: "stock", code: "FPT", qty: 100 };
const points = (count, buy, sell = buy) =>
  datesBefore(dayVN(now), count).map((date) => ({ date, buy, sell }));
const shares = (sell = false, adjust = {}, history = points(20, 50000)) =>
  evaluate(
    { ...fpt, sell },
    {
      stock: {
        code: "FPT",
        price: 49000,
        adjusted: adjust.price ?? 49000,
        time: "10:00",
        asOf: now,
        ...adjust,
      },
      history,
    },
    goal,
    30,
    now,
  );

test("only supported products and reasonable, whole or half quantities", async () => {
  for (const qty of [0, NaN, -1, Infinity, 0.3, 10001])
    assert.equal(validOrder({ ...order, qty }), false);
  assert.equal(validOrder({ ...order, qty: 0.5 }), true);
  for (const qty of [0, 1.5, 1e6 + 1]) assert.equal(validOrder({ ...fpt, qty }), false);
  assert.equal(validOrder({ ...fpt, qty: 1 }), true);
  assert.equal(validOrder({ ...fpt, code: "FPT,HPG" }), false);
  await assert.rejects(snapshot({ ...order, code: "other" }, 30), /Invalid order/);
});
test("PQ estimates use the store's opposite side and quantity, and show roundtrip loss", () => {
  assert.equal(pq().value, 13200000);
  assert.equal(pq({ sell: true }).value, 12850000);
  assert.equal(pq({ sell: true, qty: 0.5 }).value, 6425000);
  assert.match(pq({ qty: 2 }).details.join(" "), /700\.000/);
  assert.equal(pq().matched, true);
  assert.equal(pq({ sell: true }).matched, true);
});
test("PQ buy plan enforces strict ceiling, budget, goal and a single chi at a time", () => {
  assert.equal(pq({}, { buy: 13050000, sell: 13400000 }, { budget: 20000000 }).matched, false);
  assert.equal(pq({}, { buy: 12849999 }).matched, false);
  for (const settings of [
    { budget: 13199999 },
    { held: null, cost: null },
    { budget: null },
    { held: 3 },
  ])
    assert.equal(pq({}, {}, settings).matched, false);
  assert.equal(pq({ qty: 2 }).matched, false);
  assert.match(pq({ qty: 3 }).title, /Vượt/);
  assert.equal(pq({ qty: 0.5 }).matched, false);
});
test("PQ sale uses cost per chi, rejects excess and unknown holdings", () => {
  const sell = { sell: true };
  assert.equal(pq(sell, {}, { held: 2, cost: 25700000 }).matched, true);
  assert.match(pq(sell, {}, { held: 2, cost: 25700001 }).title, /Chưa hòa vốn/);
  assert.match(pq(sell, {}, { cost: null }).title, /giá vốn/);
  assert.equal(pq({ ...sell, qty: 2 }).matched, false);
});
test("a quote loses eligibility as it expires, for either direction", () => {
  for (const sell of [true, false]) {
    for (const check of ["conflict", "different-time", "single", "manual", "archive", "board"]) {
      assert.equal(pq({ sell }, { check }).fresh, false);
      assert.equal(pq({ sell }, { check }).matched, false);
    }
    assert.equal(pq({ sell }, { asOf: now - 1799999 }).matched, true);
    assert.equal(pq({ sell }, { asOf: now - 1800000 }).matched, false);
    assert.equal(pq({ sell }, {}, {}, { archive: true }).matched, false);
  }
});
test("never borrow a quote from another order or calculate with invalid quotes", () => {
  for (const q of [
    { id: "SJ9999" },
    { buy: 15000000 },
    { sell: NaN },
    { asOf: now + 1 },
    { asOf: 0 },
  ])
    assert.equal(pq({}, q).value, undefined);
  for (const q of [{ code: "HPG" }, { price: Number.MAX_SAFE_INTEGER }, { price: -1 }])
    assert.equal(shares(false, q).value, undefined);
  assert.equal(evaluate(fpt, { history: [] }, goal, 30, now).value, undefined);
});
test("other gold compares the same side of exactly seven previous calendar days", () => {
  const history = points(7, 13000000, 13400000);
  const other = (sell, h = history, check = "single") =>
    evaluate(
      { ...order, code: "SJ9999", sell },
      { gold: { ...quote, id: "SJ9999", check }, history: h },
      goal,
      30,
      now,
    );
  assert.match(other(false).next, /13\.400\.000/);
  assert.match(other(true).next, /13\.000\.000/);
  assert.match(other(false, history, "board").title, /cửa hàng/);
  assert.match(
    other(false, [...history.slice(0, 6), { ...history[6], date: dayVN(now) }]).title,
    /Chưa đủ lịch sử/,
  );
  assert.match(other(false, [history[0], ...history.slice(0, 6)]).title, /Chưa đủ lịch sử/);
});
test("stock comparison is directional and makes no assumption of execution", () => {
  assert.equal(shares().value, 4900000);
  assert.match(shares().next, /chờ bán/);
  assert.match(shares().title, /thấp hơn trung bình 2%/);
  assert.match(shares(true).next, /chờ mua/);
  assert.equal(shares(true).title, shares().title);
  assert.match(shares(true, { price: 51000 }).title, /cao hơn trung bình 2%/);
  assert.match(shares().details.join(" "), /đóng cửa điều chỉnh/);
  assert.equal(shares().matched, false);
});
test("stock freshness cap, missing timestamps and insufficient or old history", () => {
  assert.equal(shares(false, { asOf: now - 899999 }).fresh, true);
  for (const row of [{ time: "" }, { asOf: now - 900000 }, { asOf: now - 86400000 }])
    assert.equal(shares(false, row).fresh, false);
  for (const h of [[], points(19, 40000), points(45, 40000).slice(0, 20)])
    assert.match(shares(false, {}, h).title, /Chưa đủ lịch sử/);
  const h = [...points(20, 50000), { date: dayVN(now), buy: 1, sell: 1 }];
  assert.match(shares(false, {}, h).next, /50\.000/);
});
