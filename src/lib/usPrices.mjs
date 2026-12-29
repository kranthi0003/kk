// Prices for the US stocks page (#/us-stocks), from two places. CNBC has the
// price right now, and the page asks it itself (components/us-stocks/feeds.js).
// Yahoo Finance has every close so far, but it doesn't answer browsers, so
// scripts/gen-us-stocks.mjs asks it for every deploy. This is how their answers
// are read, checked and joined. Plain functions, so `node --test` can check them.
import { isIso, list, num, utc } from './btcLedger.mjs'

// ── When the exchanges are open ────────────────────────────────────────────
const dayOf = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10)
const weekday = (day) => new Date(utc(day)).getUTCDay()
const later = (day, n) => new Date(utc(day) + n * 86400000).toISOString().slice(0, 10)
const workday = (day) => (weekday(day) % 6 ? day : workday(later(day, 1))) // that day, or the next one that isn't at a weekend
const nth = (y, m, wd, n) => { const first = dayOf(y, m, 1); return later(first, ((wd - weekday(first) + 7) % 7) + (n - 1) * 7) }
const lastMonday = (y, m) => { const end = dayOf(y, m + 1, 0); return later(end, -((weekday(end) + 6) % 7)) }
function easter(y) {
  const [a, b, c] = [y % 19, Math.floor(y / 100), y % 100]
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114
  return dayOf(y, Math.floor(n / 31), (n % 31) + 1)
}
// New York moves a holiday on a Saturday to the Friday, and one on a Sunday to the Monday.
const moved = (day) => later(day, { 6: -1, 0: 1 }[weekday(day)] || 0)

// The hours are their own time. London's have a few minutes more, for the auction
// that sets its closing price. A day they shut early isn't here, and nor is a
// one-off holiday: the last price just gets old then, so nothing looks live.
const LONDON = {
  zone: 'Europe/London', open: '08:00', shut: '16:36',
  holidays(y) {
    const christmas = workday(dayOf(y, 12, 25))
    return [workday(dayOf(y, 1, 1)), later(easter(y), -2), later(easter(y), 1), nth(y, 5, 1, 1), lastMonday(y, 5), lastMonday(y, 8), christmas, workday(later(christmas, 1))]
  },
}
const NEW_YORK = {
  zone: 'America/New_York', open: '09:30', shut: '16:00',
  holidays: (y) => [
    workday(dayOf(y, 1, 1)) === dayOf(y, 1, 3) ? '' : workday(dayOf(y, 1, 1)), // not moved from a Saturday
    nth(y, 1, 1, 3), nth(y, 2, 1, 3), later(easter(y), -2), lastMonday(y, 5), moved(dayOf(y, 6, 19)), moved(dayOf(y, 7, 4)), nth(y, 9, 1, 1), nth(y, 11, 4, 4), moved(dayOf(y, 12, 25)),
  ],
}

// What each source calls them. The rupee trades around the clock.
export const SOURCES = {
  CNDX: { yahoo: 'CNDX.L', cnbc: 'CNDX-GB', exchange: LONDON },
  CSPX: { yahoo: 'CSPX.L', cnbc: 'CSPX-GB', exchange: LONDON },
  MSFT: { yahoo: 'MSFT', cnbc: 'MSFT', exchange: NEW_YORK },
  INR: { yahoo: 'INR=X', cnbc: 'INR=' },
}

