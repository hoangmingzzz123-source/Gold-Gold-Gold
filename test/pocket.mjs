import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  advance,
  capital,
  initialPlay,
  performance,
  markDay,
  defaults,
  readPrefs,
  mortgage,
  versus,
  inspect,
  pocketKey,
} from "../src/pocket.ts";
import { sampleCSV, readTable, prepare } from "../src/transfer.ts";
import { emptyBook, validate } from "../src/ledger.ts";
import { clearLocal } from "../src/privacy.ts";
import { derive, seal, unseal } from "../src/vault.ts";

import { buyWatch, widgetParameter, buyMessage } from "../src/widget.ts";
import { initial, advise } from "../src/finance.ts";

const date = "2026-12-27";
const now = Date.parse(date + "T09:00+07:00");
const q = {
  id: "PQ",
  source: "phuquygroup.vn",
  asOf: now,
  check: "match",
  buy: 13000000,
  sell: 13300000,
};
const rule = { direction: "buy", threshold: 13400000, qty: 1.5, gap: 300000, budget: 19950000 };
test("canh giá dùng đúng chiều, giới hạn chênh và tiền thực cần", () => {
  const check = (diff) => inspect(q, { ...rule, ...diff }, now, 30);
  assert.deepEqual(check({}).tests, [true, true, true]);
  assert.equal(check({ threshold: q.sell }).hit, false);
  assert.equal(check({ gap: 299999 }).hit, false);
  assert.equal(check({ budget: rule.budget - 1 }).hit, false);
  assert.equal(check({ qty: 0.25 }), null);
  const sell = check({ direction: "sell", threshold: q.buy, budget: 1 });
  assert.equal(sell.amount, 19500000);
  assert.equal(sell.hit, true);
  assert.equal(check({ direction: "sell", threshold: q.buy + 1 }).hit, false);
});
test("bỏ qua giá xung đột, chưa kiểm chứng, quá hạn hoặc khác ngày Việt Nam", () => {
  for (const change of [
    { check: "different-time" },
    { check: "single" },
    { check: "conflict" },
    { check: "manual" },
    { source: "other" },
    { id: "SJC" },
    { sell: q.buy - 1 },
    { asOf: now + 1 },
    { asOf: now - 1800000 },
  ]) {
    assert.equal(inspect({ ...q, ...change }, rule, now, 120), null);
  }
  assert.equal(inspect(q, rule, now + 60000, 1), null);
  const midnight = Date.parse(date + "T00:00+07:00");
  assert.equal(inspect({ ...q, asOf: midnight - 1000 }, rule, midnight, 30), null);
});
test("thử thách chỉ cộng một dấu mỗi kỳ và không nhận hồ sơ hỏng", () => {
  const first = markDay({ ...defaults(date), habit: 1 }, date);
  assert.equal(markDay(first, "2027-01-02"), first);
  const second = markDay(first, "2027-01-03");
  assert.equal(second.days.length, 2);
  assert.deepEqual(readPrefs(JSON.stringify(second), "2027-01-03"), second);
  assert.deepEqual(
    readPrefs(JSON.stringify({ ...second, days: [date, date] }), date),
    defaults(date),
  );
  assert.deepEqual(readPrefs("invalid", date), defaults(date));
  const storage = new Map([
    [pocketKey, "private"],
    ["other", "x"],
  ]);
  assert.ok(
    clearLocal({ getItem: (k) => storage.get(k) ?? null, removeItem: (k) => storage.delete(k) }),
  );
  assert.deepEqual([...storage.keys()], ["other"]);
});
test("luyện tập thực hiện ở mốc tiếp theo và tính cả hai chiều phí", () => {
  const rows = [9, 10, 12].map((buy, i) => ({
    date: String(i),
    buy: buy * 1e6,
    sell: (buy + 1) * 1e6,
  }));
  const s = advance(initialPlay(), rows, "buy", 1, 1, false);
  assert.equal(s.cash, capital - 11110000);
  assert.equal(s.values[1], capital - 1210000);
  assert.ok(Math.abs(performance(s, rows, 1, false).drawdown - 0.0121) < 1e-9);
  const end = advance(s, rows, "sell", 1, 1, false);
  assert.equal(end.cash, capital + 770000);
  assert.equal(end.fees, 230000);
  assert.equal(performance(end, rows, 1, false).passive, capital + 770000 * 9);
  assert.throws(() => advance(end, rows, "wait", 0, 0, false));
  assert.throws(() => advance(s, rows, "sell", 2, 1, false));
  assert.throws(() => advance(s, rows, "buy", 0.5, 1, true));
  assert.equal(advance(s, rows, "buy", 25, 1, false).cash, s.cash);
});
test("trả sớm giới hạn theo dư nợ, tính phí một lần", () => {
  const flat = mortgage(12000000, 0, 12, 4, 10000000, 1);
  assert.equal(flat.payment, 1000000);
  assert.equal(flat.term, 4);
  assert.equal(flat.paidEarly, 8000000);
  assert.equal(flat.saved, -80000);
  const equal = mortgage(100000000, 9, 24, 1, 0, 0);
  assert.ok(Math.abs(equal.saved) < 1e-5);
  const early = mortgage(100000000, 9, 24, 1, 20000000, 2);
  assert.ok(early.term < 24 && early.saved > 0);
  assert.ok(Math.abs(equal.interest - early.interest - early.fee - early.saved) < 1e-5);
  assert.throws(() => mortgage(1, 9, 12, 13, 0, 0));
});
test("so sánh vàng và gửi tiền tính bước mua, phí, phần dư, ngưỡng hòa vốn", () => {
  assert.deepEqual(versus(20000000, 13000000, 14000000, 12, 5, 100000, 0.5), {
    qty: 1.5,
    left: 400000,
    deposit: 21000000,
    gold: 21400000,
    equal: 13733334,
  });
  assert.equal(versus(12000000, 13000000, 14000000, 12, 5, 0, 1).equal, null);
});
function review(csv, current = emptyBook(), type = "") {
  const t = readTable(csv);
  return prepare(t.data, t.map, type, current, date);
}
test("đọc CSV dùng dấu chấm phẩy và TSV có trường cuối rỗng", () => {
  const result = review(
    '\uFEFFTên;Ngày;Số chỉ;Đơn giá;Phí\r\n"Nhẫn ""A""; B";2/3/2026;0,5;12.500.000;1.000\r\n',
    emptyBook(),
    "gold",
  );
  assert.deepEqual(result.errors, []);
  const l = result.book.lots[0];
  assert.equal(l.name, 'Nhẫn "A"; B');
  assert.equal(l.qty, 0.5);
  assert.equal(l.ask, 12500000);
  assert.equal(l.date, "2026-03-02");
  const tsv = "symbol\tdate\tquantity\tprice\tfee\nFPT\t2026-08-04\t100\t80000\t\n";
  assert.equal(review(tsv, emptyBook(), "stock").book.lots[0].fee, 0);
});
test("xem trước không sửa sổ, nhận diện dòng lỗi và từ chối lệnh bán", () => {
  const b = emptyBook();
  const r = review(sampleCSV, b);
  assert.deepEqual(r.errors, []);
  assert.equal(r.savings, 1);
  assert.equal(r.count, 2);
  assert.deepEqual(b, emptyBook());
  assert.equal(review(sampleCSV.replace("2025-01-03", "2025-02-29")).errors.length, 1);
  assert.equal(
    review("Mã,Ngày,Loại GD,KL,Giá khớp\nFPT,2025-02-03,Bán,100,20000", b, "stock").errors.length,
    1,
  );
  assert.throws(() => readTable("a,b\nc,d,e"));
  assert.throws(() => readTable('a,b\n"c,d'));
  const t = readTable(sampleCSV);
  assert.throws(() => prepare(t.data, { ...t.map, fee: t.map.qty }, "", b, date));
});
test("đối chiếu lô theo số lần xuất hiện và bảo toàn số dư mới hơn", () => {
  const two = sampleCSV + sampleCSV.split("\n")[1];
  const b = review(two).book;
  assert.equal(b.lots.length, 3);
  assert.equal(review(two, b).skipped, 4);
  const newer = sampleCSV.replace("2025-01-06,,,,5000000", "2025-02-06,,,,5100000");
  const r = review(newer, b);
  assert.equal(r.changed, 1);
  assert.equal(r.book.deposits[0].amount, 5100000);
  assert.equal(review(sampleCSV, r.book).skipped, 3);
  assert.equal(review(sampleCSV.replace("5000000", "6000000"), b).errors.length, 1);
  assert.throws(() => validate({ ...b, deposits: [{ ...b.deposits[0], amount: -1 }] }, date));
});
test("khôi phục bản sao có cả số dư và lô nhập", async () => {
  const b = review(sampleCSV).book;
  const key = "local-test-only";
  const out = await seal(b, await derive(key));
  assert.deepEqual((await unseal(out, key, date)).book, b);
});
test("widget chỉ dùng mục tiêu đã đặt hoặc điều kiện mua, không suy đoán số đã giữ", () => {
  assert.equal(buyWatch(undefined, undefined, 30), null);
  assert.equal(buyWatch(undefined, { ...rule, direction: "sell" }, 30), null);
  assert.equal(buyWatch(undefined, rule, -1), null);
  const watch = buyWatch(undefined, rule, 90);
  assert.equal(watch.ttl, 30);
  assert.equal(buyMessage(watch, q, now).ok, true);
  assert.equal(
    buyMessage(buyWatch(undefined, { ...rule, budget: rule.budget - 1 }, 30), q, now).ok,
    false,
  );
  assert.equal(buyMessage(buyWatch(undefined, { ...rule, budget: 0 }, 30), q, now).ok, false);
  assert.equal(buyMessage(buyWatch(initial, rule, 30), q, now).ok, false);
  assert.equal(widgetParameter(buyWatch({ ...initial, held: 3 }, rule, 30)), "SV1|done");
});
test("widget và Tích lũy nhất quán tại biên 0,5 chỉ, giá trần, chênh, ưu tiên và ngân sách", () => {
  for (const held of [null, 0, 2, 2.5, 3, 4]) {
    for (const budget of [null, 0, 6650000, 6650001, 13299999, 13300000, 30000000]) {
      const goal = { ...initial, held, budget };
      const watch = buyWatch(goal, undefined, 30);
      for (const sell of [13200000, 13300000, 13300001, 13400000]) {
        for (const spread of [350000, 350001]) {
          const quote = { ...q, sell, buy: sell - spread };
          assert.equal(buyMessage(watch, quote, now).ok, advise(quote, goal, now, 30).ok);
        }
      }
    }
  }
});
test("widget Scriptable chỉ tải báo giá công khai và ẩn giá không đạt yêu cầu", async () => {
  const script = readFileSync(new URL("../public/SoVangWidget.js", import.meta.url), "utf8");
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const run = new AsyncFunction(
    "ListWidget",
    "config",
    "Script",
    "LinearGradient",
    "Color",
    "Font",
    "Request",
    "Date",
    "args",
    script,
  );
  async function widget(
    diff,
    widgetFamily = "small",
    widgetParameter = null,
    clock = now,
    expectedRefresh,
  ) {
    const lines = [],
      urls = [];
    class Box {
      setPadding() {}
      addSpacer() {}
      addText(t) {
        lines.push(t);
        return {};
      }
    }
    class Request {
      response = { statusCode: 200 };
      constructor(url) {
        urls.push(url);
      }
      async loadJSON() {
        return { ...q, ...diff };
      }
    }
    await run(
      Box,
      { widgetFamily, runsInWidget: true },
      {
        setWidget(box) {
          if (expectedRefresh) assert.equal(box.refreshAfterDate.getTime(), expectedRefresh);
        },
        complete() {},
      },
      class {},
      class {},
      { boldSystemFont() {}, mediumSystemFont() {} },
      Request,
      class extends Date {
        static now() {
          return clock;
        }
      },
      { widgetParameter },
    );
    assert.deepEqual(urls, ["https://gold-gold-gold-psi.vercel.app/api/phu-quy"]);
    return lines.join(" ");
  }
  assert.match(await widget({}), /13\.300\.000.*13\.000\.000.*300\.000.*09:00/);
  assert.match(await widget({}, "medium"), /Nhẫn Phú Quý/);
  assert.doesNotMatch(await widget({}), /cân nhắc|Đạt giá/i);
  const plan = { ...initial, held: 0, budget: 14000000 };
  const token = widgetParameter(buyWatch(plan, undefined, 30));
  const midnight = Date.parse(date + "T00:00+07:00");
  await widget({ asOf: now - 29 * 60000 }, "small", token, now, now + 60000);
  await widget({ asOf: midnight - 60000 }, "small", token, midnight - 60000, midnight);
  assert.match(
    await widget({ asOf: midnight - 60000 }, "small", token, midnight),
    /Chờ giá xác minh/,
  );
  for (const [goal, diff, expected] of [
    [plan, {}, "Có thể cân nhắc mua"],
    [plan, { sell: 13200000 }, "Cân nhắc mua · Ưu tiên"],
    [plan, { sell: 13400000, buy: 13100000 }, "Chờ giá bán thấp hơn"],
    [plan, { buy: 12949999 }, "Chờ chênh lệch giảm"],
    [{ ...plan, budget: 13299999 }, {}, "Chưa đủ ngân sách"],
    [{ ...plan, held: 2.5, budget: 6650000 }, {}, "Có thể cân nhắc mua"],
    [{ ...plan, held: 3 }, {}, "Đã đủ mục tiêu"],
    [initial, {}, "Đạt giá mua · Kiểm tra vốn"],
    [plan, { asOf: now - 300000 }, "Chờ giá xác minh"],
    [plan, { check: "conflict" }, "Chờ giá xác minh"],
    [plan, { asOf: now + 1 }, "Chờ giá xác minh"],
    [undefined, {}, "Có thể cân nhắc mua"],
  ]) {
    const watch = buyWatch(goal, rule, 5);
    assert.equal(buyMessage(watch, { ...q, ...diff }, now).text, expected);
    for (const size of ["small", "medium"]) {
      const lines = await widget(diff, size, widgetParameter(watch));
      assert.ok(lines.includes(expected), lines);
      if (expected === "Chờ giá xác minh") assert.doesNotMatch(lines, /cân nhắc|13\.300/i);
    }
  }
  for (const param of [
    "SV1|",
    "SV1|13400000|13200000|350000|31|13399999",
    "SV1|13400000|0|350000|5|",
    "SV1|13400000|0|350000|5|13400000",
    "SV1|13400000|0|350000|5|1e5",
    "anything",
  ]) {
    const lines = await widget({}, "small", param);
    assert.match(lines, /Kiểm tra tham số/);
    assert.doesNotMatch(lines, /cân nhắc/i);
  }
  for (const change of [{ check: "single" }, { asOf: now - 1800000 }, { source: "unknown" }]) {
    const lines = await widget(change);
    assert.match(lines, /kiểm tra lại/);
    assert.doesNotMatch(lines, /13\.300/);
  }
});
