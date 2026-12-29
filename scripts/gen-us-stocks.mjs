// Build-time generator for the closes on #/us-stocks: every one of each fund and
// of the rupee, up to the last. The price right now isn't in here. The page gets
// that from CNBC by itself.
//
// Source: Yahoo Finance's chart API. It needs no key, but it sends no CORS
// header, so the page can't ask it from a browser. Every deploy and the daily
// one ask it here instead. It turns away full browser user agents (HTTP 429).
// CNBC's quotes, all four in one request, check the last close and step in for
// whatever Yahoo didn't answer. How they're read is in src/lib/usPrices.mjs.
//
// Safety contract, same as the other generators here: this must never break a
// deploy. A series that can't be fetched stays as it is on the live site or in
// the committed snapshot, whichever is newer, and every price carries its day, so
// the page can say how old it is.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { QUOTES, SOURCES, confirm, readPrices, readQuotes, readYahoo, renew } from '../src/lib/usPrices.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'dist', 'us-stocks.json')
const SNAPSHOT = join(ROOT, 'public', 'us-stocks.json')
const LIVE = 'https://kranthikiran.com/us-stocks.json'

const SINCE = '2025-01-01'
const EVERY_DAY = 730 // days that keep every close; before that, one a week is enough
const now = Date.now()

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' }, signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
function yahoo(symbol) {
  const ask = (host) => get(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`
    + `?period1=${Date.parse(SINCE) / 1000}&period2=${Math.floor(now / 1000)}&interval=1d&events=split`)
  return ask('query1').catch(() => ask('query2'))
}

// Every close of the past two years, and the last one of each week before that.
function thin(close) {
  const cut = new Date(now - EVERY_DAY * 86400000).toISOString().slice(0, 10)
  const week = (d) => Math.floor((Date.parse(d) / 86400000 + 3) / 7)
  return close.filter(([d], i) => d >= cut || i === close.length - 1 || week(close[i + 1][0]) !== week(d))
}

try {
  console.log('gen-us-stocks: pulling closes...')
  const read = () => { try { return JSON.parse(readFileSync(SNAPSHOT, 'utf8')) } catch { return null } }
  const olds = [await get(LIVE).catch(() => null), read()].map(readPrices)
  const keptOf = (id) => olds.map((old) => (id === 'INR' ? old && { close: old.inr, splits: [] } : old?.funds[id])).filter((s) => s?.close.length)
    .sort((a, b) => (a.close.at(-1)[0] < b.close.at(-1)[0] ? 1 : -1))[0] || { close: [], splits: [] }
  const quotes = await get(QUOTES).then((j) => readQuotes(j, now)).catch((err) => { console.warn(`  ! CNBC: ${err.message}`); return {} })

  const series = {}
  for (const [id, { yahoo: symbol }] of Object.entries(SOURCES)) {
    const kept = keptOf(id)
    try {
      series[id] = renew(kept, readYahoo(await yahoo(symbol), id, now))
      if (series[id] === kept) console.warn(`  ! ${symbol}: the answer was cut short`)
    } catch (err) {
      console.warn(`  ! ${symbol}: ${err.message}`)
      series[id] = kept
    }
    const { close } = series[id]
    const checked = confirm(close, id, quotes)
    const [gone, came] = [close.filter(([d]) => !checked.some(([x]) => x === d)), checked.filter(([d]) => !close.some(([x]) => x === d))]
    if (gone.length) console.warn(`  ! ${symbol}: CNBC doesn't have ${gone.map((p) => p.join(' ')).join(', ')}, so it was left out`)
    if (came.length) console.log(`  ${symbol}: ${came.map((p) => p.join(' ')).join(', ')} is from CNBC`)
    series[id] = { ...series[id], close: thin(checked) }
  }

  const { INR, ...funds } = series
  const text = JSON.stringify({ generated: new Date(now).toISOString(), source: 'Yahoo Finance', funds, inr: INR.close })
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, text)
  writeFileSync(SNAPSHOT, text) // keeps the committed fallback useful
  console.log(`gen-us-stocks: ${Object.entries(series).map(([id, s]) => `${id} ${s.close.at(-1)?.join(' ') || 'nothing yet'} (${s.close.length})`).join(', ')}. CNBC answered for ${Object.keys(quotes).length} of ${Object.keys(SOURCES).length}.`)
} catch (err) {
  console.warn(`gen-us-stocks: skipped (${err.message}); keeping committed snapshot`)
}
