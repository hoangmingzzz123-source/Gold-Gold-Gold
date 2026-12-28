import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  LockKeyhole,
  Plus,
  Crown,
  Download,
  EyeOff,
  Eye,
  FileText,
  CalendarPlus,
} from "lucide-react";
import { BreakEven, History } from "./GoldExtras";
import JoinBooks from "./JoinBooks";
import ImportBook from "./ImportBook";
import { Modal } from "./Dialogs";
import Guide, { Item } from "./Guide";
import { fmt, money } from "./finance";
import {
  groupHoldings,
  matchingLots,
  withMark,
  cost,
  id,
  due,
  net,
  summary,
  lastMark,
  options,
  validate,
  monthReport,
  xirr,
  dayShift,
  emptyBook,
  type Book,
  type Lot,
  type Mark,
  type Review,
} from "./ledger";
import { vaultKey, derive, seal, unseal, maxSize, type Vault } from "./vault";
export type Seed = { name: string; asset: "gold" | "stock"; qty: number; ask?: number };
type Sheet = {
  kind: "new" | "edit" | "price" | "sell" | "target" | "review" | "check" | "security";
  lot?: Lot;
  date?: string;
  review?: Review;
};
const blank: Seed = { name: "Nhẫn tròn 999.9", asset: "gold", qty: 1 };
const tabs = ["Tài sản", "Cần tiền", "Báo cáo", "Mục tiêu", "Nhật ký"];
const dateVN = (s: string) => s.split("-").reverse().join("/");
const units = (l: Lot) => fmt(l.qty) + (l.asset === "stock" ? " CP" : " chỉ");
const value = (n: number | null) => (n === null ? "Thiếu giá" : money(n));
const download = (name: string, content: string, mime = "application/json") => {
  const link = document.createElement("a");
  link.download = name;
  link.href = URL.createObjectURL(new Blob([content], { type: mime }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
function remind(date: string) {
  const day = date.replaceAll("-", "");
  download(
    "nhac-so-vang.ics",
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//So Vang//VI",
      "BEGIN:VEVENT",
      "UID:" + id() + "@sovang",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z",
      "DTSTART;VALUE=DATE:" + day,
      "SUMMARY:Xem lại Sổ Vàng",
      "BEGIN:VALARM",
      "TRIGGER:PT9H",
      "ACTION:DISPLAY",
      "DESCRIPTION:Xem lại sổ cá nhân",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n"),
    "text/calendar",
  );
}
function input(label: string, key: string, v?: number, min = 0, max = 1e12, step = 1) {
  return (
    <label>
      {label}
      <input
        type="number"
        inputMode={step === 1 ? "numeric" : "decimal"}
        name={key}
        required
        min={min}
        max={max}
        step={step}
        defaultValue={v}
      />
    </label>
  );
}
function stat(k: string, v: string) {
  return (
    <div>
      <small>{k}</small>
      <strong>{v}</strong>
    </div>
  );
}
const num = (d: FormData, k: string) => Number(d.get(k));
const str = (d: FormData, k: string) => String(d.get(k) ?? "").trim();
function Form({
  sheet,
  book,
  today,
  seed,
  plus,
}: {
  sheet: Sheet;
  book: Book;
  today: string;
  seed?: Seed;
  plus: boolean;
}) {
  const { kind, lot: l, review: r } = sheet;
  const item = l ?? seed ?? blank;
  const [asset, choose] = useState(item.asset);
  const mark = l && sheet.date ? lastMark(l, sheet.date) : undefined;
  const place = mark?.buyer ?? l?.shop ?? "";
  if (kind === "target")
    return (
      <>
        <label>
          Tên mục tiêu
          <input name="name" required maxLength={64} placeholder="Ví dụ · Quỹ cưới" />
        </label>
        {input("Muốn có (₫)", "amount", undefined, 1)}
        <label>
          Ngày cần tiền
          <input name="date" type="date" min={today} required />
        </label>
        <p>
          Gắn từng món vào một mục tiêu khi thêm hoặc sửa. Giá trị hiện tại tính theo giá thu ròng
          của ngày hôm nay.
        </p>
      </>
    );
  if (kind === "new" || kind === "edit")
    return (
      <>
        <p>
          Mỗi dòng là một món vàng hoặc lô cổ phiếu bán cùng lúc. Hai chiếc nửa chỉ cần ghi hai
          dòng. Không đặt lệnh.
        </p>
        <div className="bkPair">
          <label>
            Loại
            <select
              name="asset"
              value={asset}
              onChange={(e) => choose(e.target.value as Lot["asset"])}
            >
              <option value="gold">Vàng</option>
              <option value="stock">Cổ phiếu</option>
            </select>
          </label>
          <label>
            Ngày mua
            <input required type="date" name="date" max={today} defaultValue={l?.date ?? today} />
          </label>
        </div>
        <label>
          {asset === "gold" ? "Tên món / loại vàng" : "Mã cổ phiếu"}
          <input
            required
            name="name"
            key={"n" + asset}
            maxLength={64}
            defaultValue={asset === item.asset ? item.name : ""}
          />
        </label>
        <label>
          {asset === "gold" ? "Nơi mua" : "Công ty chứng khoán"}
          <input
            required
            maxLength={64}
            name="shop"
            defaultValue={l?.shop}
            placeholder={asset === "gold" ? "Ví dụ · Phú Quý" : "Tên nơi giao dịch"}
          />
        </label>
        <div className="bkPair" key={asset}>
          {input(
            asset === "gold" ? "Số chỉ" : "Số cổ phiếu",
            "qty",
            asset === item.asset ? item.qty : 1,
            asset === "gold" ? 0.5 : 1,
            asset === "gold" ? 1e4 : 1e6,
            asset === "gold" ? 0.5 : 1,
          )}
          {input(
            asset === "gold" ? "Giá mua (₫/chỉ)" : "Giá mua (₫/CP)",
            "ask",
            asset === item.asset ? item.ask : undefined,
            1,
            1e9,
          )}
        </div>
        {input("Phí mua cả món (₫)", "fee", l?.fee ?? 0)}
        <label>
          Ghi chú (tùy chọn)
          <input
            name="note"
            maxLength={240}
            defaultValue={l?.note}
            placeholder="Ví dụ · Hóa đơn trong bìa xanh"
          />
        </label>
        {(plus || l?.watch) && (
          <label>
            Nhắc khi giá thu lại mỗi đơn vị đạt (₫, tùy chọn)
            <input
              type="number"
              name="watch"
              inputMode="numeric"
              min={1}
              max={1e9}
              defaultValue={l?.watch}
            />
            <small>So với giá bạn ghi hôm nay, trước phí. Chỉ hiện trong sổ, không chạy nền.</small>
          </label>
        )}
        {(plus || l?.goal) && (
          <label>
            Mục tiêu
            <select name="goal" defaultValue={l?.goal}>
              <option value="">Chưa gắn</option>
              {book.targets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {asset === "gold" && (
          <label className="bkCheck">
            <input name="hold" type="checkbox" defaultChecked={l?.hold} />
            Giữ lại món này khi tính tiền cần bán
          </label>
        )}
        {seed && !l && (
          <small>
            Kiểm tra số lượng và giá khớp thực tế trước khi ghi. Không ghi nếu bạn chỉ tính thử.
          </small>
        )}
      </>
    );
  if (kind === "review")
    return (
      <>
        <label>
          Tài sản theo dõi
          <input required name="name" maxLength={64} placeholder="Tên nhẫn hoặc mã giả định" />
        </label>
        <div className="bkPair">
          <label>
            Ngày ghi
            <input type="date" max={today} required name="date" defaultValue={today} />
          </label>
          <label>
            Hẹn xem lại
            <select name="days">
              <option value="7">7 ngày</option>
              <option value="30">30 ngày</option>
            </select>
          </label>
        </div>
        {input("Giá mua giả định 1 đơn vị (₫)", "ask", undefined, 1, 1e9)}
        {input("Phí mua (₫)", "fee", 0)}
        <label>
          Vì sao bạn cân nhắc?
          <input required maxLength={240} name="note" />
        </label>
      </>
    );
  return (
    <>
      <b>{l ? l.name + " · " + units(l) : r?.name}</b>
      <label>
        Ngày {kind === "sell" ? "bán" : "đối chiếu"}
        <input
          name="date"
          type="date"
          min={l?.date ?? (r ? due(r) : today)}
          max={today}
          required
          defaultValue={sheet.date ?? today}
        />
      </label>
      <label>
        {l?.asset === "gold" ? "Cửa hàng thu mua" : "Nơi lấy giá"}
        <input required name="buyer" maxLength={64} defaultValue={place} />
      </label>
      {input(
        (kind === "sell" ? "Giá đã bán" : "Giá có thể bán lại") +
          (l?.asset === "gold" ? " (₫/chỉ)" : " (₫/đơn vị)"),
        "bid",
        mark?.bid,
        1,
        1e9,
      )}
      {input("Phí bán và khoản trừ cả món (₫)", "fee", mark?.fee ?? 0)}
      {kind === "price" && l && matchingLots(book.lots, l).length > 1 && (
        <label className="bkCheck">
          <input type="checkbox" name="group" />
          Ghi cùng đơn giá và phí cho từng lô đang giữ cùng tên, loại và nơi mua. Xem số món trước
          khi xác nhận.
        </label>
      )}
      <small>
        {kind === "sell"
          ? "Xác nhận đã bán toàn bộ món hoặc lô này. Thao tác chỉ ghi vào sổ."
          : kind === "check"
            ? "Ghi giá đầu tiên bạn xác nhận từ ngày hẹn. Nếu ghi trễ, kết quả sẽ dùng ngày thực ghi."
            : "Dùng giá tiệm mua vào đúng loại tại ngày đã chọn. Ghi cùng ngày sẽ thay giá trước đó. Không trừ chênh lệch lần nữa."}
      </small>
    </>
  );
}
function Cashout({ book, today }: { book: Book; today: string }) {
  const gold = summary(book.lots, today).active.filter((l) => l.asset === "gold" && !l.hold);
  const shops = [...new Set(gold.flatMap((l) => lastMark(l, today)?.buyer ?? []))];
  const [buyer, pick] = useState(""),
    [need, ask] = useState("18000000"),
    [fee, charge] = useState("0"),
    [by, rank] = useState("qty");
  const place = shops.includes(buyer) ? buyer : shops[0];
  let result, err;
  try {
    result = options(book.lots, today, place, +need, fee === "" ? NaN : +fee, by === "count");
  } catch (e) {
    err = (e as Error).message;
  }
  const all = summary(book.lots, today).active.filter((l) => l.asset === "gold");
  const weight = totalQty(all);
  return (
    <div className="stack">
      <h2>
        <Item id={1} />
        Cần nhận bao nhiêu?
      </h2>
      <p>
        Chỉ xét vàng có giá thu mua bạn đã nhập hôm nay tại cùng một nơi. Giữ nguyên từng chiếc. Hãy
        xác nhận giá và phí với cửa hàng trước khi giao dịch.
      </p>
      {!shops.length ? (
        <Guide>
          <p>
            Trong Tài sản, chọn “Ghi giá” cho từng món được phép bán. Nhập cùng tên cửa hàng để so
            các tổ hợp.
          </p>
        </Guide>
      ) : (
        <>
          <div className="bkPair">
            <label>
              Cần nhận (₫)
              <input
                type="number"
                inputMode="numeric"
                value={need}
                onChange={(e) => ask(e.target.value)}
              />
            </label>
            <label>
              Phí chung thêm (₫)
              <input
                type="number"
                inputMode="numeric"
                value={fee}
                onChange={(e) => charge(e.target.value)}
              />
            </label>
            <label>
              Nơi thu mua
              <select value={place} onChange={(e) => pick(e.target.value)}>
                {shops.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Ưu tiên
              <select value={by} onChange={(e) => rank(e.target.value)}>
                <option value="qty">Ít chỉ nhất</option>
                <option value="count">Ít món nhất</option>
              </select>
            </label>
          </div>
          {err && <p role="alert">{err}</p>}
          {result && (
            <>
              <small>
                Xét {result.rows.length}/{all.length} món. Loại {all.length - gold.length} món muốn
                giữ và {gold.length - result.rows.length} món thiếu giá hôm nay tại nơi này. Phí
                chung chỉ trừ một lần, ngoài phí riêng đã ghi.
              </small>
              {result.short > 0 ? (
                <Guide pose="wait">
                  <p>
                    Chưa đủ. Còn thiếu {money(result.short)} kể cả khi dùng tất cả món được xét.
                  </p>
                </Guide>
              ) : (
                result.best.map((o, i) => (
                  <div className="bkItem" key={i}>
                    <div className="between wrap">
                      <b>
                        {i + 1} · {fmt(o.qty)} chỉ · {o.items.length} món
                      </b>
                      <strong>{money(o.amount)} ròng</strong>
                    </div>
                    <p>
                      {o.items
                        .map(
                          (l) =>
                            l.name +
                            " (" +
                            units(l) +
                            ", " +
                            dateVN(l.date) +
                            ", #" +
                            (book.lots.indexOf(l) + 1) +
                            ")",
                        )
                        .join(" + ")}
                    </p>
                    <small>
                      Dư {money(o.amount - Number(need))} · Giữ lại {fmt(weight - o.qty)} chỉ ·
                      Lãi/lỗ nếu bán {money(o.gain)}
                    </small>
                  </div>
                ))
              )}
              <small>
                Tối đa 4 tổ hợp theo tiêu chí đã chọn, sau đó ưu tiên dư ít. Kết quả chỉ là phép thử
                và không ghi bán.
              </small>
            </>
          )}
        </>
      )}
    </div>
  );
}
const totalQty = (lots: Lot[]) => lots.reduce((n, l) => n + l.qty, 0);
function reportFile(book: Book, end: string) {
  const m = monthReport(book.lots, end);
  const rows = [
    ["Đến ngày", end],
    ["Đầu kỳ", m.open],
    ["Mua gồm phí", m.spent],
    ["Tiền bán ròng", m.received],
    ["Cuối kỳ", m.close],
    ["Kết quả kỳ", m.result],
    [
      "Tên",
      "Nơi mua",
      "Ngày mua",
      "Số lượng",
      "Đơn vị",
      "Giá mua",
      "Phí mua",
      "Thu ròng đã bán",
      "Ngày bán",
      "Giá trị ròng cuối kỳ",
    ],
    ...book.lots
      .filter((l) => l.date <= end)
      .map((l) => {
        const sale = l.sale && l.sale.date <= end ? l.sale : null;
        const mark = lastMark(l, end);
        return [
          l.name,
          l.shop,
          l.date,
          l.qty,
          l.asset === "gold" ? "chỉ" : "CP",
          l.ask,
          l.fee,
          sale ? net(l.qty, sale) : "",
          sale?.date ?? "",
          sale ? "" : mark ? net(l.qty, mark) : null,
        ];
      }),
  ];
  const safe = (v: unknown) =>
    '"' +
    (typeof v === "string" && /^[\s=+@-]/.test(v) ? "'" : "") +
    String(v ?? "Thiếu giá").replaceAll('"', '""') +
    '"';
  download(
    "Bao-cao-" + end + ".csv",
    "\ufeff" + rows.map((r) => r.map(safe).join(",")).join("\r\n"),
    "text/csv;charset=utf-8",
  );
}
function Report({ book, today, open }: { book: Book; today: string; open: (s: Sheet) => void }) {
  const [month, pick] = useState(today.slice(0, 7));
  const next = new Date(month + "-01T00:00:00Z");
  next.setUTCMonth(next.getUTCMonth() + 1);
  const end = month === today.slice(0, 7) ? today : dayShift(next.toISOString().slice(0, 10), -1);
  const m = monthReport(book.lots, end),
    rate = xirr(book.lots, end);
  return (
    <div className="stack">
      <div className="between wrap">
        <h2>
          <Item id={5} />
          Báo cáo tháng
        </h2>
        <label>
          Chọn tháng
          <input
            type="month"
            value={month}
            min="1900-01"
            max={today.slice(0, 7)}
            onChange={(e) => {
              const v = e.target.value;
              if (/^\d{4}-(0[1-9]|1[0-2])$/.test(v) && v >= "1900-01" && v <= today.slice(0, 7))
                pick(v);
            }}
          />
        </label>
      </div>
      <p>
        Từ {dateVN(m.start)} đến {dateVN(end)} · Chỉ xét tài sản trong sổ. Giá đầu kỳ lấy cuối ngày{" "}
        {dateVN(m.prev)}.
      </p>
      <div className="labResults">
        {stat("Đầu kỳ", value(m.open))}
        {stat("Mua gồm phí", money(m.spent))}
        {stat("Bán thu ròng", money(m.received))}
        {stat("Cuối kỳ", value(m.close))}
        {stat("Lãi/lỗ trong kỳ", value(m.result))}
        {stat("XIRR từ đầu sổ", rate === null ? "Chưa tính" : fmt(rate * 100) + "%/năm")}
      </div>
      {m.missing.length > 0 && (
        <details open>
          <summary>Cần thêm {m.missing.length} mốc giá</summary>
          {m.missing.map(({ l, date }) => (
            <button
              className="link"
              key={l.id + date}
              onClick={() => open({ kind: "price", lot: l, date })}
            >
              Ghi giá #{book.lots.indexOf(l) + 1} · {l.name} · {dateVN(date)}
            </button>
          ))}
        </details>
      )}
      <Guide>
        <p>
          Kết quả = cuối kỳ − đầu kỳ − tiền mua + tiền bán ròng. Tiền mua thêm không phải lợi nhuận.
          Phí bán dự kiến đã nằm trong giá trị ròng. Chưa tính cổ tức, chia tách hoặc lãi tiền mặt.
        </p>
      </Guide>
      <details>
        <summary>Cách tính XIRR</summary>
        <p>
          Quy các dòng tiền về ngày đầu theo số ngày thực tế chia 365. Tìm tỷ lệ r để tổng dòng tiền
          đã chiết khấu bằng 0. Mua là dòng âm, bán và giá trị còn giữ cuối kỳ là dòng dương. Chỉ
          tính khi đủ giá, cách nhau ít nhất 365 ngày, dòng tiền ròng theo ngày đổi dấu một lần và
          tìm được nghiệm trong khoảng −99,99% đến 10.000%.
        </p>
        <a
          href="https://support.microsoft.com/en-us/office/xirr-function-de1242ec-6477-445b-b11b-a303ad9adc9d"
          target="_blank"
          rel="noreferrer"
        >
          Microsoft · XIRR
        </a>
      </details>
      <div className="row wrap noPaper">
        <button className="borderBtn" onClick={() => window.print()}>
          In / lưu PDF
        </button>
        <button className="borderBtn" onClick={() => reportFile(book, end)}>
          <Download /> Tải CSV
        </button>
        <small>Tệp báo cáo không mã hóa. Hãy lưu riêng.</small>
      </div>
    </div>
  );
}

const titles = {
  new: "Ghi món đã mua",
  edit: "Sửa món",
  price: "Ghi giá thu lại",
  sell: "Ghi nhận đã bán",
  target: "Mục tiêu mới",
  review: "Ghi quyết định giả định",
  check: "Đối chiếu quyết định",
  security: "Bảo vệ và sao lưu",
};
function existing() {
  try {
    return localStorage.getItem(vaultKey);
  } catch {
    return null;
  }
}
export default function Ledger({
  active,
  today,
  seed,
  visit,
  back,
}: {
  active: boolean;
  today: string;
  seed?: Seed;
  visit: number;
  back: () => void;
}) {
  const [raw, remember] = useState(existing);
  const [vault, key] = useState<Vault>();
  const [book, set] = useState(emptyBook);
  const [mask, hide] = useState(false);
  const [tab, go] = useState(0);
  const [sheet, show] = useState<Sheet>();
  const [error, fail] = useState("");
  const [notice, say] = useState("");
  const [plus, grant] = useState(false);
  const [checking, wait] = useState(false);
  const [busy, working] = useState(false);
  const [filter, choose] = useState("all");
  const [sort, order] = useState("recent");
  const [search, find] = useState("");
  const [selected, select] = useState<Seed>();
  const seen = useRef(-1);
  const locked = !!raw && !vault;
  function lock() {
    set(emptyBook());
    key(undefined);
    remember(existing());
    show(undefined);
    fail("");
    say("");
    hide(false);
    find("");
    choose("all");
    select(undefined);
  }
  useEffect(() => {
    if (!active) {
      grant(false);
      return;
    }
    let ignore = false;
    async function check() {
      wait(true);
      try {
        const r = await fetch("/api/plus?op=access", {
          cache: "no-store",
          signal: AbortSignal.timeout(9000),
        });
        const obj = await r.json();
        if (!ignore) grant(r.ok && obj.full === true);
      } catch {
        if (!ignore) grant(false);
      } finally {
        if (!ignore) wait(false);
      }
    }
    check();
    window.addEventListener("focus", check);
    return () => {
      ignore = true;
      window.removeEventListener("focus", check);
    };
  }, [active]);
  useEffect(() => {
    if (!active) {
      show(undefined);
      return;
    }
    if (visit !== seen.current) {
      seen.current = visit;
      go(0);
      say("");
      fail("");
      select(seed);
      if (seed && !locked) show({ kind: "new" });
    }
  }, [active, visit]);
  useEffect(() => {
    if (busy) return;
    let timer: number;
    let deadline = Date.now() + 300000;
    function resume() {
      if (vault && Date.now() >= deadline) lock();
    }
    function arm() {
      if (Date.now() >= deadline) {
        lock();
        return;
      }
      deadline = Date.now() + 300000;
      window.clearTimeout(timer);
      timer = window.setTimeout(lock, 300000);
    }
    const events = ["pointerdown", "keydown", "scroll", "touchstart"];
    if (vault) {
      arm();
      document.addEventListener("visibilitychange", resume);
      window.addEventListener("pageshow", resume);
      events.forEach((n) => window.addEventListener(n, arm));
    }
    function changed(e: StorageEvent) {
      if (e.key === vaultKey || e.key === null) {
        if (
          raw ||
          vault ||
          (!book.deposits?.length &&
            !book.lots.length &&
            !book.reviews.length &&
            !book.targets.length)
        )
          lock();
        else
          fail(
            "Dữ liệu đã đổi ở thẻ khác. Sổ tạm chưa lưu, không tải lại nếu chưa ghi lại dữ liệu.",
          );
      }
    }
    window.addEventListener("storage", changed);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      events.forEach((n) => window.removeEventListener(n, arm));
      window.removeEventListener("storage", changed);
    };
  }, [vault, busy, raw, book]);
  if (!active) return null;
  function open(s: Sheet) {
    if (s.kind === "new") select(undefined);
    fail("");
    say("");
    show(s);
  }
  function close() {
    if (!busy) {
      show(undefined);
      fail("");
      select(undefined);
    }
  }
  async function store(next: Book, v = vault) {
    validate(next, today);
    if (v) {
      const saved = await seal(next, v);
      if (existing() !== raw) throw Error("Sổ đã đổi ở thẻ khác. Tải lại trước khi ghi.");
      localStorage.setItem(vaultKey, saved);
      remember(saved);
      key(v);
    }
    set(next);
  }
  async function execute(fn: () => Promise<void>) {
    if (busy) return;
    working(true);
    fail("");
    say("");
    try {
      await fn();
      show(undefined);
      select(undefined);
    } catch (e) {
      fail(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Không ghi được sổ. Kiểm tra dung lượng và quyền lưu trữ.",
      );
    } finally {
      working(false);
    }
  }
  function change(next: Book, msg?: string) {
    if (msg && !window.confirm(msg)) return;
    void execute(async () => {
      await store(next);
      say("Đã cập nhật sổ.");
    });
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const kind = sheet?.kind,
      l = sheet?.lot;
    const date = str(d, "date"),
      name = str(d, "name"),
      fee = num(d, "fee"),
      ask = num(d, "ask"),
      note = str(d, "note");
    const m = { date, bid: num(d, "bid"), fee, buyer: str(d, "buyer") };
    if (kind === "target")
      return change({
        ...book,
        targets: [...book.targets, { id: id(), name, amount: num(d, "amount"), date }],
      });
    if (kind === "review")
      return change({
        ...book,
        reviews: [
          ...book.reviews,
          { id: id(), name, date, fee, ask, note, days: num(d, "days") as 7 | 30 },
        ],
      });
    if (kind === "check")
      return change({
        ...book,
        reviews: book.reviews.map((r) => (r.id === sheet?.review?.id ? { ...r, exit: m } : r)),
      });
    if (kind === "new" || kind === "edit") {
      const item: Lot = {
        id: l?.id ?? id(),
        name,
        shop: str(d, "shop"),
        asset: str(d, "asset") as Lot["asset"],
        qty: num(d, "qty"),
        watch: num(d, "watch") || undefined,
        date,
        fee,
        ask,
        note,
        goal: str(d, "goal"),
        hold: d.has("hold"),
        marks: l?.marks ?? [],
        sale: l?.sale,
      };
      if (
        l &&
        (l.marks.length || l.sale) &&
        (item.asset !== l.asset || item.qty !== l.qty || item.name !== l.name)
      )
        return fail(
          "Món đã có mốc giá hoặc bán. Xóa các mốc và hoàn tác bán trước khi đổi tên, loại hoặc số lượng.",
        );
      return change({
        ...book,
        lots: l ? book.lots.map((x) => (x.id === l.id ? item : x)) : [...book.lots, item],
      });
    }
    if (!l) return;
    if (kind === "sell")
      return change({
        ...book,
        lots: book.lots.map((x) => (x.id === l.id ? { ...x, sale: m } : x)),
      });
    const batch = d.has("group");
    const result = withMark(book.lots, l, m, batch);
    const msg = batch
      ? "Ghi giá " +
        money(m.bid) +
        " cho " +
        result.count +
        " lô " +
        l.name +
        " tại " +
        m.buyer +
        " ngày " +
        dateVN(date) +
        "? Phí mỗi lô " +
        money(m.fee) +
        ". Thay " +
        result.replaced +
        " giá đã ghi. Chỉ xác nhận nếu điều kiện thu lại giống nhau."
      : result.replaced
        ? "Thay giá đã ghi ngày " + dateVN(date) + "?"
        : undefined;
    change({ ...book, lots: result.lots }, msg);
  }
  function unlock(e: FormEvent<HTMLFormElement>, importing = false) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    void execute(async () => {
      const password = String(data.get("password"));
      if (importing || locked) {
        const file = data.get("file") as File;
        if (importing && (!file?.size || file.size > maxSize))
          throw Error("Chọn tệp sổ mã hóa tối đa 4 MB.");
        const source = importing ? await file.text() : raw!;
        let opened;
        try {
          opened = await unseal(source, password, today);
        } catch {
          throw Error("Không mở được sổ. Kiểm tra mật khẩu, định dạng và ngày trên máy.");
        }
        if (importing) {
          if (
            !confirm(
              "Thay toàn bộ sổ trên máy bằng bản có " +
                opened.book.lots.length +
                " món và " +
                (opened.book.deposits?.length ?? 0) +
                " khoản tiết kiệm, " +
                opened.book.targets.length +
                " mục tiêu và " +
                opened.book.reviews.length +
                " ghi chú? Hãy tải bản sao trước nếu muốn giữ dữ liệu cũ.",
            )
          )
            return;
          await store(opened.book, opened.vault);
        } else {
          if (existing() !== raw) throw Error("Sổ đã thay đổi. Tải lại trang.");
          set(opened.book);
          key(opened.vault);
        }
        say("Đã mở sổ mã hóa.");
      } else {
        if (password !== data.get("repeat")) throw Error("Hai mật khẩu không khớp.");
        await store(book, await derive(password));
        say("Đã lưu sổ mã hóa trên trình duyệt này.");
      }
    });
  }
  const password = (
    <label>
      Mật khẩu sổ
      <input
        name="password"
        type="password"
        autoComplete="off"
        required
        minLength={10}
        maxLength={256}
      />
    </label>
  );
  const security = (
    <div className="stack">
      <p>
        Khóa riêng sổ giao dịch, mục tiêu sổ và nhật ký bằng mật khẩu khác mã Plus. Tự khóa sau 5
        phút không thao tác. Không khóa kế hoạch cũ trong Tích lũy.
      </p>
      <strong>Không thể khôi phục mật khẩu đã mất. Hãy cất bản sao và mật khẩu riêng.</strong>
      {!locked && (
        <form className="stack" onSubmit={(e) => unlock(e)}>
          {password}
          <label>
            Nhập lại (tối thiểu 10 ký tự)
            <input
              name="repeat"
              type="password"
              minLength={10}
              maxLength={256}
              autoComplete="new-password"
              required
            />
          </label>
          <button className="solid" disabled={busy}>
            {vault ? "Đổi mật khẩu sổ" : "Bật lưu mã hóa"}
          </button>
        </form>
      )}
      {raw && (
        <button className="borderBtn" onClick={() => download("So-Vang-" + today + ".json", raw)}>
          <Download /> Tải bản sao mã hóa
        </button>
      )}
      {vault && !mask ? (
        <JoinBooks book={book} today={today} busy={busy} save={change} />
      ) : (
        <small>
          Để gộp sổ từ máy khác, hãy bật lưu mã hóa và mở sổ trên máy này. Nếu là máy mới, dùng Khôi
          phục từ tệp.
        </small>
      )}
      <details>
        <summary>Khôi phục từ tệp</summary>
        <form className="stack" onSubmit={(e) => unlock(e, true)}>
          <p>
            Dùng mật khẩu của tệp. Thao tác thay sổ hiện tại, không cộng dồn. Sổ sẽ được lưu mã hóa
            trên thiết bị này.
          </p>
          <label>
            Bản sao sổ (.json)
            <input name="file" type="file" accept=".json" required />
          </label>
          {password}
          <button className="borderBtn" disabled={busy}>
            Kiểm tra bản sao
          </button>
        </form>
      </details>
      <small>
        Quyền Plus và dữ liệu sổ độc lập. Xóa sổ qua Quyền riêng tư. Trình duyệt có thể tự xóa dữ
        liệu. Hãy sao lưu định kỳ.
      </small>
    </div>
  );
  const { active: held, realized, floating, basis, worth, missing } = summary(book.lots, today);
  const list = book.lots
    .filter(
      (l) =>
        filter === "all" ||
        (filter === "sold" ? !!l.sale : filter === "held" ? !l.sale : l.asset === filter),
    )
    .filter((l) => [l.shop, l.name, l.note].join(" ").toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) =>
      sort === "cheap"
        ? a.ask - b.ask
        : sort === "basis"
          ? cost(b) - cost(a)
          : b.date.localeCompare(a.date),
    );
  return (
    <main className="shell realm stack journal" data-hide={mask}>
      <div className="between wrap bkTop">
        <button className="link" onClick={back}>
          <ArrowLeft /> Tích lũy
        </button>
        <div className="row wrap">
          {!locked && (
            <button className="borderBtn" onClick={() => hide(!mask)}>
              {mask ? <Eye /> : <EyeOff />}
              {mask ? "Hiện sổ" : "Ẩn sổ"}
            </button>
          )}
          {vault && (
            <button className="borderBtn" disabled={busy} onClick={lock}>
              <LockKeyhole /> Khóa
            </button>
          )}
          <button className="borderBtn" onClick={() => open({ kind: "security" })}>
            Bảo mật
          </button>
        </div>
      </div>
      <section className="bkHero">
        <div className="kicker">SỔ VÀNG {plus ? "· PLUS" : ""}</div>
        <h1>{locked ? "Sổ đã khóa" : mask ? "Sổ đã ẩn" : "Sổ của tôi"}</h1>
        <p>
          {locked
            ? "Mở bằng mật khẩu sổ trên thiết bị này."
            : vault
              ? "Đang lưu mã hóa · Tự khóa khi không hoạt động 5 phút"
              : "Chưa lưu · Tải lại trang sẽ mất dữ liệu"}
        </p>
        {!locked && !vault && !mask && (
          <button className="borderBtn" onClick={() => open({ kind: "security" })}>
            <LockKeyhole /> Lưu hoặc khôi phục sổ
          </button>
        )}
      </section>
      {notice && (
        <p role="status" className="alert">
          {notice}
        </p>
      )}
      {error && !sheet && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {locked ? (
        <form className="card stack" onSubmit={(e) => unlock(e)}>
          {password}
          <button className="solid" disabled={busy}>
            Mở sổ
          </button>
          <small>Dùng Bảo mật để tải bản sao mã hóa hoặc khôi phục từ tệp.</small>
        </form>
      ) : (
        !mask && (
          <>
            <div className="bkTabs">
              {tabs.map((t, i) => (
                <button
                  key={t}
                  aria-pressed={tab === i}
                  onClick={() => {
                    go(i);
                    say("");
                    fail("");
                  }}
                >
                  <Item id={[1, 4, 7, 5, 15][i]} />
                  {t}
                  {!plus && i !== 0 && <Crown />}
                </button>
              ))}
            </div>
            {tab === 0 ? (
              <section className="card stack">
                <div className="between wrap">
                  <h2>
                    <Item id={1} />
                    Tài sản · {held.length} đang giữ
                  </h2>
                  <button className="solid" onClick={() => open({ kind: "new" })}>
                    <Plus /> Ghi món đã mua
                  </button>
                </div>
                <ImportBook
                  key={book.lots.length + "-" + book.deposits?.map((d) => d.id + d.date).join(",")}
                  today={today}
                  book={book}
                  busy={busy}
                  change={change}
                />
                <div className="labResults">
                  {stat("Vốn còn giữ", money(basis))}
                  {stat("Giá trị thu ròng", value(worth))}
                  {stat("Lãi/lỗ chưa chốt", value(floating))}
                  {stat("Đã chốt từ đầu sổ", money(realized))}
                  {stat(
                    "Vàng đang giữ",
                    fmt(totalQty(held.filter((l) => l.asset === "gold"))) + " chỉ",
                  )}
                  {stat("Mốc giá thiếu hôm nay", String(missing))}
                </div>
                {!book.lots.length ? (
                  <Guide pose="vault">
                    <p>
                      Ghi món đã mua, sau đó thêm giá cửa hàng mua vào để xem số tiền có thể thu về.
                      Sổ này tách riêng kế hoạch mẫu trong Tích lũy.
                    </p>
                  </Guide>
                ) : (
                  <>
                    {book.lots.some((l) => l.asset === "gold") && (
                      <History lots={book.lots} today={today} />
                    )}
                    {held.length > 0 && (
                      <details>
                        <summary>Giá vốn bình quân theo từng loại</summary>
                        <small>
                          Chỉ gộp lô đang giữ trùng tên và nơi mua. Đã tính phí mua. Kế hoạch Phú
                          Quý trong Tích lũy được nhập riêng.
                        </small>
                        {groupHoldings(held).map(({ key, first, qty, basis, count }) => (
                          <div className="bkItem" key={key}>
                            <h3>
                              <Item id={first.asset === "gold" ? 1 : 11} />
                              {first.name} · {first.shop}
                            </h3>
                            <b>
                              {money(basis / qty)}/{first.asset === "gold" ? "chỉ" : "CP"}
                            </b>
                            <small>
                              {count} lô · {fmt(qty)} {first.asset === "gold" ? "chỉ" : "CP"} · Tổng
                              vốn {money(basis)}
                            </small>
                          </div>
                        ))}
                      </details>
                    )}
                    <div className="labInputs">
                      <label>
                        Tìm trong sổ
                        <input
                          type="search"
                          value={search}
                          onChange={(e) => find(e.target.value)}
                          placeholder="Tên, nơi mua…"
                        />
                      </label>
                      <label>
                        Hiển thị
                        <select value={filter} onChange={(e) => choose(e.target.value)}>
                          <option value="all">Tất cả</option>
                          <option value="held">Còn giữ</option>
                          <option value="sold">Đã bán</option>
                          <option value="gold">Vàng</option>
                          <option value="stock">Cổ phiếu</option>
                        </select>
                      </label>
                      <label>
                        Xếp theo
                        <select value={sort} onChange={(e) => order(e.target.value)}>
                          <option value="recent">Mua gần nhất</option>
                          <option value="cheap">Đơn giá tăng dần</option>
                          <option value="basis">Vốn giảm dần</option>
                        </select>
                      </label>
                    </div>
                    <small>
                      Tổng ở trên tính toàn sổ. Giá do bạn xác nhận trong ngày {dateVN(today)}, chưa
                      gồm cổ tức và quyền phát sinh.
                    </small>
                    {!list.length && <p>Không có món phù hợp bộ lọc.</p>}
                    {list.map((l) => {
                      const quote = l.sale ?? lastMark(l, today);
                      const remove = (msg: string, item?: Lot) =>
                        change(
                          {
                            ...book,
                            lots: item
                              ? book.lots.map((x) => (x.id === l.id ? item : x))
                              : book.lots.filter((x) => x.id !== l.id),
                          },
                          msg,
                        );
                      return (
                        <article className="bkItem" key={l.id}>
                          <div className="between wrap">
                            <h3>
                              <Item id={l.asset === "gold" ? 1 : 11} /> #{book.lots.indexOf(l) + 1}{" "}
                              · {l.name} · {units(l)}
                            </h3>
                            <b>{l.sale ? "Đã bán" : l.hold ? "Giữ lại" : "Còn giữ"}</b>
                          </div>
                          <p>
                            {dateVN(l.date)} · {l.shop} · Mua {money(l.ask)}/
                            {l.asset === "gold" ? "chỉ" : "CP"} · Vốn {money(cost(l))}
                          </p>
                          <BreakEven lot={l} fee={quote?.fee ?? 0} bid={quote?.bid} />
                          {l.note && <p>{l.note}</p>}
                          {!l.sale && l.watch && (
                            <div className="journey">
                              <b>
                                {(lastMark(l, today)?.bid ?? 0) >= l.watch
                                  ? "Đã chạm mốc"
                                  : lastMark(l, today)
                                    ? "Chưa tới mốc"
                                    : "Chờ giá hôm nay"}
                              </b>{" "}
                              · {money(l.watch)}/{l.asset === "gold" ? "chỉ" : "CP"} trước phí
                            </div>
                          )}
                          <strong>
                            {quote
                              ? "Thu ròng " +
                                money(net(l.qty, quote)) +
                                " · Lãi/lỗ " +
                                money(net(l.qty, quote) - cost(l))
                              : "Thiếu giá thu lại hôm nay"}
                          </strong>
                          {quote && (
                            <small>
                              {quote.buyer} · {dateVN(quote.date)} · Đơn giá {money(quote.bid)} ·
                              Phí {money(quote.fee)}
                            </small>
                          )}
                          {l.goal && (
                            <small>
                              Mục tiêu · {book.targets.find((t) => t.id === l.goal)?.name}
                            </small>
                          )}
                          <div className="row wrap">
                            {!l.sale && (
                              <>
                                <button
                                  className="borderBtn"
                                  onClick={() => open({ kind: "price", lot: l, date: today })}
                                >
                                  Ghi giá
                                </button>
                                <button
                                  className="link"
                                  onClick={() => open({ kind: "sell", lot: l })}
                                >
                                  Đã bán cả lô
                                </button>
                              </>
                            )}
                            <button className="link" onClick={() => open({ kind: "edit", lot: l })}>
                              Sửa
                            </button>
                          </div>
                          <details>
                            <summary>Lịch sử giá và quản lý</summary>
                            {l.marks.map((m) => (
                              <div className="between wrap" key={m.date}>
                                <small>
                                  {dateVN(m.date)} · {m.buyer} · {money(m.bid)} · Phí {money(m.fee)}
                                </small>
                                <button
                                  className="link"
                                  onClick={() =>
                                    remove("Xóa mốc giá?", {
                                      ...l,
                                      marks: l.marks.filter((p) => p !== m),
                                    })
                                  }
                                >
                                  Xóa giá
                                </button>
                              </div>
                            ))}
                            <div className="row wrap">
                              {l.sale && (
                                <button
                                  className="link"
                                  onClick={() =>
                                    remove("Đưa món về trạng thái đang giữ?", {
                                      ...l,
                                      sale: undefined,
                                    })
                                  }
                                >
                                  Hoàn tác bán
                                </button>
                              )}
                              <button
                                className="link"
                                onClick={() => remove("Xóa món cùng toàn bộ giá và thông tin bán?")}
                              >
                                Xóa món
                              </button>
                            </div>
                          </details>
                        </article>
                      );
                    })}
                  </>
                )}
              </section>
            ) : (
              <section className="card stack">
                {checking && !plus ? (
                  <p>Đang xác minh quyền…</p>
                ) : !plus ? (
                  <Guide>
                    <p>
                      {
                        [
                          "",
                          "So các tổ hợp đủ tiền, giữ lại món kỷ niệm.",
                          "Xem tiền góp, thu bán và hiệu quả riêng từng tháng.",
                          "Gắn tài sản với nhiều đích tích lũy và đặt lịch nhắc.",
                          "Kiểm tra lại giả định sau 7 hoặc 30 ngày.",
                        ][tab]
                      }{" "}
                      <a href="#plus">Xem Plus hoặc nhập mã quà tặng</a>
                    </p>
                  </Guide>
                ) : tab === 1 ? (
                  <Cashout book={book} today={today} />
                ) : tab === 2 ? (
                  <Report book={book} today={today} open={open} />
                ) : tab === 3 ? (
                  <>
                    <div className="between wrap">
                      <h2>
                        <Item id={5} />
                        Mục tiêu riêng
                      </h2>
                      <button className="solid" onClick={() => open({ kind: "target" })}>
                        Thêm mục tiêu
                      </button>
                    </div>
                    <p>
                      Tạo mục tiêu rồi chọn Sửa tại từng món để phân bổ. Mỗi món chỉ thuộc một mục
                      tiêu. Kiểm tra mốc khi mở sổ, có thể tải lịch để nhắc riêng trên thiết bị.
                    </p>
                    {book.targets.map((t) => {
                      const part = summary(
                        book.lots.filter((l) => l.goal === t.id),
                        today,
                      );
                      return (
                        <div className="bkItem" key={t.id}>
                          <h3>
                            {t.name} · {dateVN(t.date)}
                          </h3>
                          <p>
                            {part.active.length} món · {value(part.worth)} / {money(t.amount)}
                          </p>
                          {part.worth !== null && (
                            <>
                              <progress max={t.amount} value={part.worth} />
                              <b>
                                {part.worth >= t.amount
                                  ? "Đạt mức đặt ra"
                                  : (t.date <= today ? "Đến hạn · " : "") +
                                    "Còn thiếu " +
                                    money(t.amount - part.worth)}
                              </b>
                            </>
                          )}
                          <div className="row wrap">
                            {t.date >= today && (
                              <button className="link" onClick={() => remind(t.date)}>
                                <CalendarPlus /> Tải lịch nhắc
                              </button>
                            )}
                            <button
                              className="link"
                              onClick={() =>
                                change(
                                  {
                                    ...book,
                                    targets: book.targets.filter((x) => x !== t),
                                    lots: book.lots.map((l) =>
                                      l.goal === t.id ? { ...l, goal: "" } : l,
                                    ),
                                  },
                                  "Bỏ mục tiêu? Các món trong sổ sẽ được giữ nguyên.",
                                )
                              }
                            >
                              Bỏ mục tiêu
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </>
                ) : (
                  <>
                    <div className="between wrap">
                      <h2>
                        <Item id={7} />
                        Nhật ký quyết định
                      </h2>
                      <button className="solid" onClick={() => open({ kind: "review" })}>
                        Ghi giả định
                      </button>
                    </div>
                    <p>
                      Ghi một giả định mua 1 đơn vị, hẹn 7 hoặc 30 ngày. Nhập giá có thể bán khi đến
                      hẹn để so với giữ nguyên tiền mặt không lãi. Không ghi vào tài sản.
                    </p>
                    {book.reviews.map((r) => (
                      <div key={r.id} className="bkItem">
                        <h3>
                          {r.name} · {dateVN(r.date)}
                        </h3>
                        <p>{r.note}</p>
                        <small>
                          Chi {money(r.ask + r.fee)} · Hẹn {dateVN(due(r))}
                        </small>
                        {r.exit ? (
                          <b>
                            Ngày {dateVN(r.exit.date)} · Chênh với giữ tiền{" "}
                            {money(net(1, r.exit) - r.ask - r.fee)}
                          </b>
                        ) : due(r) <= today ? (
                          <button
                            className="borderBtn"
                            onClick={() => open({ kind: "check", review: r })}
                          >
                            Đến hẹn · Ghi kết quả
                          </button>
                        ) : (
                          <button className="link" onClick={() => remind(due(r))}>
                            <CalendarPlus /> Tải lịch nhắc
                          </button>
                        )}
                        <button
                          className="link"
                          onClick={() =>
                            change(
                              { ...book, reviews: book.reviews.filter((x) => x !== r) },
                              "Xóa ghi chú này?",
                            )
                          }
                        >
                          Xóa
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </section>
            )}
          </>
        )
      )}
      <div className="policyLinks">
        <a href="#bao-mat">Quyền riêng tư</a>
        <a href="#dieu-khoan">Điều khoản</a>
        <a href="#ho-tro">Hỗ trợ</a>
      </div>
      {sheet && (
        <Modal title={titles[sheet.kind]} close={close}>
          {sheet.kind === "security" ? (
            security
          ) : (
            <form className="stack" onSubmit={submit}>
              <Form sheet={sheet} book={book} today={today} seed={selected} plus={plus} />
              <button className="solid" disabled={busy}>
                <FileText /> {sheet.kind === "sell" ? "Xác nhận đã bán" : "Ghi vào sổ"}
              </button>
            </form>
          )}
          {error && (
            <p role="alert" className="alert">
              {error}
            </p>
          )}
        </Modal>
      )}
    </main>
  );
}
