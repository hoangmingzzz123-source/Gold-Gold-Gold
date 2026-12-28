import { useEffect, useRef, useState } from "react";
import { fmt, money, type Point } from "./finance";
import { stockSeries, series } from "./data";
import { watchlist } from "./market";
import { advance, capital, initialPlay, performance, worth } from "./pocket";
import { Item } from "./Guide";
const demo = [130, 133, 129, 128, 126, 131, 134, 130, 136, 139, 137, 142, 140, 137, 141, 143].map(
  (n, i) => ({ date: "Mốc " + (i + 1), sell: n * 100000, buy: n * 100000 - 300000 }),
);
export default function Rehearsal({ today }: { today: string }) {
  const [rows, set] = useState<Point[]>(demo);
  const [market, choose] = useState("demo");
  const [selected, pick] = useState("demo");
  const [s, change] = useState(initialPlay);
  const [amount, qty] = useState("1"),
    [charge, fee] = useState("0");
  const [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const version = useRef(0);
  useEffect(
    () => () => {
      version.current++;
    },
    [],
  );
  const stock = market !== "demo" && market !== "SJ9999";
  const p = rows[s.index],
    done = s.index === rows.length - 1;
  const rate = charge === "" ? NaN : Number(charge);
  const valid = Number.isFinite(rate) && rate >= 0 && rate <= 10;
  const score = performance(s, rows, valid ? rate : 0, stock);
  const value = worth(s, p, valid ? rate : 0);
  const past = rows.slice(0, s.index + 1);
  const low = Math.min(...past.map((x) => x.buy)),
    high = Math.max(...past.map((x) => x.sell));
  const points = (key: "buy" | "sell") =>
    past
      .map((x, i) =>
        [
          5 + (i * 310) / Math.max(1, s.index),
          95 - ((x[key] - low) * 86) / Math.max(1, high - low),
        ].join(","),
      )
      .join(" ");
  async function load() {
    if (s.index && !done && !confirm("Bỏ lượt tập hiện tại và mở bài mới?")) return;
    const request = ++version.current;
    wait(true);
    fail("");
    try {
      const result =
        selected === "demo"
          ? { data: demo, source: "Mẫu" }
          : selected === "SJ9999"
            ? await series(selected, today)
            : { data: await stockSeries(selected, today), source: "VNDIRECT" };
      if (version.current !== request) return;
      if (result.data.length < 8) throw Error();
      set(result.data.slice(-31));
      choose(selected);
      source(result.source);
      qty(["demo", "SJ9999"].includes(selected) ? "1" : "100");
      change(initialPlay());
    } catch {
      if (request === version.current)
        fail("Không đủ 8 mốc lịch sử. Bài đang mở được giữ nguyên. Bạn có thể dùng bài mẫu.");
    } finally {
      if (request === version.current) wait(false);
    }
  }
  const [origin, source] = useState("Mẫu");
  function act(a: "buy" | "sell" | "wait") {
    try {
      change(advance(s, rows, a, Number(amount.replace(",", ".")), rate, stock));
      fail("");
    } catch (e) {
      fail((e as Error).message);
    }
  }
  return (
    <div className="stack">
      <div>
        <h2>
          <Item id={4} />
          100 triệu đồng giả định
        </h2>
        <p>
          Chọn hành động rồi mở mốc giá tiếp theo. Chỉ luyện tập trên máy, không gửi lệnh hay sử
          dụng tiền thật.
        </p>
      </div>
      <div className="bkPair">
        <label>
          Bài tập
          <select disabled={busy} value={selected} onChange={(e) => pick(e.target.value)}>
            <option value="demo">Mẫu · Nhẫn giả định</option>
            <option value="SJ9999">Lịch sử · Nhẫn SJC 9999</option>
            {watchlist.map((t) => (
              <option value={t} key={t}>
                Lịch sử · {t}
              </option>
            ))}
          </select>
        </label>
        <button className="borderBtn" disabled={busy} onClick={load}>
          {busy ? "Đang tải…" : selected === market ? "Chơi lại" : "Mở bài"}
        </button>
      </div>
      <div className="playField">
        <div className="between wrap">
          <b>
            {market === "demo" ? "Giá giả định" : market === "SJ9999" ? "Nhẫn SJC" : market} ·{" "}
            {p.date}
          </b>
          <small>
            {s.index + 1}/{rows.length}
          </small>
        </div>
        <strong>{money(value)}</strong>
        <span>
          Giá trị nếu bán hết · {fmt(s.qty)} {stock ? "CP" : "chỉ"} · Tiền dư {money(s.cash)}
        </span>
        {s.index > 0 && (
          <svg
            className="priceLine"
            viewBox="0 0 320 105"
            role="img"
            aria-label="Giá tại các mốc đã mở"
          >
            <polyline points={points("sell")} stroke="#ffda91" />
            {!stock && <polyline points={points("buy")} stroke="#87e7d8" />}
          </svg>
        )}
        <div className="between wrap">
          <span>
            {stock ? "Đóng cửa điều chỉnh" : "Tiệm bán"} {money(p.sell)}
          </span>
          {!stock && <span>Tiệm mua {money(p.buy)}</span>}
        </div>
      </div>
      {!done && (
        <>
          <div className="bkPair">
            <label>
              {stock ? "Số cổ phiếu" : "Số chỉ"}
              <input
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(e) => {
                  if (/^\d{0,7}([.,]\d?)?$/.test(e.target.value)) qty(e.target.value);
                }}
              />
            </label>
            <label>
              Phí mỗi chiều (%)
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={10}
                step="any"
                disabled={s.index > 0}
                value={charge}
                onChange={(e) => fee(e.target.value)}
              />
            </label>
          </div>
          <div className="paperButtons">
            <button disabled={busy} onClick={() => act("buy")}>
              Mua ảo
            </button>
            <button disabled={busy} onClick={() => act("sell")}>
              Bán ảo
            </button>
            <button disabled={busy} onClick={() => act("wait")}>
              Bỏ lượt
            </button>
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="bkItem" role="status">
        <h3>
          {done ? "Kết quả cuối bài" : "So với giữ tiền"} · {money(score.gain)}
        </h3>
        <p>
          {s.history[0] ??
            "Bắt đầu với " +
              money(capital) +
              " tiền mặt. Chỉ giá đã mở mới xuất hiện trên biểu đồ."}
        </p>
        {s.index > 0 && (
          <>
            <p>
              Mua tối đa tại mốc thứ hai rồi giữ · {money(score.passive)}. Bạn{" "}
              {value >= score.passive ? "cao hơn hoặc bằng" : "thấp hơn"} phương án này{" "}
              {money(Math.abs(value - score.passive))}.
            </p>
            <p>
              Phí đã trả {money(s.fees)} · Giảm sâu nhất {fmt(score.drawdown * 100)}%
            </p>
            <small>
              {score.gain < 0
                ? "Thử lại với số lượng nhỏ hơn và so chi phí sau mỗi lần thay đổi."
                : "Thử đổi mức phí và xem kết quả còn giữ được bao nhiêu."}{" "}
              Kết quả bài tập không dự báo tương lai.
            </small>
          </>
        )}
      </div>
      <small>
        Nguồn · {origin}. Mua theo giá bán, bán theo giá mua tại mốc kế tiếp có dữ liệu.{" "}
        {stock
          ? "Cổ phiếu dùng giá đóng cửa điều chỉnh như đơn vị mô phỏng ở cả hai chiều. Đây không phải giá khớp thực tế."
          : "Giá tính theo đồng/chỉ."}{" "}
        Trừ phí giả định hai chiều, bỏ qua thuế, trượt giá, giới hạn ngày thanh toán và lãi tiền
        mặt. Không tự lưu lượt tập khi tải lại.
      </small>
      {s.history.length > 1 && (
        <details>
          <summary>Nhật ký bài tập</summary>
          {s.history.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </details>
      )}
    </div>
  );
}
