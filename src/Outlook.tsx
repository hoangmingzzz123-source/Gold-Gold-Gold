import { TrendingUp, TrendingDown, Minus, ChevronDown, ExternalLink, Clock3 } from "lucide-react";
import { fmt, money } from "./finance";
import { caveat, dateLabel, methodURL, percent, workedExample, type Projection } from "./forecast";
import type { Suggestion } from "./timing";
import { Item } from "./Guide";

export function Outlook({
  tip,
  sell,
  stock = false,
  loading = false,
}: {
  tip: Suggestion;
  sell: boolean;
  stock?: boolean;
  loading?: boolean;
}) {
  const f = tip.trend;
  const Icon = f?.direction === "up" ? TrendingUp : f?.direction === "down" ? TrendingDown : Minus;
  return (
    <div className="outlook">
      <div className="reviewAt">
        <Clock3 />
        <div>
          <strong>
            {stock ? "Khi nào kiểm tra lại giá?" : sell ? "Khi nào bán?" : "Khi nào mua?"}
          </strong>
          <p>{tip.timing}</p>
        </div>
      </div>
      <div className="trendHead" data-trend={f?.direction}>
        <Icon />
        <div>
          <strong>
            {f
              ? f.label + " · " + f.horizon
              : loading
                ? "Đang tính xu hướng…"
                : "Chưa đủ dữ liệu dự báo"}
          </strong>
          {f && (
            <small>
              {f.n} {f.stock ? "phiên" : "ngày"} qua {percent((f.last / f.first - 1) * 100)} · Đến{" "}
              {dateLabel(f.end)}
              <br />
              Drift {percent(f.percent)} sau {f.horizon}
              {loading ? " · Đang kiểm tra…" : f.direction === "uncertain" ? " · Chỉ minh họa" : ""}
            </small>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ModelDetails({
  trend: f,
  source,
  loading = false,
}: {
  trend: Projection | null;
  source: string;
  loading?: boolean;
}) {
  return (
    <details className="modelDetails">
      <summary>
        <Item id={8} />
        Công thức và sai số <ChevronDown />
      </summary>
      <div className="modelBody">
        {f ? (
          <>
            <b>
              {f.label} · {f.horizon}
            </b>
            <small>
              {f.column} · {source}
              <br />
              {f.n} mốc từ {dateLabel(f.start)} đến {dateLabel(f.end)}
            </small>
            <div className="estimatePair">
              <div>
                Giá cuối {f.stock ? "(₫/CP)" : "(₫/chỉ)"}
                <strong>{money(f.last)}</strong>
              </div>
              <div>
                Drift {f.until ? "đến " + dateLabel(f.until) : "sau " + f.horizon}
                <strong>{money(f.estimate)}</strong>
              </div>
            </div>
            <p>
              Trong {f.n} mốc vừa qua, giá thay đổi {percent((f.last / f.first - 1) * 100)}. Nếu mức
              thay đổi bình quân giữ nguyên, giá sau {f.horizon} có thể lệch {percent(f.percent)} so
              với mốc cuối.
            </p>
            <div className="formula">
              {workedExample(f)}
              {f.stock ? "/CP" : "/chỉ"}
            </div>
            <p>
              {loading ? "Đang kiểm tra thêm các mốc lịch sử." : caveat(f)}{" "}
              {f.direction === "uncertain" ? "Dùng giá cuối làm mốc đối chiếu." : ""}
            </p>
            {f.mae !== null && f.naive !== null && (
              <>
                <div className="errorTable">
                  <b>Sai số tuyệt đối trung bình · {f.count} lần</b>
                  <span>Drift</span>
                  <strong>{money(f.mae)}</strong>
                  <span>Giữ nguyên giá cuối</span>
                  <strong>{money(f.naive)}</strong>
                </div>
                <small>
                  Ở mỗi mốc cũ, dùng {f.n} giá đã biết để dự báo trước {f.horizon}. MAE là trung
                  bình khoảng cách tuyệt đối giữa dự báo và thực tế. Càng thấp càng tốt.
                </small>
                {f.directional > 0 && (
                  <small>
                    Đúng chiều ở {f.correct}/{f.directional} lần Drift dự báo tăng hoặc giảm
                    {f.directional >= 30
                      ? " (" + fmt((100 * f.correct) / f.directional, 1) + "%)"
                      : ""}
                    . Các kỳ có thể chồng nhau. Đây không phải xác suất có lãi.
                  </small>
                )}
              </>
            )}
          </>
        ) : (
          <p>
            {loading
              ? "Đang tải lịch sử của đúng sản phẩm."
              : "Không suy đoán từ báo giá thiếu, nhập tay hoặc lịch sử chưa đủ mới. Cần 7 ngày giá vàng hoặc 20 phiên cổ phiếu đã hoàn tất."}
          </p>
        )}
        <p>Drift = giá cuối + số kỳ dự báo × (giá cuối − giá đầu) ÷ (số mốc − 1).</p>
        <small>
          Ứng dụng chỉ nêu chiều khi có ít nhất 10 lần kiểm tra cho vàng hoặc 30 cho cổ phiếu, MAE
          thấp hơn đối chứng và độ lệch dự báo lớn hơn MAE. Đây là quy ước thận trọng của ứng dụng.
          {f?.stock
            ? "Kịch bản mô phỏng không xác định điểm mua, bán hay nắm giữ cổ phiếu."
            : f
              ? "Với vàng, chỉ gợi ý đợi giá tốt hơn khi chênh lệch so với báo giá cũng vượt MAE."
              : ""}
        </small>
        <a href={methodURL} target="_blank" rel="noreferrer">
          Hyndman &amp; Athanasopoulos · Chương 5 <ExternalLink />
        </a>
        <a href="https://otexts.com/fpp3/tscv.html" target="_blank" rel="noreferrer">
          Kiểm định theo thời gian <ExternalLink />
        </a>
      </div>
    </details>
  );
}
