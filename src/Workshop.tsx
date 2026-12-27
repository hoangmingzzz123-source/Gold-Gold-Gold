import { useState, useEffect, useRef, type ReactNode } from "react";
import { Download, Printer, ArrowRight, RotateCcw } from "lucide-react";
import Guide, { Item } from "./Guide";
import { fmt, money } from "./finance";
import { compareGold, plan, stress, type Workbook, type Case, type Path } from "./labs";

import type { Values } from "./personalize";
type Capture = (data: number[] | undefined) => void;
type Field = [string, number, number, number];
function Fields({
  fields,
  capture,
  children,
}: {
  fields: Field[];
  capture: Capture;
  children: (nums: number[]) => ReactNode;
}) {
  const [values, set] = useState(() => fields.map((f) => String(f[1])));
  const nums = values.map(Number);
  const invalid = fields.map(
    ([, , low, high], i) =>
      !values[i] || !Number.isInteger(nums[i]) || nums[i] < low || nums[i] > high,
  );
  useEffect(() => {
    capture(invalid.some(Boolean) ? undefined : nums);
  }, [values, capture]);
  return (
    <>
      <div className="labInputs">
        {fields.map(([label, , low, high], i) => (
          <label key={label}>
            {label}
            <input
              type="number"
              inputMode={low < 0 ? "text" : "numeric"}
              value={values[i]}
              min={low}
              max={high}
              aria-invalid={invalid[i]}
              onChange={(e) => set(values.map((v, j) => (i === j ? e.target.value : v)))}
            />
            {invalid[i] && (
              <small role="alert">
                Số nguyên từ {fmt(low)} đến {fmt(high)}
              </small>
            )}
          </label>
        ))}
      </div>
      {!invalid.some(Boolean) && children(nums)}
    </>
  );
}
function Results({ rows }: { rows: [string, string][] }) {
  return (
    <div className="labResults" aria-live="polite">
      {rows.map(([k, v]) => (
        <div key={k}>
          <small>{k}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
function Gold({ paths, capture, trial }: { paths: Path[]; capture: Capture; trial: boolean }) {
  const [idx, pick] = useState(2);
  const [lot, size] = useState(0.5);
  const [name, example] = paths[idx];
  const [manual, edit] = useState<string[] | null>(null);
  const prices = manual ? manual.map(Number) : example.map((p) => p * 1000);
  const invalid = prices.map((v) => !Number.isSafeInteger(v) || v <= 5000000 || v > 1e10);
  const valid = !invalid.some(Boolean);
  const label = manual ? "Giá tự nhập" : name;
  return (
    <>
      <h2>
        <Item id={1} />
        Mua ngay hay chia đều 12 tháng?
      </h2>
      <p>
        Có sẵn toàn bộ vốn từ đầu. So sánh mua một lần với mở thêm 1/12 ngân sách mỗi tháng, cộng
        dồn phần chưa đủ mua. Cả hai đều giữ tiền dư không lãi.
      </p>
      <div className="labPair">
        <label>
          Đường giá giả định
          <select
            value={manual ? "custom" : idx}
            onChange={(e) => {
              if (e.target.value === "custom") edit(prices.map(String));
              else {
                pick(+e.target.value);
                edit(null);
              }
            }}
          >
            {paths.map(([label], i) => (
              <option key={label} value={i}>
                {label}
              </option>
            ))}
            {!trial && <option value="custom">Tự nhập 12 tháng</option>}
          </select>
        </label>
        <label>
          Lô nhỏ nhất
          <select value={lot} onChange={(e) => size(+e.target.value)}>
            <option value="0.5">Nửa chỉ</option>
            <option value="1">Một chỉ</option>
          </select>
        </label>
      </div>
      {!trial &&
        (manual ? (
          <div className="manualGold stack">
            <div className="between wrap">
              <b>Giá bán mỗi chỉ · đồng</b>
              <button type="button" className="link" onClick={() => edit(null)}>
                <RotateCcw /> Khôi phục mẫu “{name}”
              </button>
            </div>
            <div className="labInputs">
              {manual.map((value, i) => (
                <label key={i}>
                  Tháng {i + 1}
                  <input
                    type="number"
                    min={5000001}
                    max={1e10}
                    inputMode="numeric"
                    value={value}
                    aria-invalid={invalid[i]}
                    onChange={(e) => edit(manual.map((v, j) => (j === i ? e.target.value : v)))}
                  />
                </label>
              ))}
            </div>
            {valid ? (
              <small>
                Giá chỉ dùng trong bài này. Đổi mẫu sẽ đặt lại cả 12 tháng. Bạn có thể ghi các giá
                này vào sổ Excel bên dưới.
              </small>
            ) : (
              <p role="alert">
                Nhập giá nguyên từ 5.000.001 đến 10.000.000.000 ₫/chỉ để giá mua lại luôn dương với
                các mức chênh lệch trong bài.
              </p>
            )}
          </div>
        ) : (
          <button type="button" className="borderBtn" onClick={() => edit(prices.map(String))}>
            Tùy chỉnh giá 12 tháng
          </button>
        ))}
      <Fields
        capture={(nums) => capture(valid && nums ? [...nums, lot, ...prices] : undefined)}
        fields={[
          ["Vốn có sẵn (₫)", 40000000, 1, 1e12],
          ["Chênh lệch mỗi chỉ (₫)", 300000, 0, 5000000],
        ]}
      >
        {([capital, spread]) => {
          if (!valid) return null;
          const { upfront, rows, last } = compareGold(prices, capital, spread, lot);
          const diff = last.monthly - last.once;
          const min = Math.min(capital, ...rows.flatMap((r) => [r.once, r.monthly]));
          const max = Math.max(capital, ...rows.flatMap((r) => [r.once, r.monthly]));
          const y = (v: number) => (max === min ? 65 : 115 - (100 * (v - min)) / (max - min));
          return (
            <>
              <Results
                rows={[
                  ["Mua ngay · " + fmt(upfront) + " chỉ", money(last.once)],
                  ["Chia đều · " + fmt(last.qty) + " chỉ", money(last.monthly)],
                  ["Chênh lệch cuối kỳ", money(Math.abs(diff))],
                ]}
              />
              <figure className="labChart">
                <figcaption>Giá trị nếu bán hết, gồm tiền dư · {label}</figcaption>
                <div className="labPlot">
                  <small>{money(max)}</small>
                  <small>{money(min)}</small>
                  <svg
                    viewBox="0 0 460 130"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label="Diễn biến hai phương án qua 12 tháng. Số liệu ở bảng bên dưới."
                  >
                    <line
                      x1="10"
                      x2="450"
                      y1={y(capital)}
                      y2={y(capital)}
                      stroke="#8c84a9"
                      strokeDasharray="4 5"
                    />
                    {(["once", "monthly"] as const).map((key, j) => (
                      <g key={key} stroke={j ? "#008273" : "#8451c3"} fill="white">
                        <polyline
                          strokeWidth="3"
                          fill="none"
                          vectorEffect="non-scaling-stroke"
                          points={rows.map((r, i) => [10 + 40 * i, y(r[key])].join(",")).join(" ")}
                        />
                        {rows.map((r, i) => (
                          <circle key={i} cx={10 + i * 40} cy={y(r[key])} r="3.5" strokeWidth="2">
                            <title>
                              Tháng {i + 1} · {money(r[key])}
                            </title>
                          </circle>
                        ))}
                      </g>
                    ))}
                  </svg>
                </div>
                <div className="between">
                  <small>Tháng 1</small>
                  <b>● Mua ngay</b>
                  <b>● Chia đều</b>
                  <small>Tháng 12</small>
                </div>
              </figure>
              <Guide>
                <p>
                  {diff === 0
                    ? "Hai phương án kết thúc bằng nhau."
                    : (diff > 0 ? "Chia đều" : "Mua ngay") +
                      " cao hơn " +
                      money(Math.abs(diff)) +
                      " trong kịch bản này."}{" "}
                  So với vốn ban đầu, mua ngay {money(last.once - capital)}, chia đều{" "}
                  {money(last.monthly - capital)}. Thử đổi giữa “Sốt rồi hạ” và “Rơi rồi hồi” để
                  thấy ảnh hưởng của thời điểm mua dù giá cuối như nhau.
                </p>
              </Guide>
              <details>
                <summary>Đối chiếu 12 tháng và cách tính</summary>
                <p>
                  Giá mua lại bằng giá bán trừ chênh lệch. Mỗi tháng lấy tiền còn được phép chi chia
                  giá một lô, làm tròn xuống. Giá trị nếu bán hết bằng tiền mặt cộng số chỉ nhân giá
                  mua lại. Chưa tính phí khác. Đường đứt là vốn ban đầu.
                </p>
                <div className="labScroll" tabIndex={0}>
                  <table>
                    <caption>Đồng · ba cột giữa theo cách chia đều</caption>
                    <thead>
                      <tr>
                        {[
                          "Tháng",
                          "Giá bán/chỉ",
                          "Mua lại/chỉ",
                          "Mua thêm",
                          "Tổng chỉ",
                          "Tiền mặt",
                          "Chia đều",
                          "Mua ngay",
                        ].map((k) => (
                          <th key={k}>{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr key={i}>
                          {[i + 1, r.ask, r.bid, r.bought, r.qty, r.cash, r.monthly, r.once].map(
                            (v, j) => (
                              <td key={j}>{fmt(v)}</td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </>
          );
        }}
      </Fields>
    </>
  );
}
function Goal({ capture }: { capture: Capture }) {
  return (
    <>
      <h2>
        <Item id={5} />
        Mỗi tháng cần dành bao nhiêu?
      </h2>
      <p>
        Đặt một mục tiêu theo giá hôm nay. Thử tăng lạm phát hoặc rút ngắn thời gian và xem khoản
        góp thay đổi thế nào.
      </p>
      <Fields
        capture={capture}
        fields={[
          ["Mục tiêu hôm nay (₫)", 100000000, 1, 1e12],
          ["Đã có (₫)", 20000000, 0, 1e12],
          ["Góp cuối tháng (₫)", 2000000, 0, 1e10],
          ["Thời gian (tháng)", 36, 1, 360],
          ["Lợi suất ròng (%/năm)", 4, -30, 30],
          ["Lạm phát (%/năm)", 3, 0, 20],
        ]}
      >
        {([target, seed, monthly, n, r, i]) => {
          const calc = (rate: number, infl: number) => plan(target, seed, monthly, n, rate, infl);
          const { cost, value, gap, need } = calc(r, i);
          return (
            <>
              <Results
                rows={[
                  ["Đích sau " + n + " tháng", money(cost)],
                  ["Tích lũy dự tính", money(value)],
                  [gap < 0 ? "Còn thiếu" : "Dư so với đích", money(Math.abs(gap))],
                ]}
              />
              <Guide pose="vault">
                <p>
                  Cần góp <b>{money(need)}/tháng</b>.{" "}
                  {monthly < need
                    ? "Chênh " + money(need - monthly) + " so với mức góp đã nhập."
                    : "Mức góp đã nhập đủ theo giả định."}{" "}
                  Nếu lợi suất về 0%, cần {money(calc(0, i).need)}/tháng. Nếu lạm phát tăng thêm 2
                  điểm phần trăm và lợi suất giữ nguyên, cần {money(calc(r, i + 2).need)}/tháng.
                </p>
              </Guide>
              <details>
                <summary>Cách tính lãi kép và sức mua</summary>
                <p>
                  Với n tháng, lãi tháng r = (1 + lợi suất năm)^(1/12) − 1. Đích = giá hôm nay × (1
                  + lạm phát năm)^(n/12). Tiền cuối kỳ = vốn × (1 + r)^n + góp × F, với F = ((1 +
                  r)^n − 1)/r hoặc n khi r = 0. Mức cần góp lấy phần thiếu sau tăng trưởng vốn chia
                  F, làm tròn lên theo đồng, tối thiểu 0. Các tỷ lệ trong công thức ở dạng thập phân
                  và giả định không đổi.
                </p>
              </details>
            </>
          );
        }}
      </Fields>
    </>
  );
}
function Risk({ capture }: { capture: Capture }) {
  return (
    <>
      <h2>
        <Item id={13} />
        Nếu cần tiền đúng lúc giá giảm?
      </h2>
      <p>
        Nhập giá trị có thể thu về sau phí, không dùng giá vốn. Thử kết hợp cú sốc cùng lúc với một
        khoản chi gấp.
      </p>
      <Fields
        capture={capture}
        fields={[
          ["Tiền mặt (₫)", 12000000, 0, 1e12],
          ["Vàng (₫)", 26000000, 0, 1e12],
          ["Cổ phiếu (₫)", 10000000, 0, 1e12],
          ["Vàng thay đổi (%)", -10, -100, 100],
          ["Cổ phiếu thay đổi (%)", -25, -100, 100],
          ["Chi gấp (₫)", 18000000, 0, 1e12],
        ]}
      >
        {([cash, g, s, a, b, e]) => {
          const v = stress(cash, g, s, a, b, e);
          return (
            <>
              <Results
                rows={[
                  ["Ban đầu", money(v.before)],
                  ["Sau biến động", money(v.after)],
                  ["Sau cả khoản chi", money(v.remaining)],
                ]}
              />
              <Guide pose="wait">
                <p>
                  {v.short
                    ? "Thiếu " + money(v.short) + " tiền mặt để chi ngay."
                    : "Tiền mặt đủ cho khoản chi."}{" "}
                  {v.remaining < 0 ? "Kể cả bán hết vẫn thiếu " + money(-v.remaining) + ". " : ""}
                  Biến động làm tổng tài sản thay đổi {money(v.delta)}.{" "}
                  {v.rebound !== null
                    ? "Trước khi chi, tổng tài sản cần tăng " +
                      fmt(v.rebound) +
                      "% từ mức mới để về mức cũ."
                    : v.after === 0 && v.before > 0
                      ? "Nếu mất toàn bộ vốn, tăng theo tỷ lệ phần trăm không thể phục hồi từ 0."
                      : ""}
                </p>
              </Guide>
              <details>
                <summary>Vì sao có tài sản vẫn có thể thiếu tiền?</summary>
                <p>
                  Giá trị mới = tiền mặt + vàng × (1 + biến động vàng) + cổ phiếu × (1 + biến động
                  cổ phiếu). Mức hồi cần thiết = (tổng cũ / tổng mới − 1) × 100%. Tiền mặt có thể
                  dùng ngay, còn tài sản khác cần người mua và thời gian thanh toán. Mô hình không
                  mô phỏng chậm thanh toán, trượt giá hay vay nợ.
                </p>
              </details>
            </>
          );
        }}
      </Fields>
    </>
  );
}
function Practice({ cases }: { cases: Case[] }) {
  const [start, select] = useState(0);
  return (
    <>
      {cases.length > 10 && (
        <label>
          Bộ câu hỏi
          <select value={start} onChange={(e) => select(Number(e.target.value))}>
            {Array.from({ length: Math.ceil(cases.length / 10) }, (_, i) => (
              <option key={i} value={10 * i}>
                Bộ {i + 1} · Câu {10 * i + 1}–{10 * i + 10}
              </option>
            ))}
            <option value="-1">Toàn bộ {cases.length} câu</option>
          </select>
        </label>
      )}
      <Round key={start} cases={start === -1 ? cases : cases.slice(start, start + 10)} />
    </>
  );
}
function Round({ cases }: { cases: Case[] }) {
  const [pack, setPack] = useState(cases);
  const [i, step] = useState(0);
  const [answer, choose] = useState<number>();
  const [missed, miss] = useState<Case[]>([]);
  function reset(next: Case[]) {
    setPack(next);
    step(0);
    choose(undefined);
    miss([]);
  }
  if (i === pack.length)
    return (
      <>
        <h2>
          <Item id={15} />
          Đúng {i - missed.length}/{i} câu trong lượt này
        </h2>
        <Guide pose="library">
          <p>
            {missed.length
              ? "Ôn lại các chủ đề còn vướng gồm " +
                [...new Set(missed.map((q) => q[0]))].join(", ") +
                "."
              : "Hãy thử thay các số trong bài bằng giả định của riêng bạn ở ba phần thực hành."}
          </p>
        </Guide>
        <div className="row wrap">
          {!!missed.length && (
            <button className="solid" onClick={() => reset(missed)}>
              Ôn {missed.length} câu sai
            </button>
          )}
          <button className="borderBtn" onClick={() => reset(cases)}>
            <RotateCcw /> Làm lại từ đầu
          </button>
        </div>
      </>
    );
  const [topic, prompt, options, correct, why] = pack[i];
  return (
    <>
      <h2>
        <Item id={7} />
        {topic} · Câu {i + 1}/{pack.length}
      </h2>
      <progress
        aria-label="Tiến độ làm bài"
        max={pack.length}
        value={i + Number(answer !== undefined)}
      />
      <Guide pose="library">
        <b>{prompt}</b>
      </Guide>
      <div className="labAnswers">
        {options.map((label, j) => (
          <button
            key={j}
            aria-disabled={answer !== undefined}
            data-result={
              answer === undefined ? "" : j === correct ? "right" : j === answer ? "wrong" : ""
            }
            onClick={() => {
              if (answer !== undefined) return;
              choose(j);
              if (j !== correct) miss([...missed, pack[i]]);
            }}
          >
            {String.fromCharCode(65 + j)} · {label}
          </button>
        ))}
      </div>
      {answer !== undefined && (
        <div role="status" className="stack">
          <p>
            <b>
              {answer === correct
                ? "Chính xác!"
                : "Đáp án đúng là " + String.fromCharCode(65 + correct) + "."}
            </b>{" "}
            {why}
          </p>
          <button
            className="solid"
            onClick={() => {
              step(i + 1);
              choose(undefined);
            }}
          >
            {i === pack.length - 1 ? "Xem kết quả" : "Câu tiếp theo"} <ArrowRight />
          </button>
        </div>
      )}
    </>
  );
}
export default function Workshop({ book, trial }: { book: Workbook; trial: boolean }) {
  const [tab, select] = useState(0);
  const [error, fail] = useState("");
  const [custom, fill] = useState(false);
  const values = useRef<Partial<Values>>({});
  async function download() {
    fail("");
    const { goal, gold, risk } = values.current;
    if (custom && (!goal || !risk || !gold)) {
      fail(
        "Kiểm tra ô chưa hợp lệ ở phần " +
          (!gold ? "Mua vàng" : !goal ? "Mục tiêu" : "Cú sốc") +
          " trước khi xuất sổ.",
      );
      return;
    }
    try {
      const r = await fetch("/api/plus?op=book", { cache: "no-store" });
      if (!r.ok || !r.headers.get("Content-Type")?.includes("spreadsheetml")) throw Error();
      const a = document.createElement("a");
      a.download = "So-Vang-Plus-V1.xlsx";
      const file =
        custom && goal && risk && gold
          ? new Blob(
              [
                new Uint8Array(
                  (await import("./personalize")).personalize(await r.arrayBuffer(), {
                    goal,
                    gold,
                    risk,
                  }),
                ),
              ],
              { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
            )
          : await r.blob();
      a.href = URL.createObjectURL(file);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      fail("Chưa tải được sổ. Kiểm tra mạng và phiên Plus rồi thử lại.");
    }
  }
  return (
    <>
      <div className="labTabs" aria-label="Chọn bài thực hành">
        {["Mua vàng", "Mục tiêu", "Cú sốc", book.cases.length + " câu đố"].map((t, i) => (
          <button key={t} aria-pressed={tab === i} onClick={() => select(i)}>
            <Item id={[1, 5, 13, 7][i]} />
            {t}
          </button>
        ))}
      </div>
      <section className="card stack lab">
        {[
          <Gold trial={trial} paths={book.paths} capture={(v) => (values.current.gold = v)} />,
          <Goal capture={(v) => (values.current.goal = v)} />,
          <Risk capture={(v) => (values.current.risk = v)} />,
          <Practice key={book.cases.length} cases={book.cases} />,
        ].map((x, i) => (
          <div className="stack" key={i} hidden={tab !== i}>
            {x}
          </div>
        ))}
        <div className="between wrap labTools">
          <small>Số liệu giả định · Chỉ tính trên máy này · Rời Plus sẽ đặt lại bài</small>
          {tab !== 3 && (
            <button className="borderBtn" onClick={() => window.print()}>
              <Printer /> In / lưu PDF
            </button>
          )}
        </div>
      </section>
      {trial ? (
        <section className="card stack labTools">
          <h2>
            <Item id={4} />
            Trong Plus V1
          </h2>
          <p>
            Thay 12 mức giá vàng bằng số liệu riêng, làm thêm 96 câu có lời giải và tải sổ Excel 6
            trang. Nếu có quà tặng, nhập mã ở đầu trang để mở trọn bộ.
          </p>
        </section>
      ) : (
        <section className="card between wrap labTools">
          <div>
            <h2>
              <Item id={4} />
              Sổ Excel dùng ngoại tuyến
            </h2>
            <p>6 trang có công thức và ví dụ. Theo dõi ngân sách, 24 lô vàng và 3 bài thực hành.</p>
            <label className="plusFill">
              <input type="checkbox" checked={custom} onChange={(e) => fill(e.target.checked)} />
              Điền số liệu từ 3 bài vào sổ trên máy này
            </label>
            {custom && <small>Tệp chứa số liệu bạn nhập, không được mã hóa. Hãy giữ riêng.</small>}
          </div>
          <button onClick={download} className="solid">
            <Download /> Tải sổ Excel
          </button>
          {error && <p role="alert">{error}</p>}
        </section>
      )}
    </>
  );
}
