import { validate, id, emptyBook, type Book, type Deposit, type Lot } from "./ledger.ts";
export const columns = [
  "asset",
  "name",
  "shop",
  "date",
  "qty",
  "ask",
  "fee",
  "amount",
  "side",
] as const;
export type Field = (typeof columns)[number];
export const labels: Record<Field, string> = {
  asset: "Loại",
  name: "Tên hoặc mã",
  shop: "Nơi mua / đơn vị",
  date: "Ngày",
  qty: "Số lượng",
  ask: "Đơn giá mua (₫)",
  fee: "Phí cả lô (₫)",
  amount: "Số dư tiết kiệm (₫)",
  side: "Chiều giao dịch",
};
const aliases: Record<Field, string[]> = {
  asset: ["asset", "loai", "loai tai san", "type"],
  name: [
    "name",
    "ten",
    "ma",
    "ma ck",
    "symbol",
    "ticker",
    "ten tai san",
    "ma chung khoan",
    "san pham",
  ],
  shop: ["shop", "noi mua", "don vi", "ngan hang", "broker", "bank", "cong ty chung khoan"],
  date: ["date", "ngay", "ngay mua", "ngay gd", "ngay giao dich", "trade date", "ngay chot"],
  qty: ["qty", "quantity", "sl", "so luong", "so chi", "khoi luong", "kl", "kl khop"],
  ask: ["ask", "gia mua", "don gia", "gia von", "gia khop", "price", "gia mua vnd"],
  fee: ["fee", "phi", "phi giao dich", "fees", "phi mua"],
  amount: ["amount", "so du", "tien gui", "so du tiet kiem", "balance"],
  side: [
    "side",
    "mua ban",
    "chieu",
    "loai lenh",
    "loai giao dich",
    "loai gd",
    "chieu giao dich",
    "transaction side",
    "gd",
  ],
};
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export type Mapping = Record<Field, number>;
export function readTable(source: string) {
  if (!source || source.length > 2e6 || /[\0\uFFFD]/.test(source))
    throw Error("Dùng CSV hoặc TSV mã UTF-8, tối đa 2 MB.");
  const str = source
    .replace(/^\uFEFF/, "")
    .replaceAll("\r\n", "\n")
    .replaceAll("\r", "\n")
    .replace(/\n+$/, "");
  const header = str.split("\n")[0].replace(/"[^"]*"/g, "");
  const sep = ["\t", ";", ","].sort((a, b) => header.split(b).length - header.split(a).length)[0];
  let quoted = false,
    closed = false,
    part = "",
    row: string[] = [];
  const data: string[][] = [];
  for (let i = 0; i <= str.length; i++) {
    const c = str[i] ?? "\n";
    if (quoted) {
      if (c === '"') {
        if (str[i + 1] === '"') {
          part += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else part += c;
    } else if (c === sep || c === "\n") {
      row.push(part.trim());
      part = "";
      closed = false;
      if (row.length > 80) throw Error("Tối đa 80 cột.");
      if (c === "\n") {
        if (row.some(Boolean)) data.push(row);
        row = [];
      }
    } else if (c === '"' && !part && !closed) quoted = true;
    else if (closed || c === '"') throw Error("Kiểm tra dấu ngoặc kép trong CSV.");
    else part += c;
    if (data.length > 501 || part.length > 8192)
      throw Error("Tệp quá dài. Tối đa 500 dòng dữ liệu.");
  }
  if (
    quoted ||
    data.length < 2 ||
    data[0].length < 2 ||
    data.some((r) => r.length !== data[0].length)
  )
    throw Error("Cần tiêu đề và ít nhất một dòng, số cột phải khớp.");
  const names = data.shift()!;
  const map = Object.fromEntries(
    columns.map((k) => [k, names.findIndex((n) => aliases[k].includes(norm(n)))]),
  ) as Mapping;
  return { names, data, map };
}
function parseDay(s: string) {
  const m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : s;
}
function dong(s: string) {
  const v = s.replace(/\s*(₫|đ|VND)$/i, "").trim();
  if (!/^(?:\d+|[1-9]\d{0,2}([., ])\d{3}(?:\1\d{3})*)$/.test(v))
    throw Error("Cần số tiền nguyên theo đồng.");
  return Number(v.replaceAll(/[., ]/g, ""));
}
const same = (l: Lot) => JSON.stringify([l.asset, l.name, l.shop, l.date, l.ask, l.qty, l.fee]);
const sameDeposit = (d: Deposit) => JSON.stringify([d.name, d.shop]);
export const sampleCSV =
  "asset,name,shop,date,qty,ask,fee,amount\ngold,Nhẫn 999.9,Tiệm A,2025-01-03,0.5,11000000,0,\nstock,FPT,Công ty B,2025-01-06,100,100000,15000,\nsaving,Quỹ du lịch,Ngân hàng C,2025-01-06,,,,5000000\n";
export function prepare(
  data: string[][],
  mapping: Mapping,
  kind: string,
  current: Book,
  today: string,
) {
  const used = Object.values(mapping).filter((i) => i !== -1);
  if (new Set(used).size !== used.length) throw Error("Mỗi cột chỉ dùng một lần.");
  const existing = new Map<string, number>();
  for (const l of current.lots) existing.set(same(l), (existing.get(same(l)) ?? 0) + 1);
  const deposits = [...(current.deposits ?? [])];
  const lots: Lot[] = [];
  let skipped = 0,
    changed = 0;
  const errors: string[] = [];
  const seen = new Set<string>();
  const preview: string[] = [];
  data.forEach((row, i) => {
    const get = (k: Field) => row[mapping[k]] ?? "";
    try {
      const name = get("name"),
        shop = get("shop") || "Nhập từ tệp",
        date = parseDay(get("date"));
      const raw = norm(kind || get("asset"));
      const asset = ["gold", "vang", "nhan"].includes(raw)
        ? "gold"
        : ["stock", "cp", "co phieu", "chung khoan"].includes(raw)
          ? "stock"
          : ["saving", "savings", "tiet kiem", "tien gui"].includes(raw)
            ? "saving"
            : null;
      if (!asset || !name || !date) throw Error("Thiếu loại, tên hoặc ngày.");
      if (get("side") && !["buy", "mua", "b", "m"].includes(norm(get("side"))))
        throw Error("Chỉ nhận lô đang giữ, không nhập lệnh bán hoặc lịch sử khớp lệnh.");
      if (asset === "saving") {
        const d = { id: id(), name, shop, date, amount: dong(get("amount")) };
        validate({ ...emptyBook(), deposits: [d] }, today);
        const key = sameDeposit(d);
        if (seen.has(key)) throw Error("Nhiều số dư cùng tên và đơn vị. Chỉ giữ bản mới nhất.");
        seen.add(key);
        const pos = deposits.findIndex((x) => sameDeposit(x) === key);
        if (pos !== -1) {
          const old = deposits[pos];
          if (old.date > date || (old.date === date && old.amount === d.amount)) {
            skipped++;
            return;
          }
          if (old.date === date)
            throw Error("Số dư cùng ngày khác nhau. Xác minh rồi xóa bản cũ nếu cần.");
          deposits[pos] = { ...d, id: old.id };
          changed++;
        } else deposits.push(d);
        preview.push(
          name + " · " + shop + " · " + date + " · " + d.amount.toLocaleString("vi-VN") + " ₫",
        );
      } else {
        const units = get("qty");
        if (!/^\d+(?:[.,][05])?$/.test(units))
          throw Error("Dùng số lượng không phân cách hàng nghìn.");
        const l: Lot = {
          id: id(),
          asset,
          name,
          shop,
          date,
          qty: Number(units.replace(",", ".")),
          ask: dong(get("ask")),
          fee: get("fee") ? dong(get("fee")) : 0,
          note: "",
          goal: "",
          hold: false,
          marks: [],
        };
        validate({ ...emptyBook(), lots: [l] }, today);
        const key = same(l),
          count = existing.get(key) ?? 0;
        if (count > 0) {
          existing.set(key, count - 1);
          skipped++;
          return;
        }
        lots.push(l);
        preview.push(
          name +
            " · " +
            shop +
            " · " +
            date +
            " · " +
            l.qty.toLocaleString("vi-VN") +
            (asset === "gold" ? " chỉ" : " CP") +
            " × " +
            l.ask.toLocaleString("vi-VN") +
            " ₫ + " +
            l.fee.toLocaleString("vi-VN") +
            " ₫",
        );
      }
    } catch (e) {
      errors.push(
        "Dòng " + (i + 2) + " · " + (e instanceof Error ? e.message : "Kiểm tra dữ liệu."),
      );
    }
  });
  const book = validate({ ...current, deposits, lots: [...current.lots, ...lots] }, today);
  return {
    book,
    base: current,
    errors,
    preview,
    changed,
    skipped,
    count: lots.length,
    savings: deposits.length - (current.deposits?.length ?? 0),
  };
}
