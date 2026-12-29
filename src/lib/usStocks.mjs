// The maths behind the US stocks page (#/us-stocks): what's held, what went in,
// what it's worth and where it could be heading. Plain functions, so
// `node --test` can check them. Prices come from public/us-stocks.json, written
// by scripts/gen-us-stocks.mjs; the records are kept by usStocksStore.mjs.
import { EPS, isIso, list, localIso, num, readAmount, simulate, uid, utc, ymAdd, ymIndex, ymOf } from './btcLedger.mjs'

// What the page can hold. Another fund needs its symbols in gen-us-stocks.mjs too.
export const FUNDS = {
  CNDX: { name: 'Nasdaq 100', full: 'iShares Nasdaq 100 UCITS ETF' },
  SPYL: { name: 'S&P 500', full: 'SPDR S&P 500 UCITS ETF' },
  MSFT: { name: 'Microsoft', full: 'Microsoft shares' },
}
export const fundIds = Object.keys(FUNDS)

// ── Entries ────────────────────────────────────────────────────────────────
// buy, sell, and vest: shares that came as pay. `s` is the fund, `d` the day,
// `u` units, `a` dollars before charges, `f` charges in dollars, `l` rupees in
// all, `n` a note. A buy without units is waiting for them. A vest counts as
// put in at its value that day, as if the pay had bought the shares.
export const KINDS = ['buy', 'vest', 'sell']
const plus = (v) => Math.max(0, num(v))
export function cleanEntry(e) {
  const k = KINDS.includes(e.k) ? e.k : 'buy'
  return {
    id: String(e.id || uid()), k, s: String(e.s || fundIds[0]).toUpperCase().slice(0, 12), d: isIso(e.d) ? e.d : localIso(),
    u: plus(e.u), a: plus(e.a), f: k === 'vest' ? 0 : plus(e.f), l: plus(e.l), n: String(e.n || '').slice(0, 300),
  }
}
export const isWaiting = (e) => e.k === 'buy' && !(e.u > 0)
// What a buy or vest cost, or what a sale brought in, in dollars.
export const inAll = (e) => (e.k === 'sell' ? e.a - e.f : e.a + e.f)

// Oldest first. Entries of the same day stay in the order they were logged.
const inOrder = (entries) => entries.map((e, i) => ({ e, i })).sort((a, b) => (a.e.d < b.e.d ? -1 : a.e.d > b.e.d ? 1 : a.i - b.i)).map((o) => o.e)

// ── Prices ─────────────────────────────────────────────────────────────────
// The price file as the page uses it: closes as [day, price], oldest first.
// Null when there's nothing in it.
export function readPrices(j) {
  const series = (all) => list(all).filter((p) => Array.isArray(p) && isIso(p[0]) && p[1] > 0).sort((a, b) => (a[0] < b[0] ? -1 : 1))
  const funds = Object.fromEntries(Object.entries(j?.funds || {}).map(([id, f]) => [id, { close: series(f?.close), splits: series(f?.splits) }]).filter(([, f]) => f.close.length))
  return Object.keys(funds).length ? { funds, inr: series(j.inr) } : null
}
// The last value on or before a day, as [day, value], or null.
export function onDay(series, day) {
  let lo = 0
  let hi = series?.length || 0
  while (lo < hi) { const mid = (lo + hi) >> 1; if (series[mid][0] <= day) lo = mid + 1; else hi = mid }
  return lo ? series[lo - 1] : null
}
const closes = (prices, id) => prices?.funds[id]?.close
export const lastClose = (prices, id) => closes(prices, id)?.at(-1) || null
// The price near a day, for checking what was typed. Null when it isn't known.
export function closeNear(prices, id, day) {
  const p = onDay(closes(prices, id), day)
  return p && utc(day) - utc(p[0]) <= 10 * 86400000 ? p : null
}
// Units bought before a split count as what they became.
const splitSince = (prices, id, day) => list(prices?.funds[id]?.splits).reduce((k, [d, ratio]) => (d > day ? k * ratio : k), 1)

