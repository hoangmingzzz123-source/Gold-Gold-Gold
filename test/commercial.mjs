import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { clearLocal, readLocal, goalKey, ttlKey, legacyKey } from "../src/privacy.ts";
import { initial } from "../src/finance.ts";
import { datesBefore, parseSeries, parseStockSeries } from "../src/data.ts";
import { parseGold, parseStocks } from "../src/market.ts";
import market, { publicPrices, upstream } from "../api/market.mjs";
import { evaluate } from "../src/timing.ts";

const store = (map) => ({
  getItem: (key) => map.get(key) ?? null,
  removeItem: (key) => map.delete(key),
});
test("empty local state and corrupt plan do not create a saved plan", () => {
  const m = new Map();
  assert.deepEqual(readLocal(store(m)), { goal: null, ttl: null, damaged: false });
  for (const invalid of ["{", "[]", "null", JSON.stringify({ ...initial, budget: -1 })]) {
    m.set(goalKey, invalid);
    m.set(ttlKey, "1999");
    assert.deepEqual(readLocal(store(m)), { goal: null, ttl: null, damaged: true });
  }
});
test("only known fields in the copy and only app storage deleted", () => {
  const data = { ...initial, held: 1, budget: 13200000 };
  const m = new Map([
    [goalKey, JSON.stringify({ ...data, token: "unknown" })],
    [ttlKey, "45"],
    [legacyKey, "private"],
    ["sv-vault-v1", "encrypted"],
    ["sv-study-v1", "answers"],
    ["unrelated", "keep"],
  ]);
  assert.deepEqual(readLocal(store(m)), { goal: data, ttl: 45, damaged: false });
  assert.equal(clearLocal(store(m)), true);
  assert.deepEqual([...m], [["unrelated", "keep"]]);
});
test("a blocked delete cannot report success or skip remaining keys", () => {
  const m = new Map([
    [ttlKey, "15"],
    [goalKey, "blocked"],
  ]);
  const s = store(m);
  assert.equal(
    clearLocal({
      ...s,
      removeItem: (key) => {
        if (key === goalKey) throw Error();
        s.removeItem(key);
      },
    }),
    false,
  );
  assert.equal(m.has(ttlKey), false);
  assert.equal(clearLocal({ ...s, removeItem: () => {} }), false);
});
test("stock direction changes cash explanation only, not a recommendation", () => {
  const today = "2026-12-25",
    now = Date.parse(today + "T10:00:00+07:00");
  for (const sign of [-1, 1]) {
    const history = datesBefore(today, 60).map((date, i) => ({
      date,
      buy: 50000 + sign * i * 100,
      sell: 50000 + sign * i * 100,
    }));
    for (const price of [40000, 60000]) {
      const stock = { code: "FPT", asOf: now, price, adjusted: price, time: "10:00" };
      const pair = [false, true].map((sell) =>
        evaluate(
          { kind: "stock", code: "FPT", qty: 100, sell },
          { history, stock },
          initial,
          30,
          now,
        ),
      );
      assert.equal(pair[0].title, pair[1].title);
      assert.equal(pair[0].timing, pair[1].timing);
      for (const r of pair) {
        assert.equal(r.matched, false);
        assert.equal(r.defer, false);
        assert.equal(r.value, price * 100);
        assert.equal(r.trend.direction, sign > 0 ? "up" : "down");
        assert.doesNotMatch(
          r.next + r.timing + r.title,
          /Chờ mức|đạt mốc|nên mua|nên bán|tốt hơn|cân nhắc|giá về/i,
        );
      }
    }
  }
});
test("FX and unrelated query keys are not relayed", async (t) => {
  t.mock.method(globalThis, "fetch", () => {
    throw Error("unexpected network");
  });
  assert.equal(upstream("fx", ""), null);
  for (const q of [
    "kind=fx",
    "kind=gold&budget=456",
    "kind=gold&kind=backup",
    "kind=quotes&id=FPT&token=x",
  ]) {
    const res = { setHeader() {}, end() {} };
    await market({ method: "GET", url: "/api/market?" + q }, res);
    assert.equal(res.statusCode, 400);
  }
  assert.equal(fetch.mock.callCount(), 0);
});
test("stock feed strips unrelated symbols, unused data and identifiers before delivery", () => {
  const row = {
    code: "FPT",
    type: "STOCK",
    date: "2026-12-24",
    time: "10:00:00",
    close: 45,
    adClose: 42,
    extra: "private",
  };
  const d = { data: [row, { ...row, code: "HPG" }], other: "private" };
  for (const kind of ["sessions", "quotes"]) {
    const value = publicPrices(d, kind, "FPT");
    assert.doesNotMatch(JSON.stringify(value), /private|HPG/);
    assert.equal(parseStockSeries(value, "FPT", "2026-12-25")[0].sell, 42000);
    if (kind === "quotes") assert.equal(parseStocks(value, ["FPT"])[0].price, 45000);
  }
});
test("filtered gold preserves units, board time, modern rows and product boundaries", () => {
  const now = Date.now(),
    row = { buy: 130000000, sell: 132000000, currency: "VND", internal: "private" };
  const prices = { SJ9999: row, other: row };
  const result = publicPrices({ success: true, timestamp: now, prices }, "gold");
  assert.deepEqual(Object.keys(result.prices), ["SJ9999"]);
  assert.equal(parseGold(result, "test", now).rows[0].boardTime, true);
  const modern = publicPrices(
    { success: true, data: [{ ...row, type_code: "SJ9999", update_time: now }] },
    "backup",
  );
  assert.equal(parseGold(modern, "test", now).rows[0].boardTime, false);
  const input = { success: true, type: "SJ9999", history: [{ date: "2026-12-24", prices }] };
  const out = publicPrices(input, "history", "SJ9999");
  assert.doesNotMatch(JSON.stringify(out), /private|other/);
  assert.equal(parseSeries(out, "SJ9999", "2026-12-25")[0].sell, 13200000);
  assert.throws(() => publicPrices(input, "history", "BTSJC"));
});
test("deployment only allows local scripts, app data and opted-in FX", () => {
  const { headers } = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url)));
  const values = Object.fromEntries(headers[0].headers.map(({ key, value }) => [key, value]));
  const policy = values["Content-Security-Policy"];
  assert.ok(policy.includes("script-src 'self';") && policy.includes("frame-ancestors 'none'"));
  assert.ok(policy.includes("connect-src 'self' https://open.er-api.com;"));
  assert.equal(values["Referrer-Policy"], "no-referrer");
  assert.equal(values["X-Content-Type-Options"], "nosniff");
});
