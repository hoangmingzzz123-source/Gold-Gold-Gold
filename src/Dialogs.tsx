import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Cash } from "./Planner";
import { pair } from "./market";
import type { AI } from "./Learn";
import type { Quote } from "./finance";
import { catalog } from "./data";
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-labelledby="modalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="stack p-6">
        <div className="between">
          <h2 id="modalTitle">{title}</h2>
          <button className="iconBtn" aria-label="Đóng" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Manual({
  id,
  current,
  apply,
}: {
  id: string;
  current?: Quote;
  apply: (q?: Quote) => void;
}) {
  const [buy, b] = useState(current ? String(current.buy) : "");
  const [sell, s] = useState(current ? String(current.sell) : "");
  const [date, d] = useState(
    current ? new Date(current.asOf + 25200000).toISOString().slice(0, 16) : "",
  );
  const [error, err] = useState("");
  const name = catalog.find((x) => x.id === id)!.name;
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const at = Date.parse(date + ":00+07:00");
        if (!pair(+buy, +sell) || +buy < 1000000 || +sell >= 1e9)
          return err("Kiểm tra đơn vị đồng/chỉ. Giá bán ra phải từ giá mua vào trở lên.");
        if (!Number.isFinite(at) || at > Date.now() || at < Date.UTC(2000, 0))
          return err("Kiểm tra giờ niêm yết, không dùng giờ tương lai.");
        apply({ id, name, buy: +buy, sell: +sell, asOf: at, source: "Nhập tay", check: "manual" });
      }}
    >
      <p>
        {name} · Chỉ dùng tính thử trên thiết bị đến khi tải lại trang. Không thay đổi lịch sử hay
        bảng giá nguồn.
      </p>
      <Cash label="Cửa hàng mua vào (₫/chỉ)" required value={buy} onChange={b} />
      <Cash label="Cửa hàng bán ra (₫/chỉ)" required value={sell} onChange={s} />
      <label>
        Giờ niêm yết tại Việt Nam
        <input type="datetime-local" required value={date} onChange={(e) => d(e.target.value)} />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="between">
        {current && (
          <button className="link" type="button" onClick={() => apply()}>
            Bỏ giá nhập tay
          </button>
        )}
        <button className="solid">Áp dụng giá</button>
      </div>
    </form>
  );
}
export function Config({
  ttl,
  ai,
  apply,
}: {
  ttl: number;
  ai: AI;
  apply: (ttl: number, ai: AI) => void;
}) {
  const [time, set] = useState(ttl);
  const [draft, edit] = useState(ai);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        apply(time, { ...draft, key: draft.key.trim() });
      }}
    >
      <label>
        Tuổi tối đa của giá vàng (phút)
        <input
          type="number"
          min="1"
          max="1440"
          required
          value={time || ""}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <small>Mặc định 30 phút. Gợi ý luôn yêu cầu giá trong ngày theo giờ Việt Nam.</small>
      <h3>Trợ giúp học tập · tùy chọn</h3>
      <p>
        Gợi ý bài học hoạt động ngay trên thiết bị. Nếu nhập khóa và bấm “AI chọn bài”, trình duyệt
        gửi khóa, chủ đề và tên các bài tới nhà cung cấp. Có thể phát sinh phí. Không gửi danh mục
        hoặc ngân sách.
      </p>
      <label>
        Nhà cung cấp
        <select
          value={draft.provider}
          onChange={(e) => edit({ provider: e.target.value as AI["provider"], key: "" })}
        >
          <option value="gemini">Gemini</option>
          <option value="openai">OpenAI</option>
        </select>
      </label>
      <label>
        Khóa cá nhân
        <input
          type="password"
          autoComplete="off"
          value={draft.key}
          placeholder="Để trống để tắt AI"
          onChange={(e) => edit({ ...draft, key: e.target.value })}
        />
      </label>
      <small>
        Chỉ lưu khóa trong bộ nhớ trang. Dùng thiết bị tin cậy và thay khóa từng lưu ở phiên bản cũ.
      </small>
      <button className="solid">Áp dụng cài đặt</button>
    </form>
  );
}
