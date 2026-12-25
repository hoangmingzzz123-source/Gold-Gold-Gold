import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { getGold, getStocks, goldDefaults, watchlist, type GoldFeed, type StockQuote } from './market'

const icons = {
  sparkle: 'M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2z',
  gear: 'M10 3h4l.6 2.2 2 .9 2-.9 2 3.5-1.6 1.6v2.4l1.6 1.6-2 3.5-2-.8-2 .9-.6 2.1h-4l-.6-2.1-2-.9-2 .8-2-3.5 1.6-1.6v-2.4L3.4 8.7l2-3.5 2 .9 2-.9L10 3z M15 11.5a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  gold: 'M5 7h14l3 10H2L5 7z M8 11h8 M7 14h10',
  chart: 'M3 3v18h18 M7 15l5-5 4 3 5-7 M17 6h4v4',
  dollar: 'M12 2v20m5-15H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H7',
  refresh: 'M20 7v5h-5 M20 12a8 8 0 1 0-2 5',
  edit: 'M14 5l5 5 M4 20l4-1 12-12-4-4L4 15v5z',
  down: 'M6 9l6 6 6-6',
  right: 'M4 12h15m-6-6 6 6-6 6',
  bolt: 'M13 2 4 14h7l-1 8 10-12h-7l1-8Z',
  bulb: 'M9 18h6m-5 3h4m-5-6c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7',
  shield: 'M12 22S4 18 4 10V5l8-3 8 3v5c0 8-8 12-8 12z M8.5 11.5l2.5 2.5 4.5-5',
  close: 'M6 6l12 12M18 6 6 18',
  scale: 'M12 3v17m-6 0h12M4 7h16m-14 0-4 7h8L6 7Zm12 0-4 7h8l-4-7Z',
}
function Icon({ name, size = 19 }: { name: keyof typeof icons; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={icons[name]} /></svg>
}

function GuildArt() {
  return <svg aria-hidden="true" viewBox="0 0 430 238" className="h-full w-full">
    <defs>
      <linearGradient id="hair" x2=".2" y2="1"><stop stopColor="#ffe5a1"/><stop offset="1" stopColor="#eead54"/></linearGradient>
      <linearGradient id="cape" x2="1" y2="1"><stop stopColor="#ad8be8"/><stop offset="1" stopColor="#7656b5"/></linearGradient>
      <linearGradient id="coin" x2="1" y2="1"><stop stopColor="#fff4bc"/><stop offset="1" stopColor="#ffc86d"/></linearGradient>
      <pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#a582bf" strokeOpacity=".2"/></pattern>
    </defs>
    <circle cx="262" cy="117" r="102" fill="#fff" fillOpacity=".33" stroke="#fff" strokeWidth="2"/>
    <circle cx="262" cy="117" r="90" fill="none" stroke="#fff" strokeDasharray="3 5"/>
    <path d="M58 201V140h67v61m204-131h70v110h-70" fill="url(#grid)"/>
    <path d="m45 175 39-22 24 11 31-33 36 9 39-25 41 6 33-21 28 4 42-29 36 4" fill="none" stroke="#a17cbb" strokeWidth="2" strokeDasharray="4 5" opacity=".55"/>
    <g fill="#fff" stroke="#d8ace2" strokeWidth="1.4"><path d="M112 53q3 12 14 14-11 3-14 14-3-11-14-14 11-2 14-14Z"/><path d="M358 32q2 9 11 11-9 2-11 11-2-9-11-11 9-2 11-11Z"/><path d="M398 132q2 8 10 10-8 2-10 10-2-8-10-10 8-2 10-10Z"/><path d="M149 103q2 7 9 9-7 2-9 9-2-7-9-9 7-2 9-9Z"/></g>
    <g fill="#e2b3df"><circle cx="143" cy="42" r="3"/><circle cx="385" cy="105" r="3"/><circle cx="81" cy="110" r="3"/><circle cx="327" cy="21" r="2"/></g>
    <ellipse cx="259" cy="216" rx="111" ry="12" fill="#c491d1" opacity=".24"/>
    <g transform="translate(110 173) rotate(-15)" stroke="#cc903a" strokeWidth="2"><ellipse cx="17" cy="22" rx="18" ry="20" fill="#edae52"/><ellipse cx="21" cy="21" rx="17" ry="19" fill="url(#coin)"/><ellipse cx="21" cy="21" rx="12" ry="14" fill="none"/><path d="m21 12 2 6 6 3-6 2-2 7-2-7-6-2 6-3Z" fill="#fff3b5"/></g>
    <g transform="translate(346 164) rotate(13)" stroke="#cc903a" strokeWidth="2"><ellipse cx="19" cy="20" rx="19" ry="21" fill="#edae52"/><ellipse cx="16" cy="19" rx="17" ry="20" fill="url(#coin)"/><ellipse cx="16" cy="19" rx="12" ry="14" fill="none"/><path d="m16 10 2 6 6 3-6 2-2 7-2-7-6-2 6-3Z" fill="#fff3b5"/></g>
    <g stroke="#704775" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M190 101q-29-9-35 14 12-8 18 1-20 12-14 36 7-14 20-15-11 18 4 34 4-14 21-18l14-49ZM305 97q32-8 40 14-15-6-21 4 24 8 20 35-10-14-20-13 10 16-2 31-9-15-24-18l-11-51Z" fill="url(#hair)"/>
      <path d="M216 145q-25 9-31 57 27 17 61 13 31 6 69-12-4-28-24-49Z" fill="url(#cape)"/>
      <path d="M220 154q-16 13-19 45l25-3 22 15 24-14 21 1q-4-30-20-44Z" fill="#fff1ef"/>
      <path d="m220 157 27 27 25-26-11 39-14 13-15-12Z" fill="#bc9beb"/>
      <path d="M231 168l16 14 15-15M247 186v15" fill="none" stroke="#fff5d8"/>
      <path d="M192 103q-5-53 51-63 53-10 70 37 8 22-2 54-7 22-30 25l-68-2q-30-8-21-51Z" fill="url(#hair)"/>
      <ellipse cx="204" cy="120" rx="12" ry="15" fill="#ffd9c4"/><ellipse cx="297" cy="119" rx="12" ry="15" fill="#ffd9c4"/>
      <path d="M204 101q6-35 46-36 45 0 47 42v24q-9 32-47 33-37-1-47-32Z" fill="#ffe3cf"/>
      <path d="M199 112q-13-32 14-53 25-22 63-12 34 11 32 55l-11 15q-5-23-20-43 3 20 14 28-26-4-39-25-10 19-33 24 6-9 8-19-18 10-28 30Z" fill="url(#hair)"/>
      <path d="M206 75q13-19 35-21m47 12 8 12" fill="none" stroke="#fff1bd"/>
      <path d="M210 53l4-20 14 9 12-20 13 15 18-10-1 22q-29-5-56 11Z" fill="url(#coin)"/>
      <path d="m239 36 6 5-4 7-6-5Z" fill="#e980ae"/>
      <path d="m300 91 7 7 9-2-3 9 5 7-10 1-6 7-3-9-9-4 8-5Z" fill="#f8a8ce"/>
      <path d="M221 112q6-6 12-1m35 0q7-6 13 0" fill="none"/>
      <ellipse cx="228" cy="122" rx="5" ry="8" fill="#674279" stroke="none"/><ellipse cx="274" cy="122" rx="5" ry="8" fill="#674279" stroke="none"/>
      <circle cx="229" cy="119" r="2" fill="#fff" stroke="none"/><circle cx="275" cy="119" r="2" fill="#fff" stroke="none"/>
      <ellipse cx="221" cy="136" rx="9" ry="4" fill="#f8a2ad" stroke="none"/><ellipse cx="280" cy="136" rx="9" ry="4" fill="#f8a2ad" stroke="none"/>
      <path d="M244 136q6 5 13 0-2 10-7 8-4-1-6-8Z" fill="#df7595" strokeWidth="1.5"/>
      <path d="m184 185 40-7 25 9 27-12 38 7-2 26-36-6-26 10-25-8-36 7Z" fill="#a67cdb"/>
      <path d="m184 178 38-7 27 11 27-12 38 6-5 25-33-6-26 11-26-9-34 8Z" fill="#fff8e5"/>
      <path d="m249 182 1 24m-49-20 19-4 15 5m-33 5 18-4 16 5m27-6 15-6 20 3m-35 8 15-5 18 3" stroke="#c59b9d" fill="none" strokeWidth="1.5"/>
      <path d="M184 186q-11-3-12 5-1 10 13 14 9 1 11-5 0-8-12-14Zm129-2q11-2 12 6 1 9-13 13-9 1-10-5 0-8 11-14Z" fill="#ffe3cf"/>
    </g>
  </svg>
}

type Asset = 'gold' | 'stock'
type Tab = Asset | 'analysis'
type Side = 'buy' | 'sell'
type Unit = 'chi' | 'luong' | 'oz'
type Provider = 'auto' | 'gemini' | 'openai'
type Settings = { provider: Provider; gemini: string; openai: string; ttl: string }
type Quotes = { buy: string; sell: string; ticker: string; stock: string; usd: string }
type Rate = { value: number; fetched: number; asOf: number }
const shocks = [
  { id: 'war', label: 'Xung đột địa chính trị', gold: 15, stock: -12 },
  { id: 'hike', label: 'Tăng lãi suất', gold: -11, stock: -11 },
  { id: 'inf', label: 'Lạm phát', gold: 12, stock: -6 },
  { id: 'cut', label: 'Hạ lãi suất', gold: 6, stock: 14 },
]
const units = { chi: { label: 'chỉ', factor: 1 }, luong: { label: 'lượng', factor: 10 }, oz: { label: 'oz', factor: 31.1034768 / 3.75 } }
const defaultSettings: Settings = { provider: 'auto', gemini: '', openai: '', ttl: '30' }
const defaultQuotes: Quotes = { buy: '', sell: '', ticker: 'FPT', stock: '', usd: '' }
const tabs = [{ id: 'gold', label: 'Giá vàng', icon: 'gold' }, { id: 'analysis', label: 'Phân tích', icon: 'sparkle' }, { id: 'stock', label: 'Giá chứng khoán', icon: 'chart' }] as const
const fmt = (n: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(n)
const positive = (s: string) => Number.isFinite(Number(s)) && Number(s) > 0 ? Number(s) : undefined
const stamp = (n: number) => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(n)
const verdicts = ['NÊN MUA', 'NÊN BÁN', 'THẬN TRỌNG', 'NÊN CÂN NHẮC LẠI'] as const
type Verdict = typeof verdicts[number]
type Result = { price: string; source: string; order: string; verdict: Verdict; decision: string; why: string; score: number | null; damping: number; rsi?: number; sma?: number; spread?: number; selected: string[]; mode: string; notice?: string; at: number }

function stored<T extends object>(key: string, fallback: T): T {
  try { return { ...fallback, ...JSON.parse(localStorage.getItem(key) || '{}') } } catch { return fallback }
}
function save(key: string, value: object) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true } catch { return false }
}
function providerFor(settings: Settings) {
  return settings.provider === 'auto' ? (settings.gemini ? 'gemini' : settings.openai ? 'openai' : null) : settings[settings.provider] ? settings.provider : null
}

async function requestAdvisor(provider: 'gemini' | 'openai', settings: Settings, result: Result, side: Side) {
  const prompt = `Bạn giải thích kết quả mô phỏng tài chính bằng tiếng Việt. Không tạo giá, dữ liệu thị trường hay dự báo. Không đưa khuyến nghị cá nhân. Chỉ trả JSON {"decision":"","why":""}, mỗi trường tối đa 220 ký tự. Dữ liệu tham khảo: ${JSON.stringify({ side, order: result.order, score: result.score, verdict: result.verdict, reasons: result.why })}`
  const gemini = provider === 'gemini'
  const res = await fetch(gemini ? 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent' : 'https://api.openai.com/v1/chat/completions', {
    method: 'POST', signal: AbortSignal.timeout(12000),
    headers: { 'Content-Type': 'application/json', ...(gemini ? { 'x-goog-api-key': settings.gemini } : { Authorization: `Bearer ${settings.openai}` }) },
    body: JSON.stringify(gemini ? { contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } } : { model: 'gpt-4o-mini', response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] }),
  })
  if (!res.ok) throw new Error('AI unavailable')
  const data = await res.json()
  const note = JSON.parse(gemini ? data.candidates[0].content.parts[0].text : data.choices[0].message.content)
  if (!['decision', 'why'].every(key => typeof note[key] === 'string' && note[key].trim() && note[key].length <= 360)) throw new Error('Invalid AI response')
  return { decision: note.decision as string, why: note.why as string }
}

