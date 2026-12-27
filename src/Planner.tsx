import { evaluate } from "./timing";
import { useRingHistory } from "./useRingHistory";
import ModelDetails from "./Outlook";
import { percent, dateLabel } from "./forecast";
import { Portrait, Item } from "./Guide";
import { useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown, CircleHelp, SlidersHorizontal, Info } from "lucide-react";
import {
  dayVN,
  stepQty,
  fmt,
  initial,
  isRecent,
  money,
  trade,
  validGoal,
  type Goal,
  type Quote,
} from "./finance";
import { factors } from "./market";

export function Cash({
  label,
  value,
  onChange,
  hint,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  required?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        inputMode="numeric"
        required={required}
        placeholder={hint || "Chưa nhập"}
        value={value === "" ? "" : fmt(+value, 0)}
        onChange={(e) => {
          const n = e.target.value.replace(/[.\s₫]/g, "");
          if (/^\d{0,13}$/.test(n)) onChange(n);
        }}
      />
    </label>
  );
}
export function PlanSummary({
  q,
  goal,
  now,
  ttl,
  failed,
  open,
  edit,
}: {
  q?: Quote;
  goal: Goal;
  now: number;
  ttl: number;
  failed: boolean;
  open?: () => void;
  edit: () => void;
}) {
  const ring = useRingHistory(!!q && !failed && q.check !== "manual", dayVN(now));
  const tip = evaluate(
    { kind: "gold", code: "PQ", qty: stepQty(goal), sell: false },
    { gold: failed ? undefined : q, history: ring.rows, checkingHistory: ring.loading },
    goal,
    ttl,
    now,
  );
  return (
    <section className="plan card">
      <div className="between">
        <h2>
          <Item id={4} /> Kế hoạch tích lũy
        </h2>
        <button className="iconBtn" aria-label="Chỉnh kế hoạch" onClick={edit}>
          <SlidersHorizontal />
        </button>
      </div>
      <p className="planLabel">Nhẫn Phú Quý · Mục tiêu {fmt(goal.target)} chỉ</p>
      <div className="planStats">
        <div>
          Giá bán dưới<b>{fmt(goal.limit)} ₫</b>
        </div>
        <div>
          Chênh tối đa<b>{fmt(goal.gap)} ₫</b>
        </div>
      </div>
      <div className="tip">
        <Portrait
          pose={tip.matched ? "buy" : !q || !isRecent(q, now, ttl) || failed ? "wait" : "stop"}
        />
        <div>
          <b>
            <i className={tip.matched ? "verified" : ""} />
            {tip.title}
          </b>
          <p>{tip.timing}</p>
          <p>
            {tip.trend
              ? tip.trend.label +
                " · Drift " +
                percent(tip.trend.percent) +
                " sau 3 ngày từ " +
                dateLabel(tip.trend.end) +
                (tip.trend.direction === "uncertain" ? " · Chỉ minh họa" : "")
              : ring.loading
                ? "Đang tính xu hướng…"
                : "Chưa đủ dữ liệu dự báo"}
          </p>
        </div>
      </div>
      <details className="planExplain">
        <summary>
          Vì sao có gợi ý này?
          <ChevronDown />
        </summary>
        <p>{tip.next}</p>
        <ModelDetails trend={tip.trend} source="Phú Quý" loading={ring.loading} />
      </details>
      <button className="planLink" onClick={open ?? edit}>
        {!open ? "Chỉnh kế hoạch" : "Xem kế hoạch"} <ArrowRight />
      </button>
    </section>
  );
}

