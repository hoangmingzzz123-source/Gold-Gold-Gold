import { useMemo, useState } from "react";
import Guide, { Item } from "./Guide";
import { money, fmt } from "./finance";
import { simulate, sample, type Scenario } from "./labs";
const fields: [keyof Scenario, string][] = [
  ["capital", "Vốn sẵn có (₫)"],
  ["start", "Giá bán ban đầu (₫/chỉ)"],
  ["spread", "Chênh mua bán (₫/chỉ)"],
  ["limit", "Giá chờ tối đa (₫/chỉ)"],
  ["up", "Mức tăng mỗi bước (%)"],
  ["down", "Mức giảm mỗi bước (%)"],
  ["chance", "Tỷ lệ chọn bước tăng (%)"],
];
export default function Experiments() {
  const [settings, set] = useState(sample),
    [seed, roll] = useState(42);
  const stats = useMemo(() => {
    try {
      return simulate(settings, seed);
    } catch {
      return null;
    }
  }, [settings, seed]);
  const min = stats ? Math.min(settings.capital, ...stats.map((r) => r.low)) : 0;
  const max = stats ? Math.max(settings.capital, ...stats.map((r) => r.high)) : 0;
  const position = (v: number) => (max === min ? 50 : 4 + (92 * (v - min)) / (max - min)) + "%";
  return (
    <section className="card stack study">
      <h2>
        <Item id={13} />
        Ba cách mua sau 12 tháng
      </h2>
      <Guide pose="library">
        <p>
          Thử 1.000 đường giá giả định. Đổi chênh lệch mua bán hoặc mức giảm để xem cách nào có thể
          hụt vốn. Đây là bài tập Monte Carlo, không phải dự báo giá.
        </p>
      </Guide>
      <div className="bkPair">
        {fields.map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={Number.isNaN(settings[k]) ? "" : settings[k]}
              onChange={(e) => set({ ...settings, [k]: e.target.valueAsNumber })}
            />
          </label>
        ))}
        <label>
          Lô nhỏ nhất
          <select value={settings.lot} onChange={(e) => set({ ...settings, lot: +e.target.value })}>
            <option value={0.5}>Nửa chỉ</option>
            <option value={1}>Một chỉ</option>
          </select>
        </label>
      </div>
      <div className="row wrap">
        <button className="solid" onClick={() => roll(seed + 1)}>
          Đổi bộ mô phỏng
        </button>
        <button
          className="borderBtn"
          onClick={() => {
            set(sample);
            roll(42);
          }}
        >
          Về mẫu
        </button>
      </div>
      {!stats ? (
        <p role="alert">
          Nhập số nguyên. Vốn và giá từ 1 đến 1.000 tỷ đồng, tăng và giảm 0–25%, tỷ lệ 0–100%. Chênh
          lệch phải không âm và nhỏ hơn giá sau 12 lần giảm liên tiếp.
        </p>
      ) : (
        <>
          <h3>Kết quả sau một năm · Bộ {seed}</h3>
          <p>
            Thanh màu trải từ phân vị 10 đến 90. Chấm tím là trung vị, vạch đen là vốn ban đầu. Cả
            ba dùng cùng thang đo. Kết quả có thể nằm ngoài khoảng màu.
          </p>
          {stats.map((r, i) => (
            <article key={r.name} className="bkItem">
              <h3>
                <Item id={[1, 5, 4][i]} />
                {r.name} · {money(Math.round(r.median))}
              </h3>
              <div className="ruler" aria-hidden="true">
                <span
                  style={{ left: position(r.low), right: "calc(100% - " + position(r.high) + ")" }}
                />
                <i style={{ left: position(settings.capital) }} />
                <b style={{ left: position(r.median) }} />
              </div>
              <div className="between wrap">
                <small>P10 · {money(Math.round(r.low))}</small>
                <small>P90 · {money(Math.round(r.high))}</small>
              </div>
              <b>
                {r.below}/1.000 lần dưới vốn · {r.idle} lần không mua được hoặc không chạm ngưỡng
              </b>
              <p>Trung vị mức giảm lớn nhất từ đỉnh · {fmt(Math.round(r.drawdown * 1000) / 10)}%</p>
            </article>
          ))}
        </>
      )}
      <details>
        <summary>Cách tính và giới hạn</summary>
        <p>
          Vốn có sẵn hôm nay, tiền mặt không lãi. Mỗi đầu tháng, mua tối đa một lần ở tháng đầu, mở
          thêm 1/12 ngân sách cộng dồn, hoặc mua tối đa vào lần đầu giá không vượt giá chờ. Mỗi cách
          chỉ mua theo lô. Giá trị bằng tiền dư cộng lượng vàng nhân giá thu lại. Chỉ trừ chênh lệch
          cố định, chưa tính phí khác.
        </p>
        <p>
          Sau mỗi tháng giá tăng hoặc giảm độc lập theo tỷ lệ bạn chọn, làm tròn đến đồng. Sau 12
          bước định giá lại. Cùng số bộ dùng cùng chuỗi số giả ngẫu nhiên. Mô hình bỏ qua biến động
          trong tháng, khan hàng và sốc ngoài hai mức đã chọn. Không ước lượng xác suất thị trường.
        </p>
        <p>
          Mức giảm lớn nhất là giá trị lớn nhất của 1 − giá trị danh mục / đỉnh trước hoặc tại mốc
          đó, kể từ vốn ban đầu. P10 và P90 lấy giá trị thứ 100 và 900 theo thứ tự tăng. Trung vị
          lấy trung bình hai giá trị giữa.{" "}
          <a
            href="https://www.morningstar.com/investing-terms/maximum-drawdown"
            target="_blank"
            rel="noreferrer"
          >
            Morningstar · Maximum drawdown
          </a>
        </p>
      </details>
    </section>
  );
}