const box = 'rounded-[20px] border border-line bg-white'
const quiet = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-semibold hover:bg-blush disabled:opacity-60'
const field = 'min-h-11 w-full min-w-0 rounded-xl border border-[#e8dbe8] bg-[#fefbfd] px-3 text-sm font-semibold'
const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#893260] px-4 text-sm font-bold text-white hover:bg-[#732650] disabled:opacity-70'
const rowsPerPage = 5
function MarketPager({ total, page, onPage }: { total: number; page: number; onPage: (page: number) => void }) {
  if (total <= rowsPerPage) return null
  const start = page * rowsPerPage
  return <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-1.5 text-sm text-muted sm:px-5">
    <span aria-live="polite">{start + 1}–{Math.min(start + rowsPerPage, total)} / {total}</span>
    <div className="flex gap-1.5">
      <button type="button" aria-label="Trang trước" disabled={page === 0} onClick={() => onPage(page - 1)} className={`${quiet} min-w-11`}><span className="rotate-180"><Icon name="right" size={17}/></span></button>
      <button type="button" aria-label="Trang sau" disabled={start + rowsPerPage >= total} onClick={() => onPage(page + 1)} className={`${quiet} min-w-11`}><Icon name="right" size={17}/></button>
    </div>
  </div>
}
function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={e => { e.preventDefault(); close() }} className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-[24px] border border-line bg-white p-5 text-ink shadow-xl backdrop:bg-[#38213a]/45 sm:p-6">
    <div className="mb-4 flex items-center justify-between gap-3"><h2 id="dialog-title" className="text-xl font-extrabold">{title}</h2><button type="button" className={quiet} aria-label="Đóng" onClick={close}><Icon name="close"/></button></div>
    {children}
  </dialog>
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid min-w-0 gap-1.5 text-sm font-semibold">{label}{children}</label>
}

