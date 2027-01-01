// The maths behind the Wealth page (#/wealth): everything someone owns, minus
// everything they owe. Gold, Bitcoin and US stocks come in from their own pages
// (wealthParts.mjs) and the rest is typed. Plain functions, so `node --test` can
// check them. Every value is rounded to a rupee before anything is added up, so a
// total is exactly the sum of what the page shows. The records are kept by
// wealthStore.mjs, and fund prices are read in funds.mjs.
import { clamp, isIso, localIso, num, uid, utc, ymOf } from './btcLedger.mjs'

const DAY = 86400000
const sum = (all) => all.reduce((t, v) => t + v, 0)
export const daysFrom = (a, b) => Math.round((utc(b) - utc(a)) / DAY)

// ── Categories ─────────────────────────────────────────────────────────────
// Those that go together, in the order they're picked from. What's owed is one more.
export const GROUPS = ['shares', 'metal', 'crypto', 'things', 'later', 'funds', 'fixed', 'cash', 'rest']
// `auto` ones come from their own pages. A value from one that's `slow` to change
// stays good for a year, others for four months. `short` is for narrow places.
const kind = (id, name, group, more) => ({ id, name, group, ...more })
export const KINDS = [
  kind('us', 'US stocks', 'shares', { auto: true }),
  kind('shares', 'Indian shares', 'shares'),
  kind('vested', 'Vested employer shares', 'shares', { short: 'Employer shares' }),
  kind('gold', 'Gold coins', 'metal', { auto: true }),
  kind('silver', 'Silver', 'metal', { auto: true }),
  kind('metal', 'Other gold and silver', 'metal', { short: 'Other gold, silver' }),
  kind('btc', 'Bitcoin', 'crypto', { auto: true }),
  kind('crypto', 'Other crypto', 'crypto'),
  kind('property', 'Property', 'things', { slow: true }),
  kind('vehicle', 'Vehicles', 'things', { slow: true }),
  kind('epf', 'EPF', 'later'),
  kind('ppf', 'PPF', 'later'),
  kind('nps', 'NPS', 'later'),
  kind('post', 'Post office and small savings', 'later', { slow: true, short: 'Small savings' }),
  kind('mf', 'Mutual funds', 'funds'),
  kind('fd', 'Fixed deposits', 'fixed', { slow: true }),
  kind('rd', 'Recurring deposits', 'fixed'),
  kind('bonds', 'Bonds', 'fixed', { slow: true }),
  kind('savings', 'Savings account', 'cash'),
  kind('cash', 'Cash', 'cash'),
  kind('insurance', 'Insurance with a cash value', 'rest', { slow: true, short: 'Insurance' }),
  kind('lent', 'Money lent to someone', 'rest', { slow: true, short: 'Money lent' }),
  kind('business', 'Business', 'rest', { slow: true }),
  kind('other', 'Other', 'rest', { slow: true }),
  kind('homeloan', 'Home loan', 'owed'),
  kind('carloan', 'Car loan', 'owed'),
  kind('personal', 'Personal loan', 'owed'),
  kind('study', 'Education loan', 'owed'),
  kind('goldloan', 'Gold loan', 'owed'),
  kind('card', 'Credit card', 'owed'),
  kind('borrowed', 'Borrowed from someone', 'owed', { slow: true }),
  kind('debt', 'Other debt', 'owed'),
]
const BY_ID = new Map(KINDS.map((k) => [k.id, k]))
// A category someone made up is its own name, with a + if it's something they own
// and a - if it's something they owe.
export const kindOf = (id) => BY_ID.get(id) || { id, name: id.slice(1), group: id[0] === '-' ? 'owed' : 'rest', slow: true, mine: true }
export const isOwed = (id) => kindOf(id).group === 'owed'
function cleanKind(id) {
  if (BY_ID.has(id) && !BY_ID.get(id).auto) return id
  const name = /^[+-]/.test(id) ? id.slice(1).replace(/\s+/g, ' ').trim().slice(0, 40) : ''
  return name ? id[0] + name : 'other'
}
// The category for a typed name: one there is already, or a new one.
export function kindNamed(typed, owed, entries = []) {
  const name = typed.replace(/\s+/g, ' ').trim()
  const all = [...KINDS.filter((k) => !k.auto), ...entries.map((e) => kindOf(e.k))]
  const known = all.find((k) => k.name.toLowerCase() === name.toLowerCase() && (k.group === 'owed') === owed)
  return known ? known.id : cleanKind((owed ? '-' : '+') + name)
}

