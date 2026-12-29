// Build-time generator for the prices on #/us-stocks: the last close of each
// fund and of the rupee, and their closes before that.
//
// Source: Yahoo Finance's chart API. It needs no key, but it sends no CORS
// header, so the page can't ask it from a browser. Every deploy and the daily
// one ask it here instead. It turns away full browser user agents (HTTP 429)
// and sometimes whole data centres, so CNBC's quotes, all four in one request,
// step in for whatever Yahoo didn't answer.
//
// Safety contract, same as the other generators here: this must never break a
// deploy. It also never goes back to older prices. A series that can't be
// fetched stays as it is on the live site or in the committed snapshot,
// whichever is newer, and every price carries its day, so the page can say how
// old it is.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'dist', 'us-stocks.json')
const SNAPSHOT = join(ROOT, 'public', 'us-stocks.json')
const LIVE = 'https://kranthikiran.com/us-stocks.json'

const FUNDS = { CNDX: ['CNDX.L', 'CNDX-GB'], SPYL: ['SPYL.L', 'SPYL-GB'], MSFT: ['MSFT', 'MSFT'] }
const RUPEE = ['INR=X', 'INR=']
const SINCE = '2025-01-01'
const EVERY_DAY = 730 // days that keep every close; before that, one a week is enough

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' }, signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

const last = (series) => series?.close?.at(-1)
const newer = (a, b) => ((last(a)?.[0] || '') >= (last(b)?.[0] || '') ? a : b)
const round = (n) => Number(n.toFixed(4))

async function yahoo(symbol, currency) {
  const ask = (host) => get(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`
    + `?period1=${Date.parse(SINCE) / 1000}&period2=${Math.floor(Date.now() / 1000)}&interval=1d&events=split`)
  const { chart } = await ask('query1').catch(() => ask('query2'))
  const { meta, timestamp, indicators, events } = chart.result[0]
  if (meta.currency !== currency) throw new Error(`in ${meta.currency}, not ${currency}`)
  const inTown = new Intl.DateTimeFormat('en-CA', { timeZone: meta.exchangeTimezoneName })
  const day = (seconds) => inTown.format(seconds * 1000)
  // While a market is open, its last row is today's price so far, not a close.
  // The rupee trades around the clock, so its last row is always one of those.
  const { start, end } = meta.currentTradingPeriod.regular
  const now = Date.now() / 1000
  const unfinished = currency === 'USD' && now >= start && now < end ? day(start) : ''
  const close = timestamp.map((t, i) => [day(t), indicators.quote[0].close[i]]).filter(([d, v]) => v > 0 && d !== unfinished).map(([d, v]) => [d, round(v)])
  if (!close.length) throw new Error('no closes')
  // Closes from before a split are already in today's shares. The splits are
  // for the page, which has to do the same to what was bought before one.
  const splits = Object.values(events?.splits || {}).map((s) => [day(s.date), s.numerator / s.denominator])
  return { close: thin(close), splits }
}

// Every close of the past two years, and the last one of each week before that.
function thin(close) {
  const cut = new Date(Date.now() - EVERY_DAY * 86400000).toISOString().slice(0, 10)
  const week = (d) => Math.floor((Date.parse(d) / 86400000 + 3) / 7)
  return close.filter(([d], i) => d >= cut || i === close.length - 1 || week(close[i + 1][0]) !== week(d))
}

async function cnbc() {
  const all = [...Object.values(FUNDS), RUPEE].map(([, name]) => name)
  const j = await get(`https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=${encodeURIComponent(all.join('|'))}`
    + '&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=0&output=json')
  return Object.fromEntries(j.FormattedQuoteResult.FormattedQuote.map((q) => [q.symbol, [String(q.last_time || ''), Number(String(q.last).replace(/,/g, ''))]]))
}
// CNBC gives one price. A time on it means the market is open, so it isn't a
// close yet. One far from the last known price would be a split or a mistake,
// and the older price is safer than either.
function add(series, [when, price] = ['', 0], anyTime = false) {
  const [day, was] = last(series) || ['', 0]
  const d = when.slice(0, 10)
  const ok = price > 0 && /^\d{4}-\d{2}-\d{2}$/.test(d) && d > day && (anyTime || when.length === 10) && was > 0 && Math.abs(Math.log(price / was)) < 0.35
  return ok ? { ...series, close: [...series.close, [d, round(price)]] } : series
}

try {
  console.log('gen-us-stocks: pulling closes...')
  const read = () => { try { return JSON.parse(readFileSync(SNAPSHOT, 'utf8')) } catch { return null } }
  const [snapshot, live] = [read(), await get(LIVE).catch(() => null)]
  const kept = (of) => newer(of(live), of(snapshot)) || { close: [], splits: [] }

  const series = {}
  const missed = []
  for (const [id, [symbol], currency] of [...Object.entries(FUNDS).map(([id, names]) => [id, names, 'USD']), ['INR', RUPEE, 'INR']]) {
    const before = kept((j) => (id === 'INR' ? j && { close: j.inr } : j?.funds?.[id]))
    try {
      series[id] = newer(await yahoo(symbol, currency), before)
    } catch (err) {
      console.warn(`  ! ${symbol}: ${err.message}`)
      series[id] = before
      missed.push(id)
    }
  }
  if (missed.length) {
    const quotes = await cnbc().catch((err) => { console.warn(`  ! CNBC: ${err.message}`); return {} })
    for (const id of missed) series[id] = add(series[id], quotes[(FUNDS[id] || RUPEE)[1]], id === 'INR')
  }

  const { INR, ...funds } = series
  const text = JSON.stringify({ generated: new Date().toISOString(), source: 'Yahoo Finance', funds, inr: INR.close })
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, text)
  writeFileSync(SNAPSHOT, text) // keeps the committed fallback useful
  console.log(`gen-us-stocks: ${Object.entries(series).map(([id, s]) => `${id} ${last(s)?.join(' ') || 'nothing yet'} (${s.close.length})`).join(', ')}`)
} catch (err) {
  console.warn(`gen-us-stocks: skipped (${err.message}); keeping committed snapshot`)
}
