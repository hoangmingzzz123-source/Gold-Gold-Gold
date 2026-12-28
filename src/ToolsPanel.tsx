import { useState } from "react";
import { fmt, money } from "./finance";
import { mortgage, versus } from "./pocket";
import { plan } from "./labs";
import { Item } from "./Guide";
const menus = ["Góp và lãi kép", "Tiết kiệm hay vàng", "Vay và trả sớm"];
const fields: [string, number, number, number][] = [
  ["Vốn ban đầu (₫)", 40000000, 0, 1e12],
  ["Thời hạn (tháng)", 12, 1, 360],
  ["Lãi hiệu dụng (%/năm)", 5, 0, 30],
  ["Góp cuối tháng (₫)", 2000000, 0, 1e12],
  ["Chi phí mục tiêu hôm nay (₫)", 80000000, 1, 1e12],
  ["Lạm phát (%/năm)", 4, 0, 30],
  ["Giá mua một chỉ (₫)", 13200000, 1, 1e9],
  ["Giá thu lại cuối kỳ (₫/chỉ)", 14000000, 1, 1e9],
  ["Tổng phí vàng hai chiều (₫)", 0, 0, 1e12],
  ["Gốc vay (₫)", 200000000, 1, 1e12],
  ["Lãi danh nghĩa (%/năm)", 9, 0, 100],
  ["Trả thêm sau kỳ số", 6, 1, 360],
  ["Tiền trả thêm một lần (₫)", 20000000, 0, 1e12],
  ["Phí trả sớm (%)", 2, 0, 100],
];
const selection = [
  [4, 1, 0, 3, 2, 5],
  [0, 1, 2, 6, 7, 8],
  [9, 1, 10, 11, 12, 13],
];
const seed = () => fields.map((f) => String(f[1]));
function calculate(mode: number, inputs: string[], lot: number): [string, string][] {
  const vals = inputs.map(Number);
  for (const i of selection[mode]) {
    const [, , min, max] = fields[i];
    if (
      inputs[i] === "" ||
      !Number.isFinite(vals[i]) ||
      vals[i] < min ||
      vals[i] > max ||
      (![2, 5, 10, 13].includes(i) && !Number.isInteger(vals[i]))
    )
      throw Error();
  }
  const [cap, n, r, monthly, target, inflation, ask, bid, fees, loan, interest, k, more, penalty] =
    vals;
  const v = (num: number) =>
    Number.isSafeInteger(Math.round(num)) ? money(Math.round(num)) : "Vượt giới hạn";
  if (mode === 0) {
    const a = plan(target, cap, monthly, n, r, inflation);
    return [
      ["Cần góp mỗi tháng", v(a.need)],
      ["Mục tiêu sau lạm phát", v(a.cost)],
      ["Số dư dự kiến", v(a.value)],
      ["Lãi tích lũy", v(a.value - cap - monthly * n)],
      [a.gap < 0 ? "Còn thiếu" : "Dư so với đích", v(Math.abs(a.gap))],
    ];
  }
  if (mode === 1) {
    const a = versus(cap, ask, bid, n, r, fees, lot);
    return [
      ["Gửi tiết kiệm", v(a.deposit)],
      ["Giá trị vàng và tiền dư", v(a.gold)],
      ["Lượng mua được", fmt(a.qty) + " chỉ"],
      ["Tiền dư sau khi để riêng phí", v(a.left)],
      ["Giá thu lại để bằng gửi tiết kiệm", a.equal ? v(a.equal) + "/chỉ" : "Chưa đủ mua"],
    ];
  }
  const a = mortgage(loan, interest, n, k, more, penalty);
  return [
    ["Trả đều mỗi tháng", v(a.payment)],
    ["Số tháng thực trả", String(a.term)],
    ["Tiền lãi sau trả sớm", v(a.interest)],
    ["Trả thêm thực tế", v(a.paidEarly)],
    ["Phí trả sớm", v(a.fee)],
    ["Tiết kiệm ròng so với trả đều", v(a.saved)],
  ];
}
export default function ToolsPanel() {
  const [mode, select] = useState(0),
    [inputs, change] = useState(seed),
    [lot, size] = useState(0.5);
  let result;
  try {
    result = calculate(mode, inputs, lot);
  } catch {}
  return (
    <div className="stack">
      <h2>
        <Item id={5} />
        Máy tính tài chính
      </h2>
      <label>
        Chọn phép tính
        <select value={mode} onChange={(e) => select(+e.target.value)}>
          {menus.map((t, i) => (
            <option key={t} value={i}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <div className="bkPair">
        {selection[mode].map((i) => (
          <label key={i}>
            {fields[i][0]}
            <input
              type="number"
              min={fields[i][2]}
              max={fields[i][3]}
              step="any"
              inputMode="decimal"
              value={inputs[i]}
              onChange={(e) => change(inputs.map((s, j) => (i === j ? e.target.value : s)))}
            />
          </label>
        ))}
        {mode === 1 && (
          <label>
            Lô tối thiểu
            <select value={lot} onChange={(e) => size(+e.target.value)}>
              <option value=".5">Nửa chỉ</option>
              <option value="1">Một chỉ</option>
            </select>
          </label>
        )}
      </div>
      {result ? (
        <div className="bkItem" aria-live="polite">
          {result.map(([key, val]) => (
            <div key={key} className="between wrap">
              <span>{key}</span>
              <strong>{val}</strong>
            </div>
          ))}
        </div>
      ) : (
        <p role="alert">
          Kiểm tra đơn vị và các ô trống. Nhập 1–360 tháng, kỳ trả thêm trong thời hạn vay, tỷ lệ
          không âm, phí vàng nhỏ hơn vốn. Số tiền nhập theo đồng nguyên.
        </p>
      )}
      <small>
        {
          [
            "Góp cuối mỗi tháng. Lãi tháng = (1 + lãi năm) mũ 1/12 trừ 1. Chi phí tăng theo lạm phát kép.",
            "Cùng vốn ban đầu, lãi kép theo năm. Vàng mua một lần theo lô, tiền dư không lãi. Điền giá thu lại giả định sau chênh lệch, chưa trừ phí. Không trừ chênh lệch lần hai.",
            "Trả cuối tháng trên dư nợ giảm dần, lãi cố định bằng lãi danh nghĩa năm chia 12. Tiền trả thêm giảm thời hạn, giữ mức trả đều và chỉ tính phí trên phần trả thêm thực tế.",
          ][mode]
        }{" "}
        Ví dụ giả định, chưa gồm thuế và chi phí khác. Số liệu chỉ ở thẻ hiện tại.
      </small>
      <div className="between wrap">
        <button
          className="link"
          onClick={() => {
            change(seed());
            size(0.5);
          }}
        >
          Đặt lại mẫu
        </button>
        <a
          href={
            "https://support.microsoft.com/vi-vn/excel/functions/" +
            (mode === 2 ? "pmt" : "fv") +
            "-function"
          }
          target="_blank"
          rel="noreferrer"
        >
          Công thức {mode === 2 ? "PMT" : "FV"} · Microsoft
        </a>
      </div>
    </div>
  );
}
