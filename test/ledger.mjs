import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  withMark,
  groupHoldings,
  emptyBook,
  validate,
  options,
  monthReport,
  summary,
  dayShift,
  due,
  xirr,
  net,
  cost,
} from "../src/ledger.ts";
import { derive, seal, unseal, maxSize } from "../src/vault.ts";
import { maxDrawdown, simulate, sample } from "../src/labs.ts";
import { advise, initial, validGoal, stepQty } from "../src/finance.ts";
import { workbook } from "../server/practice.mjs";
const today = "2026-12-28";
const mark = (bid = 12e6, date = today, buyer = "A", fee = 0) => ({ date, bid, fee, buyer });
function item(id, qty = 1, extra = {}) {
  return {
    id,
    asset: "gold",
    name: "Nhẫn " + id,
    shop: "A",
    qty,
    date: "2025-12-28",
    ask: 11e6,
    fee: 0,
    note: "",
    hold: false,
    goal: "",
    marks: [mark()],
    ...extra,
  };
}
const book = { ...emptyBook(), lots: [item("a"), item("b", 0.5), item("c", 1, { hold: true })] };
test("18 million scenario respects indivisible rings, shop, date, keepsake, stock and prior sales", () => {
  const lots = [
    ...book.lots,
    item("d", 2, { marks: [mark(12e6, today, "B")] }),
    item("e", 2, { marks: [mark(12e6, "2026-12-27")] }),
    item("f", 2, { asset: "stock" }),
    item("g", 2, { sale: mark() }),
  ];
  validate({ ...book, lots }, today);
  const r = options(lots, today, "A", 18e6, 0, false);
  assert.deepEqual(
    r.rows.map((l) => l.id),
    ["a", "b"],
  );
  assert.equal(r.best.length, 1);
  assert.equal(r.best[0].qty, 1.5);
  assert.equal(r.best[0].gain, 15e5);
  assert.equal(options(lots, today, "A", 18e6, 50000, true).short, 50000);
  assert.equal(options(lots, today, "A", 6000000, 0, true).best[0].qty, 0.5);
  assert.throws(() =>
    options(
      Array.from({ length: 17 }, (_, i) => item("m" + i)),
      today,
      "A",
      500,
      0,
      false,
    ),
  );
});
test("unit and count objectives differ, fee is deducted once from the bundle", () => {
  const lots = [
    item("x", 2),
    item("y", 1, { marks: [mark(13e6, today, "A", 5000)] }),
    item("z", 0.5),
  ];
  const least = options(lots, today, "A", 18e6, 50000, false).best[0];
  assert.equal(least.qty, 1.5);
  assert.equal(least.amount, 18945000);
  assert.equal(options(lots, today, "A", 18e6, 50000, true).best[0].qty, 2);
});
test("monthly return separates shopping, sales, valuation and both fees across month ends", () => {
  const prev = "2026-11-30";
  const sold = item("s", 1, { sale: mark(13e6, today, "B", 5000), marks: [mark(12e6, prev)] });
  const held = item("h", 0.5, {
    date: "2026-12-01",
    fee: 20000,
    marks: [mark(12e6, today, "A", 5000)],
  });
  const lots = [sold, held];
  const m = monthReport(lots, today);
  assert.deepEqual(
    [m.open, m.close, m.spent, m.received, m.result],
    [12e6, 5995000, 5520000, 12995000, 1470000],
  );
  assert.equal(summary(lots, today).realized, 1995000);
  assert.equal(summary(lots, today).floating, 475000);
  assert.equal(monthReport(lots, prev).close, 12e6);
  assert.equal(summary([{ ...held, marks: [] }], today).worth, null);
  assert.equal(monthReport([item("a")], today).result, null);
  assert.equal(dayShift("2024-03-01", -1), "2024-02-29");
  assert.equal(due({ date: "2026-12-28", days: 7 }), "2027-01-04");
  const sameDay = item("same", 1, { date: today, sale: mark(), fee: 5 });
  assert.equal(monthReport([sameDay], today).result, net(1, sameDay.sale) - cost(sameDay));
});
test("XIRR requires conventional dated cash flows, full marks and at least one year", () => {
  const a = item("a", 1, { ask: 1e7, marks: [mark(11e6)] });
  assert.ok(Math.abs(xirr([a], today) - 0.1) < 1e-10);
  assert.ok(Math.abs(xirr([{ ...a, ask: 2e7 }], today) + 0.45) < 1e-10);
  assert.equal(xirr([{ ...a, date: "2025-12-29" }], today), null);
  assert.equal(xirr([{ ...a, marks: [] }], today), null);
  assert.equal(
    xirr([{ ...a, sale: mark(13e6, "2026-02-01") }, item("b", 1, { date: "2026-02-02" })], today),
    null,
  );
});
test("invalid imports and impossible prices cannot poison the book", () => {
  for (const error of [
    { qty: 0.25 },
    { asset: "stock", qty: 1.5 },
    { date: "2025-02-29" },
    { goal: "gone" },
    { watch: 0 },
    { marks: [mark(), mark()] },
    { marks: [mark(5, today, "A", 6)] },
    { sale: mark(1, "2026-11-15") },
    { date: "2027-01-01" },
    { fee: Infinity },
  ])
    assert.throws(() => validate({ ...book, lots: [item("a", 1, error)] }, today));
  assert.throws(() => validate({ ...book, lots: [item("a"), item("a")] }, today));
  assert.throws(() =>
    validate(
      {
        ...book,
        reviews: [
          { id: "n", name: "G", date: today, ask: 15, fee: 0, note: "n", days: 7, exit: mark() },
        ],
      },
      today,
    ),
  );
});
test("encrypted backups round trip, fresh nonces, rejected wrong password, corruption and oversize", async () => {
  const password = "example-password";
  const v = await derive(password);
  const raw = await seal(book, v);
  assert.notEqual(raw, await seal(book, v));
  assert.ok(!raw.includes("Nhẫn"));
  assert.deepEqual((await unseal(raw, password, today)).book, book);
  const data = JSON.parse(raw);
  data.data = (data.data[0] === "A" ? "B" : "A") + data.data.slice(1);
  await assert.rejects(unseal(JSON.stringify(data), password, today));
  await assert.rejects(unseal(raw, password + "-wrong", today));
  await assert.rejects(unseal(" ".repeat(maxSize + 1), password, today));
  await assert.rejects(derive("short"));
});
test("half chi final purchase compares outlay with budget, keeping unit spread", () => {
  const now = Date.parse(today + "T03:00:00Z");
  const q = { id: "PQ", buy: 12900000, sell: 13200000, check: "match", asOf: now };
  const g = { ...initial, held: 2.5, target: 3, budget: 66e5 };
  assert.equal(validGoal(g), true);
  assert.equal(validGoal({ ...g, target: 2.75 }), false);
  assert.equal(stepQty(g), 0.5);
  assert.equal(advise(q, g, now, 30).ok, true);
  assert.equal(advise(q, { ...g, budget: g.budget - 1 }, now, 30).ok, false);
  assert.equal(advise({ ...q, buy: 12800000 }, g, now, 30).ok, false);
});
test("drawdowns include starting cash, simulations match flat market after spreads", () => {
  assert.ok(Math.abs(maxDrawdown([100, 125, 100, 110, 150, 130]) - 0.2) < 1e-10);
  assert.throws(() => maxDrawdown([]));
  const flat = {
    ...sample,
    up: 0,
    down: 0,
    capital: 40e6,
    start: 13e6,
    spread: 300000,
    limit: 12e6,
  };
  const res = simulate(flat);
  for (const r of res.slice(0, 2))
    assert.deepEqual([r.low, r.median, r.high, r.below], [391e5, 391e5, 391e5, 1000]);
  assert.equal(res[2].idle, 1000);
  assert.equal(res[2].median, 40e6);
  assert.equal(res[2].drawdown, 0);
  assert.throws(() => simulate({ ...sample, chance: 101 }));
  assert.throws(() => simulate({ ...sample, spread: 10e6 }));
});
test("reproducible risk scenarios use the same path for identical policies", () => {
  const a = simulate({ ...sample, limit: sample.start });
  const { name: n1, ...once } = a[0],
    { name: n2, ...trigger } = a[2];
  assert.deepEqual(once, trigger);
  assert.deepEqual(a, simulate({ ...sample, limit: sample.start }));
  assert.notDeepEqual(a, simulate({ ...sample, limit: sample.start }, 49));
});
test("academy coverage, art and distinct solutions", async () => {
  const { cases, stories } = workbook;
  assert.equal(new Set([...cases.map((c) => c[1]), ...stories.map((s) => s.question)]).size, 124);
  assert.equal(new Set(stories.map((c) => c.title)).size, 24);
  for (const [, q, answers, index, why] of cases) {
    assert.ok(q && why && answers[index]);
    assert.equal(new Set(answers).size, answers.length);
  }
  for (const s of stories) {
    assert.equal(s.panels.length, 3);
    assert.equal(new URL(s.url).protocol, "https:");
    assert.ok(s.panels.every((panel) => panel.length === 3 && panel.every(Boolean)));
  }
  for (let i = 1; i <= 6; i++) {
    const art = await readFile("public/story-" + i + ".webp");
    assert.equal(art.toString("ascii", 8, 12), "WEBP");
  }
});
test("price batch never edits another product, shop, future purchase or sold lot", () => {
  const items = [
    item("a"),
    item("b", 0.5, { name: "Nhẫn a", ask: 14e6 }),
    item("c", 1, { name: "Nhẫn a", shop: "B" }),
    item("d", 1, { name: "Nhẫn a", sale: mark() }),
    item("e", 1, { name: "Nhẫn a", asset: "stock" }),
    item("f", 1, { name: "Nhẫn a", date: today }),
    item("g"),
  ];
  const group = groupHoldings(items.slice(0, 3));
  assert.equal(group.length, 2);
  assert.equal(group[0].basis / group[0].qty, 12e6);
  const r = withMark(items, items[0], mark(15e6, "2026-12-26"), true);
  assert.equal(r.count, 2);
  assert.equal(r.replaced, 0);
  assert.deepEqual(
    r.lots.map((x) => x.marks.length),
    [2, 2, 1, 1, 1, 1, 1],
  );
  const s = withMark(items, items[0], mark(14e6), false);
  assert.equal(s.replaced, 1);
  assert.equal(s.lots[0].marks.length, 1);
  assert.equal(s.lots[1].marks[0].bid, 12e6);
});