function App() {
  const [settings, setSettings] = useState(() => stored('landosol-settings', defaultSettings))
  const [quotes, setQuotes] = useState(() => stored('landosol-quotes', defaultQuotes))
  const [draftSettings, setDraftSettings] = useState(settings)
  const [draftQuotes, setDraftQuotes] = useState(quotes)
  const [modal, setModal] = useState<'settings' | 'quotes' | 'detail' | null>(null)
  const [tab, setTab] = useState<Tab>('analysis')
  const [analysisView, setAnalysisView] = useState<'form' | 'result'>('form')
  const formHeading = useRef<HTMLHeadingElement>(null)
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const [goldId, setGoldId] = useState('SJL1L10')
  const [goldFeed, setGoldFeed] = useState<GoldFeed | null>(null)
  const [goldFilter, setGoldFilter] = useState('all')
  const [goldPage, setGoldPage] = useState(0)
  const [goldBusy, setGoldBusy] = useState(false)
  const [goldError, setGoldError] = useState('')
  const [stockInput, setStockInput] = useState('')
  const [stockSearch, setStockSearch] = useState('')
  const [stockPage, setStockPage] = useState(0)
  const [stockCache, setStockCache] = useState<Record<string, StockQuote>>({})
  const [stockBusy, setStockBusy] = useState(false)
  const [stockError, setStockError] = useState('')
  const [stockBoardLoaded, setStockBoardLoaded] = useState(false)
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement>>>({})
  const [asset, setAsset] = useState<Asset>('gold')
  const [side, setSide] = useState<Side>('buy')
  const [qty, setQty] = useState('3')
  const [unit, setUnit] = useState<Unit>('chi')
  const [ticker, setTicker] = useState('FPT')
  const [rsi, setRsi] = useState('')
  const [sma, setSma] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [rate, setRate] = useState<Rate | null>(null)
  const [rateBusy, setRateBusy] = useState(false)
  const [rateMessage, setRateMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const provider = providerFor(settings)
  const close = () => setModal(null)
  const fresh = (when: number) => Date.now() - when < (positive(settings.ttl) ?? 30) * 60000
  const editQuotes = () => { setDraftQuotes(quotes); setModal('quotes') }
  const updateStocks = (rows: StockQuote[]) => setStockCache(prev => ({ ...prev, ...Object.fromEntries(rows.map(row => [row.code, row])) }))

  async function loadGold() {
    if (goldBusy) return
    setGoldBusy(true)
    setGoldError('')
    try { setGoldFeed(await getGold()) }
    catch { setGoldError(goldFeed ? 'Không tải được giá mới. Đang giữ bảng giá lần trước.' : 'Không tải được giá vàng. Hãy thử tải lại.') }
    finally { setGoldBusy(false) }
  }

  async function loadStocks(symbol = '') {
    if (stockBusy) return
    setStockSearch(symbol)
    if (symbol !== stockSearch) setStockPage(0)
    setStockBusy(true)
    setStockError('')
    try {
      const rows = await getStocks(symbol ? [symbol] : watchlist)
      updateStocks(rows)
      if (!symbol) setStockBoardLoaded(rows.length > 0)
      if (!rows.length) setStockError(symbol ? `Không tìm thấy báo giá cho ${symbol}.` : 'Nguồn chưa trả báo giá cho danh sách này.')
    } catch {
      const saved = symbol ? stockCache[symbol] : watchlist.some(code => stockCache[code])
      setStockError(saved ? 'Không tải được giá mới. Đang giữ báo giá lần trước.' : 'Không tải được giá chứng khoán. Hãy thử tải lại.')
    } finally { setStockBusy(false) }
  }

  function switchTab(next: Tab) {
    if (next === tab) return
    setTab(next)
    if (next === 'gold' && !goldFeed) void loadGold()
    if (next === 'stock' && !stockBoardLoaded && !stockSearch) void loadStocks()
  }

  function fromMarket(kind: Asset, id: string) {
    setAsset(kind)
    if (kind === 'gold') setGoldId(id)
    else setTicker(id)
    setRsi('')
    setSma('')
    setResult(null)
    setAnalysisView('form')
    setTab('analysis')
    requestAnimationFrame(() => tabRefs.current.analysis?.focus())
  }

  async function loadRate() {
    if (rateBusy) return
    if (rate && Date.now() - rate.fetched < (positive(settings.ttl) ?? 30) * 60000) {
      setRateMessage('Đang dùng tỷ giá đã lưu trong phiên theo thời hạn bộ nhớ đệm.')
      return
    }
    setRateBusy(true)
    setRateMessage('')
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(6500) })
      if (!res.ok) throw new Error('Rates unavailable')
      const data = await res.json()
      if (typeof data.rates?.VND !== 'number' || !positive(String(data.rates.VND))) throw new Error('Invalid rate')
      setRate({ value: data.rates.VND, fetched: Date.now(), asOf: Number(data.time_last_update_unix) * 1000 || Date.now() })
      setRateMessage(positive(quotes.usd) ? 'Đã tải tỷ giá; bảng giá vẫn ưu tiên tỷ giá nhập tay.' : 'Đã tải tỷ giá USD/VND từ ExchangeRate-API.')
    } catch {
      setRateMessage(rate ? 'Không tải được tỷ giá mới; đang giữ tỷ giá lần tải trước.' : 'Không tải được tỷ giá. Bạn có thể nhập tay.')
    } finally { setRateBusy(false) }
  }

  async function analyze(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setResult(null)
    setAnalysisView('result')
    requestAnimationFrame(() => resultHeading.current?.focus())
    const symbol = ticker.trim().toUpperCase()
    const gold = asset === 'gold'
    const manualGold = goldId === 'SJL1L10' ? positive(side === 'buy' ? quotes.sell : quotes.buy) : undefined
    const manualStock = symbol === quotes.ticker.toUpperCase() ? positive(quotes.stock) : undefined
    const manual = gold ? manualGold : manualStock
    let goldData = goldFeed
    let stockData = stockCache[symbol]
    let fallback = ''
    setBusy(true)
    if (!manual) {
      try {
        if (gold && (!goldData || !fresh(goldData.fetchedAt))) {
          goldData = await getGold()
          setGoldFeed(goldData)
          setGoldError('')
        } else if (!gold && (!stockData || !fresh(stockData.fetchedAt))) {
          const rows = await getStocks([symbol])
          if (rows[0]) { stockData = rows[0]; updateStocks(rows) }
          else fallback = stockData ? 'Nguồn không trả báo giá mới; đang dùng giá lần tải trước.' : 'Nguồn chưa có giá cho mã này.'
        }
      } catch { fallback = (gold ? goldData : stockData) ? 'Không tải được giá mới; đang dùng giá lần tải trước.' : 'Không tải được dữ liệu từ nguồn công khai.' }
    }
    const goldRow = goldData?.rows.find(row => row.id === goldId)
    const marketGold = goldRow ? (side === 'buy' ? goldRow.sell : goldRow.buy) / 10 : undefined
    const price = manual ?? (gold ? marketGold : stockData?.price)
    const goldName = goldRow?.name ?? goldDefaults.find(row => row.id === goldId)?.name ?? goldId
    const order = `${side === 'buy' ? 'Mua' : 'Bán'} ${gold ? `${fmt(Number(qty))} ${units[unit].label} · ${goldName}` : symbol}`
    const active = shocks.filter(s => selected.includes(s.id))
    const damping = active.length >= 3 ? .72 : 1
    const rsiValue = rsi === '' ? undefined : Number(rsi)
    const smaValue = positive(sma)
    const buyQuote = manual ? positive(quotes.buy) : goldRow?.buy
    const sellQuote = manual ? positive(quotes.sell) : goldRow?.sell
    const spread = gold && buyQuote && sellQuote ? Math.max(0, (sellQuote - buyQuote) / sellQuote * 100) : undefined
    const market = active.reduce((points, shock) => points + shock[asset], 0) * damping
    const momentum = rsiValue === undefined ? 0 : rsiValue >= 70 ? -10 : rsiValue <= 30 ? 10 : 0
    const trend = price && smaValue ? (price / smaValue >= 1 ? 8 : -8) : 0
    const score = price ? Math.max(0, Math.min(100, Math.round(50 + (side === 'buy' ? 1 : -1) * (market + momentum + trend) - Math.min(12, (spread ?? 0) * 2)))) : null
    const verdict = score === null || (score >= 40 && score < 65) ? 'THẬN TRỌNG' : score < 40 ? 'NÊN CÂN NHẮC LẠI' : side === 'buy' ? 'NÊN MUA' : 'NÊN BÁN'
    const notes = [
      active.length ? `Biến động đã chọn: ${active.map(s => s.label.toLowerCase()).join(', ')}.` : 'Chưa áp dụng kịch bản biến động.',
      rsiValue === undefined || !smaValue ? 'Chỉ số kỹ thuật chưa nhập không được tính điểm.' : 'Đã tính RSI(14) và giá so với SMA200.',
      spread === undefined ? '' : `Chênh lệch mua–bán ${fmt(spread)}%.`,
    ].filter(Boolean).join(' ')
    let next: Result = {
      order, score, verdict, notice: fallback,
      price: price ? gold ? `${fmt(Math.round(price * Number(qty) * units[unit].factor))} ₫` : `${fmt(price)} ₫/CP` : 'Chưa có giá',
      source: !price ? 'Chưa có báo giá cho tài sản này' : manual ? 'Dữ liệu nhập tay' : gold && goldData ? `Vàng Today · ${stamp(goldData.asOf)}` : `VNDIRECT · ${stockData.date} ${stockData.time}`,
      decision: score === null ? 'Thử lại khi có báo giá, hoặc nhập tay với vàng miếng SJC hay cổ phiếu.' : score >= 65 ? 'Kịch bản ủng hộ chiều giao dịch đã chọn.' : score < 40 ? 'Kịch bản không ủng hộ chiều giao dịch đã chọn.' : 'Quan sát thêm trước khi quyết định.',
      why: score === null ? 'Chưa có báo giá để đánh giá kịch bản này.' : notes,
      mode: 'Công thức chuẩn', damping, rsi: rsiValue, sma: smaValue, spread,
      selected: active.map(s => s.label), at: Date.now(),
    }
    if (provider && score !== null) {
      try { next = { ...next, ...await requestAdvisor(provider, settings, next, side), mode: provider === 'gemini' ? 'AI Gemini' : 'AI ChatGPT' } }
      catch { next = { ...next, notice: [next.notice, 'AI không phản hồi. Đã dùng công thức chuẩn.'].filter(Boolean).join(' ') } }
    }
    setResult(next)
    setBusy(false)
  }

  const manualUsd = positive(quotes.usd)
  const shownUsd = manualUsd ?? rate?.value
  const groups = [...new Set(goldFeed?.rows.map(row => row.group))]
  const goldRows = goldFeed?.rows.filter(row => goldFilter === 'all' || row.group === goldFilter) ?? []
  const stockRows = (stockSearch ? [stockSearch] : watchlist).flatMap(code => stockCache[code] ?? [])
  const goldVisiblePage = Math.min(goldPage, Math.max(0, Math.ceil(goldRows.length / rowsPerPage) - 1))
  const stockVisiblePage = Math.min(stockPage, Math.max(0, Math.ceil(stockRows.length / rowsPerPage) - 1))
  const shownGoldRows = goldRows.slice(goldVisiblePage * rowsPerPage, (goldVisiblePage + 1) * rowsPerPage)
  const shownStockRows = stockRows.slice(stockVisiblePage * rowsPerPage, (stockVisiblePage + 1) * rowsPerPage)
  const activeGoldOptions = goldFeed?.rows ?? goldDefaults
  return <>
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex min-h-14 max-w-[1120px] items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-[#f8e4f1] text-roseink"><Icon name="sparkle" size={22}/></span>
          <div><p className="text-sm font-extrabold leading-snug sm:text-[17px]">Landosol Guild Advisor</p></div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <button className={quiet} onClick={() => { setDraftSettings(settings); setModal('settings') }}><Icon name="gear" size={17}/> Cài đặt</button>
        </div>
      </div>
    </header>

    <main className="mx-auto grid max-w-[960px] gap-3 px-3 py-3 sm:gap-4 sm:px-6 sm:py-5">
      <div role="tablist" aria-label="Thị trường và phân tích" className="mx-auto grid w-full max-w-[580px] grid-cols-3 gap-1 rounded-[14px] border border-line bg-white p-1">
        {tabs.map((item, index) => <button key={item.id} ref={node => { if (node) tabRefs.current[item.id] = node }} id={`nav-${item.id}`} role="tab" aria-selected={tab === item.id} aria-controls={`panel-${item.id}`} tabIndex={tab === item.id ? 0 : -1}
          onClick={() => switchTab(item.id)}
          onKeyDown={e => {
            const next = e.key === 'ArrowRight' ? (index + 1) % tabs.length : e.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null
            if (next !== null) { e.preventDefault(); switchTab(tabs[next].id); tabRefs.current[tabs[next].id]?.focus() }
          }}
          className={`flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-[10px] px-1.5 text-center text-sm leading-tight font-bold sm:px-3 ${tab === item.id ? 'bg-[#f4e6f0] text-[#762853]' : 'text-muted hover:bg-[#faf6fa]'}`}>
          <span className="hidden sm:inline-flex"><Icon name={item.icon} size={17}/></span>{item.id === 'analysis' && analysisView === 'result' ? 'Kết quả' : item.label}
        </button>)}
      </div>
      {notice && <p role="status" className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-muted">{notice}</p>}
      <section id="panel-gold" role="tabpanel" aria-labelledby="nav-gold" tabIndex={0} hidden={tab !== 'gold'}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h1 className="text-xl font-extrabold tracking-tight sm:text-3xl">Giá vàng trong nước</h1>
          <button className={quiet} type="button" disabled={goldBusy} onClick={loadGold}><Icon name="refresh" size={17}/> {goldBusy ? 'Đang tải…' : 'Tải lại giá'}</button>
        </div>
        <div className={box} aria-busy={goldBusy}>
          <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2 sm:px-5">
            <p className="min-w-0 text-sm text-muted"><span className="block font-semibold">Vàng Today</span>{goldFeed ? `${stamp(goldFeed.asOf)} (giờ VN)` : 'Giá theo lượng'}</p>
            <select aria-label="Lọc theo loại vàng" className={`${field} max-w-[162px] sm:max-w-[205px]`} value={goldFilter} onChange={e => { setGoldFilter(e.target.value); setGoldPage(0) }}><option value="all">Tất cả loại vàng</option>{groups.map(group => <option key={group}>{group}</option>)}</select>
          </div>
          {goldError && <p role="status" className="px-4 pt-3 text-sm text-roseink sm:px-5">{goldError}</p>}
          <table className="w-full table-fixed text-sm">
            <thead className="bg-[#faf7fa] text-left text-muted"><tr><th scope="col" className="w-[42%] px-3 py-3 font-semibold sm:pl-5">Sản phẩm</th><th scope="col" className="px-2 py-3 text-right font-semibold">Mua vào</th><th scope="col" className="py-3 pr-3 text-right font-semibold sm:pr-5">Bán ra</th></tr></thead>
            <tbody className="divide-y divide-line">{shownGoldRows.map(row => <tr key={row.id} className="hover:bg-[#fdf9fc]"><th scope="row" className="px-3 py-0.5 text-left sm:pl-5"><button type="button" onClick={() => fromMarket('gold', row.id)} aria-label={`Phân tích ${row.name}`} className="flex min-h-11 items-center gap-2 text-left"><span className="font-bold text-roseink">{row.name}</span></button></th><td className="px-2 text-right font-semibold tabular-nums">{fmt(row.buy / 1e6)}</td><td className="pr-3 text-right font-bold tabular-nums sm:pr-5">{fmt(row.sell / 1e6)}</td></tr>)}</tbody>
          </table>
          {!goldRows.length && <p className="p-5 text-sm text-muted" role="status">{goldBusy ? 'Đang tải giá vàng…' : goldFeed ? 'Không có sản phẩm trong nhóm này.' : 'Chưa có báo giá để hiển thị.'}</p>}
          <MarketPager total={goldRows.length} page={goldVisiblePage} onPage={setGoldPage}/>
          <p className="border-t border-line px-3 py-2 text-sm text-muted sm:px-5">Triệu ₫/lượng · Chọn sản phẩm để phân tích.</p>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-muted">
          <span>{shownUsd ? `USD/VND: ${fmt(shownUsd)} ₫ · ${manualUsd ? 'Nhập tay' : `ExchangeRate-API${rate ? ` · ${stamp(rate.asOf)}` : ''}`}` : 'USD/VND: chưa tải'}</span>
          <button type="button" className={quiet} disabled={rateBusy} onClick={loadRate}>{rateBusy ? 'Đang tải…' : 'Tải tỷ giá'}</button>
        </div>
        {rateMessage && <p role="status" className="mt-2 text-sm text-muted">{rateMessage}</p>}
      </section>

      <section id="panel-stock" role="tabpanel" aria-labelledby="nav-stock" tabIndex={0} hidden={tab !== 'stock'}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h1 className="text-xl font-extrabold tracking-tight sm:text-3xl">Giá cổ phiếu</h1>
          <button type="button" className={quiet} disabled={stockBusy} onClick={() => loadStocks(stockSearch)}><Icon name="refresh" size={17}/> {stockBusy ? 'Đang tải…' : 'Tải lại giá'}</button>
        </div>
        <div className={box} aria-busy={stockBusy}>
          <form className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2 sm:px-5" onSubmit={e => { e.preventDefault(); void loadStocks(stockInput.trim().toUpperCase()) }}>
            <div className="min-w-[125px] flex-1 sm:max-w-[280px]"><input aria-label="Mã cổ phiếu" className={field} value={stockInput} onChange={e => setStockInput(e.target.value.toUpperCase())} pattern="[A-Z0-9]{1,10}" maxLength={10} required placeholder="Nhập mã, ví dụ FPT"/></div>
            <button type="submit" className={`${primary} !min-h-11`} disabled={stockBusy}>Tra cứu</button>
            {stockSearch && <button type="button" className={quiet} disabled={stockBusy} onClick={() => { setStockInput(''); void loadStocks() }}>Xem mã phổ biến</button>}
          </form>
          <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 px-3 py-2 text-sm sm:px-5"><p className="font-bold">{stockSearch ? `Kết quả: ${stockSearch}` : 'Mã phổ biến'}</p><p className="text-muted">VNDIRECT · Phiên gần nhất có dữ liệu</p></div>
          {stockError && <p role="status" className="px-4 pb-3 text-sm text-roseink sm:px-5">{stockError}</p>}
          <table className="w-full table-fixed text-sm">
            <thead className="bg-[#faf7fa] text-left text-muted"><tr><th scope="col" className="w-[42%] px-3 py-3 font-semibold sm:pl-5">Mã / Sàn</th><th scope="col" className="px-2 py-3 text-right font-semibold">Giá (₫)</th><th scope="col" className="py-3 pr-3 text-right font-semibold sm:pr-5">Thay đổi</th></tr></thead>
            <tbody className="divide-y divide-line">{shownStockRows.map(row => <tr key={row.code} className="hover:bg-[#fdf9fc]"><th scope="row" className="px-3 py-0.5 text-left sm:pl-5"><button type="button" onClick={() => fromMarket('stock', row.code)} aria-label={`Phân tích ${row.code}`} className="flex min-h-11 flex-col justify-center text-left"><span className="font-bold text-roseink">{row.code} <span className="font-normal text-muted">· {row.floor}</span></span><span className="font-normal text-muted">{row.date}</span></button></th><td className="px-2 text-right font-bold tabular-nums">{fmt(row.price)}</td><td className={`pr-3 text-right font-semibold tabular-nums sm:pr-5 ${row.change === null || row.change === 0 ? 'text-muted' : row.change > 0 ? 'text-[#26704d]' : 'text-[#a03352]'}`}>{row.change === null ? '—' : `${row.change > 0 ? '+' : ''}${fmt(row.change)}%`}</td></tr>)}</tbody>
          </table>
          {!stockRows.length && <p role="status" className="p-5 text-sm text-muted">{stockBusy ? 'Đang tải giá cổ phiếu…' : 'Chưa có báo giá để hiển thị.'}</p>}
          <MarketPager total={stockRows.length} page={stockVisiblePage} onPage={setStockPage}/>
          <p className="border-t border-line px-3 py-2 text-sm text-muted sm:px-5">Chọn mã cổ phiếu để phân tích.</p>
        </div>
      </section>

      <section id="panel-analysis" role="tabpanel" aria-labelledby="nav-analysis" tabIndex={0} hidden={tab !== 'analysis'}>
        <div hidden={analysisView !== 'form'}>
        <section className={`${box} mx-auto max-w-3xl`}>
          <div className="relative isolate overflow-hidden rounded-t-[19px] border-b border-line bg-[#f4eaf4] px-3.5 py-3 sm:px-5">
            <h1 ref={formHeading} tabIndex={-1} className="relative z-10 text-xl leading-tight font-extrabold tracking-tight sm:text-3xl">Phân tích đầu tư</h1>
            <p className="relative z-10 mt-1 text-sm text-muted">Xem giá tham chiếu trước khi mua hoặc bán.</p>
            <div className="pointer-events-none absolute -top-2 right-6 hidden h-24 w-40 sm:block"><GuildArt/></div>
          </div>
          <form onSubmit={analyze} className="p-3.5 sm:px-5 sm:py-4">
            <fieldset disabled={busy} className="grid min-w-0 gap-3">
            <div className="grid gap-3 min-[480px]:grid-cols-[1.12fr_1fr]">
            <fieldset>
              <legend className="mb-1 text-sm font-bold">Loại tài sản</legend>
              <div className="grid grid-cols-2 gap-1.5">
                {([{ id: 'gold', label: 'Vàng', icon: 'gold' }, { id: 'stock', label: 'Chứng khoán', icon: 'chart' }] as const).map(item => <button key={item.id} type="button" aria-pressed={asset === item.id} onClick={() => { if (asset !== item.id) { setAsset(item.id); setRsi(''); setSma('') } }} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-2 text-sm font-bold ${asset === item.id ? item.id === 'gold' ? 'border-[#e7bf67] bg-[#fff5df] text-[#794c19]' : 'border-[#cbb4ed] bg-[#f4edff] text-[#674593]' : 'border-line bg-white text-muted hover:bg-blush'}`}><Icon name={item.icon} size={17}/>{item.label}</button>)}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-1 text-sm font-bold">Hành động</legend>
              <div className="grid grid-cols-2 gap-1.5">
                {([{ id: 'buy', label: 'Mua' }, { id: 'sell', label: 'Bán' }] as const).map(item => <button key={item.id} type="button" aria-pressed={side === item.id} onClick={() => setSide(item.id)} className={`${quiet} ${side === item.id ? item.id === 'buy' ? '!border-[#b9dfcd] !bg-[#e8f6ef] text-[#275f4a]' : '!border-[#ecc5d7] !bg-[#fbe9f2] text-roseink' : 'text-muted'}`}><span aria-hidden="true" className={`size-3 rounded-full border ${side === item.id ? 'border-current bg-current shadow-[inset_0_0_0_2px_white]' : 'border-[#a494a9]'}`}/>{item.label}</button>)}
              </div>
            </fieldset>
            </div>
            {asset === 'gold' ? <div className="grid grid-cols-2 gap-2 min-[440px]:grid-cols-[minmax(0,1.8fr)_minmax(0,.75fr)_minmax(0,1fr)] sm:grid-cols-[2fr_1fr_1fr]">
              <div className="col-span-2 min-w-0 min-[440px]:col-span-1"><Field label="Sản phẩm vàng"><select className={field} value={goldId} onChange={e => { setGoldId(e.target.value); setRsi(''); setSma('') }}>
                {!activeGoldOptions.some(row => row.id === goldId) && <option value={goldId}>{goldDefaults.find(row => row.id === goldId)?.name ?? goldId}</option>}
                {activeGoldOptions.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select></Field></div>
              <Field label="Số lượng"><input className={field} type="number" min=".1" max="1000000" step="any" required value={qty} onChange={e => setQty(e.target.value)}/></Field>
              <Field label="Đơn vị"><select className={`${field} !px-2 sm:!px-3`} value={unit} onChange={e => setUnit(e.target.value as Unit)}><option value="chi">Chỉ</option><option value="luong">Lượng</option><option value="oz">oz</option></select></Field>
            </div> : <Field label="Mã cổ phiếu"><input className={field} required pattern="[A-Za-z0-9]{1,10}" maxLength={10} value={ticker} onChange={e => { setTicker(e.target.value.toUpperCase()); setRsi(''); setSma('') }} placeholder="Ví dụ: FPT"/></Field>}
            <button className={primary} type="submit"><Icon name="sparkle" size={18}/>{busy ? 'Đang phân tích…' : 'Phân tích ngay'}<Icon name="right" size={17}/></button>
            <details className="group rounded-xl border border-line bg-[#fffbfd]" onInvalidCapture={e => { e.currentTarget.open = true }}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-bold [&::-webkit-details-marker]:hidden"><Icon name="bolt" size={17}/><span className="flex-1">Tùy chọn nâng cao</span>{(selected.length > 0 || rsi || sma) && <span className="text-xs font-semibold text-muted">Đã thiết lập</span>}<span className="group-open:rotate-180"><Icon name="down" size={16}/></span></summary>
              <div className="grid gap-3 border-t border-line px-3 pt-3 pb-1">
              <fieldset><legend className="mb-1.5 text-sm font-bold">Biến động thị trường</legend>
              <div className="flex flex-wrap gap-1.5">{shocks.map(s => <button type="button" key={s.id} aria-pressed={selected.includes(s.id)} onClick={() => setSelected(prev => prev.includes(s.id) ? prev.filter(id => id !== s.id) : [...prev, s.id])} className={`${quiet} ${selected.includes(s.id) ? '!border-[#dfa3c2] !bg-[#fbe7f1] text-roseink' : 'text-muted'}`}>{s.label}</button>)}</div>
              </fieldset>
              <fieldset><legend className="mb-1.5 text-sm font-bold">Chỉ số kỹ thuật</legend>
              <div className="grid grid-cols-2 gap-2">
                <Field label="RSI(14)"><input className={field} type="number" min="0" max="100" step="any" placeholder="0–100" value={rsi} onChange={e => setRsi(e.target.value)}/></Field>
                <Field label={`SMA200 (₫/${asset === 'gold' ? 'chỉ' : 'CP'})`}><input className={field} type="number" min="1" step="any" placeholder="Nhập giá trung bình" value={sma} onChange={e => setSma(e.target.value)}/></Field>
              </div>
              </fieldset>
              <button type="button" onClick={editQuotes} className="justify-self-start inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-roseink hover:bg-blush"><Icon name="edit" size={16}/> Nhập giá thủ công</button>
              </div>
            </details>
            </fieldset>
          </form>
        </section>
        </div>

        <div className="mx-auto max-w-3xl" hidden={analysisView !== 'result'}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h1 ref={resultHeading} tabIndex={-1} className="text-xl leading-tight font-extrabold tracking-tight sm:text-3xl">Kết quả phân tích</h1>
          <button type="button" className={quiet} onClick={() => {
            setAnalysisView('form')
            requestAnimationFrame(() => formHeading.current?.focus())
          }}><span className="rotate-180"><Icon name="right" size={17}/></span> Quay lại</button>
          </div>
          <div aria-live="polite">
          {busy ? <div className={`${box} flex items-start gap-3 p-4 sm:p-5`}>
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#f0e8fc] text-[#704493]"><Icon name="sparkle" size={21}/></span>
            <div><p className="font-bold">Đang phân tích…</p><p className="mt-1 text-sm text-muted">Đang lấy báo giá và xử lý kịch bản bạn đã chọn.</p></div>
          </div> : result && <section aria-label="Tóm tắt kết quả" className={`${box} p-3 sm:p-4`}>
          <div className="grid gap-1.5 rounded-[14px] border border-[#ecdcf2] bg-[#faf3fd] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-[#fae6ca] px-2.5 py-1 text-xs font-extrabold tracking-wide text-[#774826]">{result.verdict}</span>
              <span className="text-sm font-semibold text-muted">{result.mode}</span>
            </div>
            <p className="text-sm leading-relaxed text-muted">{result.order} · {stamp(result.at)}</p>
            {result.notice && <p className="text-sm font-semibold text-roseink">{result.notice}</p>}
          </div>
          <div className="mt-1 divide-y divide-line">
            {([
              { icon: 'gold', tone: 'bg-[#fff2d9] text-[#8b531b]', title: 'Giá tham chiếu', value: result.price, description: result.source },
              { icon: 'scale', tone: 'bg-[#e8f6ee] text-[#2c664d]', title: 'Nên mua hay bán?', description: result.decision },
              { icon: 'bulb', tone: 'bg-[#f8e8f3] text-roseink', title: 'Tại sao?', description: result.why },
            ] as const).map(row => <div key={row.title} className="flex gap-2.5 px-1 py-2"><span className={`grid size-8 shrink-0 place-items-center rounded-[9px] ${row.tone}`}><Icon name={row.icon} size={16}/></span><div className="min-w-0"><h3 className="text-sm font-bold">{row.title}</h3>{'value' in row && row.value && <p className="break-words text-lg font-extrabold">{row.value}</p>}<p className="break-words text-sm leading-relaxed text-muted">{row.description}</p></div></div>)}
          </div>
          <button className={`${quiet} mt-1 w-full !border-[#ead5e5] text-roseink`} onClick={() => setModal('detail')}>Xem chi tiết <Icon name="right" size={17}/></button>
          </section>}
          </div>
        </div>
      </section>
      <footer className="flex items-start justify-center gap-2 px-2 py-1 text-center text-sm text-muted"><Icon name="shield" size={17}/><p>Dữ liệu và kết quả chỉ dùng để tham khảo.</p></footer>
    </main>

    {modal === 'settings' && <Modal title="Cài đặt phân tích" close={close}>
      <form className="grid gap-4" onSubmit={e => { e.preventDefault(); const next = { ...draftSettings, gemini: draftSettings.gemini.trim(), openai: draftSettings.openai.trim() }; setSettings(next); setNotice(save('landosol-settings', next) ? 'Đã lưu cài đặt trong trình duyệt này.' : 'Không lưu được vào trình duyệt; cài đặt chỉ dùng trong phiên này.'); close() }}>
        <p className="text-sm leading-relaxed text-muted">Không cần API key để dùng công thức chuẩn. Chỉ dùng key cá nhân trên thiết bị tin cậy: key được lưu cục bộ, không mã hóa và gửi trực tiếp đến nhà cung cấp khi bạn bấm phân tích.</p>
        <Field label="Nhà cung cấp AI"><select className={field} value={draftSettings.provider} onChange={e => setDraftSettings({ ...draftSettings, provider: e.target.value as Provider })}><option value="auto">Tự động · ưu tiên Gemini</option><option value="gemini">Gemini</option><option value="openai">OpenAI (ChatGPT)</option></select></Field>
        {(['gemini', 'openai'] as const).map(key => <Field key={key} label={key === 'gemini' ? 'Gemini API key' : 'OpenAI API key'}><input className={field} type="password" autoComplete="off" value={draftSettings[key]} onChange={e => setDraftSettings({ ...draftSettings, [key]: e.target.value })} placeholder="Để trống nếu không dùng"/></Field>)}
        <Field label="Thời hạn dùng lại dữ liệu giá (phút)"><input className={field} type="number" min="1" max="1440" required value={draftSettings.ttl} onChange={e => setDraftSettings({ ...draftSettings, ttl: e.target.value })}/></Field>
        <button type="submit" className={primary}>Lưu cài đặt</button>
      </form>
    </Modal>}
    {modal === 'quotes' && <Modal title="Nhập giá tham chiếu" close={close}>
      <form className="grid gap-4" onSubmit={e => {
        e.preventDefault()
        if (positive(draftQuotes.buy) && positive(draftQuotes.sell) && Number(draftQuotes.buy) > Number(draftQuotes.sell)) {
          const input = e.currentTarget.elements.namedItem('sell') as HTMLInputElement
          input.setCustomValidity('Giá bán ra phải bằng hoặc cao hơn giá mua vào.'); input.reportValidity(); return
        }
        const next = { ...draftQuotes, ticker: draftQuotes.ticker.trim().toUpperCase() }
        setQuotes(next)
        setNotice(save('landosol-quotes', next) ? 'Đã lưu giá nhập tay trong trình duyệt này.' : 'Giá nhập tay chỉ lưu trong phiên này.')
        close()
      }}>
        <p className="text-sm leading-relaxed text-muted">Giá tự nhập được ưu tiên khi phân tích vàng miếng SJC hoặc đúng mã cổ phiếu đã nhập. Để trống để dùng nguồn công khai.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="SJC mua vào (₫/chỉ)"><input className={field} type="number" min="1" value={draftQuotes.buy} onChange={e => { (e.target.form?.elements.namedItem('sell') as HTMLInputElement | null)?.setCustomValidity(''); setDraftQuotes({ ...draftQuotes, buy: e.target.value }) }}/></Field>
          <Field label="SJC bán ra (₫/chỉ)"><input className={field} name="sell" type="number" min="1" value={draftQuotes.sell} onChange={e => { e.target.setCustomValidity(''); setDraftQuotes({ ...draftQuotes, sell: e.target.value }) }}/></Field>
          <Field label="Mã cổ phiếu"><input className={field} required={!!draftQuotes.stock} pattern="[A-Za-z0-9]{1,10}" maxLength={10} value={draftQuotes.ticker} onChange={e => setDraftQuotes({ ...draftQuotes, ticker: e.target.value.toUpperCase() })}/></Field>
          <Field label="Giá cổ phiếu (₫/CP)"><input className={field} type="number" min="1" value={draftQuotes.stock} onChange={e => setDraftQuotes({ ...draftQuotes, stock: e.target.value })}/></Field>
        </div>
        <Field label="Tỷ giá USD/VND"><input className={field} type="number" min="1" step="any" value={draftQuotes.usd} onChange={e => setDraftQuotes({ ...draftQuotes, usd: e.target.value })}/></Field>
        <button type="submit" className={primary}>Lưu giá tham chiếu</button>
      </form>
    </Modal>}
    {modal === 'detail' && <Modal title="Chi tiết phân tích" close={close}>
      {result ? <div className="grid gap-4">
        <p className="rounded-xl bg-[#faf0fa] p-3 text-sm font-semibold text-muted">{result.order} · {stamp(result.at)}</p>
        <dl className="grid gap-2 text-sm">
          {[
            ['Điểm công thức', result.score === null ? 'Chưa chấm điểm' : `${result.score}/100`],
            ['Nguồn giá', result.source],
            ['Chế độ', result.mode],
            ['Biến động', result.selected.join(', ') || 'Không chọn'],
            ['Hệ số giảm dần', fmt(result.damping)],
            ['RSI(14)', result.rsi === undefined ? 'Chưa nhập' : fmt(result.rsi)],
            ['SMA200', result.sma === undefined ? 'Chưa nhập' : `${fmt(result.sma)} ₫`],
            ['Chênh lệch mua–bán', result.spread === undefined ? 'Không có cặp giá cùng nguồn' : `${fmt(result.spread)}%`],
          ].map(([label, value]) => <div key={label} className="grid grid-cols-2 gap-2 border-b border-line pb-2"><dt className="font-semibold">{label}</dt><dd className="break-words text-muted">{value}</dd></div>)}
        </dl>
        <p className="text-sm leading-relaxed text-muted">Công thức bắt đầu từ 50 điểm, điều chỉnh theo biến động, RSI và xu hướng SMA200, rồi trừ chi phí chênh lệch mua–bán. Từ 3 biến động, tổng tác động được nhân với 0,72. Tỷ giá chỉ để tham chiếu.</p>
        {result.notice && <p className="text-sm font-semibold text-roseink">{result.notice}</p>}
      </div> : <p className="text-sm leading-relaxed text-muted">Chưa có kết quả. Hãy bấm Phân tích ngay để xem điểm số, nguồn giá và các tham số đã sử dụng.</p>}
    </Modal>}
  </>
}

export default App
