import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
export type Values = { gold: number[]; goal: number[]; risk: number[] };
// Update numeric cells only. The server never receives the inputs or the modified workbook.
export function personalize(data: ArrayBuffer, values: Values) {
  const files = unzipSync(new Uint8Array(data));
  const update = (sheet: number, cells: Record<string, number>) => {
    const path = "xl/worksheets/sheet" + sheet + ".xml";
    let xml = strFromU8(files[path]);
    for (const [id, value] of Object.entries(cells)) {
      if (!Number.isFinite(value)) throw Error("invalid value");
      const re = new RegExp('(<c r="' + id + '"[^>]* t="n"><v>)[^<]*(</v>)');
      if (!re.test(xml)) throw Error("missing input");
      xml = xml.replace(re, (_, start, end) => start + String(value) + end);
    }
    files[path] = strToU8(xml);
  };
  const [target, seed, payment, months, rate, inf] = values.goal;
  update(4, { B4: target, B5: seed, B6: payment, B7: months, B8: rate / 100, B9: inf / 100 });
  const [cash, g, s, cg, cs, expense] = values.risk;
  update(5, { B4: cash, B5: g, B6: s, C5: cg / 100, C6: cs / 100, B9: expense });
  const [capital, spread, lot, ...prices] = values.gold;
  if (prices.length !== 12) throw Error("missing path");
  update(6, {
    B3: capital,
    D3: spread,
    F3: lot,
    ...Object.fromEntries(prices.map((p, i) => ["B" + (i + 6), p])),
  });
  return zipSync(files);
}
