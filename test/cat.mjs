import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { catGame } from "../src/cat/model.js";
import { catKey, clearLocal } from "../src/privacy.ts";
import { widgetSource } from "../scripts/build-cat.mjs";
const g = catGame(),
  step = (s, op, value) => g.step(s, { key: g.key(s), op, value }, s.day).s;
const script = readFileSync(new URL("../public/MeoThanTai.js", import.meta.url), "utf8");
test("20 ngày đủ lượt mở 9 tạo hình, 4 cảnh và không trừ điểm khi vắng mặt", () => {
  let s = g.fresh(100),
    reached = [0];
  for (let d = 100; d < 120; d++) {
    s = g.roll(s, d);
    for (const op of ["eat", "hug", "ball", "hug", "ball", "eat"]) {
      const old = s;
      s = step(s, op);
      assert.ok(g.valid(s));
      if (old.skin !== s.skin) reached.push(s.score);
    }
    assert.equal(s.score, (d - 99) * 6);
    assert.equal(step(s, "eat"), s);
    s = step(s, "win");
    assert.equal(step(s, "win"), s);
    assert.equal(s.stars, (d - 99) * 2);
  }
  assert.deepEqual(reached, [0, 3, 9, 18, 30, 45, 66, 90, 120]);
  assert.equal(g.info(s).adult, "Linh miêu");
  for (let i = 0; i < 4; i++) assert.equal(step(s, "room", i).room, i);
  const later = g.roll(s, 389);
  assert.deepEqual(later.counts, [0, 0, 0]);
  assert.equal(later.played, false);
  assert.equal(later.score, 120);
  assert.equal(later.skin, 8);
  assert.equal(later.stars, 40);
});
test("Ghim đồ, tự mặc, chặn thao tác cũ, không mặc đồ hoặc chọn cảnh bị khóa", () => {
  const start = g.fresh(200);
  assert.equal(step(start, "room", 1), start);
  assert.equal(step(start, "skin", 1), start);
  let s = step(start, "skin", 0);
  for (const op of ["eat", "ball", "hug"]) s = step(s, op);
  assert.equal(s.score, 3);
  assert.equal(s.skin, 0);
  assert.equal(step(s, "auto").skin, 1);
  assert.equal(g.step(s, { key: g.key(start), op: "eat" }, 200).s, s);
  assert.equal(g.step(s, { key: g.key(s), op: "eat" }, 201).s.score, 3);
  assert.equal(step(s, "name", "<Mít>").name, "Mít");
});
test("Tiến độ lỗi bị loại và dữ liệu mèo được xóa cùng dữ liệu cục bộ", () => {
  const s = g.fresh();
  for (const bad of [
    { room: 4 },
    { name: "<script>" },
    { skin: 1 },
    { counts: [0, 3, 0] },
    { score: -1 },
  ])
    assert.ok(!g.valid({ ...s, ...bad }));
  const store = new Map([
    [catKey, JSON.stringify(s)],
    ["other", "untouched"],
  ]);
  assert.equal(
    clearLocal({ getItem: (k) => store.get(k) ?? null, removeItem: (k) => store.delete(k) }),
    true,
  );
  assert.deepEqual([...store.keys()], ["other"]);
});
test("Widget tải về khớp mã nguồn và không gọi mạng", () => {
  assert.ok(widgetSource() === script, "Chạy npm run build:cat sau khi sửa trò chơi");
  assert.ok(!/\bfetch\(|new Request\(|https?:\/\//.test(script));
});
test("Widget Scriptable nhỏ, vừa, lớn dùng chung bộ nhớ và bỏ qua chạm trùng", async () => {
  const AsyncFunction = (async () => {}).constructor;
  const simulate = new AsyncFunction(
    "Script",
    "ListWidget",
    "args",
    "config",
    "FileManager",
    "Device",
    "DrawContext",
    "Image",
    "Data",
    "Color",
    "Font",
    "Rect",
    "Size",
    "LinearGradient",
    script,
  );
  const files = new Map();
  async function run(size, id) {
    const lines = [],
      buttons = [];
    class Stack {
      addStack() {
        return this;
      }
      centerAlignContent() {}
      layoutVertically() {}
      addSpacer() {}
      addText(t) {
        lines.push(t);
        return {};
      }
      addButton(title, options) {
        buttons.push(options.id);
      }
      addImage() {
        return { applyFittingContentMode() {} };
      }
      setPadding() {}
    }
    class Draw {
      drawImageInRect() {}
      getImage() {
        return {};
      }
    }
    const fm = {
      documentsDirectory: () => "local",
      joinPath: (a, b) => a + b,
      readString: (k) => files.get(k),
      writeString: (k, v) => files.set(k, v),
      fileExists: (k) => files.has(k),
    };
    await simulate(
      { setWidget() {}, complete() {} },
      Stack,
      { widgetAction: id ? { id } : null },
      { runsInWidget: true, widgetFamily: size },
      { local: () => fm },
      { systemVersion: () => "17.7.2" },
      Draw,
      { fromData: (data) => data },
      { fromBase64String: (x) => Buffer.from(x, "base64") },
      class {},
      { boldSystemFont() {} },
      class {},
      class {},
      class {},
    );
    return { lines: lines.join(" "), buttons };
  }
  const { buttons } = await run("medium");
  assert.equal(buttons.length, 3);
  await run("medium", buttons[0]);
  const next = await run("medium", buttons[0]);
  assert.match(next.lines, /1 ♥/);
  const third = await run("large", next.buttons[1]);
  assert.match((await run("medium", third.buttons[2])).lines, /Nơ đào/);
  const small = await run("small");
  assert.equal(small.buttons.length, 0);
  assert.match(small.lines, /3 ♥/);
});