// ── Entries ────────────────────────────────────────────────────────────────
// `k` is the category, `n` a name, `a` the amount in the currency `c`, and `d` the
// day it's from. A mutual fund can have its AMFI code in `s` and units in `u`
// instead. A fixed deposit can have interest a year in `r` and the day it matures in
// `m`. `e` marks the emergency fund, and `t` is a note.
const plus = (v, most = 1e13) => clamp(num(v), 0, most)
export function cleanEntry(e) {
  const k = cleanKind(String(e.k || ''))
  const s = k === 'mf' && /^\d{1,8}$/.test(e.s) ? String(e.s) : ''
  const r = k === 'fd' ? plus(e.r, 30) : 0
  return {
    id: String(e.id || uid()).slice(0, 40), k, n: String(e.n || '').trim().slice(0, 80), c: e.c === 'usd' && !s ? 'usd' : 'inr', a: s ? 0 : plus(e.a), d: isIso(e.d) ? e.d : localIso(),
    s, u: s ? plus(e.u) : 0, r, m: r && isIso(e.m) ? e.m : '', e: !!e.e && !isOwed(k), t: String(e.t || '').trim().slice(0, 300),
  }
}
export const nameOf = (e) => e.n || kindOf(e.k).name

// Reads an amount the way people type one: "1,20,000", "5 lakh", "1.2cr", or a sum
// like "50000 + 2500". Blank or unreadable is NaN, never zero.
const TIMES = { k: 1e3, l: 1e5, lac: 1e5, lacs: 1e5, lakh: 1e5, lakhs: 1e5, cr: 1e7, crore: 1e7, crores: 1e7 }
export function readSum(typed) {
  const text = String(typed ?? '').toLowerCase().replace(/\u2212/g, '-').replace(/rs\.?|inr|usd|[₹$,\s_]/g, '')
  const parts = text.match(/[+-]?[^+-]+/g) || []
  if (!parts.length || parts.join('') !== text) return NaN
  return sum(parts.map((part) => {
    const [, sign, n, times] = part.match(/^([+-]?)(\d+\.?\d*|\.\d+)([a-z]*)$/) || []
    return n === undefined || (times && !TIMES[times]) ? NaN : Number(n) * (TIMES[times] || 1) * (sign === '-' ? -1 : 1)
  }))
}

// What a deposit has come to since the day its value was typed, with the interest
// added every quarter, as banks in India do. It stops on the day it matures.
export function grownTo(e, day) {
  if (!(e.r > 0)) return e.a
  const years = Math.max(0, daysFrom(e.d, e.m && e.m < day ? e.m : day)) / 365
  return e.a * (1 + e.r / 400) ** (4 * years)
}

// What an entry is worth today, in whole rupees: { v, day }, or a null `v` when it
// can't be known, and `why`: the price of its fund is missing, or the dollar's.
export function worthOf(e, { fx, funds, today }) {
  if (e.s) {
    const fund = funds?.get(e.s)
    return fund ? { v: Math.round(e.u * fund.price), fund } : { v: null, why: 'fund' }
  }
  const a = grownTo(e, today)
  if (e.c === 'usd') return fx > 0 ? { v: Math.round(a * fx) } : { v: null, why: 'rate' }
  return { v: Math.round(a) }
}

// Whether a typed value is from long enough ago to say so.
export const monthsOld = (e, today) => Math.floor(daysFrom(e.d, today) / 30.44)
export const isOld = (e, today) => monthsOld(e, today) >= (kindOf(e.k).slow ? 12 : 4)
export const hasMatured = (e, today) => !!e.m && e.m <= today

// ── Adding it up ───────────────────────────────────────────────────────────
// A hundred seeds shared out as evenly as whole ones can be: everyone gets the
// whole percents they have, and what's left goes to whoever was closest to one more.
export function seedsOf(values, of = 100) {
  const all = sum(values)
  if (!(all > 0)) return values.map(() => 0)
  const exact = values.map((v) => (v / all) * of)
  const out = exact.map(Math.floor)
  const next = exact.map((x, i) => ({ i, left: x - out[i] })).sort((a, b) => b.left - a.left || a.i - b.i)
  const more = of - sum(out)
  for (let i = 0; i < more; i++) out[next[i].i]++
  return out
}

// `parts` is what the other pages bring: { id, v, … }. What has no known value is in
// its place with a null, and in none of the sums.
export function addUp({ entries, parts, fx, funds, today }) {
  const place = (k) => { const i = KINDS.indexOf(BY_ID.get(k)); return i < 0 ? KINDS.length : i }
  const lines = [...parts.map((p) => ({ id: p.id, k: p.id, part: p, v: p.v })), ...entries.map((e) => ({ id: e.id, k: e.k, e, ...worthOf(e, { fx, funds, today }) }))]
    .map((l, i) => ({ l, i })).sort((a, b) => place(a.l.k) - place(b.l.k) || a.i - b.i).map(({ l }) => l)
  const worth = (some) => sum(some.map((l) => l.v ?? 0))
  // The same by category, biggest first, and last what has no known value.
  const bySize = (a, b) => (b.v ?? -1) - (a.v ?? -1)
  const byKind = (some) => [...new Set(some.map((l) => l.k))].map((k) => {
    const of = some.filter((l) => l.k === k).sort(bySize)
    return { k, name: kindOf(k).name, lines: of, v: of.some((l) => l.v !== null) ? worth(of) : null }
  }).sort(bySize)
  const card = (some) => ({ lines: some, v: worth(some), kinds: byKind(some) })
  const owed = card(lines.filter((l) => isOwed(l.k)))
  const safe = card(lines.filter((l) => l.e?.e))
  const rest = card(lines.filter((l) => !isOwed(l.k) && !l.e?.e))
  const own = rest.v + safe.v
  const kinds = [...new Set(rest.lines.map((l) => l.k))].map((k) => ({ id: k, name: kindOf(k).short || kindOf(k).name, v: worth(rest.lines.filter((l) => l.k === k)) }))
  const split = [...kinds, { id: 'safe', name: 'Emergency fund', v: safe.v }].filter((s) => s.v > 0)
  const seeds = seedsOf(split.map((s) => s.v))
  return {
    lines, rest, safe, owed, own, owe: owed.v, total: own - owed.v,
    split: split.map((s, i) => ({ ...s, share: s.v / own, seeds: seeds[i] })),
    beads: owed.v > 0 ? (own > 0 ? Math.min(100, Math.round((owed.v / own) * 100)) : 100) : 0,
  }
}

