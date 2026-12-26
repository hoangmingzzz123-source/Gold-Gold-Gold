// Start the local preview before running. Same source and simulation as the interface.
import { audit } from "../src/validation.ts";
import { dayVN } from "../src/finance.ts";
import { parseStockSeries } from "../src/data.ts";
import { watchlist } from "../src/market.ts";
const today = dayVN(Date.now());
const origin = process.argv[2] ?? "http://127.0.0.1:8443";
const output = [];
for (const code of watchlist) {
  const response = await fetch(new URL("/api/market?kind=sessions&id=" + code, origin), {
    signal: AbortSignal.timeout(16000),
  });
  if (!response.ok) throw Error("Không có dữ liệu " + code);
  const rows = parseStockSeries(await response.json(), code, today);
  for (const sell of [false, true]) {
    const stats = audit(rows, "stock", sell);
    if (!stats) throw Error("Không đủ dữ liệu " + code);
    const { hits, count, baseline, total } = stats;
    output.push({
      code,
      sell,
      observations: rows.length,
      from: rows[0].date,
      to: rows.at(-1).date,
      hits,
      count,
      baseline,
      total,
    });
  }
}
console.table(output);
for (const side of [false, true]) {
  const data = output.filter((row) => row.sell === side);
  const sum = (k) => data.reduce((v, row) => v + row[k], 0);
  console.log(
    side ? "Bán" : "Mua",
    sum("hits") + "/" + sum("count"),
    "Đối chứng",
    sum("baseline") + "/" + sum("total"),
  );
}
