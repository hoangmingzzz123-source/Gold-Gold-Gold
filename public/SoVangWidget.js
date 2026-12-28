// Sổ Vàng • Scriptable (iPhone/iPad) • cỡ nhỏ và vừa.
// Không đọc sổ, không lưu tệp, không gửi quy tắc, không yêu cầu thông tin đăng nhập.
const site = "https://gold-gold-gold-psi.vercel.app/";
const box = new ListWidget();
box.setPadding(13, 14, 13, 14);
const grad = new LinearGradient();
grad.colors = [new Color("#443576"), new Color("#201d3b")];
grad.locations = [0, 1];
box.backgroundGradient = grad;
box.url = site + "#hom-nay";
const small = config.widgetFamily === "small";
function label(str, size, color = "#ffffff", bold = false) {
  const text = box.addText(str);
  text.font = bold ? Font.boldSystemFont(size) : Font.mediumSystemFont(size);
  text.textColor = new Color(color);
  text.lineLimit = 1;
  text.minimumScaleFactor = 0.68;
}
const instant = (t) => new Date(t + 7 * 3600000).toISOString();
const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
label(
  small ? "Nhẫn PQ 999.9 · ₫/chỉ" : "◆  Sổ Vàng   ·   Nhẫn Phú Quý 999.9   ·   ₫/chỉ",
  12,
  "#ffe29b",
  true,
);
box.addSpacer();
try {
  const req = new Request(site + "api/phu-quy");
  req.timeoutInterval = 9;
  const q = await req.loadJSON();
  const now = Date.now();
  if (
    req.response.statusCode !== 200 ||
    !["phuquygroup.vn", "banggia.phuquygroup.vn"].includes(q.source) ||
    q.check !== "match" ||
    ![q.buy, q.sell, q.asOf].every(Number.isSafeInteger) ||
    q.buy < 1e6 ||
    q.sell < q.buy ||
    q.sell >= 1e9 ||
    q.asOf > now ||
    now - q.asOf >= 1800000 ||
    instant(q.asOf).slice(0, 10) !== instant(now).slice(0, 10)
  )
    throw Error();
  label("Bán ra   " + money(q.sell), small ? 16 : 20, "#ffe4a4", true);
  box.addSpacer(3);
  label("Mua vào  " + money(q.buy), small ? 14 : 17, "#adf9df", true);
  box.addSpacer(4);
  label("Chênh   " + money(q.sell - q.buy), 13);
  box.addSpacer();
  const t = instant(q.asOf);
  label(
    t.slice(11, 16) +
      " · " +
      t.slice(8, 10) +
      "/" +
      t.slice(5, 7) +
      " VN" +
      (small ? "  ↗" : "    Xem chi tiết  ↗"),
    11,
    "#dad3ff",
  );
} catch {
  label("Cần kiểm tra lại", 15, "#ffe4a4", true);
  box.addSpacer(4);
  label("Chưa có giá đủ mới", 12);
  box.addSpacer();
  label("Mở Sổ Vàng  ↗", 12, "#dad3ff");
}
box.refreshAfterDate = new Date(Date.now() + 15 * 60000);
if (!config.runsInWidget) await box.presentMedium();
Script.setWidget(box);
Script.complete();
