// Sổ Vàng • Scriptable (iPhone/iPad) • cỡ nhỏ và vừa.
// Không đọc sổ, không lưu tệp, không gửi quy tắc, không yêu cầu thông tin đăng nhập.
// Sửa tiện ích → Parameter. Dán chuỗi từ Hôm nay → Cài đặt & widget.
// Bỏ trống để chỉ xem giá. Cập nhật lại sau mỗi lần mua hoặc sửa kế hoạch.
function readSettings(raw) {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) return null;
  if (value === "SV1|done") return { done: true };
  const fields = value.split("|");
  const numeric = (s) => /^(0|[1-9][0-9]{0,9})$/.test(s);
  if (fields.length !== 6 || fields[0] !== "SV1" || !fields.slice(1, 5).every(numeric))
    return { invalid: true };
  const [limit, priority, gap, ttl] = fields.slice(1, 5).map(Number);
  const cap = fields[5] === "price" ? null : Number(fields[5]);
  if (
    limit < 1e6 ||
    limit > 1e9 ||
    (priority !== 0 && priority < 1e6) ||
    priority >= limit ||
    gap > 1e9 ||
    ttl < 1 ||
    ttl > 30 ||
    (cap !== null && (!numeric(fields[5]) || cap >= limit))
  )
    return { invalid: true };
  return { limit, priority, gap, ttl, cap };
}
// Scriptable runs a standalone script. Keep in sync with src/widget.ts via parity tests.
function signal(settings, q) {
  if (settings.invalid) return ["Kiểm tra tham số", "#ffe4a4"];
  if (settings.done) return ["Đã đủ mục tiêu", "#dad3ff"];
  if (q.sell >= settings.limit) return ["Chờ giá bán thấp hơn", "#ffe4a4"];
  if (q.sell - q.buy > settings.gap) return ["Chờ chênh lệch giảm", "#ffe4a4"];
  if (settings.cap === null) return ["Đạt giá mua · Kiểm tra vốn", "#ffe4a4"];
  if (q.sell > settings.cap) return ["Chưa đủ ngân sách", "#ffe4a4"];
  return [
    q.sell <= settings.priority ? "Cân nhắc mua · Ưu tiên" : "Có thể cân nhắc mua",
    "#abffdc",
  ];
}
const settings = readSettings(typeof args === "undefined" ? null : args.widgetParameter);
const ttl = (settings && settings.ttl) || 30;
let refresh = Date.now() + Math.min(15, ttl) * 60000;
const site = "https://gold-gold-gold-psi.vercel.app/";
const box = new ListWidget();
box.setPadding(settings ? 10 : 13, 13, settings ? 10 : 13, 13);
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
    now - q.asOf >= ttl * 60000 ||
    instant(q.asOf).slice(0, 10) !== instant(now).slice(0, 10)
  )
    throw Error();
  // Ask for a new snapshot by the quote expiry or local midnight, whichever is sooner.
  const nextDay = (Math.floor((now + 25200000) / 86400000) + 1) * 86400000 - 25200000;
  refresh = Math.min(refresh, q.asOf + ttl * 60000, nextDay);
  if (settings) {
    const [message, tint] = signal(settings, q);
    label(message, small ? 13 : 17, tint, true);
    box.addSpacer(3);
  }
  label("Bán ra   " + money(q.sell), small ? 16 : 20, "#ffe4a4", true);
  box.addSpacer(3);
  label("Mua vào  " + money(q.buy), small ? 14 : 17, "#adf9df", true);
  box.addSpacer(4);
  label(
    "Chênh   " +
      money(q.sell - q.buy) +
      (settings && !small && !settings.done && !settings.invalid ? "   ·   Trước phí" : ""),
    13,
  );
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
  label(settings && settings.done ? "Đã đủ mục tiêu" : "Cần kiểm tra lại", 15, "#ffe4a4", true);
  box.addSpacer(4);
  label("Chờ giá xác minh", 12);
  box.addSpacer();
  label("Mở Sổ Vàng  ↗", 12, "#dad3ff");
}
box.refreshAfterDate = new Date(refresh);
if (!config.runsInWidget) await box.presentMedium();
Script.setWidget(box);
Script.complete();