// ── The book ───────────────────────────────────────────────────────────────
// Buys and vests are lots, and a sale takes the oldest first. This runs through
// entries one at a time, so the history below can stop at every close.
function openBook(prices) {
  const lots = {}
  const sales = {}
  const problems = []
  const add = (e) => {
    const mine = (lots[e.s] ||= [])
    const u = e.u * splitSince(prices, e.s, e.d)
    if (e.k !== 'sell') { mine.push({ id: e.id, d: e.d, u, b: inAll(e), l: e.l, wait: isWaiting(e) }); return }
    let need = u
    let b = 0
    let l = 0
    for (const lot of mine) {
      if (need <= EPS) break
      if (lot.wait || !(lot.u > EPS)) continue
      const share = Math.min(1, need / lot.u)
      need -= lot.u * share
      b += lot.b * share
      l += lot.l * share
      lot.u -= lot.u * share
      lot.b -= lot.b * share
      lot.l -= lot.l * share
    }
    if (need > EPS) problems.push({ id: e.id, d: e.d, s: e.s })
    const part = u > 0 ? (u - Math.max(0, need)) / u : 0 // the rest wasn't there to sell
    sales[e.id] = { cost: b, gain: inAll(e) * part - b, gainR: e.l * part - l }
    lots[e.s] = mine.filter((lot) => lot.wait || lot.u > EPS)
  }
  return { lots, sales, problems, add }
}

// What's held now and what it's worth. `fx` is rupees for a dollar. A buy that's
// waiting for its units, and a fund with no price yet, count at what they cost.
export function book(entries, prices, fx) {
  const { lots, sales, problems, add } = openBook(prices)
  inOrder(entries).forEach(add)
  const months = {}
  const blank = () => ({ put: 0, putR: 0, worth: 0, worthR: 0, waiting: 0 })
  const count = (into, lot, price) => {
    const known = !lot.wait && price > 0
    into.put += lot.b
    into.putR += lot.l
    into.worth += known ? lot.u * price : lot.b
    into.worthR += !known ? lot.l : fx > 0 ? lot.u * price * fx : NaN // unknown, not nothing
    if (lot.wait) into.waiting += lot.b
  }
  const all = blank()
  const funds = Object.keys(lots).sort((a, b) => fundIds.indexOf(a) - fundIds.indexOf(b)).filter((id) => lots[id].length).map((id) => {
    const price = lastClose(prices, id)
    const sum = blank()
    for (const lot of lots[id]) for (const into of [sum, all, (months[ymOf(lot.d)] ||= { ym: ymOf(lot.d), ...blank() })]) count(into, lot, price?.[1])
    const sure = lots[id].filter((lot) => !lot.wait)
    const units = sure.reduce((t, lot) => t + lot.u, 0)
    return { id, units, average: units > 0 ? sure.reduce((t, lot) => t + lot.b, 0) / units : null, price, before: closes(prices, id)?.at(-2) || null, ...sum }
  })
  // how each buy or vest is doing, on what's left of it
  const held = Object.fromEntries(funds.flatMap((f) => lots[f.id].map((lot) => { const one = blank(); count(one, lot, f.price?.[1]); return [lot.id, { ...one, units: lot.u }] })))
  const sold = Object.values(sales).reduce((t, s) => ({ n: t.n + 1, gain: t.gain + s.gain, gainR: t.gainR + s.gainR }), { n: 0, gain: 0, gainR: 0 })
  return {
    ...all, funds, held, months: Object.values(months).sort((a, b) => (a.ym < b.ym ? -1 : 1)), sales, sold, problems,
    waiting: entries.filter(isWaiting), has: entries.length > 0,
    // the day of the oldest price that was used, so nothing looks newer than it is
    day: funds.filter((f) => f.units > 0 && f.price).map((f) => f.price[0]).sort()[0] || '',
  }
}

// What had gone in, and what it was worth, at every close since the first buy.
export function history(entries, prices) {
  const queue = inOrder(entries)
  if (!queue.length || !prices) return []
  const held = [...new Set(queue.map((e) => e.s))].map((id) => closes(prices, id)).filter(Boolean)
  const days = [...new Set(held.flatMap((s) => s.map(([d]) => d)))].filter((d) => d >= queue[0].d).sort()
  const { lots, add } = openBook(prices)
  return days.map((d) => {
    while (queue.length && queue[0].d <= d) add(queue.shift())
    const fx = onDay(prices.inr, d)?.[1]
    const p = { d, put: 0, putR: 0, worth: 0, worthR: 0 }
    for (const [id, mine] of Object.entries(lots)) {
      const price = onDay(closes(prices, id), d)?.[1]
      for (const lot of mine) {
        const known = !lot.wait && price > 0
        p.put += lot.b
        p.putR += lot.l
        p.worth += known ? lot.u * price : lot.b
        p.worthR += known && fx ? lot.u * price * fx : lot.l
      }
    }
    return p
  })
}

