import { useState, useEffect } from "react";
import Guide, { Item, type Pose } from "./Guide";
import { money, fmt, dayVN, stepQty, stamp, type Point, type Quote, type Goal } from "./finance";
import { historyPQ, series } from "./data";
import { verified } from "./pocket";
import { dca, movement, weekly } from "./insights";
type Context = { goal?: Goal; q?: Quote; now: number; ttl: number };
const change = (v: number) =>
  v === 0 ? "không đổi" : (v > 0 ? "tăng " : "giảm ") + money(Math.abs(v));
export function hanaTip({ goal, q, now, ttl }: Context): { pose: Pose; text: string } {
  if (goal && goal.held !== null && goal.held >= goal.target)
    return {
      pose: "vault",
      text: "Bạn đã đủ số chỉ dự kiến. Hãy kiểm tra giá vốn và sao lưu sổ nhé.",
    };
  if (!verified(q, now, ttl))
    return {
      pose: "wait",
      text: "Mình đang chờ hai bảng Phú Quý cùng xác nhận giá và giờ trong ngày.",
    };
  const gap = q.sell - q.buy;
  if (!goal)
    return {
      pose: "market",
      text: "Nếu mua rồi bán ngay một chỉ, chênh lệch là " + money(gap) + " trước phí.",
    };
  if (gap > goal.gap)
    return {
      pose: "stop",
      text:
        "Chênh lệch vượt mức bạn đặt " +
        money(gap - goal.gap) +
        "/chỉ. Hãy kiểm tra điều kiện mua lại.",
    };
  if (q.sell >= goal.limit)
    return {
      pose: "wait",
      text:
        "Giá tiệm bán " +
        (q.sell === goal.limit
          ? "đang bằng trần. Bạn đặt mua dưới trần."
          : "cao hơn trần " + money(q.sell - goal.limit) + "/chỉ."),
    };
  if (goal.held === null || goal.budget === null)
    return {
      pose: "explain",
      text: "Giá đã đạt ngưỡng. Điền số chỉ đã mua và ngân sách còn lại để kiểm tra lượt tiếp theo.",
    };
  const qty = stepQty(goal),
    need = Math.round(q.sell * qty);
  if (need > goal.budget)
    return {
      pose: "stop",
      text: "Còn thiếu " + money(need - goal.budget) + " cho " + fmt(qty) + " chỉ, chưa tính phí.",
    };
  return {
    pose: "buy",
    text:
      "Đủ điều kiện cho " +
      fmt(qty) +
      " chỉ với " +
      money(need) +
      " trước phí. Kiểm tra giá tại tiệm và tiền dự phòng nhé.",
  };
}
export default function Coach(props: Context & { edit: () => void; reload: () => void }) {
  const { q, goal, now, ttl } = props;
  const tip = hanaTip(props);
  const today = dayVN(now);
  const [revision, refresh] = useState(0);
  const [history, set] = useState<{ day: string; rows: Point[] }>();
  const rows = history?.day === today ? history.rows : undefined;
  useEffect(() => {
    let stop = false;
    const timer = setTimeout(() => {
      let batch: Point[] = [];
      historyPQ(
        today,
        7,
        () => stop,
        (v) => {
          batch = v;
        },
      )
        .catch(() => {})
        .finally(() => {
          if (!stop) set({ day: today, rows: batch });
        });
    }, 10);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [today, revision]);
  const move = movement(q, rows ?? [], now, ttl);
  return (
    <div className="stack">
      <div className="between wrap">
        <h2>
          <Item id={15} /> Hana giải thích
        </h2>
        <button
          className="link"
          onClick={() => {
            props.reload();
            set(undefined);
            refresh((x) => x + 1);
          }}
        >
          Cập nhật
        </button>
      </div>
      <Guide pose={tip.pose}>
        <b>Nhẫn tròn Phú Quý 999.9</b>
        <p>{tip.text}</p>
      </Guide>
      {verified(q, now, ttl) && (
        <>
          <small>Hai bảng cùng hãng · {stamp(q.asOf)} · Đồng/chỉ</small>
          <div className="svStats">
            <div>
              Tiệm bán<b>{money(q.sell)}</b>
            </div>
            <div>
              Tiệm mua lại<b>{money(q.buy)}</b>
            </div>
          </div>
          {goal && (
            <div className="svPanel stack">
              <h3>Kế hoạch của bạn</h3>
              {[
                [q.sell < goal.limit, "Giá bán dưới " + money(goal.limit)],
                [q.sell <= goal.priority, "Ưu tiên từ " + money(goal.priority) + " trở xuống"],
                [q.sell - q.buy <= goal.gap, "Chênh tối đa " + money(goal.gap)],
              ].map(([v, t]) => (
                <div key={String(t)}>
                  {v ? "✓" : "○"} {t}
                </div>
              ))}
              <small>Lượt mua xét tối đa 1 chỉ, hoặc 0,5 chỉ khi chỉ thiếu nửa chỉ.</small>
            </div>
          )}
          <h3>So với hôm qua</h3>
          {!rows ? (
            <p>Đang đọc lịch sử cùng loại nhẫn…</p>
          ) : !move ? (
            <p>Thiếu bảng giá hôm qua. Chưa thể giải thích thay đổi trong ngày.</p>
          ) : (
            <>
              <p>
                Giá bán {change(move.diff)} ({fmt(move.pct)}%). Giá mua lại {change(move.bidDiff)}.
                Chênh lệch {change(move.gapDiff)}.
              </p>
              <p>
                {move.avg === null
                  ? "Chưa đủ 7 ngày liên tiếp để tính bình quân."
                  : "Giá bán bình quân 7 ngày trước là " +
                    money(move.avg) +
                    "/chỉ. Hôm nay " +
                    (q.sell === move.avg
                      ? "bằng bình quân."
                      : (q.sell > move.avg ? "cao hơn " : "thấp hơn ") +
                        money(Math.abs(q.sell - move.avg)) +
                        "/chỉ.")}
              </p>
              <small>
                So với bảng lưu ngày trước, không nhất thiết cùng giờ. Chênh lệch thay đổi bằng mức
                đổi giá bán trừ mức đổi giá mua. Không dự báo ngày mai.
              </small>
            </>
          )}
        </>
      )}
      <div className="row wrap">
        <button className="solid" onClick={props.edit}>
          {goal ? "Chỉnh kế hoạch" : "Đặt mục tiêu"}
        </button>
        <a href="#gop-deu">Thử góp đều →</a>
      </div>
      <small>
        Tính trên thiết bị. Nguồn{" "}
        <a href="https://phuquygroup.vn/" target="_blank" rel="noreferrer">
          Phú Quý
        </a>{" "}
        ·{" "}
        <a href="https://banggia.phuquygroup.vn/" target="_blank" rel="noreferrer">
          Bảng bán lẻ
        </a>
        .
      </small>
    </div>
  );
}
const sample = [12800000, 13300000, 12900000, 12600000, 13800000, 13500000];
export function Recurring({ today }: { today: string }) {
  const [values, set] = useState(sample.map(String));
  const [cash, contribute] = useState("4000000"),
    [fee, charge] = useState("0"),
    [exit, sale] = useState("0"),
    [lot, size] = useState(0.5);
  const [bid, back] = useState("13200000");
  const [market, load] = useState(false),
    [trial, record] = useState<{ today: string; rows: Point[]; source: string }>();
  const [retry, again] = useState(0);
  useEffect(() => {
    if (!market) return;
    let ignore = false;
    series("SJ9999", today, !!retry)
      .then((r) => {
        if (!ignore) record({ rows: weekly(r.data, today), source: r.source, today });
      })
      .catch(() => {
        if (!ignore) record({ today, rows: [], source: "" });
      });
    return () => {
      ignore = true;
    };
  }, [market, today, retry]);
  const ready = trial?.today === today;
  const rows = market
    ? ready
      ? trial.rows
      : []
    : values.map((v, i) => ({
        date: "Tháng " + (i + 1),
        sell: +v,
        buy: i === values.length - 1 ? +bid : +v,
      }));
  let result, error;
  try {
    if ([cash, fee, exit].some((x) => !x))
      throw Error("Điền đủ tiền góp và phí, có thể nhập phí 0.");
    result = dca(rows, +cash, lot, +fee, +exit);
  } catch (e) {
    error = (e as Error).message;
  }
  const field = (label: string, v: string, fn: (v: string) => void) => (
    <label key={label}>
      {label}
      <input
        type="text"
        inputMode="numeric"
        value={v}
        onChange={(e) => {
          if (/^\d{0,11}$/.test(e.target.value)) fn(e.target.value);
        }}
      />
    </label>
  );
  return (
    <div className="stack">
      <h2>
        <Item id={4} /> Góp đều mua vàng
      </h2>
      <p>
        Góp một khoản bằng nhau mỗi kỳ. Mua theo bước, giữ tiền dư cho kỳ tới. Nếu chưa đủ tiền,
        toàn bộ khoản góp chuyển sang kỳ sau.
      </p>
      <div className="twoWays">
        <button aria-pressed={!market} onClick={() => load(false)}>
          6 tháng giả định
        </button>
        <button aria-pressed={market} onClick={() => load(true)}>
          4 tuần lịch sử
        </button>
      </div>
      <div className="bkPair">
        {field(market ? "Góp mỗi tuần (₫)" : "Góp mỗi tháng (₫)", cash, contribute)}
        <label>
          Bước mua
          <select value={lot} onChange={(e) => size(+e.target.value)}>
            <option value="0.5">0,5 chỉ</option>
            <option value="1">1 chỉ</option>
          </select>
        </label>
        {field("Phí mỗi lần mua (₫)", fee, charge)}
        {field("Phí bán cuối kỳ (₫)", exit, sale)}
      </div>
      {!market ? (
        <details className="svPanel">
          <summary>Sửa giá giả định · đồng/chỉ</summary>
          <div className="bkPair">
            {values.map((v, i) =>
              field("Tiệm bán tháng " + (i + 1), v, (x) =>
                set(values.map((n, j) => (j === i ? x : n))),
              ),
            )}
            {field("Tiệm mua lại tháng 6", bid, back)}
          </div>
        </details>
      ) : (
        <small>
          Nhẫn SJC 9999 · {trial?.source || "Dữ liệu lịch sử"} · Bốn mốc cách nhau đúng 7 ngày, mốc
          cuối trong tuần vừa qua.
        </small>
      )}
      {market && !rows.length ? (
        !ready ? (
          <p>Đang tải lịch sử…</p>
        ) : (
          <p role="status">
            Chưa đủ bốn mốc liên tiếp.{" "}
            <button
              className="link"
              onClick={() => {
                record(undefined);
                again((n) => n + 1);
              }}
            >
              Thử lại
            </button>
          </p>
        )
      ) : !result ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          <div className="svStats">
            {[
              ["Đã góp", money(result.contributed)],
              ["Vàng tích lũy", fmt(result.qty) + " chỉ"],
              ["Giá vốn mỗi chỉ", result.avg === null ? "Chưa mua" : money(result.avg)],
              ["Tiền dư", money(result.cash)],
              ["Bán hết và cộng tiền dư", money(result.end)],
              ["Lãi/lỗ giả định", money(result.result)],
            ].map(([t, v]) => (
              <div key={t}>
                {t}
                <b>{v}</b>
              </div>
            ))}
          </div>
          <small>
            Giá thu lại cuối kỳ {money(rows.at(-1)!.buy)}/chỉ. Tổng phí mua {money(result.fees)}. Bỏ
            qua lãi tiền mặt, thuế và chi phí khác.
          </small>
          {result.steps.map((s) => (
            <div key={s.date} className="svLine">
              <span>
                {s.date}
                <small>{money(s.sell)}/chỉ</small>
              </span>
              <span>
                {s.units ? fmt(s.units) + " chỉ" : "Chưa đủ lô"}
                <small>Dư {money(s.cash)}</small>
              </span>
            </div>
          ))}
        </>
      )}
      <small>
        Biến thể của{" "}
        <a
          href="https://www.investor.gov/introduction-investing/investing-basics/glossary/dollar-cost-averaging"
          target="_blank"
          rel="noreferrer"
        >
          góp đều DCA
        </a>{" "}
        cho vàng vật chất. Không bảo đảm có lãi. Chỉ mô phỏng, không tự động mua.
      </small>
      <a href="#lich-gop">Đặt lịch xem lại kế hoạch →</a>
    </div>
  );
}
