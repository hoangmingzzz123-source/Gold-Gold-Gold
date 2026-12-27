import type { StockQuote } from "./market";
import { evaluate } from "./timing";
import { useRingHistory } from "./useRingHistory";
import ModelDetails, { Outlook } from "./Outlook";
import Audit from "./Audit";
import { Item } from "./Guide";
import { useId, useState, useEffect } from "react";
import { ChevronDown, RefreshCw } from "lucide-react";
import {
  initial,
  type Quote,
  fmt,
  indicators,
  money,
  replay,
  shortDate,
  type Point,
  type Goal,
} from "./finance";
import { offline, historyPQ, series, stockSeries, datesBefore } from "./data";

export function useHistory(id: string, today: string, days: number, stock = false) {
  const [retry, setRetry] = useState(0);
  const [source, origin] = useState("Vàng Today");
  const key = [id, today, days, retry, stock].join("/");
  const [result, setResult] = useState({ key: "", rows: [] as Point[], busy: true });
  useEffect(() => {
    let ignore = false;
    const fetchData = async () => {
      let rows: Point[] = [];
      try {
        if (stock) rows = await stockSeries(id, today);
        else if (id === "PQ")
          await historyPQ(
            today,
            days,
            () => ignore,
            (data) => {
              rows = data;
              setResult({ key, rows, busy: true });
            },
          );
        else {
          const history = await series(id, today, retry > 0);
          if (!ignore) origin(history.source);
          rows = history.data;
        }
      } catch {
        rows = [];
      }
      if (!ignore) setResult({ key, rows, busy: false });
    };
    void fetchData();
    return () => {
      ignore = true;
    };
  }, [key, id, stock, today, days]);
  return {
    source,
    ...(result.key === key ? result : { busy: true, rows: [] as Point[] }),
    retry: () => setRetry((n) => n + 1),
  };
}

