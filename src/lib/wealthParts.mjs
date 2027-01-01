// What the Wealth page (#/wealth) brings in from the other three: Gold, with the
// silver that's on it, Bitcoin and US stocks. Each is worked out with its own page's functions, from the same
// records and prices, so the two pages always agree. Plain functions, so
// `node --test` can check them; the prices are fetched in components/wealth/feeds.js.
//
// A part is { id, v, usd, held, off, … }: `v` in whole rupees, or null when it can't
// be known, `held` what there is of it, whatever the price, and `off` lists what keeps it from being the whole value right now:
//   wait   a price is still on its way
//   none   nothing is saved on this device, so there may be more on another. `sure`
//          is when someone has said there isn't
//   apart  this device and the synced copy differ, and someone has to choose
//   late   its price didn't load, so the last known one stands in
//   blank  there's no price at all
import { book as btcBook, localIso, num, planOf, quoteOf, utc } from './btcLedger.mjs'
import { forPlan } from './btcStore.mjs'
import { priceOf } from './bullion.mjs'
import { countCoins, ratesFor, totals } from './goldCoins.mjs'
import { rateFor, totals as silverTotals } from './silver.mjs'
import { FUNDS, book as stocksBook } from './usStocks.mjs'

const OLD = 6 // days a last close can be old before something is wrong: longer than any run of holidays
export const isStale = (day, today) => !!day && (utc(today) - utc(day)) / 86400000 > OLD

// `link` is what syncing says about that page's records (useSync). Once they've
// joined the synced ones, an empty page is really empty.
const whole = (link) => !!link?.on && !!link.joined
const reasons = (all) => Object.keys(all).filter((why) => all[why])

// What's wrong with a metal's price. India's rate isn't late at a weekend, and the
// world price, when that stands in, only once it's old or a newer one didn't load.
const priceTrouble = ({ price, own, status, today, held }) => {
  const good = own || (!!price && (price.from === 'india' ? !price.late : price.day === today))
  const failed = price?.from === 'india' || price?.late || status === 'failed'
  return { wait: held && !good && status === 'loading', late: held && price && !good && status !== 'loading' && failed, blank: held && !price && !own && status !== 'loading' }
}

// `album` is null when nothing was ever saved here. `price` is what useBullion has
// for gold: { india, world, status }, the last being how loading it went.
export function goldPart({ album, price: prices, today, link, sure, time }) {
  const none = !album?.started && !sure && !whole(link)
  const entries = album?.entries || []
  const coins = countCoins(entries)
  const price = priceOf(prices, { duty: album?.duty, today, time })
  const rates = album && ratesFor({ pure: price?.pure, own: album.own, today })
  const own = !!rates?.own
  const { wait, late, blank } = priceTrouble({ price, own, status: prices?.status, today, held: coins > 0 })
  return {
    id: 'gold', n: coins, held: [22, 24].map((k) => countCoins(entries.filter((e) => e.karat === k))), usd: null, v: coins ? totals(entries, rates).value : none ? null : 0,
    day: own ? today : price?.day || '', at: own ? 0 : price?.at || 0, from: own ? 'own' : price?.from,
    off: reasons({ wait, none, apart: !!link?.ask, late, blank }),
  }
}

// The silver on the same page, or null when there isn't any here. That could mean
// there's some on another device, but most people have none, so nothing is said.
export function silverPart({ st, price: prices, today, link, time }) {
  if (!st?.entries.length) return null
  const price = priceOf(prices, { today, time })
  const rate = rateFor({ pure: price?.pure, own: st.own, today })
  const own = !!rate?.own
  const { g, value } = silverTotals(st.entries, rate)
  const { wait, late, blank } = priceTrouble({ price, own, status: prices?.status, today, held: true })
  return {
    id: 'silver', n: g, held: [g, st.entries.reduce((s, e) => s + e.g * e.fine, 0).toFixed(1)], usd: null, v: value,
    day: own ? today : price?.day || '', at: own ? 0 : price?.at || 0, from: own ? 'own' : price?.from,
    off: reasons({ wait, apart: !!link?.ask, late, blank }),
  }
}

