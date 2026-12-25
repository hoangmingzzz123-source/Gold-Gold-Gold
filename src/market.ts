export type GoldQuote = { id: string; name: string; group: string; buy: number; sell: number }
export type GoldFeed = { rows: GoldQuote[]; asOf: number; fetchedAt: number }
export type StockQuote = { code: string; floor: string; price: number; change: number | null; date: string; time: string; fetchedAt: number }

const products: Record<string, [string, string]> = {
  SJL1L10: ['Vàng miếng SJC', 'Vàng miếng'],
  SJ9999: ['Nhẫn SJC 9999', 'Vàng nhẫn'],
  DOHNL: ['DOJI Hà Nội', 'Vàng miếng'],
  DOHCML: ['DOJI TP.HCM', 'Vàng miếng'],
  DOJINHTV: ['Trang sức DOJI', 'Vàng trang sức'],
  PQHN24NTT: ['PNJ 24K', 'Vàng 24K / 9999'],
  PQHNVM: ['Vàng miếng PNJ Hà Nội', 'Vàng miếng'],
  BTSJC: ['SJC Bảo Tín', 'Vàng miếng'],
  BT9999NTT: ['Bảo Tín 9999', 'Vàng 24K / 9999'],
  VIETTINMSJC: ['SJC Việt Tín', 'Vàng miếng'],
  VNGSJC: ['SJC VN Gold', 'Vàng miếng'],
}
export const goldDefaults = Object.entries(products).map(([id, [name]]) => ({ id, name }))
export const watchlist = ['FPT', 'VCB', 'HPG', 'VNM', 'SSI', 'MWG', 'SHS', 'ACV']
const isPrice = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0

async function getJson(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(7000) })
  if (!response.ok) throw new Error('Market data unavailable')
  return response.json()
}

export async function getGold(): Promise<GoldFeed> {
  const parse = async (url: string) => {
    const data = await getJson(url)
    const asOf = Number(data.timestamp) * 1000
    if (data.success !== true || !data.prices || !isPrice(asOf) || asOf > 8.64e15) throw new Error('Invalid gold feed')
    const rows = Object.entries(data.prices as Record<string, { name?: string; currency?: string; buy?: number; sell?: number }>).flatMap(([id, row]) => {
      if (row?.currency !== 'VND' || !isPrice(row.buy) || !isPrice(row.sell)) return []
      const [name, group] = products[id] ?? [row.name || id, 'Khác']
      return [{ id, name, group, buy: row.buy, sell: row.sell }]
    })
    if (!rows.length) throw new Error('Empty gold feed')
    rows.sort((a, b) => Number(b.id === 'SJL1L10') - Number(a.id === 'SJL1L10'))
    return { rows, asOf, fetchedAt: Date.now() }
  }
  try { return await parse('https://vang.today/api/prices') }
  catch { return parse('https://giavang.now/api/prices') }
}

export async function getStocks(codes: string[]): Promise<StockQuote[]> {
  const symbols = [...new Set(codes)].filter(code => /^[A-Z0-9]{1,10}$/.test(code))
  if (!symbols.length) return []
  const query = new URLSearchParams({ q: `code:${symbols.join(',')}`, sort: 'date:desc', size: String(symbols.length === 1 ? 1 : symbols.length * 4) })
  const data = await getJson(`https://api-finfo.vndirect.com.vn/v4/stock_prices?${query}`)
  if (!Array.isArray(data.data)) throw new Error('Invalid stock feed')
  const found = new Map<string, StockQuote>()
  for (const row of data.data) {
    if (!row || !symbols.includes(row.code) || found.has(row.code) || row.type !== 'STOCK' || !isPrice(row.close) || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) continue
    found.set(row.code, {
      code: row.code, floor: row.floor === 'UPCOM' ? 'UPCoM' : String(row.floor ?? '—'), price: Math.round(row.close * 1000),
      change: typeof row.pctChange === 'number' && Number.isFinite(row.pctChange) ? row.pctChange : null,
      date: row.date.split('-').reverse().join('/'), time: /^\d{2}:\d{2}:\d{2}$/.test(row.time) ? row.time.slice(0, 5) : '',
      fetchedAt: Date.now(),
    })
  }
  return symbols.flatMap(code => found.get(code) ?? [])
}
