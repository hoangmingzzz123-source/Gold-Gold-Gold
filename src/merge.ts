import { validate, type Book, type Deposit, type Mark } from "./ledger.ts";
type Section = "targets" | "lots" | "reviews" | "deposits";
type Row = Book["targets" | "lots" | "reviews"][number] | Deposit;
export type Choice = {
  section: Section;
  id: string;
  label: string;
  local?: string;
  remote: string;
  suspect: boolean;
  priceChanges: string[];
};
const sections: Section[] = ["targets", "lots", "reviews", "deposits"];
const names = { targets: "Mục tiêu", lots: "Lô", reviews: "Nhật ký", deposits: "Tiết kiệm" };
function mark(m?: Mark) {
  return m ? m.date + " · " + m.buyer + " · giá " + m.bid + " · phí " + m.fee : "Không có";
}
function changedMarks(previous: Row | undefined, row: Row) {
  if (!previous || !("marks" in previous) || !("marks" in row)) return [];
  const oldMarks = new Map(previous.marks.map((m) => [m.date, m]));
  const newMarks = new Map(row.marks.map((m) => [m.date, m]));
  return [...new Set([...oldMarks.keys(), ...newMarks.keys()])].sort().flatMap((date) => {
    const before = mark(oldMarks.get(date)),
      after = mark(newMarks.get(date));
    return before === after ? [] : [before + " → " + after];
  });
}
function description(r: Row, book: Book) {
  if ("marks" in r)
    return [
      r.name,
      r.shop,
      r.date,
      r.qty + (r.asset === "gold" ? " chỉ" : " CP"),
      "giá " + r.ask,
      "phí " + r.fee,
      r.sale ? "đã bán " + mark(r.sale) : r.hold ? "giữ lại" : "đang giữ",
      r.goal
        ? "mục tiêu " + book.targets.find((t) => t.id === r.goal)?.name + " (" + r.goal + ")"
        : "",
      r.watch ? "ngưỡng " + r.watch : "",
      r.marks.length + " mốc giá",
      r.note,
    ]
      .filter(Boolean)
      .join(" · ");
  if ("amount" in r)
    return [r.name, r.date, "shop" in r ? r.shop : "", r.amount.toLocaleString("vi-VN") + " ₫"]
      .filter(Boolean)
      .join(" · ");
  return [
    r.name,
    r.date,
    r.days + " ngày",
    "giá " + r.ask,
    "phí " + r.fee,
    r.note,
    r.exit ? "đã xem lại " + mark(r.exit) : "đang theo dõi",
  ].join(" · ");
}
export function compareBooks(local: Book, other: Book, today: string) {
  validate(local, today);
  validate(other, today);
  const choices: Choice[] = [];
  let equal = 0;
  for (const section of sections) {
    const original: Row[] = local[section] ?? [];
    for (const row of other[section] ?? []) {
      const previous = original.find((x) => x.id === row.id);
      if (previous && JSON.stringify(previous) === JSON.stringify(row)) {
        equal++;
        continue;
      }
      const similar = !previous && original.some((x) => x.name === row.name && x.date === row.date);
      choices.push({
        section,
        id: row.id,
        label: names[section] + " · " + row.name,
        local: previous ? description(previous, local) : undefined,
        remote: description(row, other),
        priceChanges: changedMarks(previous, row),
        suspect: similar,
      });
    }
  }
  return { choices, equal };
}
export const choiceKey = (c: Pick<Choice, "section" | "id">) => c.section + "/" + c.id;
export function mergeBooks(local: Book, other: Book, selected: Set<string>, today: string) {
  validate(local, today);
  validate(other, today);
  const next = { ...local };
  for (const section of sections) {
    const records = new Map<string, Row>();
    for (const x of local[section] ?? []) records.set(x.id, x);
    for (const x of other[section] ?? []) {
      if (!selected.has(choiceKey({ section, id: x.id }))) continue;
      if (
        section === "deposits" &&
        "amount" in x &&
        "shop" in x &&
        Array.from(records.values()).some(
          (d) =>
            "amount" in d && "shop" in d && x.name === d.name && x.shop === d.shop && x.id !== d.id,
        )
      )
        throw Error("Trùng tên khoản gửi và ngân hàng. Hãy đổi tên riêng trước khi gộp.");
      records.set(x.id, x);
    }
    if (section !== "deposits" || records.size || local.deposits)
      Object.assign(next, { [section]: Array.from(records.values()) });
  }
  return validate(next, today);
}
