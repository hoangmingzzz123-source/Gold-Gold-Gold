export function mountCat(root, g, atlas, native, storeKey) {
  const $ = (id) => root.getElementById(id);

  let s = g.fresh(),
    preview = false,
    busy = false,
    stage = "",
    token = 0,
    waiting = null,
    queued = null;
  const symbols = {
    paw: '<circle cx="4" cy="10" r="2"/><circle cx="9" cy="5" r="2"/><circle cx="15" cy="5" r="2"/><circle cx="20" cy="10" r="2"/><path d="M6 19c-2-3 3-9 6-9s8 6 6 9c-1.7 3-4 1-6 1s-4 2-6-1Z"/>',
    star: '<path d="m12 2 3 6.5 7 .9-5.2 5 .9 7-5.7-3.3-5.8 3.3 1-7-5.2-5 7-.9Z"/>',
    eat: '<path d="M2 14h20l-3 6H5zM4 13c0-2 1-4 4-4 3-4 8-4 9 0 2 0 3 1 3 4M9 3h.5M15 2h.5"/>',
    hug: '<path d="M12 21 3.8 12C-2 5 7 0 12 7 17 0 26 5 20.2 12Z"/><path d="M6 9Q6 7 8 7"/>',
    ball: '<circle cx="12" cy="12" r="9.5"/><path d="M5 6q3 10 14 12M10 3q2 6 11 9M3 12q6 3 10 9M6 16 17 5"/>',
    edit: '<path d="M4 20l1-5L17 3l4 4-12 12-5 1ZM14 6l4 4"/>',
    closet: '<path d="M9 6a3 3 0 1 1 3 3v2L2 18v1h20v-1l-10-7"/>',
    room: '<rect x="2" y="3" width="20" height="18" rx="4"/><circle cx="8" cy="9" r="2"/><path d="m3 18 6-4 3 2 5-6 5 6"/>',
    game: '<path d="M8 6h8c4 0 5 4 6 10 .5 4-3 5-6 0H8c-3 5-6.5 4-6 0C3 10 4 6 8 6ZM6 11h4m-2-2v4m7-2h.3m2.2 2h.3"/>',
  };
  function icon(name) {
    return (
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
      symbols[name] +
      "</svg>"
    );
  }
  function art(i) {
    const [x, y, w, h] = g.bounds[i],
      side = Math.max(w, h);
    const clip =
      "clip-path:inset(" +
      [y, 1254 - x - w, 1254 - y - h, x].map((n) => (n * 100) / 1254 + "%").join(" ") +
      ");";
    const pos =
      clip +
      "width:" +
      125400 / side +
      "%;left:" +
      (((side - w) / 2 - x) * 100) / side +
      "%;top:" +
      (((side - h) / 2 - y) * 100) / side +
      "%;";
    return (
      '<span class="art"><img alt="" draggable="false" style="' +
      pos +
      '" src="' +
      atlas +
      '"></span>'
    );
  }
  function warn(text) {
    $("warning").textContent = text;
  }
  function read() {
    if (preview) return s;
    try {
      const raw = localStorage.getItem(storeKey);
      if (raw === null) return g.fresh();
      const data = JSON.parse(raw);
      if (g.valid(data)) return g.roll(data);
      throw Error();
    } catch (e) {
      preview = true;
      warn("Chơi tạm trong phiên này. Chưa mở được bộ nhớ.");
      return s;
    }
  }
  function draw(msg) {
    const m = g.info(s);
    $("scene").dataset.room = s.room;
    $("stars").innerHTML = icon("star") + s.stars;
    $("pet").style.height = [57, 61, 65, 67][m.age] + "%";
    if ($("pet").dataset.skin !== String(s.skin)) {
      $("pet").innerHTML = art(s.skin);
      $("pet").dataset.skin = s.skin;
    }
    $("pet").setAttribute("aria-label", s.name + " · " + g.outfits[s.skin]);
    $("rename").innerHTML = "<b></b> " + icon("edit");
    $("rename").firstElementChild.textContent = s.name;
    $("age").textContent = m.adult;
    $("life").textContent = "♥ " + s.score;
    $("progress").style.width = m.pct + "%";
    $("next").textContent = m.next;
    $("count").textContent = "Hôm nay " + m.used + "/6";
    $("bubble").textContent =
      msg ||
      (m.used === 6
        ? "Cảm ơn cậu. Mai mình chơi tiếp!"
        : !m.used
          ? "Meo! Chơi với tớ nhé?"
          : "Tớ đang mặc " + g.outfits[s.skin] + "!");
    $("care").innerHTML = ["eat", "hug", "ball"]
      .map(
        (v, i) =>
          '<button class="task ' +
          (s.counts[i] === 2 ? "done" : "") +
          '" data-op="' +
          v +
          '">' +
          icon(v) +
          ["Cho ăn", "Vuốt ve", "Chơi bóng"][i] +
          "<small>" +
          s.counts[i] +
          "/2 " +
          (s.counts[i] === 2 ? "✓" : "") +
          "</small></button>",
      )
      .join("");
    $("hint").textContent = !s.counts.every(Boolean)
      ? "Chăm đủ 3 kiểu trong ngày để nhận 1 ★"
      : !s.played
        ? "Đã nhận 1 ★ • Chơi Nhớ nhịp để nhận thêm 1 ★"
        : "Hôm nay đã nhận 2 ★ • Hẹn ngày mai nhé!";
  }
  function react(op) {
    const heart = $("pop");
    heart.textContent = { eat: "🐟", ball: "🧶", hug: "💕" }[op] || "💛";
    heart.className = "";
    void heart.offsetWidth;
    heart.className = "pop";
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const p = $("pet").firstElementChild;
      p.animate(
        [
          { transform: "rotate(0)" },
          { transform: "translateY(-12px) rotate(-5deg)" },
          { transform: "rotate(4deg)" },
          { transform: "rotate(0)" },
        ],
        { duration: 490 },
      );
    }
  }
  function accept(result, op) {
    busy = false;
    if (!result || !g.valid(result.s)) {
      warn("Chưa lưu được. Mở lại trò chơi để thử lại.");
      return;
    }
    s = result.s;
    draw(result.msg);
    if (result.warning) warn(result.warning);
    if (["eat", "hug", "ball"].includes(op)) react(op);
    if (op === "name" && result.msg.indexOf("Tên cần") < 0) closeSheet();
    if (stage === "closet" || stage === "room") openPanel(stage);
    if ($("sheet").open) $("sheetMsg").textContent = result.msg;
    if (result.unlock > 0) celebrate(result.unlock, result.msg);
  }
  if (native)
    window.pull = function (cb) {
      if (queued) {
        let a = queued;
        queued = null;
        cb(a);
      } else waiting = cb;
    };
  if (native)
    window.push = function (result, op) {
      accept(result, op);
    };
  function act(op, value) {
    if (busy) return;
    const a = { op, key: g.key(s) };
    if (value !== undefined) a.value = value;
    busy = true;
    if (native) {
      if (waiting) {
        const cb = waiting;
        waiting = null;
        cb(a);
      } else queued = a;
      return;
    }
    const before = read();
    const result = g.step(before, a);
    if (!preview && result.s !== before) {
      try {
        localStorage.setItem(storeKey, JSON.stringify(result.s));
      } catch (e) {
        preview = true;
        warn("Chơi tạm • Không lưu được khi đóng trang.");
      }
    }
    accept(result, op);
  }
  function closeSheet() {
    token++;
    stage = "";
    $("sheet").close();
  }
  function panel(id, title, body) {
    token++;
    stage = id;
    $("title").textContent = title;
    $("content").innerHTML = body;
    $("sheetMsg").textContent = "";
    if (!$("sheet").open) $("sheet").showModal();
  }
  function celebrate(id, msg) {
    panel(
      "new",
      "Đã mở khóa!",
      "<div style='width:60%;margin:15px auto'>" +
        art(id) +
        "</div><h2 style='text-align:center'>" +
        g.outfits[id] +
        "</h2><p>" +
        msg +
        "</p><p>" +
        (s.auto ? "Đã tự mặc bộ mới." : "Bạn đang ghim bộ cũ. Có thể đổi trong Tủ đồ.") +
        "</p><button class='primary' id='go'>Tuyệt quá!</button>",
    );
    $("go").onclick = closeSheet;
  }
  function openPanel(id) {
    const m = g.info(s);
    if (id === "closet" || id === "room") {
      const clothes = id === "closet",
        list = clothes ? g.outfits : g.rooms,
        active = clothes ? s.skin : s.room,
        points = clothes ? s.score : s.stars,
        limits = clothes ? g.levels : g.costs;
      const tiles = list
        .map((name, i) => {
          const locked = points < limits[i];
          return (
            '<button class="item ' +
            (locked ? "lock" : "") +
            '" data-index="' +
            i +
            '" aria-pressed="' +
            (i === active) +
            '">' +
            (clothes ? art(i) : '<span class="sample" data-room="' + i + '"></span>') +
            name +
            "<small>" +
            (locked
              ? limits[i] + (clothes ? " ♥" : " ★")
              : i === active
                ? "Đang dùng"
                : "Dùng ngay") +
            "</small></button>"
          );
        })
        .join("");
      panel(
        id,
        clothes ? "Tủ đồ · " + (m.r + 1) + "/9" : "Khung cảnh · " + s.stars + " ★",
        "<p>" +
          (clothes
            ? "Chạm một bộ đã mở để mặc và ghim. Bạn có " + points + " ♥."
            : "Đủ sao sẽ mở vĩnh viễn, không trừ sao. Chăm đủ ba kiểu và thắng Nhớ nhịp mỗi ngày nhận tối đa 2 ★.") +
          '</p><div class="grid" style="' +
          (clothes ? "" : "grid-template-columns:1fr 1fr") +
          '">' +
          tiles +
          "</div>" +
          (clothes
            ? '<button class="primary alt" id="auto" aria-pressed="' +
              s.auto +
              '">Tự mặc đồ mới · ' +
              (s.auto ? "Đang bật" : "Đang tắt") +
              "</button>"
            : ""),
      );
      if (clothes) $("auto").onclick = () => act("auto");
      root.querySelectorAll(".item").forEach(
        (el) =>
          (el.onclick = () => {
            const i = Number(el.dataset.index);
            if (points < limits[i])
              $("sheetMsg").textContent =
                "Cần thêm " + (limits[i] - points) + (clothes ? " lượt chăm." : " sao.");
            else act(clothes ? "skin" : "room", i);
          }),
      );
    } else if (id === "name") {
      panel(
        id,
        "Đặt tên cho mèo",
        '<form id="nameForm"><input aria-label="Tên mèo" id="newName" maxlength="14" required><button class="primary">Lưu tên</button></form>',
      );
      $("newName").value = s.name;
      $("nameForm").onsubmit = (e) => {
        e.preventDefault();
        act("name", $("newName").value);
      };
    } else if (id === "help") {
      panel(
        id,
        "Nuôi mèo thế nào?",
        "<p><b>Chăm mèo</b></p><p>Cho ăn, vuốt ve và chơi bóng. Mỗi kiểu cộng 1 ♥ cho hai lượt đầu mỗi ngày. Chạm vào mèo để nghe mèo nói, không tốn lượt.</p><p><b>Lớn lên cùng mèo</b></p><p>Mèo lớn dần ở 9, 30 và 90 ♥. Xem các mốc mở đồ trong Tủ đồ. Nghỉ chơi không mất đồ hay điểm.</p><p><b>Kiếm sao</b></p><p>Mỗi ngày, chăm đủ ba kiểu được 1 ★. Thắng Nhớ nhịp lần đầu được thêm 1 ★. Dùng sao để mở cảnh mới.</p><p>Lượt mới lúc 0 giờ Việt Nam. ♥ và ★ chỉ dùng trong trò chơi. Tiến độ lưu tại máy, xóa dữ liệu có thể làm mất tiến độ.</p>",
      );
    } else if (id === "game") memory();
  }
  function memory() {
    panel(
      "game",
      "Nhớ nhịp",
      "<p>Nhìn ba món đồ sáng lên rồi chạm lại đúng thứ tự. " +
        (s.played ? "Đã nhận sao hôm nay." : "Thắng để nhận 1 ★ hôm nay.") +
        '</p><div class="grid">' +
        ["🐟", "🎀", "🧶"]
          .map(
            (c, i) =>
              '<button class="tile" aria-label="' +
              ["Cá", "Nơ", "Cuộn len"][i] +
              '">' +
              c +
              "</button>",
          )
          .join("") +
        '</div><p role="status" id="prompt">Sẵn sàng chưa?</p><button class="primary" id="start">Bắt đầu</button>',
    );
    const tiles = Array.from(root.querySelectorAll(".tile"));
    const delay = (ms) => new Promise((res) => setTimeout(res, ms));
    let pattern = [],
      pos = 0,
      canPlay = false;
    function restart() {
      canPlay = false;
      $("start").style.display = "flex";
      $("start").textContent = "Chơi lại";
    }
    $("start").onclick = async () => {
      const round = ++token;
      canPlay = false;
      pos = 0;
      $("start").style.display = "none";
      $("prompt").textContent = "Quan sát nhé…";
      pattern = [0, 1, 2, 3].map(() => Math.floor(Math.random() * 3));
      await delay(400);
      for (const i of pattern) {
        if (token !== round) return;
        tiles[i].classList.add("lit");
        await delay(570);
        tiles[i].classList.remove("lit");
        await delay(250);
      }
      if (token !== round) return;
      canPlay = true;
      $("prompt").textContent = "Đến lượt bạn · 0/4";
    };
    tiles.forEach(
      (el, i) =>
        (el.onclick = () => {
          if (!canPlay) return;
          el.classList.add("lit");
          setTimeout(() => el.classList.remove("lit"), 210);
          if (i !== pattern[pos]) {
            $("prompt").textContent = "Chưa đúng. Mình thử lại nhé!";
            restart();
            return;
          }
          pos++;
          $("prompt").textContent = "Đúng rồi · " + pos + "/4";
          if (pos === 4) {
            restart();
            act("win");
          }
        }),
    );
  }
  $("brand").innerHTML = icon("paw");
  $("close").onclick = closeSheet;
  $("sheet").addEventListener("close", () => {
    if (!$("sheet").open) {
      token++;
      stage = "";
    }
  });
  $("help").onclick = () => openPanel("help");
  $("rename").onclick = () => openPanel("name");
  $("stars").onclick = () => openPanel("room");
  $("nav").innerHTML = ["closet", "room", "game"]
    .map(
      (v, i) =>
        '<button class="tab" data-panel="' +
        v +
        '">' +
        icon(v) +
        ["Tủ đồ", "Khung cảnh", "Nhớ nhịp"][i] +
        "</button>",
    )
    .join("");
  $("nav").onclick = (e) => {
    const el = e.target.closest("button");
    if (el) openPanel(el.dataset.panel);
  };
  $("care").onclick = (e) => {
    const el = e.target.closest("button");
    if (el) act(el.dataset.op);
  };
  let chats = 0;
  $("pet").onclick = () => {
    react("hug");
    $("bubble").textContent = [
      "Rừ rừ… tớ thích cậu!",
      "Tớ thích cá và ngủ nướng!",
      "Meo meo, cậu về rồi!",
      "Cùng chơi Nhớ nhịp nhé!",
    ][chats++ % 4];
  };
  if (!native) {
    s = read();
    draw();
    window.addEventListener("storage", changed);
  }
  function changed(e) {
    if (!busy && (e.key === null || e.key === storeKey)) {
      s = read();
      draw();
    }
  }
  const timer = setInterval(() => {
    if (!busy && s.day < g.today()) {
      s = g.roll(s);
      draw("Ngày mới, cùng chơi nhé!");
    }
  }, 10000);

  return () => {
    token++;
    clearInterval(timer);
    window.removeEventListener("storage", changed);
    if ($("sheet").open) $("sheet").close();
  };
}
