import { lazy, Suspense, useEffect, useState, useRef } from "react";
import CatCard, { CatInstaller } from "./CatCard";
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  BellRing,
  Check,
  ChevronRight,
  Download,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { Item, Portrait } from "./Guide";
import { dayVN, fmt, money, isRecent, type Quote, type Goal } from "./finance";
import {
  clockVN,
  habits,
  inspect,
  markDay,
  pocketKey,
  readPrefs,
  slot,
  validRule,
  verified,
  type AlertRule,
  type Prefs,
} from "./pocket";
import { buyWatch, buyMessage, widgetParameter } from "./widget";
import Coach, { hanaTip, Recurring } from "./Coach";
import Reminders, { ReminderLine } from "./Reminders";
import { dueDate } from "./insights";
import ToolsPanel from "./ToolsPanel";
import Rehearsal from "./Rehearsal";
const CatGame = import.meta.env.MODE === "academy" ? () => null : lazy(() => import("./CatGame"));
export const routes = [
  "#hom-nay",
  "#canh-gia",
  "#luyen-tap",
  "#may-tinh",
  "#thu-thach",
  "#dong-hanh",
  "#cai-dat",
  "#hana",
  "#gop-deu",
  "#lich-gop",
  "#meo-than-tai",
];

const names = ["Hana", "Bông", "Luna", "Airi", "Mika"];
const tips = [
  "Ghi riêng từng chiếc nhẫn để tính đúng số tiền có thể thu về.",
  "Một câu đố ngắn hôm nay nhé. Mình cùng học cách đọc giá hai chiều.",
  "Cùng xem giá mua lại phải tăng bao nhiêu để theo kịp lãi tiết kiệm.",
  "Một bước nhỏ mỗi ngày. Đánh dấu sau khi bạn hoàn thành thử thách nhé.",
  "Dùng tiền ảo thử một quyết định trước khi xem mốc giá tiếp theo.",
];
const tasks = ["#so", "#manga", "#may-tinh", "#thu-thach", "#luyen-tap"];
const taskNames = ["Mở sổ", "Đọc truyện", "Tính thử", "Xem tiến độ", "Luyện tập"];
function Face({ index, pose = "market" }: { index: number; pose?: import("./Guide").Pose }) {
  return index === 0 ? (
    <Portrait pose={pose} />
  ) : (
    <span
      className="pFace"
      aria-hidden="true"
      style={{
        backgroundPosition:
          ((index - 1) % 2) * 100 + "% " + Math.floor((index - 1) / 2) * 100 + "%",
      }}
    />
  );
}
function WidgetGoal({ plan, edit }: { plan: ReturnType<typeof buyWatch>; edit: () => void }) {
  const [msg, say] = useState("");
  const param = plan ? widgetParameter(plan) : "";
  async function copy() {
    try {
      await navigator.clipboard.writeText(param);
      say("Đã sao chép. Dán vào Parameter của tiện ích Sổ Vàng.");
    } catch {
      say("Nhấn giữ chuỗi bên dưới để sao chép thủ công.");
    }
  }
  return (
    <section className="bkItem stack">
      <h3>Hôm nay có đạt giá mua?</h3>
      {plan ? (
        <>
          <p>
            <b>{plan.source}</b> ·{" "}
            {plan.done
              ? "Đã đủ số chỉ. Thay tham số cũ để ngừng nhắc mua."
              : "Tiệm bán dưới " +
                money(plan.limit) +
                "/chỉ, chênh tối đa " +
                money(plan.gap) +
                "/chỉ."}
          </p>
          {!plan.done && (
            <small>
              {plan.cap === null
                ? "Chỉ xét giá. Để xét cả ngân sách, điền Đã mua và Ngân sách còn lại trong kế hoạch."
                : "Có xét sức mua trước phí. Tham số chứa trần giá suy ra từ ngân sách, có thể tiết lộ sức mua của bạn."}{" "}
              Giá phải cùng ngày và dưới {plan.ttl} phút.
            </small>
          )}
          <p>
            Nhấn giữ widget → Sửa tiện ích → dán vào <b>Parameter</b> (Tham số). Dán lại sau khi mua
            hoặc đổi kế hoạch. Xóa tham số để chỉ xem giá.
          </p>
          <small>
            Tham số không mã hóa. Bộ nhớ tạm của thiết bị có thể đồng bộ. Sổ Vàng không gửi tham số
            lên máy chủ.
          </small>
          <button className="solid" onClick={copy}>
            Sao chép điều kiện mua
          </button>
          {msg && <p role="status">{msg}</p>}
          <details open={msg.startsWith("Nhấn giữ") || undefined}>
            <summary>Xem tham số</summary>
            <input
              aria-label="Tham số widget"
              readOnly
              value={param}
              onFocus={(e) => e.target.select()}
            />
          </details>
        </>
      ) : (
        <p>
          Đặt mục tiêu mua nhẫn để hiện trạng thái cùng giá trên widget. Khi chưa đặt, widget chỉ
          báo giá.
        </p>
      )}
      <button className="borderBtn" onClick={edit}>
        {plan?.source === "Tích lũy" ? "Chỉnh kế hoạch" : "Đặt mục tiêu mua"}
      </button>
      <small>
        Ưu tiên kế hoạch Tích lũy. Nếu chưa có, dùng điều kiện mua trong Canh giá. Widget không tự
        đồng bộ với web.
      </small>
    </section>
  );
}
function Install({ plan, edit }: { plan: ReturnType<typeof buyWatch>; edit: () => void }) {
  const [ready, enable] = useState(false);
  const [msg, feedback] = useState("");
  const [code, setCode] = useState("");
  useEffect(() => {
    let stop = false;
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.ready.then(() => {
        if (!stop) enable(true);
      });
    void fetch("/SoVangWidget.js", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok || !r.headers.get("Content-Type")?.includes("javascript")) return;
        const script = await r.text();
        if (!stop) setCode(script);
      })
      .catch(() => {});
    return () => {
      stop = true;
    };
  }, []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      feedback("Đã sao chép. Tạo script mới trong Scriptable, dán và kiểm tra mã trước khi chạy.");
    } catch {
      feedback("Không sao chép được. Hãy dùng liên kết bên cạnh để lưu tệp hoặc tự sao chép.");
    }
  }
  return (
    <div className="stack">
      <h2>
        <img className="installIcon" src="/icon-180.png" alt="" width="56" height="56" />
        Mang Sổ Vàng theo bạn
      </h2>
      <div className="pNote">
        <b>Đã ghi sổ trong trình duyệt?</b>
        <p>
          Vào <a href="#so">Sổ của tôi</a> → Bảo mật, bật lưu mã hóa rồi tải bản sao. Sau khi cài,
          khôi phục bằng tệp và mật khẩu nếu chưa thấy dữ liệu. Kiểm tra đủ số món trước khi xóa bản
          cũ. Kế hoạch, tùy chọn và tiến độ học lưu riêng.
        </p>
      </div>
      <div className="bkItem">
        <h3>iPhone và iPad</h3>
        <p>
          Mở liên kết bằng Safari → Chia sẻ → Thêm vào MH chính. Bật “Mở dưới dạng ứng dụng web” nếu
          có rồi nhấn Thêm. Mở biểu tượng khi đang có mạng lần đầu.
        </p>
        <a
          target="_blank"
          rel="noreferrer"
          href="https://support.apple.com/vi-vn/guide/iphone/iphea86e5236/ios"
        >
          Hướng dẫn của Apple ↗
        </a>
      </div>
      <div className="bkItem">
        <h3>Mac và Android</h3>
        <p>
          Safari trên macOS hỗ trợ → Tệp → Thêm vào Dock. Trên Chrome Android, mở menu ⋮ → Thêm vào
          màn hình chính hoặc Cài đặt ứng dụng.
        </p>
      </div>
      <small>
        {ready
          ? "Đã kích hoạt bộ nhớ đệm giao diện."
          : "Chưa xác nhận bộ nhớ đệm. Hãy mở bản HTTPS bằng trình duyệt hỗ trợ."}{" "}
        Khi mất mạng có thể dùng máy tính, bài mẫu và sổ cơ bản nếu còn bộ nhớ đệm. Giá mới, lịch sử
        và xác thực Plus cần mạng.
      </small>
      <CatInstaller />
      <h2>
        <Item id={15} />
        Widget giá vàng cho iPhone
      </h2>
      <p>
        Thẻ giá trong web có sẵn. Muốn có widget ở màn hình chính, bạn có thể dùng Scriptable, ứng
        dụng bên thứ ba. Widget lấy giá công khai, không đọc sổ. Nếu đã cài bản cũ, hãy thay mã
        script trước khi thêm điều kiện mua.
      </p>
      <ol className="pSteps">
        <li>
          Cài{" "}
          <a
            href="https://apps.apple.com/vn/app/scriptable/id1405459188"
            rel="noreferrer"
            target="_blank"
          >
            Scriptable ↗
          </a>{" "}
          nếu muốn.
        </li>
        <li>Tạo script tên “Sổ Vàng”, dán mã bên dưới, đọc và chạy thử.</li>
        <li>
          Thêm tiện ích Scriptable cỡ nhỏ hoặc vừa. Chọn Sửa tiện ích → Script → Sổ Vàng. Chọn mở
          URL khi chạm nếu được hỏi.
        </li>
      </ol>
      <div className="row wrap">
        <button className="solid" disabled={!code} onClick={copy}>
          Sao chép mã
        </button>
        <a href="/SoVangWidget.js" download="SoVangWidget.js">
          Tải tệp .js
        </a>
      </div>
      {msg && <p role="status">{msg}</p>}
      {code && (
        <details>
          <summary>Xem và sao chép thủ công</summary>
          <textarea
            aria-label="Mã widget Scriptable"
            rows={6}
            readOnly
            value={code}
            onFocus={(e) => e.target.select()}
          />
        </details>
      )}
      <WidgetGoal key={plan ? widgetParameter(plan) : "none"} plan={plan} edit={edit} />
      <small>
        iOS quyết định thời gian làm mới. Xem giờ trên thẻ và kiểm tra giá trong web. Chạm widget mở
        website chính, có thể trong Safari. Bản thử nghiệm ở tên miền khác dùng kho dữ liệu riêng.
      </small>
    </div>
  );
}
function Rules({
  initial,
  save,
  q,
  now,
  ttl,
}: {
  initial: AlertRule;
  save: (rule?: AlertRule) => void;
  q?: Quote;
  now: number;
  ttl: number;
}) {
  const [values, set] = useState(initial);
  const r = inspect(q, values, now, ttl),
    buy = values.direction === "buy";
  const field = (key: Exclude<keyof AlertRule, "direction">, name: string) => (
    <label>
      {name}
      <input
        type="number"
        min={0}
        step={key === "qty" ? 0.5 : 1}
        inputMode={key === "qty" ? "decimal" : "numeric"}
        value={Number.isNaN(values[key]) ? "" : values[key]}
        onChange={(e) => set({ ...values, [key]: e.target.valueAsNumber })}
      />
    </label>
  );
  return (
    <div className="stack">
      <h2>
        <Item id={1} />
        Nhẫn Phú Quý 999.9
      </h2>
      <div className="twoWays">
        {(["buy", "sell"] as const).map((s, i) => (
          <button
            key={s}
            aria-pressed={s === values.direction}
            onClick={() =>
              set({ ...values, direction: s, budget: s === "sell" ? 0 : values.budget })
            }
          >
            {i ? "Khi muốn bán" : "Khi muốn mua"}
          </button>
        ))}
      </div>
      <div className="bkPair">
        {field("threshold", buy ? "Tiệm bán dưới (₫/chỉ)" : "Tiệm mua từ (₫/chỉ)")}
        {field("gap", "Chênh tối đa (₫/chỉ)")}
        {field("qty", "Số chỉ (bước 0,5)")}
        {buy && field("budget", "Ngân sách (₫, 0 bỏ qua)")}
      </div>
      {!validRule(values) ? (
        <p role="alert">
          Kiểm tra các số tiền nguyên và số lượng từ 0,5 đến 10.000 chỉ. Ngưỡng giá tối thiểu một
          triệu đồng/chỉ.
        </p>
      ) : r && q ? (
        <div className="bkItem">
          <b>
            {r.hit ? "Đã khớp tất cả điều kiện" : "Chưa đủ điều kiện"} · {money(r.amount)} trước phí
          </b>
          {r.tests.map((v, i) => (
            <p key={i}>
              {v ? "✓" : "○"}{" "}
              {
                [
                  "Đơn giá " + money(buy ? q.sell : q.buy),
                  "Chênh lệch " + money(q.sell - q.buy),
                  "Trong ngân sách",
                ][i]
              }
            </p>
          ))}
        </div>
      ) : (
        <p className="pNote">
          Tạm dừng đánh giá đến khi hai bảng cùng hãng khớp giá, giờ và còn hạn.
        </p>
      )}
      <small>
        Dùng giá cùng ngày, chưa quá hạn cài đặt và dưới 30 phút. Chỉ kiểm tra trên máy khi web đang
        mở và hiển thị, mỗi 5 phút và khi quay lại. Một cảnh báo ghép nhiều điều kiện. Không gửi
        thông báo nền. Kiểm tra lại phí, hàng và khả năng chi trả. Ngưỡng này độc lập với kế hoạch
        Tích lũy.
      </small>
      <div className="row wrap">
        <button className="solid" disabled={!validRule(values)} onClick={() => save(values)}>
          <Bell />
          Áp dụng
        </button>
        <button className="link" onClick={() => save()}>
          Tắt canh giá
        </button>
      </div>
    </div>
  );
}
function init() {
  try {
    return localStorage.getItem(pocketKey);
  } catch {
    return null;
  }
}
type Props = {
  page: number;
  jump: (n: number) => void;
  now: number;
  q?: Quote;
  pending: boolean;
  failed: boolean;
  ttl: number;
  reload: () => void;
  goal: Goal;
  hasGoal: boolean;
  edit: () => void;
  watch: (on: boolean) => void;
};
export default function Today({
  page,
  jump,
  now,
  q,
  pending,
  failed,
  ttl,
  reload,
  goal,
  hasGoal,
  edit,
  watch,
}: Props) {
  const today = dayVN(now);
  const [raw] = useState(init);
  const [prefs, set] = useState(() => readPrefs(raw, today));
  const [keep, remember] = useState(!!raw);
  const [notice, say] = useState("");
  const [pane, select] = useState(() => Math.max(0, routes.indexOf(location.hash)));
  const [until, snooze] = useState(0);
  const { rule, friend, days, habit, start } = prefs;
  const last = useRef("");
  const [visible, show] = useState(false);
  const live = failed || pending ? undefined : q;
  const status = rule ? inspect(live, rule, now, ttl) : null;
  const valid = verified(live, now, ttl);
  const plan = buyWatch(hasGoal ? goal : undefined, rule, ttl);
  const coach = { goal: hasGoal ? goal : undefined, q: live, now, ttl };
  const tip = hanaTip(coach);
  const gap = valid ? live.sell - live.buy : undefined;
  const due = prefs.monthDay ? dueDate(today, prefs.monthDay, prefs.reviewed) : null;
  const alertDue = due && due <= today;
  const gapHit = gap !== undefined && prefs.spread !== undefined && gap <= prefs.spread;
  const [dismissed, dismiss] = useState<string[]>([]);
  const extraKey = [
    gapHit ? "spread" + today + ":" + prefs.spread : "",
    alertDue ? "date" + today + ":" + due : "",
  ].find((key) => key && !dismissed.includes(key));
  const signal = plan ? buyMessage(plan, live, now) : null;
  const h = habits[habit],
    pos = slot(start, today, habit);
  const done = days.some((d) => slot(start, d, habit) === pos);
  const earned =
    days.length >= 7
      ? "Ngôi sao kiên trì"
      : days.length >= 3
        ? "Chồi xanh"
        : days.length
          ? "Mầm nhỏ"
          : "Khởi đầu";
  function apply(next: Prefs, persist = keep) {
    say("");
    set(next);
    try {
      if (persist) localStorage.setItem(pocketKey, JSON.stringify(next));
      else if (keep) localStorage.removeItem(pocketKey);
      remember(persist);
    } catch {
      say("Không cập nhật được bộ nhớ. Kiểm tra cài đặt trình duyệt.");
    }
  }
  useEffect(() => {
    watch(!!rule || prefs.spread !== undefined);
  }, [rule, prefs.spread, watch]);
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key !== null && e.key !== pocketKey) return;
      set(readPrefs(e.newValue, dayVN(Date.now())));
      remember(!!e.newValue);
      show(false);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    const focus = () => {
      const n = routes.indexOf(location.hash);
      if (n >= 0) {
        select(n);
        window.scrollTo(0, 0);
      }
    };
    focus();
    window.addEventListener("hashchange", focus);
    return () => window.removeEventListener("hashchange", focus);
  }, [page]);
  useEffect(() => {
    if (!rule || failed || status?.hit === false || (!status && !pending)) {
      show(false);
      if (!rule || status?.hit === false) last.current = "";
      return;
    }
    if (!status?.hit || pending || now < until) return;
    const key = today + JSON.stringify(rule);
    if (key !== last.current) {
      last.current = key;
      show(true);
    }
  }, [status?.hit, rule, failed, today, pending, until, now]);
  const keepOption = (
    <label className="bkCheck">
      <input type="checkbox" checked={keep} onChange={(e) => apply(prefs, e.target.checked)} />
      Lưu lựa chọn, lịch góp, thử thách và ngưỡng canh giá trên máy, không mã hóa. Bỏ chọn để xóa
      bản lưu.
    </label>
  );
  const banner = visible && rule && status?.hit && (
    <div role="status" className="pToast">
      <BellRing />
      <div>
        <b>Nhẫn Phú Quý · Đã khớp điều kiện</b>
        <small>
          Giá {rule.direction === "buy" ? "tiệm bán" : "tiệm mua"}{" "}
          {money(rule.direction === "buy" ? q!.sell : q!.buy)} · {clockVN(status.at)}
        </small>
        <div className="row wrap">
          <a onClick={() => show(false)} href="#canh-gia">
            Kiểm tra
          </a>
          <button
            onClick={() => {
              snooze(now + 3600000);
              last.current = "";
              show(false);
            }}
          >
            Nhắc sau 1 giờ
          </button>
        </div>
      </div>
      <button aria-label="Đóng nhắc giá" onClick={() => show(false)}>
        <X />
      </button>
    </div>
  );
  return (
    <>
      {banner ||
        (extraKey && !(page === 7 && pane === 9) && (
          <div role="status" className="pToast">
            <BellRing />
            <div>
              <b>
                {extraKey.startsWith("spread")
                  ? "Nhẫn Phú Quý · Chênh " + money(gap!) + "/chỉ"
                  : "Đã đến kỳ xem lại kế hoạch"}
              </b>
              <small>
                {extraKey.startsWith("spread")
                  ? "Đạt ngưỡng chênh lệch riêng. Kiểm tra cả giá bán."
                  : "Tháng " + today.slice(5, 7) + " · Xem lại khoản dành dụm khi thuận tiện."}
              </small>
              <a href="#lich-gop" onClick={() => dismiss([...dismissed, extraKey])}>
                Xem lời nhắc
              </a>
            </div>
            <button aria-label="Đóng lời nhắc" onClick={() => dismiss([...dismissed, extraKey])}>
              <X />
            </button>
          </div>
        ))}
      <main className={page === 7 ? "shell realm pocket" : "shell pocket"} hidden={page !== 7}>
        <div className="between wrap pTop">
          {pane ? (
            <a className="pBack" href="#hom-nay" onClick={() => select(0)}>
              <ArrowLeft />
              Hôm nay
            </a>
          ) : (
            <div>
              <small>
                {new Intl.DateTimeFormat("vi-VN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  timeZone: "Asia/Ho_Chi_Minh",
                }).format(now)}
              </small>
              <h1>Hôm nay</h1>
            </div>
          )}
          {pane !== 6 && (
            <a href="#cai-dat" className="pInstall">
              <Download />
              Cài đặt &amp; widget
            </a>
          )}
        </div>
        {notice && <p role="alert">{notice}</p>}
        <div hidden={pane !== 0} className="pGrid">
          <section className="spot">
            <div className="between">
              <span>NHẪN PHÚ QUÝ 999.9</span>
              <button aria-label="Làm mới giá nhẫn" disabled={pending} onClick={reload}>
                <RefreshCw className={pending ? "spin" : ""} />
              </button>
            </div>
            <button
              className="pPrice"
              onClick={() => {
                if (plan?.source === "Canh giá") location.hash = "canh-gia";
                else jump(plan ? 1 : 0);
              }}
            >
              <span className="pRate">
                <span>Tiệm bán ra</span>
                <strong>{valid ? fmt(live.sell, 0) : "—"}</strong>
              </span>
              <span className="pRate">
                <span>Tiệm mua vào</span>
                <strong>{valid ? fmt(live.buy, 0) : "—"}</strong>
              </span>
              <span className="pSpread">
                {valid
                  ? "Chênh " + money(live.sell - live.buy) + " · mỗi chỉ"
                  : pending
                    ? "Đang đối chiếu hai bảng…"
                    : failed
                      ? "Không tải được giá"
                      : !q
                        ? "Chưa có giá"
                        : !isRecent(q, now, Math.min(ttl, 30))
                          ? "Giá quá hạn hoặc khác ngày"
                          : "Hai bảng chưa khớp giá và giờ"}
              </span>
              {signal && plan && (valid || plan.done) && (
                <span className="pSignal" data-ok={signal.ok}>
                  <strong>{signal.text}</strong>
                  <small>
                    {plan.source}
                    {signal.ok ? " · Trước phí" : ""}
                  </small>
                </span>
              )}
              <span className="pEnd">
                <span>
                  {q && !failed && !pending
                    ? "Niêm yết " +
                      clockVN(q.asOf) +
                      " · " +
                      dayVN(q.asOf).slice(5).split("-").reverse().join("/") +
                      " VN"
                    : "Đồng/chỉ"}
                </span>
                <b>
                  Chi tiết <ArrowUpRight />
                </b>
              </span>
            </button>
          </section>
          <div className="pMenu">
            {[
              [1, "Canh giá", "#canh-gia"],
              [7, "Sổ của tôi", "#so"],
              [4, "Luyện tập", "#luyen-tap"],
              [5, "Máy tính", "#may-tinh"],
            ].map(([i, name, url]) => (
              <a href={String(url)} key={i}>
                <Item id={+i} />
                <span>{name}</span>
              </a>
            ))}
          </div>
          {pane === 0 && page === 7 && <CatCard today={today} />}
          <a href="#canh-gia" className="pRow">
            <span className="pMedal">
              <Bell />
            </span>
            <span>
              <b>
                {rule
                  ? status
                    ? status.hit
                      ? "Đủ điều kiện đã đặt"
                      : "Chờ đúng ngưỡng"
                    : "Chờ giá xác minh"
                  : "Đặt nhắc theo giá và chênh lệch"}
              </b>
              <small>{rule ? "Đang bật · Chỉ khi mở web" : "Kiểm tra ngay trên thiết bị"}</small>
            </span>
            <ChevronRight />
          </a>
          <div className="pPal">
            <button
              aria-label="Chọn bạn đồng hành"
              onClick={() => {
                location.hash = "dong-hanh";
              }}
            >
              <Face index={friend} pose={tip.pose} />
            </button>
            <div>
              <a href="#dong-hanh">
                <b>{names[friend]}</b> · Đổi bạn
              </a>
              <p>{friend ? tips[friend] : tip.text}</p>
              <a className="link" href={friend ? tasks[friend] : "#hana"}>
                {friend ? taskNames[friend] : "Hana giải thích"} →
              </a>
            </div>
          </div>
          <ReminderLine today={today} p={prefs} gap={gap} />
          <a href="#gop-deu" className="pRow">
            <Item id={4} />
            <span>
              <b>Góp đều mua vàng</b>
              <small>Thử kế hoạch theo tuần hoặc tháng</small>
            </span>
            <ChevronRight />
          </a>
          <a href="#thu-thach" className="pRow">
            <Item id={15} />
            <span>
              <b>{h.title}</b>
              <small>
                {earned} · {days.length}/{h.n} mốc
              </small>
              <progress value={days.length} max={h.n} />
            </span>
            <ChevronRight />
          </a>
          <div className="pActions">
            <button onClick={() => jump(4)} className="solid">
              Xem gợi ý <ArrowUpRight />
            </button>
            <a href={friend ? "#hana" : "#so"} className="borderBtn">
              {friend ? "Hana giải thích" : "Nhập CSV"}
            </a>
          </div>
        </div>
        {pane === 10 && page === 7 && (
          <section className="catPage" aria-label="Mèo Thần Tài">
            <Suspense fallback={<p role="status">Đang mở phòng mèo…</p>}>
              <CatGame />
            </Suspense>
            <CatInstaller />
          </section>
        )}
        <div hidden={pane === 0 || pane === 10} className="card stack pocketCard">
          {pane === 1 && (
            <Rules
              initial={
                rule ?? {
                  direction: "buy",
                  threshold: goal.limit,
                  gap: goal.gap,
                  qty: 1,
                  budget: 0,
                }
              }
              save={(r) => {
                last.current = "";
                show(false);
                snooze(0);
                apply({ ...prefs, rule: r });
                location.hash = "hom-nay";
              }}
              q={live}
              now={now}
              ttl={ttl}
            />
          )}
          <div hidden={pane !== 2}>
            <Rehearsal today={today} />
          </div>
          <div hidden={pane !== 3}>
            <ToolsPanel />
            <a className="borderBtn" href="#gop-deu">
              Mô phỏng góp đều mua vàng
            </a>
          </div>
          {pane === 4 && (
            <>
              <h2>
                <Item id={15} />
                Thử thách của bạn
              </h2>
              <label>
                Chọn hành trình
                <select
                  value={habit}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (!days.length || confirm("Bắt đầu hành trình khác và xóa tiến độ hiện tại?"))
                      apply({ ...prefs, habit: n, days: [], start: today });
                  }}
                >
                  {habits.map((x, i) => (
                    <option key={x.title} value={i}>
                      {x.title}
                    </option>
                  ))}
                </select>
              </label>
              <div className="pPal">
                <Face index={friend} pose={tip.pose} />
                <div>
                  <b>
                    {earned} · {days.length}/{h.n} mốc
                  </b>
                  <p>{h.task}</p>
                </div>
              </div>
              <div className="pDots">
                {Array.from({ length: h.n }, (_, i) => (
                  <span
                    key={i}
                    data-done={days.some((d) => slot(start, d, habit) === i)}
                    data-current={i === pos}
                  >
                    {i + 1}
                  </span>
                ))}
              </div>
              <small>
                Mỗi {habit === 1 ? "7 ngày" : "ngày"} một dấu từ {start}. Huy hiệu khi đạt 1, 3, 7
                mốc. Không cần giao dịch hay nhập số tiền.
              </small>
              {pos >= h.n || pos < 0 ? (
                <b>Đã ngoài thời gian hành trình.</b>
              ) : (
                <button
                  className="solid"
                  disabled={done}
                  onClick={() => apply(markDay(prefs, today))}
                >
                  <Check />
                  {done ? "Đã ghi nhận kỳ này" : "Tôi đã hoàn thành"}
                </button>
              )}
              <div className="between wrap">
                <a href={habit === 2 ? "#manga" : "#may-tinh"}>
                  {habit === 2 ? "Đọc truyện" : "Tính mức góp"}
                </a>
                <button
                  className="link"
                  onClick={() => {
                    if (confirm("Xóa các dấu đã ghi và bắt đầu lại từ hôm nay?"))
                      apply({ ...prefs, start: today, days: [] });
                  }}
                >
                  Bắt đầu lại
                </button>
              </div>
            </>
          )}
          {pane === 5 && (
            <>
              <h2>Chọn bạn đồng hành</h2>
              <p>Mỗi bạn gợi ý một việc khác nhau ở mục Hôm nay. Tranh minh họa tạo bằng AI.</p>
              <div className="pFriends">
                {names.map((n, i) => (
                  <button
                    key={n}
                    aria-pressed={i === friend}
                    onClick={() => apply({ ...prefs, friend: i })}
                  >
                    <Face index={i} />
                    <b>{n}</b>
                    <small>
                      {["Sổ cá nhân", "Học tập", "So sánh", "Tiết kiệm", "Luyện tập"][i]}
                    </small>
                  </button>
                ))}
              </div>
              <p className="pNote" role="status">
                {names[friend]} · {tips[friend]}
              </p>
            </>
          )}
          {pane === 6 && <Install plan={plan} edit={edit} />}
          {pane === 7 && page === 7 && <Coach {...coach} edit={edit} reload={reload} />}
          {pane === 8 && <Recurring today={today} />}
          {pane === 9 && <Reminders p={prefs} today={today} gap={gap} apply={apply} />}
          {[1, 4, 5, 9].includes(pane) && keepOption}
        </div>
        <div className="pFoot">
          <ShieldCheck />
          <span>
            Sổ và dữ liệu nhập chỉ xử lý trên máy. Giá trực tuyến cần kết nối mạng.{" "}
            <a href="#bao-mat">Quyền riêng tư</a> · <a href="#dieu-khoan">Điều khoản</a> ·{" "}
            <a href="#rui-ro">Rủi ro</a> · <a href="#ho-tro">Hỗ trợ</a>
          </span>
        </div>
      </main>
    </>
  );
}