// The day and time somewhere, like 2030-01-31 and 13:05.
const clocks = {}
function there(zone, at) {
  clocks[zone] ||= new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const p = Object.fromEntries(clocks[zone].formatToParts(at).map(({ type, value }) => [type, value]))
  return { day: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}
const trades = (exchange, day) => !exchange || (weekday(day) % 6 > 0 && !exchange.holidays(Number(day.slice(0, 4))).includes(day))
export function isOpen(id, now) {
  const { exchange } = SOURCES[id]
  const { day, time } = there(exchange.zone, now)
  return trades(exchange, day) && time >= exchange.open && time < exchange.shut
}
const AFTER = 10 * 60000 // the closing price can take a few minutes to come in
export const worthAsking = (now) => ['CNDX', 'MSFT'].some((id) => isOpen(id, now) || isOpen(id, now - AFTER))

// ── CNBC: the price right now ──────────────────────────────────────────────
// Always all of them, so asking says nothing about what someone holds.
export const QUOTES = `https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=${encodeURIComponent(Object.values(SOURCES).map((s) => s.cnbc).join('|'))}&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=0&output=json`

// Its answer as { CNDX: { price, day, at, was } }. `at` is when that price was,
// or 0 once the session is over, because then it's the close of `day`. `was` is
// the close before. What can't be read is left out. CNBC's own market status
// isn't used: outside New York it says a market is open all night.
export function readQuotes(j, now) {
  const all = list(j?.FormattedQuoteResult?.FormattedQuote)
  return Object.fromEntries(Object.entries(SOURCES).flatMap(([id, { cnbc, exchange }]) => {
    const q = all.find((x) => x?.symbol === cnbc)
    const price = num(q?.last)
    if (!(price > 0) || (exchange && q.currencyCode !== 'USD')) return []
    const said = String(q.last_time || '')
    const was = num(q.previous_day_closing)
    if (isIso(said)) return [[id, { price, day: said, at: 0, was }]]
    const at = Date.parse(said.replace(/([+-]\d\d)(\d\d)$/, '$1:$2')) // some browsers need the colon
    if (Number.isNaN(at)) return []
    const { day } = there(exchange?.zone || LONDON.zone, at)
    const going = !exchange || (isOpen(id, now) && there(exchange.zone, now).day === day)
    return [[id, { price, day, at: going ? at : 0, was }]]
  }))
}

const near = (a, b) => b > 0 && Math.abs(a / b - 1) < 0.25 // anything further is a split or a mistake
const FRESH = 15 * 60000 // a price can go this long without a trade and still be live
const RATE = 60 * 60000

// The closes with the newest prices on the end, and how fresh each one is, as
// { CNDX: { live, at, day, odd } }. A price that can't be right isn't used: one
// from before the last close, or far from it. It's `odd` if it was missing or
// wrong while its exchange was open.
export function withQuotes(closes, quotes, now) {
  const fresh = {}
  const join = (id, series) => {
    const q = quotes?.[id]
    const last = series?.at(-1)
    const ok = q && (last ? q.day >= last[0] && near(q.price, last[1]) : !q.was || near(q.price, q.was))
    const at = ok ? q.at : 0
    const { exchange } = SOURCES[id]
    fresh[id] = { live: at > 0 && Math.abs(now - at) < (exchange ? FRESH : RATE) && (!exchange || isOpen(id, now)), at, day: ok ? q.day : last?.[0] || '', odd: !!quotes && !ok && !!exchange && isOpen(id, now) }
    if (!ok || (last?.[0] === q.day && !at)) return series
    return [...list(series).filter(([d]) => d < q.day), [q.day, q.price]]
  }
  const ids = Object.keys(SOURCES).filter((id) => id !== 'INR')
  const funds = Object.fromEntries(ids.map((id) => [id, { splits: [], ...closes?.funds[id], close: join(id, closes?.funds[id]?.close) }]).filter(([, f]) => f.close?.length))
  const inr = join('INR', closes?.inr.length ? closes.inr : null) || []
  return { prices: Object.keys(funds).length || inr.length ? { funds, inr } : null, fresh }
}

// ── The price file ─────────────────────────────────────────────────────────
// public/us-stocks.json as the page uses it: closes as [day, price], oldest
// first. Null when there's nothing in it. A close from a day the exchange was
// shut can't be one, wherever it came from.
export function readPrices(j) {
  const series = (all, exchange) => list(all).filter((p) => Array.isArray(p) && isIso(p[0]) && p[1] > 0 && trades(exchange, p[0])).sort((a, b) => (a[0] < b[0] ? -1 : 1))
  const funds = Object.fromEntries(Object.entries(j?.funds || {}).map(([id, f]) => [id, { close: series(f?.close, SOURCES[id]?.exchange), splits: series(f?.splits) }]).filter(([, f]) => f.close.length))
  return Object.keys(funds).length ? { funds, inr: series(j.inr) } : null
}

// ── Putting the file together ──────────────────────────────────────────────
// Yahoo's answer for one of them: { close, blank, splits }. `blank` has the days
// it was traded that Yahoo has no price for.
export function readYahoo(j, id, now) {
  const { exchange } = SOURCES[id]
  const { meta, timestamp, indicators: { quote: [q] }, events } = j.chart.result[0]
  const currency = exchange ? 'USD' : 'INR'
  if (meta.currency !== currency) throw new Error(`in ${meta.currency}, not ${currency}`)
  const day = (seconds) => there(meta.exchangeTimezoneName, seconds * 1000).day
  // Today's row is the price so far until the market shuts.
  const { start, end } = meta.currentTradingPeriod.regular
  const today = exchange && now >= start * 1000 && now < end * 1000 ? day(start) : ''
  const rows = timestamp.map((t, i) => ({ d: day(t), open: q.open[i], close: q.close[i], volume: q.volume[i] })).filter(({ d }) => d !== today && trades(exchange, d))
  // A price that nobody traded at isn't a close.
  const good = rows.filter((r) => r.close > 0 && (!exchange || r.volume > 0))
  // The rupee's "close" is the first price of the day, so a day really closes at
  // the next one's. The last day hasn't yet.
  const close = exchange ? good.map((r) => [r.d, r.close]) : good.slice(1).map((r, i) => [good[i].d, r.open])
  return {
    close: close.map(([d, price]) => [d, Number(price.toFixed(4))]), blank: rows.filter((r) => !good.includes(r)).map((r) => r.d),
    // Closes from before a split are already in today's shares. The splits are for
    // the page, which has to do the same to what was bought before one.
    splits: Object.values(events?.splits || {}).map((s) => [day(s.date), s.numerator / s.denominator]),
  }
}

// The series to go on with. Yahoo's newest answer replaces what was kept, even if
// it ends earlier: Yahoo can take back a price that was wrong. What was kept fills
// the days Yahoo has no price for, and stays if the answer is clearly cut short.
export function renew(kept, { close, blank, splits }) {
  const has = new Set([...close.map(([d]) => d), ...blank])
  const [end, was] = [[...has].sort().at(-1), kept.close.at(-1)?.[0]]
  if (!close.length || kept.close.filter(([d]) => has.has(d)).length < kept.close.length * 0.9 || (was && utc(was) - utc(end) > 10 * 86400000)) return kept
  const same = JSON.stringify(splits) === JSON.stringify(kept.splits) // or what was kept is in older shares
  const fill = same ? kept.close.filter(([d]) => blank.includes(d)) : []
  return { close: [...close, ...fill].sort((a, b) => (a[0] < b[0] ? -1 : 1)), splits }
}

// The end of a series, checked against CNBC's last close. Whatever comes after
// that one goes, and it's added if Yahoo hasn't got it yet.
export function confirm(close, id, quotes) {
  const q = quotes[id]
  if (!q) return close
  const { exchange } = SOURCES[id]
  const add = (all, day, price) => ((all.at(-1)?.[0] || '') < day && near(price, all.at(-1)?.[1] || q.was) ? [...all, [day, price]] : all)
  // While it's being traded, CNBC has the price of the close before, but not its day.
  if (q.at) {
    const i = close.findLastIndex(([, price]) => Math.abs(price - q.was) < 0.006)
    if (i >= 0 && i >= close.length - 3) return close.slice(0, i + 1)
    let day = later(q.day, -1)
    while (weekday(day) % 6 === 0 || !trades(exchange, day)) day = later(day, -1)
    return add(close, day, q.was)
  }
  // CNBC can get stuck on one of them, but hardly on everything an exchange trades.
  const traded = Object.keys(quotes).filter((x) => SOURCES[x].exchange === exchange).map((x) => quotes[x].day).sort().at(-1)
  const till = close.filter(([d]) => d <= traded)
  return close.length - till.length > 2 ? close : add(till, q.day, q.price)
}