export function Plot({ rows, stock = false }: { rows: Point[]; stock?: boolean }) {
  const gradient = useId();
  const [index, set] = useState<number | null>(null);
  const low = Math.min(...rows.map((d) => d.buy)),
    high = Math.max(...rows.map((d) => d.sell));
  const pad = Math.max((high - low) * 0.1, stock ? 1 : 10000);
  const y = (v: number) => 100 - ((v - low + pad) / (high - low + 2 * pad)) * 100;
  const x = (i: number) => (100 * i) / (rows.length - 1);
  const at = index === null ? rows.length - 1 : Math.min(index, rows.length - 1);
  const point = rows[at];
  const axis = (n: number) => (stock ? fmt(Math.round(n)) : fmt(n / 1e6, 3));
  const path = (k: "sell" | "buy") =>
    rows
      .map(
        (r, i) =>
          (i === 0 || (!stock && Date.parse(r.date) - Date.parse(rows[i - 1].date) > 86400000)
            ? "M"
            : "L") +
          x(i) +
          " " +
          y(r[k]),
      )
      .join(" ");
  const labels = Array.from({ length: Math.min(5, rows.length) }, (_, i) =>
    Math.round((i * (rows.length - 1)) / (Math.min(5, rows.length) - 1)),
  );
  return (
    <div className="plotWrap">
      <div
        className="plot"
        tabIndex={0}
        role="slider"
        aria-label="Xem giá theo ngày"
        aria-valuenow={at + 1}
        aria-valuemin={1}
        aria-valuemax={rows.length}
        aria-valuetext={
          point.date + " " + money(point.sell) + (stock ? "" : " / " + money(point.buy))
        }
        onKeyDown={(e) => {
          if (["ArrowRight", "ArrowLeft", "End", "Home"].includes(e.key)) {
            e.preventDefault();
            set(
              e.key === "End"
                ? rows.length - 1
                : e.key === "Home"
                  ? 0
                  : Math.max(0, Math.min(rows.length - 1, at + (e.key === "ArrowRight" ? 1 : -1))),
            );
          }
        }}
        onFocus={() => set(at)}
        onBlur={() => set(null)}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") set(null);
        }}
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          set(
            Math.max(
              0,
              Math.min(
                rows.length - 1,
                Math.round(((e.clientX - r.left) / r.width) * (rows.length - 1)),
              ),
            ),
          );
        }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          set(
            Math.max(
              0,
              Math.min(
                rows.length - 1,
                Math.round(((e.clientX - r.left) / r.width) * (rows.length - 1)),
              ),
            ),
          );
        }}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="gridLine" style={{ top: i * 25 + "%" }}>
            <span>{axis(high + pad - (i * (high - low + 2 * pad)) / 4)}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 100 100"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#eda327" stopOpacity=".3" />
              <stop offset="100%" stopColor="#f3b443" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {!path("sell").slice(1).includes("M") && (
            <path d={path("sell") + " L100 100 L0 100 Z"} fill={"url(#" + gradient + ")"} />
          )}
          {(["sell", "buy"] as const).map((k) =>
            k === "buy" && stock ? null : (
              <path
                key={k}
                d={path(k)}
                stroke={k === "sell" ? "#d88809" : "#168578"}
                fill="none"
                strokeWidth="2.5"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ),
          )}
        </svg>
        {rows.map((row, i) =>
          (["sell", "buy"] as const).map((k) =>
            k === "buy" && stock ? null : (
              <i
                key={row.date + k}
                className={"dot " + k + (i === at ? " active" : "")}
                style={{ top: y(row[k]) + "%", left: x(i) + "%" }}
              />
            ),
          ),
        )}
        {labels.map((i) => (
          <span key={i} className="xLabel" style={{ left: x(i) + "%" }}>
            {shortDate(rows[i].date)}
          </span>
        ))}
        {index !== null && (
          <>
            <div className="hair" style={{ left: x(at) + "%" }} />
            <div
              className="tooltip"
              style={{
                left: Math.min(100, Math.max(0, x(at))) + "%",
                transform: "translateX(-" + x(at) + "%)",
              }}
            >
              {point.date.split("-").reverse().join("/")}
              <br />
              {stock ? "Đóng cửa điều chỉnh" : "Bán ra"} · {money(point.sell)}
              {!stock && (
                <>
                  <br />
                  Mua vào · {money(point.buy)}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function Chart({
  id,
  stock = false,
  goal,
  quote,
  stockQuote,
  now,
  ttl,
  today,
}: {
  id: string;
  stock?: boolean;
  goal?: Goal;
  quote?: Quote;
  stockQuote?: StockQuote;
  now: number;
  ttl: number;
  today: string;
}) {
  const [explain, expand] = useState(false);
  const [sell, side] = useState(false);
  const [days, setDays] = useState(stock ? 30 : 7);
  const { rows, busy, retry, source } = useHistory(id, today, stock ? 250 : days, stock);
  const start = datesBefore(today, days)[0];
  const visible = stock ? rows.slice(-days) : rows.filter((p) => p.date >= start);
  const ring = useRingHistory(explain && !stock && id === "PQ" && !!quote, today);
  const historySource = stock ? "VNDIRECT" : id === "PQ" ? "Phú Quý" : source;
  const advice = explain
    ? evaluate(
        { kind: stock ? "stock" : "gold", code: id, sell, qty: 1 },
        {
          stock: stockQuote,
          gold: quote,
          history: !stock && id === "PQ" ? ring.rows : rows,
          archive: offline,
          source: historySource,
          checkingHistory: ring.loading,
        },
        goal ?? initial,
        ttl,
        now,
      )
    : null;
  const samples = stock ? rows : visible;
  const stats = indicators(samples.map((r) => r.sell));
  const model = stock ? null : replay(samples);
  const delta = visible.length > 1 ? visible[visible.length - 1].sell - visible[0].sell : null;
  const link = stock
    ? "https://www.vndirect.com.vn/"
    : id === "PQ"
      ? "https://phuquygroup.vn/"
      : source === "giavang.now"
        ? "https://giavang.now/"
        : "https://www.vang.today/vi/api";
  return (
    <section className="card chart">
      <div className="between wrap">
        <h2>
          <Item id={6} /> {stock ? "Giá điều chỉnh · " + id : "Diễn biến giá"}
        </h2>
        <div className="segment">
          {(stock ? [15, 30, 90] : [7, 14, 30]).map((n) => (
            <button key={n} type="button" aria-pressed={n === days} onClick={() => setDays(n)}>
              {n} {stock ? "phiên" : "ngày"}
            </button>
          ))}
        </div>
      </div>
      <div className="legend">
        <span>
          <i />
          {stock ? "Đóng cửa điều chỉnh" : "Bán ra"}
        </span>
        {!stock && (
          <span>
            <i className="green" />
            Mua vào
          </span>
        )}
        <span className="ml-auto">{stock ? "₫/CP" : "Triệu ₫/chỉ"}</span>
      </div>
      {visible.length > 1 ? (
        <Plot key={id + days} rows={visible} stock={stock} />
      ) : (
        <div className="empty">
          {busy ? "Đang tải dữ liệu…" : "Chưa đủ hai mốc giá để vẽ biểu đồ."}
          {!busy && (
            <button className="link" onClick={retry}>
              <RefreshCw /> Thử lại
            </button>
          )}
        </div>
      )}
      <div className="between caption wrap">
        <a href={link} target="_blank" rel="noreferrer">
          {stock ? "VNDIRECT" : id === "PQ" ? "Phú Quý" : source}
        </a>
        <span>
          {busy ? "Đang tải · " : ""}
          {visible.length}/{days} {stock ? "phiên" : "ngày"} trước hôm nay
        </span>
        {!busy && visible.length >= 2 && visible.length < days && (
          <button onClick={retry} className="link">
            Tải lại
          </button>
        )}
      </div>
      {!busy && delta !== null && (
        <div className="chartInfo">
          <div className="between">
            <span>
              {stock ? "Thay đổi giá" : "Thay đổi giá bán"} từ {shortDate(visible[0].date)} đến{" "}
              {shortDate(visible[visible.length - 1].date)}
            </span>
            <b className={delta > 0 ? "positive" : delta < 0 ? "negative" : ""}>
              {delta > 0 ? "+" : ""}
              {money(delta)}
            </b>
          </div>
          <details>
            <summary>
              Chỉ báo {stock ? "kỹ thuật" : "và mô phỏng mua định kỳ"} <ChevronDown />
            </summary>
            <p>
              Khoảng {stock ? "giá điều chỉnh" : "giá bán"} trong kỳ hiển thị ·{" "}
              {money(Math.min(...visible.map((r) => r.sell)))} –{" "}
              {money(Math.max(...visible.map((r) => r.sell)))}
            </p>
            <p>
              {stock ? "Giá đóng cửa điều chỉnh" : "Giá bán theo ngày"} · {samples.length} mốc đến{" "}
              {shortDate(rows[rows.length - 1].date)}.{" "}
              {stock ? "" : "Biểu đồ ngắt ở ngày thiếu dữ liệu."}
            </p>
            <p>
              RSI(14) ·{" "}
              {stats.rsi === null || (!stock && !model)
                ? "Cần 15 mốc liên tiếp có biến động"
                : fmt(stats.rsi)}
              <br />
              SMA200 · {stats.sma === null ? "Chưa đủ 200 mốc" : money(stats.sma)}
            </p>
            {!stock && (
              <p>
                {model && visible.length === days && model.orders.length > 1
                  ? "Giả sử mua 1 chỉ mỗi 7 ngày từ đầu kỳ, tổng " +
                    model.orders.length +
                    " chỉ hết " +
                    money(model.spent) +
                    ". Bán hết theo giá mua vào ngày cuối được " +
                    money(model.value) +
                    ", lãi/lỗ " +
                    money(model.pnl) +
                    " trước phí."
                  : "Chọn 14 hoặc 30 ngày có đủ dữ liệu để thử mua mỗi tuần."}
              </p>
            )}
            <p>Chỉ báo và kết quả quá khứ không dự báo lợi nhuận.</p>
          </details>
          <details className="chartAdvice" onToggle={(e) => expand(e.currentTarget.open)}>
            <summary>
              <Item id={15} />
              {stock ? "So sánh và mô phỏng" : "Thời điểm và xu hướng"} <ChevronDown />
            </summary>
            {advice && (
              <div className="chartForecast">
                <div className="segment wide">
                  {["Mua", "Bán"].map((label, i) => (
                    <button
                      type="button"
                      key={label}
                      aria-pressed={sell === !!i}
                      onClick={() => side(!!i)}
                    >
                      {label} 1 {stock ? "CP" : "chỉ"}
                    </button>
                  ))}
                </div>
                <b>{advice.title}</b>
                <p>{advice.next}</p>
                <Outlook stock={stock} tip={advice} sell={sell} loading={ring.loading} />
                <small>
                  {advice.source} · {advice.when || "Chưa rõ giờ niêm yết"}
                </small>
                <ModelDetails trend={advice.trend} source={historySource} loading={ring.loading} />
              </div>
            )}
          </details>
          <Audit
            rows={samples}
            stock={stock}
            goal={goal}
            source={stock ? "VNDIRECT" : id === "PQ" ? "Phú Quý" : source}
          />
        </div>
      )}
    </section>
  );
}
