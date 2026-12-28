import { useState, useRef } from "react";
import { FileUp } from "lucide-react";
import { money } from "./finance";
import { columns, labels, readTable, prepare, sampleCSV } from "./transfer";
import type { Book } from "./ledger";
type Props = {
  book: Book;
  today: string;
  busy: boolean;
  change: (book: Book, msg: string) => void;
};
export default function ImportBook({ book, today, busy, change }: Props) {
  const seq = useRef(0);
  const [table, show] = useState<ReturnType<typeof readTable>>();
  const [kind, select] = useState("");
  const [error, fail] = useState("");
  const [review, preview] = useState<ReturnType<typeof prepare>>();
  const [checked, check] = useState(false);
  const reset = () => {
    preview(undefined);
    check(false);
    fail("");
  };
  async function load(file: File | undefined) {
    const request = ++seq.current;
    reset();
    show(undefined);
    select("");
    if (!file) return;
    try {
      if (!file.size || file.size > 2e6) throw Error("Chọn tệp UTF-8 tối đa 2 MB.");
      const data = readTable(await file.text());
      if (request === seq.current) show(data);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Không đọc được tệp.");
    }
  }
  const deposits = book.deposits ?? [];
  return (
    <>
      <details className="importBox">
        <summary>
          <FileUp /> Nhập từ ứng dụng khác
        </summary>
        <div className="stack">
          <p>
            Xuất tệp CSV hoặc TSV UTF-8 trên ứng dụng cũ rồi chọn tệp đã lưu trên máy. Sổ Vàng chỉ
            đọc tại đây. Không kết nối tài khoản hay tải tệp lên máy chủ.
          </p>
          <small>
            Dùng danh sách lô đang giữ và số dư tiết kiệm, mỗi khoản một tên riêng. Không dùng sao
            kê mua bán, dữ liệu tổng hợp theo giá thị trường, số tài khoản hay thông tin định danh.
            Sao lưu sổ trước khi nhập.
          </small>
          <a
            className="link"
            download="Mau-So-Vang.csv"
            href={"data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + sampleCSV)}
          >
            Tải CSV mẫu
          </a>
          <label>
            Chọn tệp trên máy
            <input
              type="file"
              disabled={busy}
              accept=".csv,.tsv,.txt,text/csv"
              onChange={(e) => {
                void load(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {table && (
            <>
              <label>
                Loại dữ liệu
                <select
                  value={kind}
                  onChange={(e) => {
                    reset();
                    select(e.target.value);
                  }}
                >
                  <option value="">Theo cột loại</option>
                  <option value="gold">Vàng theo chỉ</option>
                  <option value="stock">Cổ phiếu</option>
                  <option value="saving">Số dư tiết kiệm</option>
                </select>
              </label>
              <div className="bkPair">
                {columns
                  .filter(
                    (k) =>
                      !(kind && k === "asset") &&
                      !(kind === "saving" && ["qty", "ask", "fee"].includes(k)) &&
                      !(kind && kind !== "saving" && k === "amount"),
                  )
                  .map((k) => (
                    <label key={k}>
                      {labels[k]}
                      <select
                        value={table.map[k]}
                        onChange={(e) => {
                          reset();
                          show({ ...table, map: { ...table.map, [k]: +e.target.value } });
                        }}
                      >
                        <option value="-1">Bỏ qua</option>
                        {table.names.map((n, i) => (
                          <option key={i} value={i}>
                            {i + 1} · {n.slice(0, 60)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
              </div>
              <small>
                Ngày theo DD/MM/YYYY hoặc YYYY-MM-DD. Số tiền theo đồng, không dùng đơn vị nghìn
                đồng. Số lượng như 0,5 hoặc 1000. Thiếu phí được hiểu là 0. Chỉ ghép cột đã chọn.
              </small>
              <div className="row wrap">
                <button
                  className="borderBtn"
                  onClick={() => {
                    reset();
                    try {
                      const map = { ...table.map };
                      if (kind) map.asset = -1;
                      if (kind === "saving") {
                        map.qty = -1;
                        map.ask = -1;
                        map.fee = -1;
                      } else if (kind) map.amount = -1;
                      preview(prepare(table.data, map, kind, book, today));
                    } catch (e) {
                      fail((e as Error).message);
                    }
                  }}
                >
                  Xem trước {table.data.length} dòng
                </button>
                <button
                  className="link"
                  onClick={() => {
                    reset();
                    show(undefined);
                  }}
                >
                  Hủy nhập
                </button>
              </div>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {review && review.base === book && (
            <div className="bkItem">
              <b>
                {review.count} lô mới · {review.savings} khoản tiết kiệm mới · {review.changed} số
                dư cập nhật · {review.skipped} dòng cũ hoặc trùng
              </b>
              {review.errors.length > 0 ? (
                <div role="alert">
                  Chưa nhập. Có {review.errors.length} dòng lỗi.
                  {review.errors.slice(0, 5).map((t) => (
                    <p key={t}>{t}</p>
                  ))}
                </div>
              ) : (
                review.preview.length > 0 && (
                  <>
                    <div className="peek">
                      {review.preview.map((text, i) => (
                        <p key={i}>{text}</p>
                      ))}
                    </div>
                    <small>
                      Lô trùng tên, nơi mua, ngày, loại, lượng, giá và phí được đối chiếu theo số
                      lần xuất hiện, kể cả lô đã bán. Dòng khác sẽ được thêm mới. Số dư mới hơn thay
                      bản cũ trùng tên và nơi gửi. Không tự xóa các lô vắng trong tệp.
                    </small>
                    <label className="bkCheck">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => check(e.target.checked)}
                      />
                      Tôi đã kiểm tra đơn vị, số lượng, các lô trùng và số dư.
                    </label>
                    <button
                      className="solid"
                      disabled={busy || !checked}
                      onClick={() =>
                        change(
                          review.book,
                          "Ghi " + review.preview.length + " dòng đã kiểm tra vào sổ này?",
                        )
                      }
                    >
                      Nhập vào sổ
                    </button>
                  </>
                )
              )}
            </div>
          )}
        </div>
      </details>
      {deposits.length > 0 && (
        <details>
          <summary>Tiết kiệm · {deposits.length} khoản</summary>
          <small>Số dư theo ngày trên tệp, tách khỏi báo cáo đầu tư. Không tự tính lãi.</small>
          {deposits.map((d) => (
            <div key={d.id} className="bkItem">
              <b>
                {d.name} · {money(d.amount)}
              </b>
              <small>
                {d.shop} · {d.date}
              </small>
              <button
                className="link"
                disabled={busy}
                onClick={() =>
                  change(
                    { ...book, deposits: deposits.filter((x) => x.id !== d.id) },
                    "Xóa số dư này?",
                  )
                }
              >
                Xóa số dư
              </button>
            </div>
          ))}
        </details>
      )}
    </>
  );
}
