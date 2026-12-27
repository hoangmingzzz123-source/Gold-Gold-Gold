import { methodURL } from "./forecast";
import Guide, { Item } from "./Guide";
import { useState } from "react";
import { ChevronDown, ExternalLink, Sparkles } from "lucide-react";
import { money, stamp, convertGold } from "./finance";
import { offline, sample } from "./data";
import Manga from "./Manga";
import { timestamp } from "./market";

const academy = import.meta.env.MODE === "academy";
const lessons = [
  [
    "Đọc bảng giá",
    "Tôi mua thì nhìn cột nào?",
    "Bạn mua theo giá cửa hàng bán ra. Khi bạn bán, hãy nhìn giá cửa hàng mua vào của đúng sản phẩm. Ví dụ minh họa, mua 1 chỉ với 13 triệu rồi bán lại ở 12,7 triệu sẽ mất 300.000 ₫ trước phí.",
    "Đối chiếu thương hiệu, tuổi vàng, trọng lượng, tình trạng bao bì và chính sách thu đổi trước khi so giá.",
    "Phú Quý",
    "https://phuquygroup.vn/",
  ],
  [
    "Hòa vốn",
    "Vì sao giá tăng vẫn có thể lỗ?",
    "Hòa vốn khi số tiền bán lại sau phí bằng tổng vốn mua. Ở ví dụ 13 triệu và 12,7 triệu, mức lỗ ban đầu là 0,3/13 ≈ 2,31%. Giá mua lại phải tăng 0,3/12,7 ≈ 2,36% mới hòa vốn trước phí.",
    "Giá bán ra tăng chưa chắc kéo giá mua vào tăng tương ứng. Theo dõi cả hai cột.",
    "Bảng giá hai chiều",
    "https://banggia.phuquygroup.vn/",
  ],
  [
    "Tích lũy",
    "Chia nhỏ lượt mua giúp gì?",
    "Mua từng phần giúp giảm phụ thuộc vào một thời điểm. Kế hoạch mua 1 chỉ mỗi lượt dùng số tiền thay đổi theo giá, khác với cách đầu tư cùng một số tiền định kỳ.",
    "Khi giá tăng liên tục, mua dần có thể tốn hơn mua một lần. Chia nhỏ cũng không loại bỏ rủi ro giảm giá. Chỉ so với tiền có thể dành cho mục tiêu này.",
    "FINRA",
    "https://www.finra.org/investors/insights/dollar-cost-averaging",
  ],
  [
    "Bối cảnh",
    "Lãi suất, tỷ giá và tin tức tác động ra sao?",
    "Lãi suất thực cao có thể khiến tài sản sinh lãi hấp dẫn hơn vàng. Bất ổn có thể làm tăng nhu cầu trú ẩn. Ảnh hưởng phụ thuộc kỳ vọng đã phản ánh vào giá, sức mạnh đồng USD và dòng vốn.",
    "Nếu USD/VND tăng 1% trong khi giá USD/oz không đổi, giá quy đổi bằng đồng tăng 1%. Giá nhẫn trong nước còn phụ thuộc cung cầu và chênh lệch tại cửa hàng. Không cộng điểm mua bán cố định cho tin tức.",
    "World Gold Council",
    "https://www.gold.org/goldhub/research/gold-outlook-2027",
  ],
  [
    "Động lượng",
    "RSI(14) có phải tín hiệu đảo chiều?",
    "RSI nằm trong khoảng 0–100. Mốc 70 và 30 thường dùng để nhận diện động lượng mạnh ở hai chiều. Giá vẫn có thể tiếp tục xu hướng dù RSI đã vượt ngưỡng.",
    "Ứng dụng lấy 14 biến động đầu để khởi tạo trung bình tăng và giảm, sau đó làm mượt theo Wilder. RSI = 100 × tăng bình quân ÷ (tăng bình quân + giảm bình quân), với mức giảm lấy trị tuyệt đối. Cần ít nhất 15 giá. Khi cả hai bằng 0, RSI không xác định.",
    "Fidelity · RSI",
    "https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/rsi",
  ],
  [
    "Xu hướng",
    "Khi nào có thể tính SMA200?",
    "SMA là tổng giá của N mốc chia N. SMA200 dùng 200 giá cuối. Tab Gợi ý so với 20 phiên cổ phiếu hoặc 7 ngày vàng khác Phú Quý, bỏ hôm nay. Đường này phản ứng chậm với thay đổi mới. Giá nằm phía trên đường trung bình không bảo đảm sẽ tăng tiếp.",
    "Vàng dùng giá bán theo ngày, tối đa 30 ngày trong biểu đồ này nên không có SMA200. Cổ phiếu dùng giá đóng cửa điều chỉnh theo phiên, có thể khác giá giao dịch hiển thị.",
    "Fidelity · SMA",
    "https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/sma",
  ],
  [
    "Nguồn giá",
    "Vì sao có lúc ứng dụng tạm dừng gợi ý?",
    "Giờ tải là lúc ứng dụng nhận dữ liệu. Giờ niêm yết là lúc nguồn phát hành giá. Giá vừa tải vẫn có thể đã cũ, nhất là ngoài giờ giao dịch.",
    "Hai bảng của cùng Phú Quý chỉ giúp kiểm tra tính nhất quán. Không xem chúng là hai nguồn độc lập. Giá ở Vàng Today có thể chỉ có giờ chung của bảng và không thay thế giá Phú Quý.",
    "Vàng Today · API",
    "https://www.vang.today/en/api",
  ],
  [
    "Cổ phiếu",
    "Mua cổ phiếu thì xem giá nào?",
    "Giá chờ bán thấp nhất là mức người bán đang chào. Khi cần bán, xem giá chờ mua cao nhất. Kiểm tra khối lượng ở từng mức vì lệnh lớn có thể khớp ở nhiều giá.",
    "Tiền bán ròng = số cổ phiếu × giá khớp bình quân − tổng thuế và phí bán. Lãi/lỗ = tiền bán ròng − tổng vốn đã gồm phí mua. Ví dụ bán 100 CP ở 51.000 ₫, vốn 50.000 ₫/CP, chi phí bán 15.000 ₫ thì lãi 85.000 ₫.",
    "Investor.gov · Bid và ask",
    "https://www.investor.gov/introduction-investing/investing-basics/glossary/ask-price",
  ],
  [
    "Kiểm chứng",
    "Tỷ lệ thuận lợi có phải xác suất sinh lời?",
    "Giả sử 8 trong 10 lần thuận lợi, tỷ lệ quan sát là 80%. Chỉ một lần đổi kết quả đã làm tỷ lệ giảm còn 70%. Cần nhìn cả số mẫu, biên độ lãi lỗ và kết quả khi không dùng bộ lọc.",
    "Mô phỏng chỉ dùng giá trước mốc xét để tính trung bình và giả định giao dịch từ mốc kế tiếp. Dữ liệu lịch sử đã điều chỉnh có thể được cập nhật lại. Kết quả chưa trừ phí, thuế và trượt giá, không bảo đảm kết quả thực tế.",
    "Investor.gov · Đọc kết quả mô phỏng",
    "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-47",
  ],
  [
    "Dự báo",
    "Khi nào nên tin vào chiều dự báo?",
    "Drift kéo dài mức thay đổi bình quân của giá. Ví dụ, 7 ngày có 6 khoảng. Nếu giá đi từ 13 lên 13,3 triệu đồng/chỉ, mức thay đổi là 50.000 ₫/ngày. Theo tốc độ này, sau 3 ngày giá ước tính là 13,45 triệu đồng/chỉ.",
    "Để tự kiểm tra, ở mỗi ngày cũ chỉ dùng dữ liệu đã biết lúc đó. So sai số tuyệt đối trung bình (MAE) của Drift với cách lấy giá cuối làm dự báo. Ứng dụng dùng 7 ngày để ước tính trước 3 ngày với vàng, 20 phiên để ước tính trước 5 phiên với cổ phiếu. Các khoảng này là lựa chọn của ứng dụng. Sai số thấp hơn vẫn có thể đi kèm dự báo sai chiều.",
    "Hyndman & Athanasopoulos · Forecasting: Principles and Practice",
    methodURL,
  ],
];
export function FX() {
  const [allowFX, allow] = useState(false);
  const [rate, set] = useState("");
  const [ounce, change] = useState("");
  const [note, msg] = useState("");
  const [busy, run] = useState(false);
  const load = academy
    ? undefined
    : async function loadRate() {
        if (!offline && !allowFX) return;
        run(true);
        try {
          const d = offline
            ? sample().fx
            : await fetch("https://open.er-api.com/v6/latest/USD", {
                credentials: "omit",
                referrerPolicy: "no-referrer",
                redirect: "error",
                signal: AbortSignal.timeout(7000),
              }).then((r) => {
                if (!r.ok) throw Error();
                return r.json();
              });
          const t = timestamp(d.time_last_update_unix);
          if (
            d.result !== "success" ||
            d.base_code !== "USD" ||
            !(Number.isFinite(d.rates?.VND) && d.rates.VND > 0) ||
            (!offline && Date.now() - t >= 48 * 3600000)
          )
            throw Error();
          set(String(d.rates.VND));
          msg("Tỷ giá tham khảo ngày " + stamp(t));
        } catch {
          msg("Không lấy được tỷ giá trong 48 giờ qua. Kiểm tra lại ô tỷ giá.");
        } finally {
          allow(false);
          run(false);
        }
      };
  const result = convertGold(Number(ounce.replace(",", ".")), +rate);
  return (
    <section className="card stack">
      <h2>
        <Item id={10} /> Vàng thế giới
      </h2>
      <label>
        Giá thế giới (USD/oz troy)
        <input
          inputMode="decimal"
          value={ounce}
          placeholder="Nhập giá để quy đổi"
          onChange={(e) => {
            if (/^\d{0,7}([,.]\d{0,5})?$/.test(e.target.value)) change(e.target.value);
          }}
        />
      </label>
      <label>
        Tỷ giá (₫/USD)
        <input
          disabled={busy}
          type="number"
          min="0"
          step="any"
          value={rate}
          onChange={(e) => {
            set(e.target.value);
            msg("Nhập tay");
          }}
          placeholder={academy ? "Nhập tỷ giá" : "Nhập hoặc tải tỷ giá"}
        />
      </label>
      {!academy && (
        <>
          {!offline && (
            <label className="check">
              <input
                type="checkbox"
                checked={allowFX}
                disabled={busy}
                onChange={(e) => allow(e.target.checked)}
              />
              Cho phép tải một lần từ ExchangeRate-API
            </label>
          )}
          {!offline && (
            <small>
              Khi bấm tải, trình duyệt kết nối trực tiếp với open.er-api.com. Dịch vụ bên ngoài có
              thể nhận IP và thông tin trình duyệt ở nước ngoài. Bạn có thể chỉ nhập tay.{" "}
              <a
                href="https://www.exchangerate-api.com/terms#privacy"
                target="_blank"
                rel="noreferrer"
              >
                Quyền riêng tư của nguồn
              </a>
            </small>
          )}
          <button className="borderBtn" disabled={busy || (!allowFX && !offline)} onClick={load}>
            {busy ? "Đang tải…" : "Tải tỷ giá USD/VND"}
          </button>
          <small>
            {note} ·{" "}
            <a href="https://www.exchangerate-api.com/" target="_blank" rel="noreferrer">
              ExchangeRate-API
            </a>
          </small>
        </>
      )}
      {result !== null && (
        <div className="calcTotal">
          <small>Quy đổi theo khối lượng</small>
          <strong>{money(result)}/chỉ</strong>
        </div>
      )}
      <p>
        1 lượng = 10 chỉ = 37,5 g. 1 oz troy = 31,1034768 g. Giá quy đổi = USD/oz × tỷ giá × 3,75 ÷
        31,1034768.
      </p>
      <small>
        Chưa gồm khác biệt độ tinh khiết, thuế, phí và cung cầu nội địa.{" "}
        <a
          target="_blank"
          rel="noreferrer"
          href="https://dost.haiphong.gov.vn/quan-ly-do-luong/h-o-lng-kim-hoan-1432.html"
        >
          Hệ đo lường kim hoàn
        </a>
      </small>
    </section>
  );
}
const topics = [
  ["Tôi mới tìm hiểu", 0],
  ["Tôi muốn tích lũy", 2],
  ["Tôi đang đọc biểu đồ", 4],
  ["Tôi cần kiểm tra giá", 6],
  ["Tôi muốn hiểu dự báo", 9],
  ["Tôi muốn tìm hiểu cổ phiếu", 7],
] as const;