// ── Typing the same thing twice ────────────────────────────────────────────
// One like it that's there already: the same fund, or the same category and name.
export const twinOf = (entries, e) => entries.find((x) => x.id !== e.id && x.k === e.k && x.s === e.s && (e.s || x.n.toLowerCase() === e.n.toLowerCase())) || null

// Whether something owned says it's silver, in its name, its note or the category
// someone made for it. `maybeSilver` is also when it's with the metals and doesn't
// say that it's gold: it could be the silver that comes in from the Gold page.
const wordsOf = (e) => `${kindOf(e.k).mine ? kindOf(e.k).name : ''} ${e.n} ${e.t}`
export const saysSilver = (e) => !isOwed(e.k) && !e.s && /\b(silver|chandi|vendi|payal|anklets?)\b/i.test(wordsOf(e))
export const maybeSilver = (e) => (e.k === 'metal' ? saysSilver(e) || !/\bgold\b/i.test(wordsOf(e)) : !!kindOf(e.k).mine && saysSilver(e))

// ── The total over time ────────────────────────────────────────────────────
// One figure a day, as [owned, owed, rupees for a dollar, minutes since midnight,
// what was held]. The last is a small number that changes when anything is added,
// changed or taken out, on any of the pages, but not when a price does.
export function heldMark(parts, entries) {
  const text = JSON.stringify([parts.map((p) => p.held), entries.map((e) => [e.id, isOwed(e.k), e.c, e.a, e.s, e.u, e.r, e.m]).sort((a, b) => (a[0] < b[0] ? -1 : 1))])
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0
  return hash % 100000
}
export const figureOf = ({ own, owe }, fx, held, at = new Date()) => [own, owe, fx > 0 ? Math.round(fx * 100) / 100 : 0, at.getHours() * 60 + at.getMinutes(), held]
export function cleanDays(raw) {
  const ok = ([day, f]) => isIso(day) && Array.isArray(f) && f.length === 5 && f.every((n) => Number.isFinite(n) && n >= 0)
  return Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(ok).sort((a, b) => (a[0] < b[0] ? -1 : 1)))
}

// Every day of the last two months, then the last one of each week for a year, and
// before that the last one of each month.
const week = (day) => Math.floor((utc(day) / DAY + 3) / 7)
export function thinned(days) {
  const all = Object.keys(days).sort()
  const newest = all.at(-1)
  const stays = (d, next) => {
    if (!next) return true
    const age = daysFrom(d, newest)
    return age <= 60 || (age <= 400 ? week(next) !== week(d) : ymOf(next) !== ymOf(d))
  }
  return Object.fromEntries(all.filter((d, i) => stays(d, all[i + 1])).map((d) => [d, days[d]]))
}
// Whether a day that isn't there would have been thinned out. If not, these
// records just don't know about it.
export const wasThinned = (days, day) => !(day in thinned({ ...days, [day]: [] }))

// Whether today's figure should be saved, or saved again: when what's held has
// changed, and otherwise at most every so many minutes, because prices never stop
// moving and two devices never agree to the rupee. `done` is what was held when this
// tab last saved one, so two devices can't take turns for ever.
export function isDue(saved, figure, { done, wait = 60 } = {}) {
  if (!saved) return true
  if (saved[4] !== figure[4] && done !== figure[4]) return true
  return (saved[0] !== figure[0] || saved[1] !== figure[1]) && Math.abs(figure[3] - saved[3]) >= wait
}

// The days as points for the chart, with the total as it is now at the end.
export const pointsOf = (days, now) => Object.entries({ ...days, ...(now ? { [now.day]: now.figure } : {}) })
  .map(([d, [own, owe, fx]]) => ({ d, own, owe, fx, total: own - owe })).sort((a, b) => (a.d < b.d ? -1 : 1))
// The last point from at least so many days ago, or else the first.
export const pointBefore = (points, today, ago) => points.findLast((p) => daysFrom(p.d, today) >= ago) || points[0]
