import { useState } from "react";
import { BookOpen, ChevronDown, ExternalLink, Globe2, Sparkles } from "lucide-react";
import { money, stamp } from "./finance";
import { offline, sample } from "./data";
import { getJson, timestamp } from "./market";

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
    "Ứng dụng lấy 14 biến động đầu để khởi tạo trung bình tăng và giảm, sau đó làm mượt theo Wilder. Cần ít nhất 15 giá, kết quả có thể khác giữa các khoảng lịch sử.",
    "Fidelity · RSI",
    "https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/rsi",
  ],
  [
    "Xu hướng",
    "Khi nào có thể tính SMA200?",
    "SMA200 là trung bình cộng 200 giá cuối cùng trong cùng chuỗi. Đường này phản ứng chậm với thay đổi mới. Giá nằm phía trên đường trung bình không bảo đảm sẽ tăng tiếp.",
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
];
export function FX() {
  const [rate, set] = useState("");
  const [ounce, change] = useState("");
  const [note, msg] = useState("");
  const [busy, run] = useState(false);
  async function load() {
    run(true);
    try {
      const d = offline ? sample().fx : await getJson("/api/market?kind=fx");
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
      run(false);
    }
  }
  const result = (+rate * Number(ounce.replace(",", ".")) * 3.75) / 31.1034768;
  return (
    <section className="card stack">
      <h2>
        <Globe2 /> Vàng thế giới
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
          placeholder="Nhập hoặc tải tỷ giá"
        />
      </label>
      <button className="borderBtn" disabled={busy} onClick={load}>
        {busy ? "Đang tải…" : "Tải tỷ giá USD/VND"}
      </button>
      <small>
        {note} ·{" "}
        <a href="https://www.exchangerate-api.com/" target="_blank" rel="noreferrer">
          ExchangeRate-API
        </a>
      </small>
      {result > 0 && Number.isSafeInteger(Math.round(result)) && (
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
export type AI = { provider: "gemini" | "openai"; key: string };
export default function Learn({ ai }: { ai: AI }) {
  const [selected, select] = useState(0);
  const [topic, set] = useState("Tôi mới tìm hiểu");
  const [msg, say] = useState("");
  const [busy, run] = useState(false);
  async function suggest() {
    const fallback = [
      "Tôi mới tìm hiểu",
      "Tôi muốn tích lũy",
      "Tôi đang đọc biểu đồ",
      "Tôi cần kiểm tra giá",
    ].indexOf(topic);
    if (!ai.key) {
      select([0, 2, 4, 6][fallback]);
      say("Đã chọn bài theo chủ đề.");
      return;
    }
    run(true);
    const prompt = JSON.stringify({
      task: 'Chọn đúng một bài học. Chỉ trả JSON {"index":số thứ tự từ 0}.',
      topic,
      titles: lessons.map((x) => x[1]),
    });
    try {
      const gem = ai.provider === "gemini";
      const res = await fetch(
        gem
          ? "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
          : "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          signal: AbortSignal.timeout(12000),
          redirect: "error",
          headers: {
            "Content-Type": "application/json",
            ...(gem ? { "x-goog-api-key": ai.key } : { Authorization: "Bearer " + ai.key }),
          },
          body: JSON.stringify(
            gem
              ? {
                  contents: [{ parts: [{ text: prompt }] }],
                  generationConfig: { responseMimeType: "application/json" },
                }
              : {
                  model: "gpt-4o-mini",
                  messages: [{ role: "user", content: prompt }],
                  response_format: { type: "json_object" },
                },
          ),
        },
      );
      if (!res.ok) throw Error();
      const d = await res.json();
      const index = JSON.parse(
        gem ? d.candidates[0].content.parts[0].text : d.choices[0].message.content,
      ).index;
      if (!Number.isInteger(index) || index < 0 || index >= lessons.length) throw Error();
      select(index);
      say("AI đã chọn một bài có sẵn.");
    } catch {
      select([0, 2, 4, 6][fallback]);
      say("AI không phản hồi hợp lệ. Đã chọn bài trên thiết bị.");
    } finally {
      run(false);
    }
  }
  return (
    <div className="dashboard">
      <section className="card stack">
        <h2>
          <BookOpen /> Hiểu trước khi mua
        </h2>
        <div className="between wrap">
          <select
            aria-label="Nhu cầu học"
            className="flex-1"
            value={topic}
            disabled={busy}
            onChange={(e) => {
              set(e.target.value);
              say("");
            }}
          >
            {[
              "Tôi mới tìm hiểu",
              "Tôi muốn tích lũy",
              "Tôi đang đọc biểu đồ",
              "Tôi cần kiểm tra giá",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button className="solid" onClick={suggest} disabled={busy}>
            <Sparkles />
            {busy ? "Đang chọn…" : ai.key ? "AI chọn bài" : "Gợi ý bài"}
          </button>
        </div>
        {msg && <small role="status">{msg}</small>}
        {lessons.map(([tag, title, text, how, source, url], i) => (
          <article key={tag}>
            <button
              className="lesson"
              aria-expanded={selected === i}
              onClick={() => select(selected === i ? -1 : i)}
            >
              <span>
                <small>{tag}</small>
                {title}
              </span>
              <ChevronDown />
            </button>
            {selected === i && (
              <div className="prose">
                <p>{text}</p>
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
  );
}
