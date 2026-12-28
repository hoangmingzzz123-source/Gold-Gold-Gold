import ModelDetails, { Outlook } from "./Outlook";
import { useRingHistory } from "./useRingHistory";
import Audit from "./Audit";
import Guide, { Portrait, Item, type Pose } from "./Guide";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  LoaderCircle,
  Minus,
  Plus,
  RefreshCw,
  ScrollText,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Star,
} from "lucide-react";
import { catalog, offline } from "./data";
import { watchlist } from "./market";
import { dayVN, fmt, money, type Goal } from "./finance";
import { evaluate, snapshot, validOrder, type Order, type Snapshot } from "./timing";
import { Modal } from "./Dialogs";

interface Props {
  log: (seed?: import("./Book").Seed) => void;
  goal: Goal;
  ttl: number;
  now: number;
  edit: () => void;
  view: (kind: Order["kind"], code: string) => void;
}

export default function Quick({ goal, ttl, now, edit, view, log }: Props) {
  const [kind, choose] = useState<Order["kind"]>("gold");
  const [sell, side] = useState(false);
  const [product, pick] = useState("PQ");
  const [ticker, setTicker] = useState("FPT");
  const [units, change] = useState({ gold: "1", stock: "100" });
  const [busy, setBusy] = useState(false);
  const [result, set] = useState<{ order: Order; data: Snapshot; at: number } | null>(null);
  const [detail, show] = useState(false);
  const [error, report] = useState("");
  const active = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const gold = kind === "gold";
  const unit = gold ? "chỉ" : "CP";
  const qty = Number(units[kind].replace(",", ".")) || 0;
  const code = gold ? product : ticker;
  const name = gold ? catalog.find((q) => q.id === product)!.name : ticker;
  const min = gold ? 0.5 : 1,
    max = gold ? 10000 : 1000000;
  const step = gold ? 0.5 : 100;
  const changeQty = (v: string) => {
    change({ ...units, [kind]: v });
    report("");
  };
  function modify(up: boolean) {
    const next = up ? (Math.floor(qty / step) + 1) * step : (Math.ceil(qty / step) - 1) * step;
    changeQty(String(Math.min(max, Math.max(min, next))).replace(".", ","));
  }
  const isPlan = gold && product === "PQ";
  const clock = Math.max(now, result?.at ?? 0);
  const ring = useRingHistory(!!result?.data.gold && isPlan, dayVN(clock), result?.at);
  const suggest = result
    ? evaluate(
        result.order,
        isPlan
          ? { ...result.data, history: ring.rows, checkingHistory: ring.loading }
          : result.data,
        goal,
        ttl,
        clock,
      )
    : null;
  const pose: Pose = !gold
    ? "explain"
    : suggest?.matched
      ? sell
        ? "sell"
        : "buy"
      : !suggest?.fresh
        ? "wait"
        : sell
          ? "stop"
          : "wait";
  useEffect(
    () => () => {
      active.current++;
    },
    [],
  );
  function reset() {
    active.current++;
    setBusy(false);
    set(null);
    show(false);
    report("");
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }
  async function submit() {
    const order = { kind, sell, code, qty };
    if (!validOrder(order)) {
      if (!gold && !ticker) report("Nhập mã cổ phiếu, ví dụ FPT.");
      else {
        report(
          gold
            ? "Nhập từ 0,5 đến 10.000 chỉ, theo bước 0,5."
            : "Nhập số cổ phiếu nguyên từ 1 đến 1.000.000.",
        );
        input.current?.focus();
      }
      return;
    }
    const id = ++active.current;
    report("");
    set(null);
    setBusy(true);
    try {
      const data = await snapshot(order, ttl);
      if (active.current !== id) return;
      set({ order, data, at: Date.now() });
      requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    } catch {
      if (active.current === id)
        set({
          order,
          data: {
            history: [],
            source: gold ? "Không tải được bảng giá" : "Không tải được VNDIRECT",
          },
          at: Date.now(),
        });
    } finally {
      if (active.current === id) setBusy(false);
    }
  }
  const switchKind = (next: Order["kind"]) => {
    choose(next);
    report("");
  };
  const label = (sell ? "Bán " : "Mua ") + fmt(qty) + " " + unit + " · " + name;
  return (
    <main className="quick" aria-label={gold ? "Gợi ý về vàng" : "Mô phỏng cổ phiếu"}>
      <div className="scene">
        <div className={"fairy" + (suggest || busy ? " reacting" : "")} aria-hidden="true">
          {suggest || busy ? (
            <Portrait pose={busy ? "wait" : pose} />
          ) : (
            <img
              alt=""
              fetchPriority="high"
              width={930}
              height={1162}
              src={import.meta.env.BASE_URL + "guide.webp"}
            />
          )}
        </div>
        <section className="scrollCard">
          <div className="jewel" aria-hidden="true">
            <Star fill="currentColor" />
          </div>
          <h1 ref={heading} tabIndex={-1}>
            <span aria-hidden="true">✦</span>
            {!gold ? "Mô phỏng cổ phiếu" : suggest ? "Gợi ý của bạn" : "Gợi ý về vàng"}
            <span aria-hidden="true">✦</span>
          </h1>
          {suggest ? (
            <div className="quickResult" data-side={sell ? "sell" : "buy"}>
              <p className="tradeLabel">
                <Item id={sell ? 4 : 5} />
                {label}
              </p>
              <div className={"verdict" + (suggest.matched ? " matched" : "")} role="status">
                {suggest.matched ? <Check /> : <Clock3 />}
                <h2>{suggest.title}</h2>
                <p>{suggest.next}</p>
              </div>
              <Outlook stock={!gold} tip={suggest} sell={sell} loading={ring.loading} />
              {suggest.value !== undefined && (
                <div className="estimate">
                  <span>
                    {suggest.fresh ? (sell ? "Ước nhận" : "Ước chi") : "Minh họa"} trước phí
                  </span>
                  <strong>{money(suggest.value)}</strong>
                </div>
              )}
              <small className="quoteTime">
                {suggest.source}
                {suggest.when ? " · " + suggest.when + " (VN)" : ""}
              </small>
              {!offline && (
                <button
                  type="button"
                  className="subAct bkRecord"
                  onClick={() =>
                    log(
                      sell
                        ? undefined
                        : {
                            name,
                            asset: kind,
                            qty,
                            ask:
                              suggest.fresh && suggest.value
                                ? Math.round(suggest.value / qty)
                                : undefined,
                          },
                    )
                  }
                >
                  <Item id={7} />
                  {sell ? "Mở sổ để ghi bán" : "Ghi món đã mua"}
                </button>
              )}
              <button type="button" className="ask" onClick={() => show(true)}>
                <ScrollText /> Xem chi tiết <ChevronRight />
              </button>
              <div className="between">
                <button className="subAct" onClick={reset}>
                  <ArrowLeft />
                  Chỉnh lựa chọn
                </button>
                <button className="subAct" onClick={() => void submit()}>
                  <RefreshCw />
                  Kiểm tra lại
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <fieldset disabled={busy} className="quickFields" aria-busy={busy}>
                <div className="assetPick" role="group" aria-label="Loại tài sản">
                  <button type="button" aria-pressed={gold} onClick={() => switchKind("gold")}>
                    <Item id={1} /> Vàng
                  </button>
                  <button type="button" aria-pressed={!gold} onClick={() => switchKind("stock")}>
                    <Item id={11} /> Cổ phiếu
                  </button>
                </div>
                <div className="direction" role="group" aria-label="Chiều giao dịch">
                  {["Mua", "Bán"].map((action, i) => (
                    <button
                      key={action}
                      type="button"
                      aria-pressed={sell === !!i}
                      onClick={() => side(!!i)}
                    >
                      {i ? <TrendingDown /> : <TrendingUp />}
                      {action}
                      {sell === !!i && <Check className="selectedTick" />}
                    </button>
                  ))}
                </div>
                {gold ? (
                  <label>
                    Loại vàng
                    <span className="customSelect">
                      <select
                        aria-label="Loại vàng"
                        value={product}
                        onChange={(e) => {
                          pick(e.target.value);
                          report("");
                        }}
                      >
                        {catalog.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown />
                    </span>
                  </label>
                ) : (
                  <div>
                    <label>
                      Mã cổ phiếu
                      <input
                        aria-label="Mã cổ phiếu"
                        type="text"
                        value={ticker}
                        onFocus={(e) => e.target.select()}
                        placeholder="Ví dụ FPT"
                        spellCheck={false}
                        maxLength={10}
                        autoComplete="off"
                        autoCapitalize="characters"
                        onChange={(e) => {
                          setTicker(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
                          report("");
                        }}
                      />
                    </label>
                    <div className="symbols">
                      {watchlist.slice(0, 4).map((s) => (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={ticker === s}
                          onClick={() => {
                            setTicker(s);
                            report("");
                          }}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="quantity">
                  <label htmlFor="quickQty">Số lượng</label>
                  <div className="stepper">
                    <button
                      type="button"
                      aria-label="Giảm số lượng"
                      disabled={qty <= min}
                      onClick={() => modify(false)}
                    >
                      <Minus />
                    </button>
                    <label className="amountEdit">
                      <input
                        id="quickQty"
                        aria-label="Số lượng"
                        ref={input}
                        style={{ width: Math.max(units[kind].length + 0.3, 1.4) + "ch" }}
                        value={units[kind]}
                        placeholder="0"
                        autoComplete="off"
                        inputMode={gold ? "decimal" : "numeric"}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const v = e.target.value;
                          if ((gold ? /^\d{0,5}([,.]\d?)?$/ : /^\d{0,7}$/).test(v)) changeQty(v);
                        }}
                      />
                      <span>{unit}</span>
                    </label>
                    <button
                      type="button"
                      aria-label="Tăng số lượng"
                      disabled={qty >= max}
                      onClick={() => modify(true)}
                    >
                      <Plus />
                    </button>
                  </div>
                </div>
                {error && <p role="alert">{error}</p>}
                <button className="ask" type="submit">
                  {busy ? (
                    <>
                      <LoaderCircle className="spin" />{" "}
                      <span role="status">Đang đối chiếu giá…</span>
                    </>
                  ) : (
                    <>
                      <Sparkles /> {gold ? "Xem gợi ý" : "Xem mô phỏng"} <ArrowRight />
                    </>
                  )}
                </button>
              </fieldset>
              {busy && (
                <button className="subAct cancel" type="button" onClick={reset}>
                  Hủy
                </button>
              )}
            </form>
          )}
          <div className="safeNote">
            {offline
              ? "Bản lưu · Không dùng để giao dịch"
              : gold
                ? "Chỉ tham khảo · Không đặt lệnh"
                : "Tính thử chi phí · Không khuyến nghị giao dịch"}
          </div>
          <div className="policyLinks">
            {!offline && (
              <>
                <a href="#hom-nay">Hôm nay</a> ·{" "}
              </>
            )}
            <a href="#so">Sổ của tôi</a> · <a href="#bao-mat">Quyền riêng tư</a> ·{" "}
            <a href="#dieu-khoan">Điều khoản</a> · <a href="#rui-ro">Rủi ro</a>
          </div>
        </section>
      </div>
      {detail && suggest && (
        <Modal
          title={gold ? "Vì sao có gợi ý này?" : "Cách tính mô phỏng"}
          close={() => show(false)}
        >
          <div className="explain">
            <Guide pose="explain">
              <b>{suggest.title}</b>
              <p>{suggest.timing}</p>
            </Guide>
            <b>{label}</b>
            <small>
              {suggest.source} · {suggest.when || "Chưa rõ thời điểm"}
            </small>
            <ModelDetails
              trend={suggest.trend}
              source={isPlan ? "Phú Quý" : (result?.data.historySource ?? suggest.source)}
              loading={ring.loading}
            />
            <ul>
              {suggest.details.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            {result && !isPlan && (
              <Audit
                rows={result.data.history}
                stock={!gold}
                direction={sell}
                source={result.data.historySource ?? suggest.source}
              />
            )}
            {isPlan && !sell && (
              <small>
                Để kiểm tra hai ngưỡng giá trong quá khứ, mở bảng giá và chọn 30 ngày → Kiểm tra
                lịch sử.
              </small>
            )}
            <small>Kịch bản giá chỉ để tham khảo. Hãy xác nhận báo giá và chi phí thực tế.</small>
            <div className="actions">
              {isPlan && (
                <button
                  className="solid"
                  onClick={() => {
                    show(false);
                    edit();
                  }}
                >
                  Chỉnh kế hoạch
                </button>
              )}
              <button
                className="borderBtn"
                onClick={() => {
                  show(false);
                  view(kind, code);
                }}
              >
                Mở bảng giá <ChevronRight />
              </button>
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}
