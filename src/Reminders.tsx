import { useState } from "react";
import { Bell } from "lucide-react";
import { calendar, dueDate } from "./insights";
import type { Prefs } from "./pocket";
import { money } from "./finance";
import { Item } from "./Guide";
function downloadICS(today: string, p: Prefs) {
  if (!p.monthDay) return;
  const url = URL.createObjectURL(
    new Blob([calendar(today, p.monthDay, p.reviewed)], { type: "text/calendar;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Lich-tich-luy.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function ReminderLine({ today, p, gap }: { today: string; p: Prefs; gap?: number }) {
  const due = p.monthDay ? dueDate(today, p.monthDay, p.reviewed) : null;
  const triggered = p.spread !== undefined && gap !== undefined && gap <= p.spread;
  const title = triggered
    ? "Chênh lệch đã về " + money(gap!) + "/chỉ"
    : due && due <= today
      ? "Đến kỳ xem lại kế hoạch"
      : "Lịch góp và nhắc chênh lệch";
  return (
    <a href="#lich-gop" className="pRow">
      <span className="pMedal">
        <Bell />
      </span>
      <span>
        <b>{title}</b>
        <small>
          {due
            ? "Kỳ tiếp theo · " + due.split("-").reverse().join("/")
            : p.spread !== undefined
              ? "Chờ chênh ≤ " + money(p.spread)
              : "Tạo lịch cho điện thoại"}
        </small>
      </span>
    </a>
  );
}
export default function Reminders({
  today,
  p,
  apply,
  gap,
}: {
  today: string;
  p: Prefs;
  apply: (next: Prefs) => void;
  gap?: number;
}) {
  const [day, set] = useState(String(p.monthDay ?? 5)),
    [cap, change] = useState(String(p.spread ?? 350000));
  const [msg, say] = useState("");
  const due = p.monthDay ? dueDate(today, p.monthDay, p.reviewed) : null;
  return (
    <div className="stack">
      <h2>
        <Item id={7} /> Lịch góp hàng tháng
      </h2>
      <p>Chọn một ngày để xem lại ngân sách. Bạn có thể xác nhận đã xem mà không cần mua vàng.</p>
      <label>
        Ngày trong tháng
        <select value={day} onChange={(e) => set(e.target.value)}>
          {Array.from({ length: 28 }, (_, i) => (
            <option key={i} value={i + 1}>
              Ngày {i + 1}
            </option>
          ))}
        </select>
      </label>
      <div className="row wrap">
        <button
          className="solid"
          onClick={() => {
            apply({ ...p, monthDay: +day, reviewed: undefined });
            say("Đã đặt lịch xem lại trong ứng dụng.");
          }}
        >
          Đặt lịch
        </button>
        {due && (
          <button
            className="link"
            onClick={() => {
              apply({ ...p, monthDay: undefined, reviewed: undefined });
              say("Đã tắt lịch trong web. Xóa lịch trên điện thoại riêng nếu đã nhập.");
            }}
          >
            Tắt lịch
          </button>
        )}
      </div>
      {due && (
        <div className="bkItem stack">
          <b>
            {due <= today ? "Đã đến kỳ" : "Kỳ tiếp theo"} · {due.split("-").reverse().join("/")}
          </b>
          {due <= today && (
            <button
              className="borderBtn"
              onClick={() => {
                apply({ ...p, reviewed: today.slice(0, 7) });
                say("Đã ghi nhận tháng này.");
              }}
            >
              Đã xem tháng này
            </button>
          )}
          <button className="borderBtn" onClick={() => downloadICS(today, p)}>
            Tải lịch 12 tháng (.ics)
          </button>
          <small>
            Mở tệp và thêm vào Lịch để nhận nhắc khi đóng web. Tệp chỉ ghi tên việc và ngày. Lịch có
            thể đồng bộ theo cài đặt thiết bị. Nếu đã thêm lịch, hãy xóa lịch cũ trước khi thay đổi.
          </small>
        </div>
      )}
      <h3>Chênh lệch nhẫn Phú Quý</h3>
      <label>
        Nhắc khi chênh tối đa (₫/chỉ)
        <input
          type="text"
          inputMode="numeric"
          value={cap}
          onChange={(e) => {
            if (/^\d{0,9}$/.test(e.target.value)) change(e.target.value);
          }}
        />
      </label>
      <div className="row wrap">
        <button
          className="solid"
          disabled={!cap}
          onClick={() => {
            apply({ ...p, spread: +cap });
            say("Đã đặt ngưỡng chênh lệch riêng.");
          }}
        >
          Bật nhắc chênh lệch
        </button>
        {p.spread !== undefined && (
          <button
            className="link"
            onClick={() => {
              apply({ ...p, spread: undefined });
              say("Đã tắt nhắc chênh lệch.");
            }}
          >
            Tắt nhắc chênh lệch
          </button>
        )}
      </div>
      {p.spread !== undefined && (
        <p>
          Đang đặt ≤ {money(p.spread)}/chỉ ·{" "}
          {gap === undefined
            ? "Chờ giá xác minh"
            : (gap <= p.spread ? "Đã đạt" : "Chưa đạt") + " · " + money(gap)}
        </p>
      )}
      <small>
        Độc lập với ngưỡng mua hoặc bán. Chỉ so khi trang đang mở và hiển thị, không gửi thông báo
        giá nền. Lịch và ngưỡng chỉ tồn tại trong thẻ này nếu chưa bật lưu.
      </small>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
