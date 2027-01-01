// Silver on the Gold page (#/gold): ornaments by weight, not coins. Its records and
// the maths behind them. Plain functions, so `node --test` can check them. Where
// it's kept is silverStore.mjs, and where the price comes from is bullion.mjs.
import { isDay, newId, readNumber } from './goldCoins.mjs'

export const FINE = [92.5, 80, 99.9] // the purities a tap away, the usual one first
export const BEAD = 10 // grams, in the picture
export const STRAND = 100
const MOST = 1e6 // grams in one entry
// With a lot of it, each bead stands for ten or a hundred times as much, so there are
// never too many to draw.
export const unitFor = (g) => { let by = 1; while (g / by > 12000) by *= 10; return by }
const round = (n, to) => Math.round(n * to) / to

// Reads a weight the way people type it: "250", "250gm", "1.2 kg", "5 tola".
// Blank or unreadable is null, never zero.
const UNITS = { '': 1, g: 1, gm: 1, gms: 1, gram: 1, grams: 1, kg: 1000, kgs: 1000, kilo: 1000, kilos: 1000, tola: 11.6638, tolas: 11.6638 }
export function readWeight(typed) {
  const [, n, unit] = String(typed ?? '').toLowerCase().replace(/[,\s_]/g, '').match(/^(\d+\.?\d*|\.\d+)([a-z]*)\.?$/) || []
  const g = round(Number(n) * (UNITS[unit] ?? NaN), 100)
  return g > 0 && g <= MOST ? g : null
}
// A weight the way people say it, as [number, unit]: in kilos from a thousand grams on,
// down to the gram.
const inGrams = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })
const inKilos = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 })
export const showWeight = (g) => (g < 1000 ? [inGrams.format(g), 'g'] : [inKilos.format(g / 1000), 'kg'])
// A purity as a percentage, or the way it's stamped: "92.5", "80%", "925".
export function readFine(typed) {
  const n = readNumber(String(typed ?? '').replace('%', ''))
  const fine = n > 100 && n < 1000 ? n / 10 : n
  return fine >= 1 && fine <= 100 ? round(fine, 100) : null
}

// ── Records ────────────────────────────────────────────────────────────────
// An entry: `g` grams, `what` they are, `fine` their purity in percent, `paid` for
// all of them, or null when that isn't known, and `date`, '' when that isn't.
export function cleanEntry(raw) {
  const g = round(Number(raw?.g), 100)
  if (!(g > 0)) return null
  const paid = raw.paid === '' ? null : readNumber(raw.paid)
  return {
    id: String(raw.id || newId()).slice(0, 40), g: Math.min(g, MOST), what: String(raw.what || '').trim().slice(0, 80), fine: readFine(raw.fine) ?? FINE[0],
    paid: paid !== null && paid >= 0 && paid < 1e9 ? paid : null, date: isDay(raw.date) ? raw.date : '',
  }
}

// What a gram of it cost, which is how the form asks for the price. A total doesn't
// always divide evenly, so this can be rounded.
export const gramPaid = (e) => (e && e.paid !== null ? round(e.paid / e.g, 100) : null)
// The total for `g` grams at a price a gram. `was` is the entry as it's saved: as long as
// its gram price is the one shown for it, its own total is what counts, to the paisa.
export function paidFor(g, gram, was = null) {
  if (gram === null) return null
  const kept = was && gram === gramPaid(was)
  return kept && g === was.g ? was.paid : round((kept ? was.paid / was.g : gram) * g, 100)
}

// `own` is a rate typed in for one day, for a gram of 99.9%.
export const blank = () => ({ v: 1, entries: [], own: null, changedAt: 0 })

// Records read from storage or a file, or null if that isn't what they are.
export function cleanSilver(raw) {
  if (!raw || !Array.isArray(raw.entries)) return null
  const ids = new Set()
  const entries = raw.entries.map(cleanEntry).filter((e) => e && !ids.has(e.id) && ids.add(e.id))
  const rate = readNumber(raw.own?.rate)
  return { ...blank(), entries, own: rate > 0 && isDay(raw.own.on) ? { rate, on: raw.own.on } : null, changedAt: Number(raw.changedAt) > 0 ? Number(raw.changedAt) : 0 }
}

export const weigh = (entries) => round(entries.reduce((s, e) => s + e.g, 0), 100)

// ── What it's worth ────────────────────────────────────────────────────────
// The rate for a gram of 99.9%: the one typed in for today, or India's (`pure`).
export function rateFor({ pure, own = null, today }) {
  if (own && own.on === today) return { gram: own.rate, own: true }
  return pure > 0 ? { gram: round(pure, 100), own: false } : null
}
// What a gram of a purity is worth. The rate is for 99.9%, so that counts as pure,
// the way IBJA works out 916 gold from its rate for 999.
export const gramOf = (fine, rate) => (fine >= 99.9 ? 1 : fine / 100) * rate.gram
// The metal alone, in whole rupees, so a total is exactly the sum of what's shown.
export const worthOf = (e, rate) => (rate ? Math.round(e.g * gramOf(e.fine, rate)) : null)
// What was paid can have paise, from a price by the gram. It's shown in whole rupees, so
// it counts in them too.
export const gainOf = (e, rate) => (rate && e.paid !== null ? worthOf(e, rate) - Math.round(e.paid) : null)

// What has no price counts towards the value, but not towards the gain.
export function totals(entries, rate) {
  const priced = entries.filter((e) => e.paid !== null)
  const sum = (some, of) => some.reduce((s, e) => s + of(e), 0)
  const cost = sum(priced, (e) => Math.round(e.paid))
  const gain = rate && priced.length ? sum(priced, (e) => gainOf(e, rate)) : null
  return {
    g: weigh(entries), value: rate ? sum(entries, (e) => worthOf(e, rate)) : null, cost, priced: weigh(priced), unpriced: weigh(entries.filter((e) => e.paid === null)),
    gain, gainPct: gain !== null && cost > 0 ? (gain / cost) * 100 : null,
  }
}
