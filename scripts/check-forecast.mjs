// Same live endpoint and rolling forecast as the UI. Cutoff is exclusive in Vietnam.
import { forecast } from "../src/forecast.ts";
import { dayVN, isDay } from "../src/finance.ts";
import { parseStockSeries } from "../src/data.ts";
import { watchlist } from "../src/market.ts";

const origin = process.argv[2] ?? "http://127.0.0.1:8443";
const cutoff = process.argv[3] ?? dayVN(Date.now());
if (!isDay(cutoff) || cutoff > dayVN(Date.now())) throw Error("Ngày kết thúc không hợp lệ");
const results = [];
for (const code of watchlist) {
  const response = await fetch(new URL("/api/market?kind=sessions&id=" + code, origin), {
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw Error("Không có dữ liệu " + code);
  const rows = parseStockSeries(await response.json(), code, cutoff);
  // Same adjusted close for both directions. Never count a ticker twice.
  const f = forecast(rows, cutoff, true, false);
  if (!f || f.mae === null || f.naive === null)
    throw Error("Không đủ lịch sử gần ngày đã chọn cho " + code);
  results.push({
    code,
    from: rows[0].date,
    to: f.end,
    rows: rows.length,
    checks: f.count,
    correct: f.correct,
    directional: f.directional,
    mae: f.mae,
    naive: f.naive,
    reason: f.reason,
  });
}
console.table(results);
const sum = (k) => results.reduce((n, row) => n + row[k], 0);
console.log(
  "Số lần dự báo đúng chiều trên số lần dự báo có thay đổi",
  sum("correct") + "/" + sum("directional"),
);
console.log(
  "Số mã có MAE thấp hơn giữ nguyên giá cuối",
  results.filter((row) => row.mae < row.naive).length + "/" + results.length,
);
console.log("Các kỳ có thể chồng nhau. Tỷ lệ đúng chiều của Drift chưa lọc không đo lãi/lỗ.");
