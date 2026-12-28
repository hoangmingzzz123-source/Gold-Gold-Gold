export type GoldQuote = {
  boardTime: boolean;
  asOf: number;
  id: string;
  name: string;
  group: string;
  buy: number;
  sell: number;
};
export type GoldFeed = { source: string; rows: GoldQuote[]; asOf: number; fetchedAt: number };
export type StockQuote = {
  asOf: number;
  code: string;
  floor: string;
  price: number;
  adjusted: number | null;
  change: number | null;
  date: string;
  time: string;
  fetchedAt: number;
};

const products: Record<string, [string, string]> = {
  SJL1L10: ["Vàng miếng SJC", "Vàng miếng"],
  SJ9999: ["Nhẫn SJC 9999", "Vàng nhẫn"],
  DOHNL: ["DOJI Hà Nội", "Vàng miếng"],
  DOHCML: ["DOJI TP.HCM", "Vàng miếng"],
  DOJINHTV: ["Trang sức DOJI", "Vàng trang sức"],
  PQHN24NTT: ["PNJ 24K", "Vàng 24K / 9999"],
  PQHNVM: ["Vàng miếng PNJ Hà Nội", "Vàng miếng"],
  BTSJC: ["SJC Bảo Tín", "Vàng miếng"],
  BT9999NTT: ["Bảo Tín 9999", "Vàng 24K / 9999"],
  VIETTINMSJC: ["SJC Việt Tín", "Vàng miếng"],
  VNGSJC: ["SJC VN Gold", "Vàng miếng"],
};
export const goldDefaults = Object.entries(products).map(([id, [name]]) => ({ id, name }));
export const watchlist = ["FPT", "VCB", "HPG", "VNM", "SSI", "MWG", "SHS", "ACV"];
const isPrice = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

export async function getJson(url: string, timeout = 7000) {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(timeout) });
  if (!response.ok) throw new Error("Market data unavailable");
  return response.json();
}

export function fresh(at: number, minutes: number, now = Date.now()) {
  return (
    Number.isInteger(minutes) &&
    minutes >= 1 &&
    minutes <= 1440 &&
    at > 0 &&
    at <= now &&
    now - at < minutes * 60000
  );
}

export function timestamp(value: unknown, now = Date.now()) {
  if (typeof value === "string" && /^\d{10}(\d{3})?$/.test(value)) value = Number(value);
  if (!isPrice(value) || !Number.isSafeInteger(value)) throw Error("Invalid timestamp");
  const ms = value < 1e11 ? value * 1000 : value;
  if (ms < Date.UTC(2000, 0) || ms > now) throw Error("Invalid source time");
  return ms;
}

export function pair(buy: number, sell: number) {
  if (![buy, sell].every((n) => Number.isSafeInteger(n) && n > 0) || sell < buy) return null;
  return {
    gap: sell - buy,
    loss: ((sell - buy) / sell) * 100,
    breakEven: ((sell - buy) / buy) * 100,
  };
}

export const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

export function parseGold(data: unknown, source: string, fetchedAt = Date.now()): GoldFeed {
  if (!record(data) || data.success !== true) throw Error("Invalid response");
  const legacy = record(data.prices);
  const entries: [unknown, unknown][] = record(data.prices)
    ? Object.entries(data.prices)
    : Array.isArray(data.data)
      ? data.data.map((row) => [record(row) ? row.type_code : null, row])
      : [];
  const quotes = new Map<string, GoldQuote>();
  const conflicts = new Set<string>();
  for (const [id, row] of entries) {
    if (typeof id !== "string" || !Object.hasOwn(products, id) || !record(row)) continue;
    if ((legacy || row.currency !== undefined) && row.currency !== "VND") continue;
    if (
      !isPrice(row.buy) ||
      !isPrice(row.sell) ||
      !pair(row.buy, row.sell) ||
      row.buy < 10000000 ||
      row.sell >= 10000000000 ||
      row.buy % 10 !== 0 ||
      row.sell % 10 !== 0
    )
      continue;
    let asOf;
    try {
      asOf = timestamp(
        row.update_time ?? row.timestamp ?? (legacy ? data.timestamp : undefined),
        fetchedAt,
      );
    } catch {
      continue;
    }
    const old = quotes.get(id);
    if (old && old.asOf >= asOf) {
      if (old.asOf === asOf && (old.buy !== row.buy || old.sell !== row.sell)) conflicts.add(id);
      continue;
    }
    conflicts.delete(id);
    const [name, group] = products[id];
    quotes.set(id, {
      boardTime: row.update_time == null && row.timestamp == null,
      id,
      name,
      group,
      asOf,
      buy: row.buy,
      sell: row.sell,
    });
  }
  const rows = Object.keys(products).flatMap((id) =>
    conflicts.has(id) ? [] : (quotes.get(id) ?? []),
  );
  if (!rows.length) throw Error("Empty gold feed");
  return { rows, source, fetchedAt, asOf: Math.max(...rows.map((row) => row.asOf)) };
}