// ── Where it's heading ─────────────────────────────────────────────────────
// Growth a year, in dollars. US shares have returned around 10% over the long
// run, so the middle one sits just under that.
export const SCENARIOS = [
  { id: 'low', label: 'Cautious', rate: 0.06 },
  { id: 'mid', label: 'Middle', rate: 0.09, main: true },
  { id: 'high', label: 'Strong', rate: 0.12 },
]

// What has gone in a month over the past year, or since the start if that's
// sooner. This month only counts once something has gone in, so the pace doesn't
// drop on the first of every month. Money from a sale that went back in is only
// counted once.
export function paceOf(entries, today) {
  const flow = {}
  const flowR = {}
  for (const e of entries) {
    const ym = ymOf(e.d)
    const way = e.k === 'sell' ? -1 : 1
    flow[ym] = (flow[ym] || 0) + way * inAll(e)
    flowR[ym] = (flowR[ym] || 0) + way * e.l
  }
  const first = Object.keys(flow).sort()[0]
  if (!first) return null
  const now = ymOf(today)
  const end = flow[now] > 0 || first >= now ? now : ymAdd(now, -1)
  const from = [first, ymAdd(end, -11)].sort()[1]
  const months = ymIndex(end) - ymIndex(from) + 1
  const mean = (all) => Math.max(0, Object.entries(all).reduce((t, [ym, v]) => (ym >= from && ym <= end ? t + v : t), 0) / months)
  return { monthly: mean(flow), monthlyR: mean(flowR), months, end }
}

// The years ahead at each rate, and what will have gone in by then. It starts from
// what everything is worth now, with `put` already in. Money goes in at the end of
// each month, and `raise` is how much more goes in from one year to the next.
export function ahead({ worth, put, monthly, raise, years }) {
  const run = (rate) => simulate({ open: worth, monthly, step: raise, every: 12, years, rate })
  const paid = run(0).map((p) => put + p.paid - worth)
  return { paid, runs: SCENARIOS.map((s) => ({ ...s, values: run(s.rate).map((p) => p.v) })) }
}

// ── The form ───────────────────────────────────────────────────────────────
// What's typed in it, as numbers. Of an amount, units and a price, any two give
// the third, and shares that vest are worth their price that day, `close` if
// nobody typed one. Blank is 0.
export function fillIn({ k, a, f, u, p }, close = 0) {
  const [A, F, U, P] = [a, f, u, p].map((v) => { const n = readAmount(v); return n > 0 ? n : 0 })
  const price = P || (k === 'vest' ? close : 0)
  const amount = k === 'vest' ? U * price : A || U * price
  return { a: Math.round(amount * 100) / 100, f: k === 'vest' ? 0 : F, u: U || (k !== 'vest' && A && P ? Number((A / P).toFixed(8)) : 0), p: price || (U && A ? A / U : 0) }
}

// ── A link that fills in the form ──────────────────────────────────────────
// #/us-stocks/add?fund=CNDX&date=2030-01-31&amount=100&charges=1&units=2&price=50&rupees=9000
// Everything is optional, and anything that can't be read is left blank.
// `kind` is buy, vest or sell, and `note` goes in as it is.
export function readLink(query) {
  const q = new Map([...new URLSearchParams(query)].map(([k, v]) => [k.toLowerCase(), v.trim()]))
  const amount = (k) => { const n = readAmount(q.get(k)); return n > 0 ? n : 0 }
  const fund = (q.get('fund') || '').toUpperCase()
  const out = {
    k: KINDS.includes(q.get('kind')?.toLowerCase()) ? q.get('kind').toLowerCase() : 'buy', s: FUNDS[fund] ? fund : '', d: isIso(q.get('date')) ? q.get('date') : '',
    a: amount('amount'), f: amount('charges'), l: amount('rupees'), u: amount('units'), p: amount('price'), n: (q.get('note') || '').slice(0, 300),
  }
  return out.s || out.a || out.u || out.l ? out : null
}
const near = (a, b) => Math.abs(a - b) < 0.005
// The buy a link is about when that's already logged and waiting for its units,
// so they go into it and not into a second one.
export const waitingFor = (entries, link) => (link.k === 'buy' && (link.u || link.p)
  ? entries.find((e) => isWaiting(e) && e.s === link.s && (!link.d || e.d === link.d) && (!link.a || near(e.a, link.a))) || null : null)
// One that's logged already, down to the cent.
export const sameAs = (entries, e) => entries.find((x) => x.id !== e.id && x.k === e.k && x.s === e.s && x.d === e.d && near(x.a, e.a) && (e.k !== 'vest' || Math.abs(x.u - e.u) < EPS)) || null
