import test from "node:test";
import assert from "node:assert/strict";
import { readTable, current, archiveDate } from "../server/official.mjs";
import handler from "../api/phu-quy.mjs";
import { upstream } from "../api/market.mjs";
const now = Date.parse("2026-12-26T00:01:00+07:00");
const html =
  '<p>Giá vàng cập nhật lần cuối lúc 14:39 25/12/2026</p><table><thead><th>Mua vào (VNĐ/Chỉ)</th><th>Bán ra (VNĐ/Chỉ)</th></thead><tbody><tr><td>Nhẫn tròn Phú Quý 999.9</td><td class="buy-price">13,050,000</td><td class="sell-price">13,400,000</td></tr></tbody></table>';
const retail = html
  .replace("Giá vàng cập nhật lần cuối lúc", "Giá Cập Nhật Lần Cuối Vào Lúc")
  .replace("Mua vào", "MUA LẺ")
  .replace("Bán ra", "BÁN LẺ")
  .replaceAll("VNĐ", "Đơn vị: Đồng")
  .replace("buy-price", "text-buy")
  .replace("sell-price", "text-sell");
test("both official formats in đồng/chỉ, exact time in Viet Nam", () => {
  for (const [page, kind] of [
    [html, "main"],
    [retail, "retail"],
  ]) {
    const d = readTable(page, kind, now);
    assert.equal(d.buy, 13050000);
    assert.equal(d.sell, 13400000);
    assert.equal(d.asOf, Date.parse("2026-12-25T07:39Z"));
  }
});
test("unit, product, timestamp, duplicates and inversion fail closed", () => {
  for (const page of [
    html + html,
    html.replace("VNĐ/Chỉ", "VNĐ/Lượng"),
    html.replace("999.9", "999"),
    html.replace("13,400", "12,400"),
    html.replace("25/12", "27/12"),
    html.replace("buy-price", "sell-price"),
    html.replace("14:39", "25:77"),
  ])
    assert.throws(() => readTable(page, "main", now));
});
test("history accepts exact completed dates only", () => {
  const page = html.replace("cập nhật lần cuối lúc 14:39", "ngày");
  assert.equal(readTable(page, "archive", now, "2026-12-25").sell, 13400000);
  assert.throws(() => readTable(page, "archive", now, "2026-12-24"));
  for (const day of ["2026-12-26", "2026-11-25", "2026-11-31", "x"])
    assert.equal(archiveDate(day, now), false);
});
test("price discrepancy disables match", async (t) => {
  const old = html.replace("2026", "2021");
  t.mock.method(
    globalThis,
    "fetch",
    async (url) =>
      new Response(
        url.includes("banggia") ? retail.replace("2026", "2021").replace("13,400", "13,450") : old,
      ),
  );
  assert.equal((await current()).check, "conflict");
});
test("proxy only serves fixed origins, products and codes", async () => {
  assert.equal(upstream("history", "XAUUSD"), null);
  assert.equal(upstream("quotes", "FPT&size=500"), null);
  assert.equal(upstream("sessions", "FPT,VNM"), null);
  assert.equal(upstream("constructor", ""), null);
  assert.match(upstream("sessions", "FPT"), /size=250/);
  const res = { setHeader() {}, end() {} };
  await handler({ method: "GET", url: "/api/phu-quy?date=2026-01-01&x=1" }, res);
  assert.equal(res.statusCode, 400);
});
