import test from "node:test";
import assert from "node:assert/strict";
import {
  comparePrices,
  rings,
  bars,
  lotBalance,
  goldFlow,
  dca,
  weekly,
  movement,
  calendar,
  dueDate,
} from "../src/insights.ts";
import { parseGold } from "../src/market.ts";
import { parseSeries } from "../src/data.ts";
import { dayShift, emptyBook, cost, net } from "../src/ledger.ts";
import { compareBooks, choiceKey, mergeBooks } from "../src/merge.ts";
import { readPrefs, defaults } from "../src/pocket.ts";
import { derive, seal, unseal } from "../src/vault.ts";

const today = "2026-12-28",
  now = Date.parse(today + "T11:00+07:00"),
  q = {
    id: "PQ",
    source: "phuquygroup.vn",
    name: "Nhẫn",
    check: "match",
    asOf: now,
    buy: 13000000,
    sell: 13300000,
  },
  sjc = {
    ...q,
    id: "SJ9999",
    buy: 12950000,
    sell: 13200000,
    check: "single",
    source: "www.vang.today",
  },
  lot = {
    id: "id1",
    name: "Nhẫn",
    shop: "Tiệm",
    qty: 1,
    asset: "gold",
    date: "2026-09-01",
    fee: 10000,
    ask: 12000000,
    note: "",
    goal: "",
    hold: false,
    marks: [],
  },
  quote = (date, sell = 13300000, buy = sell - 300000) => ({ date, sell, buy });

