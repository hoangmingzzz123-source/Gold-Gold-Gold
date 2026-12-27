import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Crown,
  Download,
  Gift,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import Guide, { Item } from "./Guide";
import { money } from "./finance";
import type { Workbook } from "./labs";
import Manga, { type Story } from "./Manga";
import Experiments from "./Experiments";
import Workshop from "./Workshop";
import seller from "./operator.json";

type State = {
  mode: "demo" | "live";
  sales: boolean;
  gifts: boolean;
  price: number;
  terms: string;
  status: "free" | "gift" | "trial" | "paid" | "creating" | "pending" | "closed" | "revoked";
  code?: string;
  checkout?: string;
  paidAt?: string;
  content?: Workbook;
};
type Action = "gift" | "state" | "trial" | "sync" | "logout" | "restore" | "create";
type Run = (action: Action, body?: Record<string, unknown>) => Promise<void>;
function saveText(name: string, data: string) {
  const a = document.createElement("a");
  a.download = name + ".txt";
  a.href = URL.createObjectURL(new Blob([data], { type: "text/plain;charset=utf-8" }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return "SV1-" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
function GiftPass({ run, busy }: { run: Run; busy: boolean }) {
  const [entry, type] = useState("");
  const [visible, show] = useState(false);
  const [open, toggle] = useState(location.hash === "#gift");
  useEffect(() => {
    const view = () => {
      if (location.hash === "#gift") toggle(true);
    };
    window.addEventListener("hashchange", view);
    return () => window.removeEventListener("hashchange", view);
  }, []);
  function redeem() {
    if (!busy && entry.trim()) run("gift", { gift: entry.trim() });
  }
  return (
    <section className="giftPass">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="gift-entry"
        className="giftToggle"
        onClick={() => toggle(!open)}
      >
        <Gift /> Nhập mã quà tặng <span>{open ? "Thu gọn" : "Mở Plus 0 ₫"}</span>
      </button>
      <div id="gift-entry" hidden={!open}>
        <p>Dùng mã cá nhân để mở trọn bộ Plus V1 miễn phí. Không cần thẻ hoặc đơn hàng.</p>
        <div className="giftRow">
          <div className="giftInput">
            <input
              aria-label="Mã quà tặng"
              type={visible ? "text" : "password"}
              placeholder="SVP-…"
              maxLength={80}
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="characters"
              value={entry}
              onChange={(e) => type(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") redeem();
              }}
            />
            <button
              type="button"
              aria-label={visible ? "Ẩn mã" : "Hiện mã"}
              onClick={() => show(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          <button type="button" className="solid" disabled={busy || !entry.trim()} onClick={redeem}>
            Mở khóa miễn phí <ArrowRight />
          </button>
        </div>
        <small>
          Giữ kín mã để dùng lại khi đổi máy. Trình duyệt nhớ phiên trong 30 ngày.{" "}
          <a href="#bao-mat">Quyền riêng tư</a>
        </small>
      </div>
    </section>
  );
}
function Purchase({ state, run, busy }: { state: State; run: Run; busy: boolean }) {
  const [key, make] = useState("");
  const [saved, backup] = useState(false);
  const [accept, agree] = useState(false);
  const [restore, type] = useState("");
  const { mode, status, price, terms, code } = state;
  const demo = mode === "demo";
  const open = ["creating", "pending"].includes(status);
  if (demo)
    return (
      <aside className="card stack plusBuy">
        <strong className="plusFlag">
          <Crown /> Bản dùng thử
        </strong>
        <div>
          <small>Giá dự kiến khi mở bán</small>
          <h2>
            {money(price)} <small>· Mua một lần</small>
          </h2>
        </div>
        <p>
          Thử 3 công cụ với 4 đường giá mẫu và 4 câu đố trong 24 giờ. Không tạo đơn, không cần thẻ.
          Bản đầy đủ có 100 câu đố, 30 tập manga, sổ Excel, báo cáo tháng và mô phỏng rủi ro.
        </p>
        <button className="solid" disabled={busy} onClick={() => run("trial")}>
          Dùng thử miễn phí <ArrowRight />
        </button>
        <small>
          Chỉ dùng cookie để nhớ phiên thử. Bản thử không chuyển thành đơn trả phí.{" "}
          <a href="#bao-mat">Quyền riêng tư</a>
        </small>
      </aside>
    );
  return (
    <aside className="card stack plusBuy">
      <strong className="plusFlag">
        <Crown /> Sổ Vàng Plus · V1
      </strong>
      <div>
        <small>Tổng thanh toán · Không gia hạn</small>
        <h2>{money(price)}</h2>
      </div>
      {code && (
        <p>
          Mã đơn <b>{code}</b> ·{" "}
          {
            {
              pending: "Đang chờ thanh toán",
              creating: "Đang khởi tạo",
              revoked: "Quyền đã thu hồi",
              closed: "Đơn đã đóng",
              free: "",
              trial: "",
              gift: "Quà tặng",
              paid: "Đã trả",
            }[status]
          }
        </p>
      )}
      {open ? (
        <>
          <p>
            Đã chuyển tiền? Hãy kiểm tra trạng thái, không thanh toán lại. Nếu đơn chưa được xác
            nhận, liên hệ <a href="#ho-tro">hỗ trợ</a> kèm mã đơn.
          </p>
          <button className="solid" disabled={busy} onClick={() => run("sync")}>
            Kiểm tra trạng thái
          </button>
          {state.checkout && (
            <a href={state.checkout} rel="noreferrer">
              Tiếp tục tại payOS nếu chưa trả
            </a>
          )}
          <button className="link" disabled={busy} onClick={() => run("logout")}>
            Quên phiên này trên máy
          </button>
        </>
      ) : state.sales ? (
        <>
          <p>
            Dùng cá nhân, truy cập trực tuyến bản V1 không định kỳ, tải và giữ sổ Excel. Không bao
            gồm phiên bản sau. Mở sau khi máy chủ xác nhận đủ tiền qua payOS.
          </p>
          <details open>
            <summary>Người bán và hỗ trợ</summary>
            <p>
              {seller.operator} · {seller.registration}
              <br />
              {seller.address}
              <br />
              {seller.phone} · {seller.supportEmail}
            </p>
          </details>
          <p>
            Có thể dừng trước khi trả. Nếu bị thu trùng, không nhận được quyền hoặc có sai sót,{" "}
            <a href="#ho-tro">yêu cầu xử lý hoặc hoàn tiền</a> kèm mã đơn.{" "}
            <a href="#dieu-khoan">Chi tiết điều khoản</a>
          </p>
          {!key ? (
            <button className="solid" onClick={() => make(newKey())}>
              Xem lại đơn hàng <ArrowRight />
            </button>
          ) : (
            <>
              <div className="plusKey">
                <b>Mã khôi phục cá nhân</b>
                <code>{key}</code>
                <button
                  className="link"
                  onClick={() =>
                    saveText(
                      "Ma-Plus",
                      "Sổ Vàng Plus V1 · " +
                        location.origin +
                        "/#plus\n" +
                        key +
                        "\nGiữ kín mã này để mở lại trên máy mới. Không gửi mã cho hỗ trợ.",
                    )
                  }
                >
                  <Download /> Lưu mã vào tệp
                </button>
              </div>
              <small>
                Ai giữ mã đều có thể mở gói. Lưu riêng trước khi rời trang. Mã không thể xem lại sau
                khi thanh toán.
              </small>
              <label>
                <input type="checkbox" checked={saved} onChange={(e) => backup(e.target.checked)} />
                Tôi đã lưu mã khôi phục an toàn.
              </label>
              <label>
                <input type="checkbox" checked={accept} onChange={(e) => agree(e.target.checked)} />
                <span>
                  Tôi đã đọc <a href="#bao-mat">thông báo dữ liệu</a> và đồng ý{" "}
                  <a href="#dieu-khoan">điều khoản {terms}</a> cho đơn Plus V1.
                </span>
              </label>
              <button
                disabled={busy || !accept || !saved}
                className="solid"
                onClick={() => run("create", { key, terms, price, accept })}
              >
                Thanh toán {money(price)}
              </button>
              <button
                className="link"
                disabled={busy}
                onClick={() => {
                  make("");
                  backup(false);
                  agree(false);
                }}
              >
                Hủy và quay lại
              </button>
            </>
          )}
        </>
      ) : (
        <p>Tạm dừng bán mới. Nếu đã thanh toán, hãy dùng mã khôi phục.</p>
      )}
      {!open && (
        <details>
          <summary>
            <KeyRound /> Đã có mã khôi phục?
          </summary>
          <label>
            Mã cá nhân
            <input
              autoComplete="off"
              type="password"
              placeholder="SV1-…"
              value={restore}
              onChange={(e) => type(e.target.value.trim())}
            />
          </label>
          <button
            className="borderBtn"
            disabled={!restore || busy}
            onClick={() => run("restore", { key: restore })}
          >
            Khôi phục quyền truy cập
          </button>
        </details>
      )}
    </aside>
  );
}
function Preview() {
  const [choice, select] = useState("");
  return (
    <section className="card stack plusSample">
      <h2>
        <Item id={7} />
        Thử giải cùng Hana
      </h2>
      <Guide pose="library">
        <b>Bông có 10 triệu. Sau một lần giảm 20% rồi tăng lại 20%, Bông còn bao nhiêu?</b>
      </Guide>
      <div className="labAnswers">
        {["9,6 triệu", "10 triệu", "10,4 triệu"].map((label) => (
          <button key={label} aria-pressed={choice === label} onClick={() => select(label)}>
            {label}
          </button>
        ))}
      </div>
      {choice && (
        <p role="status">
          <b>{choice === "9,6 triệu" ? "Đúng rồi!" : "Thử nhìn vào số tiền sau khi giảm nhé."}</b>{" "}
          Sau khi giảm còn 8 triệu. Tăng 20% trên 8 triệu chỉ thêm 1,6 triệu. Vậy Bông có 9,6 triệu,
          thiếu 400.000 ₫ so với ban đầu.
        </p>
      )}
    </section>
  );
}
function Library({ stories }: { stories: Story[] }) {
  const key = "sv-study-v1";
  const [error, fail] = useState(false);
  const [initial] = useState(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "null");
      if (
        data &&
        typeof data === "object" &&
        !Array.isArray(data) &&
        Object.entries(data).every(
          ([k, v]) =>
            Number.isInteger(+k) &&
            +k >= 0 &&
            +k < 30 &&
            (v === 0 || v === 1 || (+k < 3 && v === 2)),
        )
      )
        return data as Record<number, number>;
    } catch {}
    return null;
  });
  const [saved, set] = useState(initial ?? {});
  const [remember, allow] = useState(!!initial);
  function persist(value: boolean, next: Record<number, number>) {
    set(next);
    try {
      if (value) localStorage.setItem(key, JSON.stringify(next));
      else if (remember) localStorage.removeItem(key);
      allow(value);
      fail(false);
    } catch {
      fail(true);
    }
  }
  return (
    <div className="study stack">
      <label className="bkCheck">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => persist(e.target.checked, saved)}
        />
        Lưu đáp án manga trên máy · Bỏ chọn để xóa bản lưu
      </label>
      {error && <p role="alert">Không cập nhật được bộ nhớ. Kiểm tra quyền lưu của trình duyệt.</p>}
      <Manga extra={stories} saved={saved} record={(next) => persist(remember, next)} />
    </div>
  );
}
function Studio({ book }: { book: Workbook }) {
  const [area, change] = useState(0);
  return (
    <>
      <div role="navigation" className="plusJump" aria-label="Khu vực Plus">
        {["Thực hành", "Manga · 30 tập", "Mô phỏng"].map((t, i) => (
          <button key={t} onClick={() => change(i)} aria-pressed={area === i}>
            <Item id={[4, 7, 13][i]} />
            {t}
          </button>
        ))}
        <a href="#so">
          <Item id={1} />
          Sổ của tôi
        </a>
      </div>
      <div hidden={area !== 0} className="stack">
        <Workshop book={book} trial={false} />
      </div>
      <div hidden={area !== 1}>{book.stories && <Library stories={book.stories} />}</div>
      <div hidden={area !== 2}>
        <Experiments />
      </div>
    </>
  );
}
export default function Plus() {
  const [state, set] = useState<State>();
  const [busy, wait] = useState(true);
  const [error, fail] = useState("");
  const run: Run = async (op, body = {}) => {
    wait(true);
    fail("");
    try {
      const res = await fetch("/api/plus?op=" + op, {
        cache: "no-store",
        signal: AbortSignal.timeout(18000),
        ...(op === "state"
          ? {}
          : {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }),
      });
      const next = await res.json();
      if (!res.ok) {
        fail(next.error || "Chưa xử lý được yêu cầu.");
        return;
      }
      if (op === "create" && next.checkout) {
        location.assign(next.checkout);
      }
      set(next);
      if (op === "gift" || op === "trial" || op === "logout")
        history.replaceState(history.state, "", location.pathname + "#plus");
      if (op === "trial" || op === "logout" || op === "restore" || op === "gift")
        window.scrollTo(0, 0);
    } catch {
      fail(
        "Chưa kết nối được. Nếu đã trả tiền, hãy kiểm tra đơn hoặc dùng mã khôi phục trước khi thanh toán lại.",
      );
    } finally {
      wait(false);
    }
  };
  useEffect(() => {
    const back = new URLSearchParams(location.search).has("plus");
    const timer = setTimeout(() => {
      if (back) history.replaceState(history.state, "", location.pathname + "#plus");
      run(back ? "sync" : "state");
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  const trial = state?.status === "trial";
  const gifted = state?.status === "gift";
  const book = state?.content;
  return (
    <main className="shell realm stack plusPage">
      <section className="plusCover" data-open={!!book}>
        <div>
          <span>
            <Crown /> SỔ VÀNG PLUS · TẬP 01
          </span>
          <h1>{book ? "Bàn thực hành" : "Thử trước khi đầu tư"}</h1>
          <p>
            {book
              ? trial
                ? "Đang dùng thử · 4 câu mẫu"
                : gifted
                  ? "Đã mở trọn bộ Plus V1 · Quà tặng 0 ₫"
                  : "Đã mở khóa · Quyền cá nhân"
              : "Cùng Hana và Bông thử 12 tháng mua vàng, tính tiền cần góp và xem điều gì xảy ra nếu giá giảm đúng lúc cần tiền."}
          </p>
        </div>
      </section>
      {state?.gifts && ["free", "trial", "closed", "revoked"].includes(state.status) && (
        <GiftPass run={run} busy={busy} />
      )}
      {busy && <p role="status">Đang kiểm tra phiên Plus…</p>}
      {error && (
        <div role="alert" className="alert">
          {error}{" "}
          <button className="link" onClick={() => run("state")}>
            Tải lại trạng thái
          </button>
        </div>
      )}
      {state &&
        (book ? (
          <>
            {trial ? <Workshop book={book} trial /> : <Studio book={book} />}
            <div className="between wrap plusAccount">
              <small>
                {trial
                  ? "Phiên dùng thử trên máy này · 24 giờ"
                  : gifted
                    ? "Quà tặng cá nhân · Đăng nhập lại bằng mã quà tặng khi đổi máy."
                    : "Đã thanh toán " +
                      money(state.price) +
                      " · Đơn " +
                      state.code +
                      " · Hãy giữ mã khôi phục riêng."}
              </small>
              {state.status === "paid" && (
                <button
                  className="link"
                  onClick={() =>
                    saveText(
                      "Don-" + state.code,
                      [
                        "Sổ Vàng Plus V1 · Xác nhận mở quyền",
                        seller.operator,
                        seller.address,
                        seller.supportEmail,
                        "Đơn " + state.code,
                        "Đã trả qua payOS " + money(state.price),
                        state.paidAt,
                        "Điều khoản " + state.terms,
                        "Xác nhận này không thay thế hóa đơn.",
                      ].join("\n"),
                    )
                  }
                >
                  Lưu xác nhận
                </button>
              )}
              <button className="link" disabled={busy} onClick={() => run("logout")}>
                {trial ? "Kết thúc dùng thử" : "Đăng xuất trên máy này"}
              </button>
            </div>
          </>
        ) : (
          <div className="plusGrid">
            <section className="card stack plusOffer">
              <h2>
                <Item id={15} />
                Trong gói thực hành
              </h2>
              {[
                [
                  1,
                  "Thử 4 đường giá vàng",
                  "So mua ngay với chia đều. Có thể nhập giá từng tháng theo kịch bản riêng.",
                ],
                [
                  5,
                  "Tính ngược từ mục tiêu",
                  "Tìm mức góp hằng tháng có tính lạm phát và lãi kép.",
                ],
                [
                  13,
                  "Đo sức chịu đựng của danh mục",
                  "Thử giá vàng và cổ phiếu cùng giảm khi cần chi gấp.",
                ],
                [
                  7,
                  "30 tập manga và 100 câu có lời giải",
                  "Làm lại riêng những câu sai. Mỗi đáp án đều có cách tính hoặc lý do.",
                ],
                [
                  4,
                  "Sổ giao dịch Plus",
                  "So cách bán đủ tiền, theo dõi mục tiêu và xem kết quả tháng sau khi tách tiền góp.",
                ],
                [
                  13,
                  "So 1.000 kịch bản giá",
                  "Thử ba cách mua với cùng ngân sách. Xem mức giảm và tần suất hụt vốn trong mô phỏng.",
                ],
                [
                  4,
                  "Sổ Excel 6 trang và bản in",
                  "Điền số liệu vào Excel ngay trên máy. In hoặc lưu PDF kết quả từng phép thử.",
                ],
              ].map(([id, title, desc]) => (
                <div className="row" key={title}>
                  <Item id={Number(id)} />
                  <div>
                    <b>{title}</b>
                    <p>{desc}</p>
                  </div>
                </div>
              ))}
            </section>
            <Purchase state={state} run={run} busy={busy} />
            <Preview />
            <section className="card stack plusInfo">
              <h2>
                <ShieldCheck /> Bạn vẫn có thể dùng miễn phí
              </h2>
              <p>
                <Check /> <a href="#so">Sổ giao dịch cơ bản</a>, mã hóa, sao lưu, bảng giá, kế hoạch
                tích lũy và <a href="#manga">6 tập truyện</a> vẫn mở cho mọi người.
              </p>
              <p>
                <Check /> Số liệu thực hành và đáp án chỉ xử lý trên thiết bị. Có thể thay đổi ví dụ
                tùy ý.
              </p>
              <p>
                <Check /> Plus dùng bài tập giả định. Không bán tín hiệu hay cam kết tỷ lệ dự báo
                đúng.
              </p>
            </section>
          </div>
        ))}
      <div className="policyLinks">
        <a href="#bao-mat">Quyền riêng tư</a>
        <a href="#dieu-khoan">Điều khoản</a>
        <a href="#rui-ro">Rủi ro</a>
        <a href="#ho-tro">Hỗ trợ</a>
      </div>
    </main>
  );
}
