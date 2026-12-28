export function catGame() {
  const outfits = [
    "Chuông nhỏ",
    "Nơ đào",
    "Cỏ bốn lá",
    "Áo dài Tết",
    "Cá mập con",
    "Phù thủy",
    "Hoa anh đào",
    "Ngân hà",
    "Thần tài",
  ];
  const levels = [0, 3, 9, 18, 30, 45, 66, 90, 120];
  const rooms = ["Nắng mai", "Vườn đào", "Biển ngọc", "Trăng sao"];
  const costs = [0, 2, 6, 12];
  const bounds = [
    [36, 2, 342, 395],
    [432, 1, 363, 397],
    [839, 0, 364, 402],
    [39, 403, 349, 420],
    [429, 407, 384, 414],
    [818, 402, 420, 415],
    [31, 823, 359, 424],
    [391, 824, 430, 425],
    [825, 818, 420, 430],
  ];
  const today = () => Math.floor((Date.now() + 25200000) / 86400000);
  const fresh = (day = today()) => ({
    version: 1,
    day,
    name: "Bông",
    score: 0,
    counts: [0, 0, 0],
    stars: 0,
    played: false,
    skin: 0,
    auto: true,
    room: 0,
    rev: 0,
  });
  const index = (a, n) => a.filter((x) => x <= n).length - 1;
  const rank = (s) => index(levels, s.score);
  function valid(s) {
    const nat = (v) => Number.isSafeInteger(v) && v >= 0;
    return (
      s &&
      s.version === 1 &&
      nat(s.day) &&
      nat(s.rev) &&
      nat(s.score) &&
      nat(s.stars) &&
      Array.isArray(s.counts) &&
      s.counts.length === 3 &&
      s.counts.every((n) => nat(n) && n <= 2) &&
      s.score >= s.counts.reduce((a, b) => a + b, 0) &&
      typeof s.name === "string" &&
      /^[^<>\u0000-\u001f]{1,28}$/.test(s.name) &&
      s.name.trim().length > 0 &&
      nat(s.skin) &&
      s.skin <= rank(s) &&
      nat(s.room) &&
      s.room < costs.length &&
      costs[s.room] <= s.stars &&
      typeof s.auto === "boolean" &&
      typeof s.played === "boolean"
    );
  }
  const roll = (s, d = today()) =>
    d > s.day ? { ...s, day: d, counts: [0, 0, 0], played: false, rev: s.rev + 1 } : s;
  const key = (s) => s.day + "." + s.rev;
  function info(s) {
    const r = rank(s),
      more = levels[r + 1],
      used = s.counts.reduce((a, b) => a + b, 0);
    const age = index([0, 9, 30, 90], s.score);
    return {
      r,
      more,
      age,
      used,
      adult: ["Mèo con", "Mèo nhí", "Mèo lớn", "Linh miêu"][age],
      pct: more ? ((s.score - levels[r]) / (more - levels[r])) * 100 : 100,
      next: more ? "Còn " + (more - s.score) + " lượt · " + outfits[r + 1] : "Đủ bộ 9 trang phục",
      roomNext: index(costs, s.stars) + 1,
    };
  }
  function step(old, a, day = today()) {
    const s = roll(old, day),
      same = (msg) => ({ s, msg });
    if (!a || a.key !== key(s)) return same("Đã cập nhật. Chạm lại nhé!");
    const t = { ...s, counts: s.counts.slice(), rev: s.rev + 1 };
    let msg = "",
      unlock = -1;
    if (["eat", "hug", "ball"].includes(a.op)) {
      const i = ["eat", "hug", "ball"].indexOf(a.op);
      if (s.counts[i] >= 2)
        return same(
          ["Bụng tròn rồi, meo!", "Ôm thêm vẫn thích!", "Cho tớ nghỉ tí nhé!"][i] + " • Đủ 2 lượt",
        );
      t.counts[i]++;
      t.score++;
      msg = [
        ["Cá ngon quá, cảm ơn nha!", "No căng cái bụng rồi!"],
        ["Rừ rừ… ấm quá!", "Cho tớ nằm đây nhé!"],
        ["Bắt được bóng rồi!", "Lăn thêm một vòng nào!"],
      ][i][s.counts[i]];
      if (t.counts.every(Boolean) && !s.counts.every(Boolean)) {
        t.stars++;
        msg += "  +1 ★";
      }
      if (rank(t) > rank(s)) {
        unlock = rank(t);
        if (s.auto) t.skin = unlock;
      }
    } else if (a.op === "win") {
      if (s.played) return same("Đúng rồi! Hôm nay đã nhận sao.");
      t.played = true;
      t.stars++;
      msg = "Nhớ giỏi quá! +1 ★";
    } else if (a.op === "auto") {
      t.auto = !s.auto;
      if (t.auto) t.skin = rank(t);
      msg = t.auto ? "Tự mặc đồ mới khi mở khóa" : "Giữ trang phục hiện tại";
    } else if (a.op === "skin" && Number.isInteger(a.value) && a.value >= 0 && a.value <= rank(s)) {
      t.skin = a.value;
      t.auto = false;
      msg = "Đã mặc " + outfits[t.skin];
    } else if (
      a.op === "room" &&
      Number.isInteger(a.value) &&
      a.value >= 0 &&
      a.value < rooms.length &&
      costs[a.value] <= s.stars
    ) {
      t.room = a.value;
      msg = "Đã chuyển đến " + rooms[t.room];
    } else if (a.op === "name" && typeof a.value === "string") {
      t.name = Array.from(a.value.replace(/[<>\u0000-\u001f]/g, "").trim())
        .slice(0, 14)
        .join("");
      if (!t.name) return same("Tên cần có ít nhất một ký tự.");
      msg = "Meo! Tớ thích tên này!";
    } else return same("Chưa mở khóa.");
    if (!valid(t)) return same("Không thể lưu thay đổi.");
    return { s: t, msg, unlock };
  }
  return {
    outfits,
    levels,
    rooms,
    costs,
    bounds,
    today,
    fresh,
    rank,
    valid,
    roll,
    key,
    info,
    step,
  };
}
