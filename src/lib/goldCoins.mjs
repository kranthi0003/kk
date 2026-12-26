// The gold album (#/gold): its data model and the maths behind the page. An
// album is a list of purchases; coins are numbered in the order they were
// added. Plain functions, so `node --test` can check them. Where it's all kept
// is goldStore.mjs, and where the price comes from is goldPrice.mjs.

export const GOAL = 100 // coins in an album
export const SET = 10 // coins in a set
export const MAX_COINS = 1000
export const MILESTONES = [25, 50, 75, 100]
// 22K coins carry the 916 hallmark: 91.6% of what the same weight of 24K is worth.
export const FINENESS = { 22: 0.916, 24: 1 }
export const GST = 0.03
// India's import duty on gold since 13 May 2026: 10% basic customs duty and
// 5% AIDC (CBIC notifications 15/2026 and 16/2026-Customs).
export const DUTY = 15

const DAY = 86400000
const pad = (n) => String(n).padStart(2, '0')
export const dayKey = (t = new Date()) => `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
const utc = (key) => Date.parse(`${key}T00:00:00Z`)
export const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
  && !Number.isNaN(utc(v)) && new Date(utc(v)).toISOString().slice(0, 10) === v
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / DAY)
export const addDays = (key, n) => new Date(utc(key) + n * DAY).toISOString().slice(0, 10)

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

// Reads a number the way people type rupees: "₹11,900", "11 900", "11900.50".
// Blank or unreadable is null, never zero.
export function readNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  const s = String(v ?? '').replace(/rs\.?|inr|[₹,\s_]/gi, '')
  if (!/^\d*\.?\d+$|^\d+\.$/.test(s)) return null
  return Number(s)
}

// ── Records ────────────────────────────────────────────────────────────────
// A purchase: n coins at the same price on the same day. `paid` is for one
// coin and null when it isn't known; `date` is '' when it isn't.
export function cleanEntry(raw) {
  if (!raw || typeof raw !== 'object') return null
  const n = Math.floor(Number(raw.n))
  if (!(n >= 1)) return null
  const paid = raw.paid === '' ? null : readNumber(raw.paid)
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 40) : newId(),
    n: Math.min(n, MAX_COINS),
    paid: paid !== null && paid >= 0 && paid < 1e8 ? paid : null,
    date: isDay(raw.date) ? raw.date : '',
    karat: Number(raw.karat) === 24 ? 24 : 22,
    note: typeof raw.note === 'string' ? raw.note.slice(0, 200) : '',
  }
}

export const emptyAlbum = () => ({ v: 1, started: false, entries: [], duty: DUTY, own: null, sound: false, backupAt: 0 })

// Anything read from storage or a backup file goes through here, so the page
// only ever sees well-formed records. Returns null if it isn't an album.
export function cleanAlbum(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.entries)) return null
  const seen = new Set()
  const entries = []
  let room = MAX_COINS
  for (const item of raw.entries) {
    const e = cleanEntry(item)
    if (!e || !room) continue
    if (seen.has(e.id)) e.id = newId()
    seen.add(e.id)
    e.n = Math.min(e.n, room)
    room -= e.n
    entries.push(e)
  }
  const duty = readNumber(raw.duty)
  const ownRate = readNumber(raw.own?.rate)
  return {
    ...emptyAlbum(),
    started: !!raw.started || entries.length > 0,
    entries,
    duty: duty !== null && duty <= 100 ? duty : DUTY,
    own: ownRate > 0 && isDay(raw.own.on) ? { rate: ownRate, karat: Number(raw.own.karat) === 24 ? 24 : 22, on: raw.own.on } : null,
    sound: !!raw.sound,
    backupAt: Number(raw.backupAt) > 0 ? Number(raw.backupAt) : 0,
  }
}

export const countCoins = (entries) => entries.reduce((s, e) => s + e.n, 0)

// Every coin with its number, in album order.
export function coinsOf(entries) {
  const out = []
  for (const e of entries) for (let k = 0; k < e.n; k++) out.push({ no: out.length + 1, entry: e, karat: e.karat })
  return out
}

// Makes one coin its own purchase, so it can have its own price and date. The
// rest of the purchase stays around it and no coin changes its number.
export function splitOut(entries, no) {
  let at = 0
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]
    if (no > at + e.n) { at += e.n; continue }
    if (e.n === 1) return { entries, id: e.id }
    const before = no - at - 1
    const after = e.n - before - 1
    const one = { ...e, id: newId(), n: 1 }
    const parts = [
      before && { ...e, n: before },
      one,
      after && { ...e, id: before ? newId() : e.id, n: after },
    ].filter(Boolean)
    return { entries: [...entries.slice(0, i), ...parts, ...entries.slice(i + 1)], id: one.id }
  }
  return { entries, id: null }
}

// ── Rates and totals ───────────────────────────────────────────────────────
// What a gram is worth in India, by purity. `world` is the international price
// of a gram of pure gold in rupees. A rate typed in for today wins over the
// estimate; one from another day doesn't. Rates are whole rupees, so the total
// is exactly the number of coins times the rate on the page.
export function ratesFor({ world, duty = DUTY, own = null, today }) {
  if (own && own.on === today) {
    const pure = own.rate / FINENESS[own.karat]
    return { 22: Math.round(pure * FINENESS[22]), 24: Math.round(pure * FINENESS[24]), own: true }
  }
  if (!(world > 0)) return null
  const pure = world * (1 + duty / 100)
  return { 22: Math.round(pure * FINENESS[22]), 24: Math.round(pure), own: false }
}

// The premium over the world price that a typed-in rate works out to, as a
// percentage, so the estimate can follow someone's own shop from then on.
export function premiumOf(rate, karat, world) {
  if (!(rate > 0) || !(world > 0)) return null
  return Math.round((rate / FINENESS[karat] / world - 1) * 1000) / 10
}

// Coins without a price count towards the value, but not towards the gain.
export function totals(entries, rates) {
  let coins = 0, value = 0, priced = 0, cost = 0, pricedValue = 0
  for (const e of entries) {
    const now = rates ? rates[e.karat] * e.n : 0
    coins += e.n
    value += now
    if (e.paid !== null) {
      priced += e.n
      cost += e.paid * e.n
      pricedValue += now
    }
  }
  const gain = rates && priced ? pricedValue - cost : null
  return {
    coins, priced, cost, unpriced: coins - priced,
    value: rates ? value : null,
    gain, gainPct: gain !== null && cost > 0 ? (gain / cost) * 100 : null,
  }
}

// ── From the purchases ─────────────────────────────────────────────────────
// When the album fills up at the pace so far. The first purchase only starts
// the clock, so there's no pace until a second one and a month have passed.
export function paceOf(entries, today, goal = GOAL) {
  const dated = entries.filter((e) => e.date && e.date <= today)
  const left = goal - countCoins(entries)
  if (left <= 0 || dated.length < 2) return null
  const first = dated.reduce((m, e) => (e.date < m ? e.date : m), today)
  const days = daysBetween(first, today)
  const added = countCoins(dated.filter((e) => e.date > first))
  if (days < 30 || !added) return null
  const wait = Math.ceil((left * days) / added)
  if (wait > 365 * 40) return null
  return { perMonth: (added / days) * 30.44, wait, on: addDays(today, wait), since: first, added }
}

// The lowest price paid for a coin, once there are two prices to compare.
export function cheapestOf(entries) {
  const priced = entries.filter((e) => e.paid !== null)
  if (new Set(priced.map((e) => e.paid)).size < 2) return null
  const best = priced.reduce((m, e) => (e.paid < m.paid ? e : m))
  let no = 1
  for (const e of entries) { if (e === best) break; no += e.n }
  return { entry: best, no }
}

export const averagePaid = (entries) => {
  const priced = entries.filter((e) => e.paid !== null)
  return priced.length ? priced.reduce((s, e) => s + e.paid * e.n, 0) / countCoins(priced) : null
}

// What the coins still missing would cost at today's rate, GST included and
// the maker's charge not, since that differs by shop.
export const restCost = (left, rate) => (left > 0 && rate > 0 ? Math.round(left * rate * (1 + GST)) : null)

// ── Sets and badges ────────────────────────────────────────────────────────
// How full each set of the album is: ten sets of ten, `album` 0 being the
// first hundred coins. `done` is the day a full set was finished, when every
// coin in it has a date.
export function setsOf(entries, album = 0) {
  const coins = coinsOf(entries).slice(album * GOAL, (album + 1) * GOAL)
  return Array.from({ length: GOAL / SET }, (_, i) => {
    const mine = coins.slice(i * SET, (i + 1) * SET)
    const full = mine.length === SET
    return {
      set: i, have: mine.length, full,
      done: full && mine.every((c) => c.entry.date) ? mine.reduce((m, c) => (c.entry.date > m ? c.entry.date : m), '') : '',
    }
  })
}

// What was finished by going from `before` coins to `after`.
export function reached(before, after) {
  const sets = []
  for (let n = SET; n <= after; n += SET) if (n > before) sets.push(n / SET - 1)
  return { sets, milestones: MILESTONES.filter((m) => m > before && m <= after) }
}

// Which album (hundred) is open: the one the last coin went into. A full album
// stays open until the next coin starts another.
export const albumOf = (coins) => Math.max(0, Math.ceil(coins / GOAL) - 1)
