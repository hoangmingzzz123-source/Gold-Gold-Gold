import { useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, ExternalLink, Star } from "lucide-react";
import { Item } from "./Guide";

export type Story = {
  title: string;
  theme: string;
  panels: [string, string, string][];
  question: string;
  answers: string[];
  correct: number;
  why: string;
  source: string;
  url: string;
};

const baseStories: Story[] = [
  {
    title: "Chiếc nhẫn vừa mua",
    theme: "Chênh lệch mua bán",
    panels: [
      [
        "Bông",
        "Cho tớ 1 chỉ nhé! Tớ trả 13 triệu theo cột cửa hàng bán ra.",
        "Bông trao đồng vàng để mua nhẫn.",
      ],
      [
        "Bông",
        "Ơ, tớ đổi ý! Sao bán lại ngay chỉ nhận được 12,7 triệu?",
        "Bông ngạc nhiên nhìn tiền trả lại.",
      ],
      [
        "Hana",
        "Lúc này cửa hàng mua vào. Hai giá chênh 300.000 đồng, kể cả khi bảng giá đứng yên!",
        "Hana đặt nhẫn và tiền lên hai đĩa cân.",
      ],
    ],
    question: "Bỏ qua phí, cửa hàng phải mua lại 1 chỉ với giá nào để Bông hòa vốn?",
    answers: ["12,7 triệu", "13 triệu", "13,3 triệu"],
    correct: 1,
    why: "Bông đã trả 13 triệu. Khi nhận lại đúng 13 triệu, lãi và lỗ đều bằng 0. Nếu có phí, phải tính cả phí.",
    source: "Bảng giá hai chiều Phú Quý",
    url: "https://banggia.phuquygroup.vn/",
  },
  {
    title: "Một lát tiệm bánh",
    theme: "Cổ phiếu",
    panels: [
      [
        "Bông",
        "Tiệm bánh của tớ vừa thành công ty cổ phần. Cậu muốn góp vốn cùng tớ không?",
        "Bông khoe chiếc bánh dâu mới nướng.",
      ],
      [
        "Hana",
        "Cứ hình dung công ty là chiếc bánh chia 100 phần bằng nhau. Tớ có 1 cổ phần, tức sở hữu 1%.",
        "Hana chỉ vào một lát bánh.",
      ],
      [
        "Bông",
        "Ôi, bánh cháy rồi! Nếu tiệm làm ăn kém, giá cổ phiếu có thể giảm và tụi mình có thể không có cổ tức.",
        "Hana an ủi Bông bên mẻ bánh cháy.",
      ],
    ],
    question: "Nếu sở hữu 5 trong tổng số 100 cổ phần cùng loại, Hana có gì?",
    answers: ["5% vốn cổ phần", "Lãi cố định 5%", "5% doanh thu mỗi ngày"],
    correct: 0,
    why: "5 ÷ 100 = 5%. Cổ phiếu xác nhận quyền sở hữu cổ phần. Mức cổ tức và giá bán lại đều có thể thay đổi.",
    source: "Investor.gov · Cổ phiếu",
    url: "https://www.investor.gov/introduction-investing/investing-basics/investment-products/stocks",
  },
  {
    title: "Quả cầu đoán nắng",
    theme: "Sai số dự báo",
    panels: [
      [
        "Bông",
        "Quả cầu báo trời nắng! Lần trước đoán đúng, chắc hôm nay mình khỏi mang ô.",
        "Quả cầu pha lê hiện lên một mặt trời.",
      ],
      [
        "Hana",
        "Mưa rồi kìa! Dự báo giá cũng có thể sai. Ví dụ mình đoán 52.000 đồng mà thực tế chỉ 50.000.",
        "Hai bạn vội trú mưa dưới chiếc ô.",
      ],
      [
        "Hana",
        "Lệch 2.000 đồng. Ghi độ lệch từng lần, bỏ dấu âm rồi tính trung bình. Đó là MAE.",
        "Hai bạn cùng ghi lại những lần dự đoán.",
      ],
    ],
    question: "Hai lần dự báo lệch 2.000 đồng và 4.000 đồng theo hai hướng. MAE bằng bao nhiêu?",
    answers: ["1.000 đồng", "6.000 đồng", "3.000 đồng"],
    correct: 2,
    why: "(2.000 + 4.000) ÷ 2 = 3.000 đồng. Sai số trái dấu không triệt tiêu nhau. MAE không phải giới hạn lỗ.",
    source: "Hyndman & Athanasopoulos · MAE",
    url: "https://otexts.com/fpp3/accuracy.html",
  },
  {
    title: "Cây cầu và giỏ táo",
    theme: "Đa dạng hóa",
    panels: [
      [
        "Bông",
        "Một giỏ thật to là mang được hết táo qua cầu. Đỡ phải chia!",
        "Bông ôm giỏ táo đầy đi qua cầu.",
      ],
      [
        "Bông",
        "Á, vấp rồi! Cả giỏ rơi một lúc. Giống như dồn hết tiền vào một công ty vậy.",
        "Táo bay tung tóe khi Bông vấp chân.",
      ],
      [
        "Hana",
        "Chia ra giúp giảm thiệt hại nếu một giỏ rơi. Nhưng nếu cầu rung, cả hai giỏ vẫn có thể rơi đấy.",
        "Hana và Bông chia nhau mang hai giỏ.",
      ],
    ],
    question: "Có nhiều cổ phiếu cùng ngành thì rủi ro nào vẫn còn?",
    answers: ["Không còn rủi ro", "Cả ngành cùng giảm"],
    correct: 1,
    why: "Các công ty cùng ngành có thể chịu chung một cú sốc. Đa dạng hóa có thể giảm rủi ro tập trung nhưng không bảo đảm tránh lỗ.",
    source: "Investor.gov · Đa dạng hóa",
    url: "https://www.investor.gov/introduction-investing/investing-basics/save-and-invest/diversify-your-investments",
  },
  {
    title: "Ống kính ngắm sao",
    theme: "Quỹ dự phòng",
    panels: [
      [
        "Bông",
        "Tớ dành dụm gần đủ tiền mua kính thiên văn rồi. Hay là tiêu hết luôn nhỉ?",
        "Bông mơ về một chiếc kính thiên văn.",
      ],
      [
        "Hana",
        "Nếu có việc bất ngờ thì sao? Tớ để riêng một khoản dễ lấy ra khi cần, tách khỏi tiền mua kính.",
        "Hai bạn bỏ tiền vào heo đất.",
      ],
      [
        "Bông",
        "May quá! Chân tớ bị đau. Có quỹ dự phòng nên tớ trả được tiền khám mà không phải bán vội tài sản.",
        "Hana đến thăm Bông đang băng chân.",
      ],
    ],
    question: "Với quỹ dự phòng, Bông ưu tiên điều gì?",
    answers: ["An toàn, dễ rút khi cần", "Lợi nhuận cao nhất"],
    correct: 0,
    why: "Quỹ này dành cho chi phí bất ngờ. Số tiền cần để riêng phụ thuộc chi phí thiết yếu, thu nhập và hoàn cảnh mỗi người.",
    source: "CFPB · Quỹ dự phòng",
    url: "https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/",
  },
  {
    title: "Chiếc chìa khóa bí mật",
    theme: "Nhận biết lừa đảo",
    panels: [
      [
        "Khách lạ",
        "Gửi tiền ngay đi! Ta đảm bảo lãi gấp đôi. Chỉ cần đưa thêm mã xác nhận cho ta…",
        "Một người lạ đeo mặt nạ chìa túi tiền.",
      ],
      [
        "Hana",
        "Dừng lại, Bông! Lời hứa lãi chắc chắn và ép chuyển tiền ngay là dấu hiệu đáng ngờ.",
        "Hana ngăn người lạ lấy chìa khóa.",
      ],
      [
        "Bông",
        "Tớ sẽ giữ kín mật khẩu và mã OTP. Tớ tự tìm số chính thức để kiểm tra, không bấm đường dẫn họ gửi.",
        "Bông giữ chặt chìa khóa bên tấm khiên.",
      ],
    ],
    question: "Nếu đã lỡ cung cấp mã xác nhận, Bông cần làm gì trước?",
    answers: ["Nộp phí để lấy lại tiền", "Liên hệ ngay ngân hàng qua kênh chính thức"],
    correct: 1,
    why: "Ngừng trao đổi với người lạ, báo ngay ngân hàng để bảo vệ tài khoản, lưu bằng chứng và trình báo cơ quan công an. Không trả thêm phí để ‘gỡ vốn’.",
    source: "Cảnh báo lừa đảo đầu tư",
    url: "https://thanglong.chinhphu.vn/canh-bao-lua-dao-dau-tu-tren-cac-san-giao-dich-tien-ao-loi-nhuan-cao-10324121215205562.htm",
  },
];

