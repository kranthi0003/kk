// What a gram of gold or silver costs in a shop in India, for #/gold and #/wealth.
//
// It starts from IBJA's rate: the bullion dealers' association publishes the one that
// the trade, banks and the RBI go by, around noon and around five on working days,
// before GST. Shops sell for more than that, and no source of their rates allows
// using them elsewhere, so what they usually add goes on top (SHOPS).
//
// Browsers can't ask IBJA's own site, so scripts/gen-bullion.mjs does whenever the
// site is built, and writes dist/bullion.json. Once there can be something newer, the
// page also asks an open copy of the same rates (COPY). Without any that's recent, the
// international price plus import duty stands in for IBJA's. To stop using IBJA's
// rates, take that script out of the build: without its file the copy isn't asked
// either.
import { DUTY, addDays, dayKey, daysBetween, isDay } from './goldCoins.mjs'

const OUNCE = 31.1034768 // grams in a troy ounce
const OLD = 6 // days after which a rate isn't worth showing any more
// The weekdays without a rate, from the list on IBJA's page. There's a new one
// every January.
const HOLIDAYS = { 2027: ['01-26', '03-10', '03-22', '03-26', '04-14', '04-15', '05-17', '06-16', '10-29'] }
// What a gram can cost, in rupees. Anything else isn't that metal's price.
const RANGE = { gold: [1000, 1e6], silver: [20, 2000] }
const CODE = { gold: 'XAU', silver: 'XAG' }
export const METALS = Object.keys(RANGE)
// What shops add to the rate the trade goes by, in percent. On the days from 22 to 31
// December 2026, the rates on Goodreturns were 8 to 12% above IBJA's for silver and 1
// to 2.3% for gold. Shops have silver in steps of five rupees a gram.
export const SHOPS = { gold: 2, silver: 10 }
export const inShops = (metal, gram) => (metal === 'silver' ? Math.max(5, Math.round((gram * (1 + SHOPS.silver / 100)) / 5) * 5) : gram * (1 + SHOPS.gold / 100))

function perGram(metal, rupees) {
  const [lo, hi] = RANGE[metal]
  if (!(rupees > lo && rupees < hi)) throw new Error(`Not a ${metal} price`)
  return rupees
}

// ── India's rate ───────────────────────────────────────────────────────────
// { gold, silver }, each { day, part, gram }: the newest rate for a gram of 99.9%,
// and whether it's the opening one (am) or the closing one (pm).
const newer = (a, b) => `${a.day}${a.part}` > `${b.day}${b.part}`

// IBJA's page has a table for each, with gold by ten grams and silver by the kilo.
export function readIbja(html) {
  const number = (row, label) => Number(row.match(new RegExp(`data-label="${label}"[^>]*>\\s*(?:<[^>]+>\\s*)*([\\d,.]+)`, 'i'))?.[1].replace(/,/g, ''))
  const out = {}
  for (const row of String(html).match(/<tr\b[\s\S]*?<\/tr>/gi) || []) {
    const [, part, d, m, y] = row.match(/data-label="(AM|PM)"[^>]*>\s*(?:<[^>]+>\s*)*(\d\d)\/(\d\d)\/(\d{4})/i) || []
    const day = `${y}-${m}-${d}`
    if (!isDay(day)) continue
    for (const [metal, label, by] of [['gold', 'Gold 999', 10], ['silver', 'Silver 999', 1000]]) {
      try {
        const rate = { day, part: part.toLowerCase(), gram: Math.round(perGram(metal, number(row, label) / by) * 1000) / 1000 }
        if (!out[metal] || newer(rate, out[metal])) out[metal] = rate
      } catch { /* not published yet */ }
    }
  }
  if (!out.gold && !out.silver) throw new Error("no rates in IBJA's page")
  return out
}

// The same rates as JSON, from a free and open API that browsers may ask too.
export const COPY = 'https://api.dharun.dev/v1/bullion'
export function readCopy(d) {
  const out = {}
  for (const metal of METALS) {
    const rate = d?.data?.rates?.find((r) => r.metal === metal && r.purity === '999')
    const by = { '10 grams': 10, '1 kg': 1000 }[rate?.unit]
    try { if (isDay(d.data.date) && ['AM', 'PM'].includes(rate?.session)) out[metal] = { day: d.data.date, part: rate.session.toLowerCase(), gram: perGram(metal, Math.round((rate.rupees / by) * 1000) / 1000) } } catch { /* leave it out */ }
  }
  if (!out.gold && !out.silver) throw new Error('no rates in the answer')
  return out
}

// bullion.json, or what this browser kept of it. Null when it's neither.
export function readRates(raw) {
  const out = {}
  for (const metal of METALS) {
    const { day, part, gram } = raw?.[metal] || {}
    try { if (isDay(day) && ['am', 'pm'].includes(part)) out[metal] = { day, part, gram: perGram(metal, Number(gram)) } } catch { /* leave it out */ }
  }
  return out.gold || out.silver ? out : null
}

