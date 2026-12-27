import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { audit } from "./validation";
import { fmt, type Point, type Goal } from "./finance";
import { Item } from "./Guide";
const date = (d: string) => d.split("-").reverse().join("/");
const pct = (r: number) => fmt(r * 100, 1) + "%";
export default function Audit({
  rows,
  stock = false,
  goal,
  direction,
  source,
}: {
  rows: Point[];
  stock?: boolean;
  goal?: Goal;
  direction?: boolean;
  source: string;
}) {
  const [choice, set] = useState(false);
  const sell = direction ?? choice,
    period = stock ? "5 phiên" : "7 ngày";
  const a = audit(rows, goal ? "PQ" : stock ? "stock" : "gold", sell, goal);
  return (
    <details className="audit">
      <summary>
        <Item id={11} />
        Kiểm tra lịch sử <ChevronDown />
      </summary>
      <div className="auditInner">
        {direction === undefined && !goal && (
          <div className="segment wide">
            {["Mua", "Bán"].map((v, i) => (
              <button type="button" key={v} aria-pressed={sell === !!i} onClick={() => set(!!i)}>
                {v}
              </button>
            ))}
          </div>
        )}
        <b>
          {goal
            ? "Ngưỡng giá và chênh lệch Phú Quý"
            : (stock
                ? sell
                  ? "Mô phỏng bán khi giá ≥"
                  : "Mô phỏng mua khi giá ≤"
                : sell
                  ? "Bán từ"
                  : "Mua dưới hoặc bằng") +
              " trung bình " +
              (stock ? "20 phiên" : "7 ngày")}
        </b>
        {a ? (
          <>
            <div className="historyGrid">
              <div>
                Thuận lợi sau {period}
                <strong>
                  {a.hits}/{a.count} lượt
                </strong>
                {a.enough && a.rate !== null && pct(a.rate)}
              </div>
              <div>
                Không lọc theo mốc
                <strong>
                  {a.baseline}/{a.total} lượt
                </strong>
                {a.enough && pct(a.baseline / a.total)}
              </div>
            </div>
            <p className="sampleNote">
              {!a.enough
                ? "Chưa đủ 20 lần đạt mốc để hiển thị tỷ lệ."
                : a.caution
                  ? "Chưa thấy lợi thế rõ so với việc bỏ bộ lọc hoặc chênh lệch bình quân chưa dương."
                  : "Trong mẫu này, tỷ lệ thuận lợi khi dùng bộ lọc cao hơn mức đối chứng. Cần kiểm tra thêm ở giai đoạn khác."}
            </p>
            {a.enough && a.mean !== null && (
              <small>
                {sell
                  ? "Chênh lệch bán sớm so với chờ, tính trên giá bán sớm"
                  : "Thay đổi từ giá mua đến giá bán lại"}{" "}
                bình quân {pct(a.mean)} trước phí.
              </small>
            )}
            <small>
              {source} · {date(a.windows[0].signal)} – {date(a.windows[a.total - 1].exit)}
            </small>
            <details className="cases">
              <summary>
                Xem từng lần đạt mốc <ChevronDown />
              </summary>
              {a.count ? (
                <table>
                  <thead>
                    <tr>
                      <th>Xét mốc</th>
                      <th>Thực hiện</th>
                      <th>Đối chiếu</th>
                      <th>Chênh</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.windows
                      .filter((w) => w.met)
                      .map((w) => (
                        <tr key={w.signal}>
                          <td>{date(w.signal)}</td>
                          <td>{date(w.entry)}</td>
                          <td>{date(w.exit)}</td>
                          <td>{pct(w.change)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              ) : (
                <small>Không có lần nào đạt mốc.</small>
              )}
            </details>
          </>
        ) : (
          <p>
            Chưa đủ dữ liệu liên tiếp để so sánh. {goal ? "Chọn 14 hoặc 30 ngày để xem thêm." : ""}
          </p>
        )}
        <small>
          {goal
            ? "Chỉ kiểm tra hai ngưỡng giá hiện tại trên dữ liệu ngày, bỏ qua ngân sách, số chỉ đã mua và trạng thái xác minh. "
            : "Mốc trung bình dùng dữ liệu trước ngày xét. "}
          Giả sử {sell ? "bán" : "mua"} ở {stock ? "phiên" : "ngày"} kế tiếp. Thuận lợi nếu sau{" "}
          {period}, {sell ? "giá có thể bán thấp hơn lúc bán sớm." : "giá bán lại cao hơn giá mua."}{" "}
          Giá bằng nhau không tính là thuận lợi.
        </small>
        <small>
          {stock
            ? "Dùng giá đóng cửa điều chỉnh."
            : "Dùng giá cửa hàng bán ra khi mua và mua vào khi bán."}{" "}
          Các kỳ giữ không chồng nhau. Chưa trừ thuế, phí hay trượt giá. Tỷ lệ quá khứ không dự báo
          lần tiếp theo.
        </small>
      </div>
    </details>
  );
}