export default function Learn() {
  const [selected, select] = useState(0);
  const [topic, set] = useState<string>(topics[0][0]);
  const [msg, say] = useState("");
  function suggest() {
    const i = topics.find(([title]) => title === topic)?.[1] ?? 0;
    select(i);
    say("Đã chọn bài trên thiết bị.");
    requestAnimationFrame(() => document.getElementById("lesson-" + i)?.focus());
  }
  return (
    <>
      <Manga />
      <div className="dashboard">
        <section className="card stack">
          <h2>
            <Item id={7} /> Hiểu trước khi mua
          </h2>
          <div className="between wrap">
            <select
              aria-label="Nhu cầu học"
              className="flex-1"
              value={topic}
              onChange={(e) => {
                set(e.target.value);
                say("");
              }}
            >
              {topics.map(([x]) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button className="solid" onClick={suggest}>
              <Sparkles />
              Gợi ý bài
            </button>
          </div>
          {msg && <small role="status">{msg}</small>}
          {lessons.map(([tag, title, text, how, source, url], i) => (
            <article key={tag}>
              <button
                className="lesson"
                id={"lesson-" + i}
                aria-expanded={selected === i}
                onClick={() => select(selected === i ? -1 : i)}
              >
                <Item id={[1, 9, 5, 10, 13, 11, 6, 12, 8, 15][i]} />
                <span>
                  <small>{tag}</small>
                  {title}
                </span>
                <ChevronDown />
              </button>
              {selected === i && (
                <div className="prose">
                  <Guide
                    pose={
                      i === 0
                        ? "market"
                        : i === 2
                          ? "vault"
                          : i === 4 || i === 5 || i === 7
                            ? "tower"
                            : i === 6
                              ? "wait"
                              : "library"
                    }
                  >
                    <p>{text}</p>
                  </Guide>
                  <p>{how}</p>
                  <a href={url} target="_blank" rel="noreferrer">
                    {source} <ExternalLink />
                  </a>
                </div>
              )}
            </article>
          ))}
        </section>
        <FX />
      </div>
    </>
  );
}
