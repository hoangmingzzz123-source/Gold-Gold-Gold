import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { PayOS } from "@payos/node";
import { compareGold, plan, stress } from "../src/labs.ts";
import { workbook } from "../server/practice.mjs";
import { giftToken, giftVerifier, hasGift } from "../server/gift.mjs";
import { orders, price, terms, digest } from "../server/checkout.mjs";
import { endpoint } from "../api/plus.mjs";

test("gold reserves, lot rounding, bid side and matched endpoints", () => {
  const { upfront, reserve, rows, last } = compareGold([10, 12], 31, 2, 1);
  assert.deepEqual([upfront, reserve], [3, 1]);
  assert.deepEqual(rows[0], {
    ask: 10,
    bid: 8,
    bought: 1,
    qty: 1,
    cash: 21,
    once: 25,
    monthly: 29,
  });
  assert.deepEqual([last.once, last.monthly, last.cash], [31, 29, 9]);
  assert.equal(compareGold([10, 10], 9, 2, 0.5).last.monthly, 8);
  assert.throws(() => compareGold([10], 200, 10, 1));
  assert.equal(workbook.paths.length, 4);
  for (const [, path] of workbook.paths) {
    assert.equal(path.length, 12);
    const capital = 40000000;
    const sim = compareGold(
      path.map((v) => v * 1000),
      capital,
      300000,
      0.5,
    );
    let spent = 0;
    for (const [i, r] of sim.rows.entries()) {
      spent += r.bought * r.ask;
      assert.ok(spent <= (capital * (i + 1)) / 12);
      assert.equal(spent + r.cash, capital);
      assert.equal(r.monthly, r.cash + r.qty * r.bid);
    }
  }
  assert.equal(workbook.cases.length, 100);
  for (const [, , answers, index, why] of workbook.cases)
    assert.ok(answers[index] && why.length > 30);
});
test("inflation, zero rate, negative return and monthly deposits against an iterative ledger", () => {
  assert.equal(plan(30000000, 6000000, 0, 12, 0, 0).need, 2000000);
  assert.equal(plan(20000000, 0, 0, 24, 0, 5).cost, 22050000);
  for (const rate of [-3, 0, 4]) {
    const f = plan(100000000, 20000000, 2000000, 36, rate, 3);
    const total = (monthly) =>
      Array.from({ length: 36 }).reduce(
        (n) => n * (1 + rate / 100) ** (1 / 12) + monthly,
        20000000,
      );
    assert.ok(Math.abs(total(2000000) - f.value) < 0.0001);
    assert.ok(total(f.need) >= f.cost && total(f.need - 1) < f.cost);
  }
  assert.throws(() => plan(20, 0, 0, 0, 0, 0));
});
test("liquidity and recovery use different bases", () => {
  const { rebound, ...rest } = stress(12, 26, 10, -10, -25, 18);
  assert.deepEqual(rest, { before: 48, after: 42.9, delta: -5.1, short: 6, remaining: 24.9 });
  assert.ok(Math.abs(rebound - 510 / 42.9) < 1e-10);
  assert.equal(stress(0, 10, 0, -20, 0, 0).rebound, 25);
  assert.equal(stress(0, 10, 0, -100, 0, 0).rebound, null);
});
const origin = "https://shop.example";
const key = "SV1-" + "a".repeat(48);
const buy = { key, terms, price, accept: true };
function client(config) {
  const handle = endpoint(async () => config);
  return async (op, body, cookie = "", site = origin) => {
    const headers = {};
    const res = {
      setHeader(k, v) {
        headers[k] = v;
      },
      end(data) {
        res.data = Buffer.isBuffer(data) ? data : JSON.parse(data);
      },
    };
    await handle(
      {
        url: "/api/plus?op=" + op,
        method: body === undefined ? "GET" : "POST",
        headers: { host: "shop.example", origin: site, "content-type": "application/json", cookie },
        body,
      },
      res,
    );
    assert.equal(headers["Cache-Control"], "private, no-store");
    return {
      status: res.statusCode,
      data: res.data,
      cookie: headers["Set-Cookie"]?.split(";")[0],
      headers,
    };
  };
}
test("trial is free, same-origin, does not sell and does not expose workbook before opt-in", async () => {
  const api = client({ mode: "demo", sales: false });
  assert.equal((await api("book")).status, 403);
  assert.equal((await api("state")).data.content, undefined);
  assert.equal((await api("create", buy)).status, 403);
  assert.equal((await api("trial", {}, "", "https://other.example")).status, 403);
  const opened = await api("trial", {});
  assert.equal(opened.data.status, "trial");
  assert.match(opened.headers["Set-Cookie"], /HttpOnly; SameSite=Lax; Max-Age=86400; Secure/);
  const file = await api("book", undefined, opened.cookie);
  assert.equal(file.status, 403);
  assert.equal(opened.data.content.cases.length, 4);
  assert.equal(opened.data.content.stories, undefined);
  assert.deepEqual((await api("access", undefined, opened.cookie)).data, { full: false });
  assert.deepEqual((await api("access")).data, { full: false });
  assert.equal((await api("logout", {}, opened.cookie)).data.status, "free");
});
const sample = "SVP-" + "C".repeat(30);
const giftHash = digest(giftToken(sample));
test("gift verifier is confined to the official host or an explicit override", () => {
  assert.equal(giftVerifier("my-fork.example"), "");
  assert.equal(giftVerifier("gold-gold-gold-psi.vercel.app", "off"), "");
  assert.ok(giftVerifier("gold-gold-gold-psi.vercel.app"));
  assert.equal(hasGift(giftHash, giftHash), false);
  assert.equal(hasGift(sample, giftHash), false);
  assert.equal(hasGift(giftToken(sample), giftHash), true);
  assert.equal(giftToken({}), "");
  assert.equal(giftToken("x".repeat(2048)), "");
});
test("gift works across devices without a purchase, private pass never appears in response", async () => {
  const options = { mode: "demo", sales: false, giftHash };
  const api = client(options);
  assert.equal((await api("gift", { gift: sample }, "", "https://other.example")).status, 403);
  assert.equal((await api("gift", { gift: "SVP-" + "D".repeat(30) })).status, 403);
  assert.equal((await api("gift", { gift: giftHash })).status, 403);
  assert.equal((await api("gift")).status, 405);
  const trial = await api("trial", {});
  const grant = await api("gift", { gift: sample.toLowerCase().replace("-", " - ") }, trial.cookie);
  assert.equal(grant.data.status, "gift");
  assert.equal(grant.data.content.cases.length, 100);
  assert.equal(grant.data.content.stories.length, 24);
  assert.deepEqual((await api("access", undefined, grant.cookie)).data, { full: true });
  assert.equal(grant.data.checkout, undefined);
  assert.equal(grant.data.code, undefined);
  assert.ok(!JSON.stringify(grant).includes(sample));
  assert.ok(!JSON.stringify(grant).includes(giftHash));
  assert.match(grant.headers["Set-Cookie"], /HttpOnly; SameSite=Lax; Max-Age=2592000; Secure/);
  assert.equal((await api("state", undefined, grant.cookie)).data.status, "gift");
  assert.equal((await api("book", undefined, grant.cookie)).data.slice(0, 2).toString(), "PK");
  assert.equal((await api("trial", {}, grant.cookie)).status, 409);
  assert.match((await api("logout", {}, grant.cookie)).headers["Set-Cookie"], /Max-Age=0/);
  assert.equal((await api("gift", { gift: sample })).data.status, "gift");
  options.giftHash = "off";
  assert.equal((await api("state", undefined, grant.cookie)).data.status, "free");
  assert.equal((await api("book", undefined, grant.cookie)).status, 403);
  assert.equal((await api("gift", { gift: sample })).status, 403);
});
test("live gift requires neither a gateway call nor an order and cannot replace pending or paid rights", async () => {
  const config = { mode: "live", origin, sales: true, giftHash, store: {} };
  const api = client(config);
  const result = await api("gift", { gift: sample });
  assert.equal(result.data.status, "gift");
  assert.equal((await api("create", buy, result.cookie)).status, 409);
  assert.equal((await api("state", undefined, result.cookie)).data.status, "gift");
  assert.equal((await api("book", undefined, result.cookie)).status, 200);
  assert.equal((await api("logout", {}, result.cookie)).status, 200);
  for (const status of ["paid", "creating", "pending"]) {
    config.store.read = async () => ({ status });
    assert.equal(
      (await api("gift", { gift: sample }, "__Host-sv-plus=" + "a".repeat(64))).status,
      409,
    );
  }
});
test("PostgreSQL order lifecycle, official SDK signatures, payment matching, recovery and refund", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(await readFile(new URL("../server/plus.sql", import.meta.url), "utf8"));
  const sql = async (q, args) => (await db.query(q, args)).rows;
  let calls = 0,
    invoice;
  const sdk = new PayOS({ clientId: "fixture", apiKey: "fixture", checksumKey: "unit-test" });
  const gateway = {
    webhooks: sdk.webhooks,
    paymentRequests: {
      async create(data) {
        calls++;
        assert.equal(data.amount, 19000);
        assert.equal(data.returnUrl, origin + "/?plus=return");
        assert.ok(!JSON.stringify(data).includes(key));
        invoice = {
          id: "link-" + calls,
          amount: data.amount,
          orderCode: data.orderCode,
          status: "PENDING",
          amountPaid: 0,
          amountRemaining: price,
        };
        return {
          ...invoice,
          checkoutUrl: "https://pay.payos.vn/web/test",
          currency: "VND",
          paymentLinkId: invoice.id,
        };
      },
      async get() {
        return invoice;
      },
    },
  };
  const store = orders(sql, gateway, origin);
  const config = { mode: "live", sales: true, store, origin };
  const api = client(config);
  const state = async (cookie) => (await api("state", undefined, cookie)).data;
  assert.equal((await state("__Host-sv-plus=open")).content, undefined);
  assert.equal((await api("trial", {})).status, 403);
  assert.equal((await api("create", { ...buy, price: 1 })).status, 409);
  assert.equal((await api("create", { ...buy, accept: false })).status, 409);
  assert.equal((await api("create", { ...buy, terms: "0" })).status, 409);
  assert.equal((await api("create", buy, "", "https://unknown.example")).status, 403);
  assert.equal((await api("state&status=PAID")).status, 400);
  assert.equal(calls, 0);
  const [first, second] = await Promise.all([api("create", buy), api("create", buy)]);
  assert.equal(calls, 1);
  assert.equal(first.data.code, second.data.code);
  assert.ok(!JSON.stringify(first.data).includes(key));
  const cookie = first.cookie;
  assert.ok(cookie.startsWith("__Host-sv-plus="));
  assert.equal((await state(cookie)).status, "pending");
  assert.equal((await api("book", undefined, cookie)).status, 403);
  const notify = async (extra = {}, sign = true) => {
    const data = {
      orderCode: invoice.orderCode,
      amount: price,
      description: "SO VANG PLUS",
      accountNumber: "test",
      reference: "sample",
      transactionDateTime: "sample",
      currency: "VND",
      paymentLinkId: invoice.id,
      code: "00",
      desc: "ok",
      ...extra,
    };
    const signature = sign ? await sdk.crypto.createSignatureFromObj(data, "unit-test") : "invalid";
    return (await api("webhook", { data, code: "00", success: true, signature })).status;
  };
  assert.equal(await notify({}, false), 400);
  assert.equal(await notify({ orderCode: 111 }), 200);
  assert.equal(await notify({ amount: 100 }), 409);
  assert.equal(await notify({ currency: "USD" }), 409);
  assert.equal(await notify({ paymentLinkId: "other" }), 409);
  assert.equal(await notify(), 503);
  invoice = { ...invoice, status: "PAID", amountPaid: price - 1, amountRemaining: 1 };
  assert.equal(await notify(), 409);
  assert.equal((await state(cookie)).content, undefined);
  invoice = { ...invoice, amountPaid: price, amountRemaining: 0 };
  assert.deepEqual(await Promise.all([notify(), notify()]), [200, 200]);
  const paid = await state(cookie);
  assert.equal(paid.status, "paid");
  assert.equal(paid.content.cases.length, 100);
  assert.deepEqual((await api("access", undefined, cookie)).data, { full: true });
  assert.equal((await api("book", undefined, cookie)).status, 200);
  assert.equal((await api("create", buy, cookie)).data.status, "paid");
  assert.equal(calls, 1);
  await api("logout", {}, cookie);
  assert.equal((await state(cookie)).status, "free");
  config.sales = false;
  assert.equal((await api("create", buy)).status, 409);
  assert.equal((await api("restore", { key: "wrong" })).status, 404);
  const recovered = await api("restore", { key });
  assert.equal(recovered.data.status, "paid");
  await db.exec("update sv_orders set status='revoked',revoked=now()");
  assert.equal(await notify(), 200);
  assert.equal((await state(recovered.cookie)).status, "revoked");
  assert.equal((await api("book", undefined, recovered.cookie)).status, 403);
  config.sales = true;
  const retry = await api("create", { ...buy, key: "SV1-" + "b".repeat(48) });
  invoice.status = "EXPIRED";
  assert.equal((await api("sync", {}, retry.cookie)).data.status, "closed");
  await db.exec("update sv_sessions set expires=now()-interval '1 day'");
  assert.equal((await state(retry.cookie)).status, "free");
});
test("optional Excel personalization only changes the intended local numeric inputs", async () => {
  const { personalize } = await import("../src/personalize.ts");
  const { unzipSync, strFromU8 } = await import("fflate");
  const data = await readFile(new URL("../server/so-vang.xlsx", import.meta.url));
  const values = {
    goal: [1e8, 2e7, 2e6, 42, -2, 6],
    risk: [1, 2, 3, -5, -15, 600],
    gold: [3e7, 250000, 1, ...workbook.paths[3][1].map((p) => p * 1000)],
  };
  const files = unzipSync(personalize(data, values));
  const sheet = (n) => strFromU8(files["xl/worksheets/sheet" + n + ".xml"]);
  assert.match(sheet(4), /r="B7"[^>]*><v>42</);
  assert.match(sheet(4), /r="B8"[^>]*><v>-0.02</);
  assert.match(sheet(5), /r="C6"[^>]*><v>-0.15</);
  assert.match(sheet(6), /r="B7"[^>]*><v>13700000</);
  assert.match(sheet(6), /<f>G17\+F17\*C17<\/f>/);
  assert.equal(
    [1, 2, 3, 4, 5, 6].reduce((acc, n) => acc + (sheet(n).match(/<f>/g) || []).length, 0),
    221,
  );
  assert.throws(() => personalize(data, { ...values, risk: [NaN] }));
});