// The newest of both, for each metal. A rate that moved by a third within days is
// more likely a slip than a market, so the one before it stays for a week.
export function renewRates(was, now) {
  const out = { ...was }
  for (const metal of METALS) {
    const [a, b] = [was?.[metal], now?.[metal]]
    if (!b || (a && !newer(b, a))) continue
    if (a && Math.abs(Math.log(b.gram / a.gram)) > Math.log(1.35) && daysBetween(a.day, b.day) < 7) continue
    out[metal] = b
  }
  return out
}

// The newest rate there is at a time, if they come out at the hours `am` and `pm` by
// the clock in India.
const works = (day) => ![0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay()) && !HOLIDAYS[day.slice(0, 4)]?.includes(day.slice(5))
function rateAt(time, am, pm) {
  const there = new Date(time + 5.5 * 3600000).toISOString()
  let day = there.slice(0, 10)
  const hour = Number(there.slice(11, 13))
  if (works(day) && hour >= am) return { day, part: hour >= pm ? 'pm' : 'am' }
  do day = addDays(day, -1); while (!works(day))
  return { day, part: 'pm' }
}
// The one that has to be here by now: each gets a few hours to come out and arrive.
export const dueRate = (time = Date.now()) => rateAt(time, 15, 20)
// Whether there could be a newer one already.
export const mayBeNewer = (rate, time = Date.now()) => !rate || newer(rateAt(time, 12, 17), rate)
// Friday's closing rate is still the newest on a Sunday, so a rate is only late when
// one that should have come out since didn't. In a year whose holidays aren't known,
// it's late after longer than any run of them.
export function isLate(rate, time = Date.now()) {
  const due = dueRate(time)
  return newer(due, rate) && (!!HOLIDAYS[due.day.slice(0, 4)] || daysBetween(rate.day, due.day) > OLD - 2)
}

// ── The international price ────────────────────────────────────────────────
// Two free feeds that need no key: gold-api.com is live, and currency-api is
// updated once a day and steps in when the first can't be reached. `world` is a
// gram of pure metal in rupees. `day` is the day it belongs to, so an old one is
// never shown as today's; `at` is the moment, and `exact` whether the feed gave one.
export function fromLive(d, metal = 'gold') {
  if (d?.currency !== 'INR') throw new Error('Not in rupees')
  const at = Date.parse(d.updatedAt)
  if (Number.isNaN(at)) throw new Error('No time on the price')
  return { world: perGram(metal, Number(d.price) / OUNCE), at, day: dayKey(new Date(at)), exact: true, source: 'gold-api.com' }
}

export function fromDaily(d, metal = 'gold') {
  if (!isDay(d?.date)) throw new Error('No date on the price')
  return { world: perGram(metal, Number(d[CODE[metal].toLowerCase()]?.inr) / OUNCE), at: Date.parse(`${d.date}T00:00:00Z`), day: d.date, exact: false, source: 'currency-api' }
}

export async function getJson(url, signal) {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), 8000)
  const cancel = () => stop.abort()
  signal?.addEventListener('abort', cancel)
  try {
    const res = await fetch(url, { signal: stop.signal, cache: 'no-cache' })
    if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status })
    return await res.json()
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

export async function fetchWorld(metal, signal) {
  const code = CODE[metal]
  try {
    return fromLive(await getJson(`https://api.gold-api.com/price/${code}/INR`, signal), metal)
  } catch (err) {
    if (signal?.aborted) throw err
    return fromDaily(await getJson(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${code.toLowerCase()}.min.json`, signal), metal)
  }
}

// ── The one to go by ───────────────────────────────────────────────────────
// Whether India's rate is recent enough to use at all.
export const isUsable = (rate, time = Date.now()) => !!rate && daysBetween(rate.day, dueRate(time).day) <= OLD

// { pure, trade, day, at, from, part, late } for a gram of a `metal`. `trade` is what
// the trade goes by: India's rate, or else the world price with `duty` percent added.
// `pure` is what shops make of it. Null when nothing has loaded. `late` is when there
// should be a newer one by now.
export function priceOf({ metal, india, world } = {}, { duty = DUTY, today, time } = {}) {
  const of = (trade, more) => ({ pure: inShops(metal, trade), trade, ...more })
  if (india && (isUsable(india, time) || !world || world.day <= india.day)) {
    return of(india.gram, { day: india.day, at: 0, from: 'india', part: india.part, late: isLate(india, time) })
  }
  return world ? of(world.world * (1 + duty / 100), { day: world.day, at: world.exact ? world.at : 0, from: 'world', late: daysBetween(world.day, today) > OLD }) : null
}
