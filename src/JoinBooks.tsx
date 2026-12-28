import { useState, type FormEvent } from "react";
import { unseal, maxSize } from "./vault";
import { compareBooks, choiceKey, mergeBooks } from "./merge";
import type { Book } from "./ledger";
export default function JoinBooks({
  book,
  today,
  busy,
  save,
}: {
  book: Book;
  today: string;
  busy: boolean;
  save: (next: Book, message: string) => void;
}) {
  const [preview, set] = useState<{
    base: Book;
    other: Book;
    diff: ReturnType<typeof compareBooks>;
  }>();
  const [selection, select] = useState(new Set<string>());
  const [error, fail] = useState("");
  const [reading, read] = useState(false);
  function reset() {
    set(undefined);
    fail("");
    select(new Set());
  }
  async function inspect(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const file = data.get("file") as File;
    reset();
    read(true);
    try {
      if (!file?.size || file.size > maxSize) throw Error();
      const { book: other } = await unseal(await file.text(), String(data.get("password")), today);
      if (!form.closest("details")?.open) return;
      const diff = compareBooks(book, other, today);
      set({ base: book, other, diff });
      select(new Set(diff.choices.filter((c) => !c.local && !c.suspect).map(choiceKey)));
      form.reset();
    } catch {
      fail("Chưa mở được bản sao. Kiểm tra tệp mã hóa tối đa 4 MB, mật khẩu và ngày trên máy.");
    } finally {
      read(false);
    }
  }
  function commit() {
    if (!preview || preview.base !== book || !selection.size) return;
    try {
      const next = mergeBooks(book, preview.other, selection, today);
      const conflicts = preview.diff.choices.filter(
        (c) => c.local && selection.has(choiceKey(c)),
      ).length;
      save(
        next,
        "Gộp " +
          selection.size +
          " mục, trong đó thay toàn bộ " +
          conflicts +
          " mục đã có? Dữ liệu không chọn trên máy được giữ nguyên.",
      );
    } catch (e) {
      fail((e as Error).message + " Kiểm tra cả mục tiêu đi kèm lô.");
    }
  }
  return (
    <details
      className="svPanel"
      onToggle={(e) => {
        if (!e.currentTarget.open) reset();
      }}
    >
      <summary>Đồng bộ từ thiết bị khác</summary>
      <div className="stack">
        <p>
          Sao lưu cả hai sổ trước. Chuyển tệp mã hóa qua phương thức riêng của bạn. Chọn mục muốn
          gộp, sau đó tải lại bản đã gộp để chuyển về máy kia. Vẫn dùng mật khẩu của sổ trên máy
          này.
        </p>
        <small>
          Chỉ đồng bộ sổ, không chuyển phiên Plus, lịch, cài đặt hay kế hoạch ngoài sổ. Không tự xóa
          mục vắng trong tệp. Bỏ chọn các mục đã xóa ở máy này nếu không muốn thêm lại.
        </small>
        {!preview ? (
          <form className="stack" onSubmit={inspect}>
            <label>
              Tệp sổ từ máy khác
              <input name="file" type="file" accept=".json" required />
            </label>
            <label>
              Mật khẩu của tệp
              <input
                type="password"
                autoComplete="off"
                required
                name="password"
                minLength={10}
                maxLength={256}
              />
            </label>
            <button className="borderBtn" disabled={reading || busy}>
              {reading ? "Đang kiểm tra…" : "So sánh hai sổ"}
            </button>
          </form>
        ) : (
          <>
            <b>
              {preview.diff.equal} mục giống nhau · {preview.diff.choices.length} mục cần xem
            </b>
            <small>
              Mục cùng mã có thay đổi sẽ thay cả bản ghi khi được chọn, kể cả mốc giá và ghi chú.
              Mục khác mã được thêm riêng. Kiểm tra các lô giống nhau để tránh tính hai lần.
            </small>
            <div className="svChoices">
              {preview.diff.choices.map((c) => {
                const k = choiceKey(c);
                return (
                  <div key={k}>
                    <label className="svCheck">
                      <input
                        type="checkbox"
                        checked={selection.has(k)}
                        onChange={() => {
                          const picked = new Set(selection);
                          if (picked.has(k)) picked.delete(k);
                          else picked.add(k);
                          select(picked);
                          fail("");
                        }}
                      />
                      <span>
                        <b>
                          {c.local ? "Khác nhau" : c.suspect ? "Có thể trùng" : "Thêm"} · {c.label}
                        </b>
                        {c.local && <small>Máy này · {c.local}</small>}
                        <small>Tệp · {c.remote}</small>
                      </span>
                    </label>
                    {!!c.priceChanges.length && (
                      <details>
                        <summary>{c.priceChanges.length} mốc giá thay đổi · Máy này → Tệp</summary>
                        {c.priceChanges.map((change, i) => (
                          <p key={i}>{change}</p>
                        ))}
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
            {preview.base !== book && <p>Sổ đã đổi. Hãy so sánh lại.</p>}
            <button
              className="solid"
              disabled={busy || !selection.size || preview.base !== book}
              onClick={commit}
            >
              Gộp {selection.size} mục đã chọn
            </button>
            <button className="link" disabled={busy} onClick={reset}>
              Hủy so sánh
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </details>
  );
}