test("Exclude conflicting latest board quotes regardless of row order", () => {
  const price = { type_code: "SJ9999", update_time: now - 100, buy: 130000000, sell: 133000000 };
  const other = { ...price, buy: 129999990 },
    latest = { ...price, update_time: now };
  const read = (data) => parseGold({ success: true, data }, "test", now);
  for (const data of [
    [price, other],
    [other, price],
  ]) {
    assert.throws(() => read(data));
    assert.deepEqual(read([...data, latest]), read([latest, ...data]));
  }
});
test("Reject non-integral VND per chỉ in series", () => {
  const row = (buy) => ({ date: "2026-12-27", prices: { SJ9999: { buy, sell: 132000000 } } });
  const read = (history) =>
    parseSeries({ type: "SJ9999", success: true, history }, "SJ9999", today);
  assert.deepEqual(read([row(129000001)]), []);
  assert.deepEqual(read([row(129000000)]), [quote("2026-12-27", 13200000)]);
  assert.throws(() => read([row(129000000), row(129000000)]));
});
test("Compare only timely quotes of the same group using the customer's side", () => {
  const compare = (rows, buy = true, feed = false, pq = false) =>
    comparePrices(rows, rings, buy, now, 30, feed, pq);
  assert.deepEqual(compare([q, sjc]), [sjc, q]);
  assert.deepEqual(compare([q, sjc], false), [q, sjc]);
  assert.deepEqual(compare([q, sjc], true, true), [q]);
  assert.deepEqual(compare([q, sjc], true, false, true), [sjc]);
  assert.deepEqual(comparePrices([q, sjc], bars, true, now, 30, false, false), []);
  for (const check of ["board", "conflict", "manual", "archive"])
    assert.deepEqual(
      compare([
        { ...sjc, check },
        { ...q, check },
      ]),
      [],
    );
  assert.deepEqual(compare([q, { ...sjc, asOf: now - 600001 }]), [q]);
  assert.deepEqual(compare([{ ...q, asOf: now - 31 * 60000 }]), []);
});
test("Lowest whole bid covers both fees after rounding the lot", () => {
  for (const qty of [0.5, 1, 1.5, 2, 50])
    for (const fee of [0, 1, 35001]) {
      const l = { ...lot, ask: 12000001, qty },
        bid = lotBalance(l, fee);
      assert.ok(net(qty, { bid, fee }) >= cost(l));
      assert.ok(net(qty, { bid: bid - 1, fee }) < cost(l));
    }
  assert.throws(() => lotBalance(lot, -1));
});
test("Six gold months cross year boundaries and book realized P/L on sale", () => {
  const flows = goldFlow(
    [
      { ...lot, sale: { buyer: "A", bid: 13500000, date: "2027-01-02", fee: 10000 } },
      { ...lot, id: "2", asset: "stock" },
    ],
    "2027-01-03",
  );
  assert.equal(flows.length, 6);
  assert.equal(flows[0].key, "2027-01");
  assert.equal(flows[0].realized, 1480000);
  assert.equal(flows[4].key, "2026-09");
  assert.equal(flows[4].paid, 12010000);
  assert.equal(flows[4].realized, 0);
});
test("DCA carries cash, charges only trades and exits at the bid", () => {
  const rows = [quote("a", 12000000), quote("b", 12000000), quote("c", 14000000)];
  const r = dca(rows, 4000000, 0.5, 10000, 20000);
  assert.deepEqual(
    r.steps.map((s) => s.units),
    [0, 0.5, 0],
  );
  assert.equal(r.cash, 5990000);
  assert.equal(r.avg, 12020000);
  assert.equal(r.result, 820000);
  assert.equal(dca(rows, 1, 1, 10000, 20000).result, 0);
  assert.throws(() => dca(rows, 1, 0.1, 0, 0));
  assert.throws(() => dca(rows, 4000000, 0.5, 10000, 9000000));
});
test("Weekly replay requires four actual quotes seven days apart", () => {
  const rows = [-22, -15, -8, -1].map((i) => quote(dayShift(today, i)));
  assert.deepEqual(weekly(rows, today), rows);
  assert.deepEqual(weekly(rows.slice(1), today), []);
  assert.deepEqual(weekly([...rows, rows[0]], today), []);
});
test("Hana never imputes previous day or weekly mean", () => {
  const rows = Array.from({ length: 7 }, (_, i) =>
    quote(dayShift(today, -1 - i), 13100000, 12900000),
  );
  const m = movement(q, rows, now, 30);
  assert.deepEqual([m.diff, m.bidDiff, m.gapDiff, m.avg], [200000, 100000, 100000, 13100000]);
  assert.equal(movement(q, rows.slice(1), now, 30), null);
  assert.equal(movement(q, rows.slice(0, 6), now, 30).avg, null);
  assert.equal(movement(q, rows, now + 31 * 60000, 30), null);
});
test("Reminder rolls into January and does not export account data", () => {
  assert.equal(dueDate(today, 1, "2026-12"), "2027-01-01");
  const ics = calendar(today, 2);
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20270102\r\nRRULE:FREQ=MONTHLY;COUNT=12"));
  assert.throws(() => calendar(today, 29));
  const prefs = { ...defaults(today), reviewed: "2026-12", monthDay: 1, spread: 0 };
  assert.deepEqual(readPrefs(JSON.stringify(prefs), today), prefs);
  for (const bad of [{ monthDay: 29 }, { reviewed: "2027-01" }, { spread: -1 }])
    assert.deepEqual(readPrefs(JSON.stringify({ ...prefs, ...bad }), today), defaults(today));
});
test("Preview conflicts, flag potential duplicates, retain unselected records", () => {
  const a = { ...emptyBook(), lots: [lot] },
    b = {
      ...emptyBook(),
      lots: [
        { ...lot, note: "khác" },
        { ...lot, id: "id2" },
        { ...lot, id: "id3", date: "2026-09-02" },
      ],
    };
  const { choices } = compareBooks(a, b, today);
  assert.ok(choices[0].local);
  assert.ok(choices[1].suspect);
  assert.equal(choices[2].suspect, false);
  const pick = new Set([choiceKey(choices[2])]),
    next = mergeBooks(a, b, pick, today);
  assert.deepEqual(next.lots, [lot, b.lots[2]]);
  assert.deepEqual(mergeBooks(next, b, pick, today), next);
  assert.equal(mergeBooks(a, b, new Set(["lots/id1"]), today).lots[0].note, "khác");
  assert.equal(a.lots[0].note, "");
});
test("Reject orphan references and duplicate deposits", () => {
  const target = { id: "x", date: today, name: "Mục tiêu", amount: 12000000 };
  const b = { ...emptyBook(), lots: [{ ...lot, goal: "x" }], targets: [target] };
  assert.throws(() => mergeBooks(emptyBook(), b, new Set(["lots/id1"]), today));
  const d = { ...target, shop: "A" };
  assert.throws(() =>
    mergeBooks(
      { ...emptyBook(), deposits: [d] },
      { ...emptyBook(), deposits: [{ ...d, id: "y" }] },
      new Set(["deposits/y"]),
      today,
    ),
  );
});
test("Merged vault reopens only with the receiving device password", async () => {
  const a = await derive("local-only-test");
  const other = await seal({ ...emptyBook(), lots: [lot] }, await derive("other-only-test"));
  const { book } = await unseal(other, "other-only-test", today);
  const merged = mergeBooks(emptyBook(), book, new Set(["lots/id1"]), today);
  const backup = await seal(merged, a);
  const reopened = await unseal(backup, "local-only-test", today);
  assert.equal(compareBooks(reopened.book, book, today).equal, 1);
  await assert.rejects(unseal(backup, "other-only-test", today));
});
test("Preview identifies a changed fee even when mark counts match", () => {
  const withFee = (fee) => ({
    ...emptyBook(),
    lots: [{ ...lot, marks: [{ date: today, bid: 13100000, buyer: "A", fee }] }],
  });
  const diff = compareBooks(withFee(2000), withFee(3000), today);
  assert.match(diff.choices[0].priceChanges[0], /phí 2000 → .*phí 3000/);
});