export default function Manga({
  extra = [],
  saved = {},
  record,
}: {
  extra?: Story[];
  saved?: Record<number, number>;
  record?: (picks: Record<number, number>) => void;
} = {}) {
  const stories = [...baseStories, ...extra];
  const [chapter, setChapter] = useState(0);
  const [picks, pick] = useState<Record<number, number>>(saved);
  const top = useRef<HTMLHeadingElement>(null);
  const story = stories[chapter],
    choice = picks[chapter];
  const passed = choice === story.correct;
  const score = stories.filter((s, i) => picks[i] === s.correct).length;
  function turn(next: number, focus = false) {
    setChapter(next);
    if (focus)
      requestAnimationFrame(() => {
        top.current?.focus({ preventScroll: true });
        top.current?.scrollIntoView({ block: "start" });
      });
  }
  return (
    <section className="comic card" aria-label="Manga cho người mới">
      <div className="between comicTop">
        <h2 tabIndex={-1} ref={top}>
          <Item id={7} />
          Hana &amp; Bông
        </h2>
        <span aria-label={score + " trên " + stories.length + " câu đúng"}>
          <Star fill="currentColor" /> {score}/{stories.length}
        </span>
      </div>
      {extra.length > 0 && (
        <div className="journey" role="status">
          <b>
            {score >= 30
              ? "Học giả vương quốc"
              : score >= 15
                ? "Thủ thư bạc"
                : score >= 6
                  ? "Nhà thám hiểm"
                  : score
                    ? "Mầm tri thức"
                    : "Sưu tầm huy hiệu cùng Bông"}
          </b>{" "}
          {score < 30 && " · Mốc tiếp theo " + [1, 6, 15, 30].find((n) => n > score) + " câu đúng"}
          <progress value={score} max={stories.length} />
        </div>
      )}
      <div className="readerBar">
        <button
          aria-label="Tập trước"
          onClick={() => turn((chapter + stories.length - 1) % stories.length)}
        >
          <ChevronLeft />
        </button>
        <select aria-label="Chọn tập manga" value={chapter} onChange={(e) => turn(+e.target.value)}>
          {stories.map((s, i) => (
            <option key={s.title} value={i}>
              {picks[i] === s.correct ? "✓ " : ""}Tập {i + 1} · {s.title}
            </option>
          ))}
        </select>
        <button aria-label="Tập tiếp theo" onClick={() => turn((chapter + 1) % stories.length)}>
          <ChevronRight />
        </button>
      </div>
      <div className="between comicMeta">
        <b>{story.theme}</b>
        <small>Tranh minh họa tạo bằng AI</small>
      </div>
      <ol
        className="strip"
        data-extra={chapter >= 6 || undefined}
        key={chapter}
        data-book={Math.floor(chapter / 3) + 1}
        aria-label={story.title}
      >
        {story.panels.map(([who, speech, alt], i) => (
          <li key={i}>
            <div
              className="cellArt"
              role="img"
              aria-label={alt}
              style={
                chapter >= 6
                  ? {
                      backgroundImage:
                        "url(/story-" + (1 + Math.floor((chapter - 6) / 4)) + ".webp)",
                      backgroundPosition: i * 50 + "% " + (((chapter - 6) % 4) * 100) / 3 + "%",
                    }
                  : { backgroundPosition: i * 50 + "% " + (chapter % 3) * 50 + "%" }
              }
            />
            <p className="line" data-who={who}>
              <b>{who}</b>
              {speech}
            </p>
          </li>
        ))}
      </ol>
      <fieldset className="quiz">
        <legend>Đố bạn</legend>
        <b>{story.question}</b>
        <div>
          {story.answers.map((answer, i) => (
            <button
              key={answer}
              aria-pressed={i === choice}
              data-ok={i === story.correct}
              onClick={() => {
                const next = { ...picks, [chapter]: i };
                pick(next);
                record?.(next);
              }}
            >
              {passed && i === choice && <Check />}
              {answer}
            </button>
          ))}
        </div>
        <p role="status" data-pass={passed}>
          {choice !== undefined && (
            <>
              <strong>{passed ? "Đúng rồi! " : "Chưa đúng. "}</strong>
              {story.why}
            </>
          )}
        </p>
      </fieldset>
      <div className="between wrap comicEnd">
        <a href={story.url} target="_blank" rel="noreferrer">
          {story.source} <ExternalLink />
        </a>
        <button className="link" onClick={() => turn((chapter + 1) % stories.length, true)}>
          {chapter === stories.length - 1 ? "Về tập đầu" : "Đọc tập " + (chapter + 2)}{" "}
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}