export function GoalEditor({
  goal,
  remember,
  save,
}: {
  goal: Goal;
  remember: boolean;
  save: (g: Goal, r: boolean) => void;
}) {
  const [draft, set] = useState(goal);
  const [persist, keep] = useState(remember);
  const update = (p: Partial<Goal>) => set({ ...draft, ...p });
  const [error, warn] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!validGoal(draft))
      return warn(
        "Kiểm tra số tiền. Mốc ưu tiên phải thấp hơn trần. Tổng vốn phải lớn hơn 0 nếu nhập.",
      );
    save(draft, persist);
  }
  return (
    <form className="stack" onSubmit={submit}>
      <p>
        Nhẫn Phú Quý 999.9 · Số tiền tính bằng đồng. Để trống nếu chưa biết số chỉ đã mua hoặc ngân
        sách. Nhập theo bước 0,5 chỉ. Xét 1 chỉ mỗi lượt, riêng khi còn thiếu nửa chỉ sẽ xét 0,5
        chỉ.
      </p>
      <div className="fields">
        <label>
          Mục tiêu
          <input
            type="number"
            aria-label="Mục tiêu"
            min="0.5"
            step="0.5"
            max="10000"
            inputMode="decimal"
            required
            defaultValue={Number.isFinite(draft.target) ? draft.target : ""}
            onChange={(e) => update({ target: e.target.valueAsNumber })}
          />
        </label>
        <label>
          Đã mua
          <input
            type="number"
            aria-label="Đã mua"
            min="0"
            step="0.5"
            max="10000"
            inputMode="decimal"
            placeholder="Chưa nhập"
            defaultValue={draft.held ?? ""}
            onChange={(e) =>
              update({
                held: e.target.value === "" ? null : e.target.valueAsNumber,
                cost: +e.target.value ? draft.cost : null,
              })
            }
          />
        </label>
      </div>
      {(
        ["budget", ...(draft.held ? ["cost" as const] : []), "limit", "priority", "gap"] as const
      ).map((k) => (
        <Cash
          key={k}
          label={
            {
              budget: "Ngân sách còn lại",
              cost: "Tổng vốn đã mua, gồm phí",
              limit: "Giá bán dưới (₫/chỉ)",
              priority: "Ưu tiên từ mức này trở xuống (₫/chỉ)",
              gap: "Chênh lệch tối đa (₫/chỉ)",
            }[k]
          }
          value={String(draft[k] ?? "")}
          required={k !== "budget" && k !== "cost"}
          onChange={(v) => update({ [k]: v === "" ? null : Number(v) })}
        />
      ))}
      <label className="check">
        <input type="checkbox" checked={persist} onChange={(e) => keep(e.target.checked)} />
        Lưu kế hoạch trên trình duyệt này
      </label>
      <small>
        Nếu bật, mục tiêu, số chỉ, vốn, ngân sách và ngưỡng giá sẽ được lưu trên máy để dùng lần
        sau, không mã hóa riêng. Người dùng chung có thể xem. Bỏ chọn rồi áp dụng để xóa bản lưu.{" "}
        <a href="#bao-mat">Quyền riêng tư</a>
      </small>
      {error && <p role="alert">{error}</p>}
      <div className="between">
        <button
          type="button"
          className="link"
          onClick={() => {
            set(initial);
            keep(false);
            warn("");
          }}
        >
          Đặt lại
        </button>
        <button className="solid">Áp dụng</button>
      </div>
    </form>
  );
}
export function Portfolio({
  goal,
  q,
  edit,
  now,
  ttl,
  failed,
}: {
  goal: Goal;
  q?: Quote;
  edit: () => void;
  now: number;
  ttl: number;
  failed: boolean;
}) {
  const { held, cost, target, budget } = goal;
  const usable = q && isRecent(q, now, ttl) && !failed && q.check === "match";
  return (
    <section className="card stack">
      <h2>
        <Item id={5} /> Kế hoạch nhẫn Phú Quý
      </h2>
      <div className="between">
        <span>Đã mua</span>
        <strong>
          {held === null ? "—" : fmt(held)} / {fmt(target)} chỉ
        </strong>
      </div>
      {held !== null && <progress max={target} value={Math.min(held, target)} />}
      <div className="between">
        <span>Ngân sách còn lại</span>
        <b>{budget === null ? "Chưa nhập" : money(budget)}</b>
      </div>
      {!!held && cost !== null && (
        <>
          <div className="between">
            <span>Giá vốn mỗi chỉ</span>
            <b>{money(cost / held)}</b>
          </div>
          <div className="between">
            <span>Lãi/lỗ ước tính trước phí bán</span>
            <b>{usable ? money(q.buy * held - cost) : "Chờ giá mới"}</b>
          </div>
        </>
      )}
      <button className="solid" onClick={edit}>
        Cập nhật số liệu
      </button>
      <small>Gợi ý dùng số liệu ở đây. Sổ giao dịch riêng không tự thay đổi kế hoạch này.</small>
    </section>
  );
}
export function CalculatorPanel({
  q,
  now,
  ttl,
  failed,
  edit,
}: {
  q?: Quote;
  now: number;
  ttl: number;
  failed: boolean;
  edit: () => void;
}) {
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState<keyof typeof factors>("chi");
  const [fees, setFees] = useState("");
  const [forecast, setForecast] = useState("");
  const [selling, sell] = useState(false);
  const n = Number(qty.replace(",", "."));
  const result = q && n > 0 && n <= 100000 ? trade(q, n, unit, +fees) : null;
  const future = Number(forecast);
  return (
    <section className="card stack calculator">
      <div className="between">
        <h2>
          <Item id={8} /> Tính giao dịch
        </h2>
        <button className="link" onClick={edit}>
          Nhập giá
        </button>
      </div>
      <div className="segment wide">
        {["Tôi mua", "Tôi bán"].map((v, i) => (
          <button key={i} aria-pressed={selling === !!i} onClick={() => sell(!!i)}>
            {v}
          </button>
        ))}
      </div>
      <div className="fields">
        <label>
          Số lượng
          <input
            inputMode="decimal"
            value={qty}
            onChange={(e) => {
              if (/^\d{0,6}([,.]\d{0,4})?$/.test(e.target.value)) setQty(e.target.value);
            }}
          />
        </label>
        <label>
          Đơn vị
          <select value={unit} onChange={(e) => setUnit(e.target.value as keyof typeof factors)}>
            <option value="chi">Chỉ</option>
            <option value="luong">Lượng</option>
            <option value="oz">Oz troy</option>
          </select>
        </label>
      </div>
      {result && q ? (
        <>
          <div className="calcTotal">
            <span>{selling ? "Nhận về" : "Cần thanh toán"} trước phí</span>
            <strong>{money(selling ? result.receive : result.pay)}</strong>
            <small>
              {fmt(n * factors[unit], 5)} chỉ × {money(selling ? q.buy : q.sell)} ·{" "}
              {selling ? "Giá mua vào" : "Giá bán ra"}
            </small>
          </div>
          {(failed || !isRecent(q, now, ttl) || q.check !== "match") && (
            <small className="warning">
              <Info size={15} /> Ước tính theo{" "}
              {q.check === "manual"
                ? "giá nhập tay"
                : q.check === "archive"
                  ? "bản lưu"
                  : !isRecent(q, now, ttl) || failed
                    ? "giá cũ"
                    : "giá chưa đối chiếu"}
              .
            </small>
          )}
          <details>
            <summary>
              <CircleHelp /> Chi phí & điểm hòa vốn <ChevronDown />
            </summary>
            <div className="stack">
              <Cash label="Tổng phí cả mua và bán (₫)" value={fees} hint="0" onChange={setFees} />
              <p>
                Nếu mua rồi bán ngay, bạn mất <b>{money(result.loss)}</b>, tương đương{" "}
                {fmt(result.lossPct)}% tiền mua trước phí. Giá mua lại cần tăng{" "}
                {fmt(result.breakeven)}% để hòa vốn. Giá cần đạt khoảng{" "}
                <b>{money(result.breakPrice)}/chỉ</b>, tính theo tổng phí cố định đã nhập.
              </p>
              <Cash
                label="Giá mua lại giả định (₫/chỉ)"
                hint="Thử một mức giá"
                value={forecast}
                onChange={setForecast}
              />
              {future > 0 && (
                <p>
                  Lãi/lỗ giả định nếu mua bây giờ và bán sau ·{" "}
                  <b>
                    {Number.isSafeInteger(Math.round(future * n * factors[unit]))
                      ? money(Math.round(future * n * factors[unit]) - result.pay - Number(fees))
                      : "Ngoài phạm vi"}
                  </b>
                </p>
              )}
            </div>
          </details>
        </>
      ) : (
        <p>
          {q
            ? "Nhập số lượng lớn hơn 0 trong phạm vi tính."
            : "Cần đủ giá mua và bán. Bạn có thể nhập tay."}
        </p>
      )}
    </section>
  );
}