export async function getGold(minutes = 30, id?: string): Promise<GoldFeed> {
  let best: GoldFeed | undefined;
  let latest = -1;
  for (const source of ["www.vang.today", "giavang.now"]) {
    try {
      const feed = parseGold(
        await getJson(
          source === "www.vang.today" ? "/api/market?kind=gold" : "/api/market?kind=backup",
        ),
        source,
      );
      const at = id ? (feed.rows.find((row) => row.id === id)?.asOf ?? 0) : feed.asOf;
      if (at > latest) {
        best = feed;
        latest = at;
      }
      if (fresh(at, minutes)) return feed;
    } catch {
      continue;
    }
  }
  if (best) return best;
  throw Error("No usable gold data");
}

export async function getStocks(codes: string[]): Promise<StockQuote[]> {
  const symbols = [...new Set(codes)].filter((code) => /^[A-Z0-9]{1,10}$/.test(code));
  if (!symbols.length) return [];
  const data = await getJson("/api/market?kind=quotes&id=" + symbols.join(","));
  return parseStocks(data, symbols);
}
type StockInput = {
  code: string;
  floor: string;
  type: string;
  date: string;
  close: number;
  adClose?: number;
  time: string;
  pctChange: number;
};
export function parseStocks(data: { data: StockInput[] }, symbols: string[]) {
  if (!Array.isArray(data?.data)) throw new Error("Invalid stock feed");
  const found = new Map<string, StockQuote>();
  for (const row of data.data) {
    if (
      !row ||
      !symbols.includes(row.code) ||
      row.type !== "STOCK" ||
      !isPrice(row.close) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(row.date)
    )
      continue;
    const day = Date.parse(row.date + "T00:00:00Z");
    if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== row.date) continue;
    if (row.time && !/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(row.time)) continue;
    const asOf = Date.parse(row.date + "T" + (row.time || "00:00:00") + "+07:00");
    if (!Number.isFinite(asOf) || asOf > Date.now() || (found.get(row.code)?.asOf ?? 0) >= asOf)
      continue;
    if (!Number.isSafeInteger(Math.round(row.close * 1000)) || row.close * 1000 < 1) continue;
    found.set(row.code, {
      asOf,
      code: row.code,
      floor: row.floor === "UPCOM" ? "UPCoM" : String(row.floor ?? "—"),
      price: Math.round(row.close * 1000),
      adjusted:
        isPrice(row.adClose) &&
        row.adClose * 1000 >= 1 &&
        Number.isSafeInteger(Math.round(row.adClose * 1000))
          ? Math.round(row.adClose * 1000)
          : null,
      change:
        typeof row.pctChange === "number" && Number.isFinite(row.pctChange) ? row.pctChange : null,
      date: row.date.split("-").reverse().join("/"),
      time: /^\d{2}:\d{2}:\d{2}$/.test(row.time) ? row.time.slice(0, 5) : "",
      fetchedAt: Date.now(),
    });
  }
  return symbols.flatMap((code) => found.get(code) ?? []);
}

export const factors = { chi: 1, luong: 10, oz: 31.1034768 / 3.75 };
export function total(price: number, qty: number, unit: keyof typeof factors) {
  const value = Math.round(price * qty * factors[unit]);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}
