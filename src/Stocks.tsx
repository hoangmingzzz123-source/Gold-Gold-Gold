import { useEffect, useState } from "react";
import { ChartCandlestick, Search, RefreshCw, Calculator } from "lucide-react";
import Chart from "./Chart";
import { fmt, money } from "./finance";
import { getStocks, watchlist, type StockQuote, parseStocks } from "./market";
import { offline, sample } from "./data";
import { Cash } from "./Planner";

export default function Stocks({
  today,
  initialCode = "",
}: {
  today: string;
  initialCode?: string;
}) {
  const [input, setInput] = useState(initialCode);
  const [query, search] = useState(initialCode);
  const [count, reload] = useState(0);
  const [rows, set] = useState<StockQuote[]>([]);
  const [busy, loading] = useState(true);
  const [symbol, choose] = useState(initialCode || "FPT");
  const [manual, type] = useState("");
  const [shares, qty] = useState("100");
  const [cost, base] = useState("");
  const [fees, fee] = useState("");
  const [issue, err] = useState(false);
  useEffect(() => {
    let ignore = false;
    loading(true);
    set([]);
    err(false);
    const codes = query ? [query] : watchlist;
    const fetchRows = async () => {
      try {
        const list = offline ? parseStocks(sample().stocks, codes) : await getStocks(codes);
        if (!ignore) {
          set(list);
          if (list.length > 0) choose(list[0].code);
        }
      } catch {
        if (!ignore) err(true);
      } finally {
        if (!ignore) loading(false);
      }
    };
    void fetchRows();
    return () => {
      ignore = true;
    };
  }, [query, count]);
  const picked = rows.find((r) => r.code === symbol);
  const price = manual !== "" ? Number(manual) : picked?.price || 0;
  const amount = Number(shares) * price;
  function reset(code: string) {
    type("");
    base("");
    fee("");
    choose(code);
  }
  return (
    <div className="stack">
      <section className="card stack">
        <div className="between wrap">
          <h2>
            <ChartCandlestick /> Giá theo phiên
          </h2>
          <button
            className="borderBtn"
            disabled={busy}
            onClick={() => {
              reset(query || "FPT");
              reload((n) => n + 1);
            }}
          >
            <RefreshCw /> Tải lại
          </button>
        </div>
        <form
          className="row wrap"
          onSubmit={(e) => {
            e.preventDefault();
            search(input);
            reset(input || "FPT");
            reload((n) => n + 1);
          }}
        >
          <input
            className="flex-1"
            aria-label="Tìm mã cổ phiếu"
            placeholder="Nhập mã, ví dụ FPT"
            maxLength={10}
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
          />
          <button className="solid">
            <Search /> Tìm
          </button>
          {query && (
            <button
              type="button"
              className="link"
              onClick={() => {
                search("");
                reset("FPT");
                setInput("");
              }}
            >
              Tất cả
            </button>
          )}
        </form>
        <div className="stocks">
          {rows.map((r) => (
            <button key={r.code} aria-pressed={symbol === r.code} onClick={() => reset(r.code)}>
              <div className="between">
                <b>{r.code}</b>
                <small>{r.floor}</small>
              </div>
              <strong>{money(r.price)}</strong>
              <div className="between">
                <span
                  className={
                    r.change === null
                      ? ""
                      : r.change > 0
                        ? "positive"
                        : r.change < 0
                          ? "negative"
                          : ""
                  }
                >
                  {r.change === null ? "—" : (r.change > 0 ? "+" : "") + fmt(r.change) + "%"}
                </span>
                <small>{r.date}</small>
              </div>
            </button>
          ))}
        </div>
        {busy ? (
          <p>Đang tải giá…</p>
        ) : !rows.length ? (
          <p>
            {issue ? "Không tải được VNDIRECT." : "Chưa có báo giá cho mã này."} Bạn có thể nhập giá
            để tính thử.
          </p>
        ) : null}
        <small>
          VNDIRECT · Giá theo phiên (₫/CP), thay đổi so với tham chiếu. Giá trong phiên có thể chưa
          chốt. Kiểm tra ngày trên từng mã.
          {!busy && !query && rows.length < watchlist.length ? " Danh sách thiếu một số mã." : ""}
        </small>
      </section>
      <div className="dashboard">
        <Chart key={symbol} id={symbol} stock today={today} />
        <section className="card stack">
          <h2>
            <Calculator /> Tính thử · {symbol}
          </h2>
          <label>
            Số cổ phiếu
            <input
              inputMode="numeric"
              value={shares}
              onChange={(e) => {
                if (/^\d{0,7}$/.test(e.target.value)) qty(e.target.value);
              }}
            />
          </label>
          <Cash
            label="Giá bán giả định (₫/CP)"
            value={manual}
            onChange={type}
            hint={picked ? fmt(picked.price) : "Nhập giá"}
          />
          <Cash label="Giá vốn (₫/CP, gồm phí mua)" value={cost} onChange={base} />
          <Cash label="Tổng thuế và phí bán (₫)" hint="0" value={fees} onChange={fee} />
          {amount > 0 &&
          Number.isSafeInteger(amount) &&
          Number.isSafeInteger(+shares * +cost) &&
          +manual <= 1e12 ? (
            <div className="calcTotal">
              <small>Thu về sau chi phí đã nhập</small>
              <strong>{money(amount - Number(fees))}</strong>
              {Number(cost) > 0 && (
                <p>Lãi/lỗ · {money(amount - Number(fees) - Number(cost) * Number(shares))}</p>
              )}
              <small>{manual ? "Giá nhập tay" : "Giá theo phiên " + picked?.date}</small>
            </div>
          ) : (
            <small>Kiểm tra giá và số lượng.</small>
          )}
        </section>
      </div>
    </div>
  );
}