// `plan` is the Bitcoin page's, because its functions need it. `kept` is the last
// price this page saw, for when it's newer than the one that page has.
export function bitcoinPart({ plan, st: raw, live, kept, today, link, sure }) {
  const st = forPlan(raw, plan)
  const p = planOf(plan, { plan: st.plan })
  const { units } = btcBook(st.entries, { start: p.start, opening: { lots: p.openLots, where: p.openWhere } })
  const quote = num(kept?.at) > num(st.quote?.at) ? kept : st.quote
  const qt = quoteOf(live, { manual: st.manual, quote, cycle: st.cycle }, plan.meta.seed)
  const day = qt.at ? localIso(new Date(qt.at)) : ''
  const asking = !st.feedOff && !!plan.meta.feed?.url && ['off', 'loading'].includes(live.status)
  const now = qt.src === 'manual' || (day === today && !(qt.src === 'live' && !(live.local > 0)))
  return {
    id: 'btc', n: units, held: units.toFixed(8), usd: units * qt.price, v: Math.round(units * qt.local), day, at: qt.at, own: qt.src === 'manual',
    off: reasons({ wait: units && !now && asking, none: !st.entries.length && !sure && !whole(link), apart: !!link?.ask, late: units && !now && !asking }),
  }
}

// `st` is null when nothing was ever saved here, and `fx` is rupees for a dollar.
// `prices` and `fresh` are withQuotes()' (usPrices.mjs). `asking` is whether the
// first answer is still to come, and `failed` whether the last one didn't.
export function stocksPart({ st, prices, fresh, fx, asking, failed, today, link, sure }) {
  const none = !st?.entries.length && !sure && !whole(link)
  const bk = stocksBook(st?.entries || [], prices, fx)
  const held = bk.funds.filter((f) => f.units > 0)
  const from = held.filter((f) => f.price && fresh[f.id]).map(({ id }) => {
    const { live, at, day, odd } = fresh[id]
    return { id, live, at, day: at ? localIso(new Date(at)) : day, odd }
  })
  const oldest = from.reduce((m, x) => (!m || x.day < m.day || (x.day === m.day && x.at < m.at) ? x : m), null)
  const unpriced = held.filter((f) => !f.price)
  const lost = !Number.isFinite(bk.worthR)
  return {
    id: 'us', n: bk.funds.length, held: bk.funds.map((f) => [f.id, f.units.toFixed(6), Math.round(f.waiting)]), usd: bk.worth, v: none || lost ? null : Math.round(bk.worthR), day: oldest?.day || '', at: oldest?.at || 0, from, waiting: bk.waiting.length,
    cost: unpriced.filter((f) => !FUNDS[f.id]).map((f) => f.id), // the page doesn't have these any more, so they stay at what they cost
    off: reasons({
      wait: held.length && asking, none, apart: !!link?.ask, late: from.length && !asking && ((failed && !from.some((x) => x.live)) || from.some((x) => x.odd || (!x.live && isStale(x.day, today)))),
      blank: !asking && (lost || unpriced.some((f) => FUNDS[f.id])),
    }),
  }
}

// Rupees for a dollar, from the same prices. When nobody has one from today, the
// last close stands in, which is what it is at a weekend too.
export function ratePart({ prices, quotes, fresh, asking, today }) {
  const fx = prices?.inr.at(-1)?.[1] || null
  const { at = 0, day = '' } = fresh.INR || {}
  return { id: 'rate', v: null, fx, day: at ? localIso(new Date(at)) : day, at, off: reasons({ wait: asking, late: !asking && fx && (!quotes?.INR || isStale(day, today)), blank: !asking && !fx }) }
}
