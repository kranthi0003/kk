// The gold album (#/gold): its data model and the maths behind the page. An
// album is a list of purchases; coins are numbered in the order they were
// added. Plain functions, so `node --test` can check them. Where it's all kept
// is goldStore.mjs, and where the price comes from is goldPrice.mjs.

export const GOAL = 100 // coins in an album
export const SET = 10 // coins in a set
export const MAX_COINS = 1000
const HOLD = 5000 // coins the page will read: two devices can each have added up to the limit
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

// Which coins of its purchase an entry holds, counting from 0. That's the first
// n unless the id says otherwise: `abc+5` starts at the sixth coin, and
// `abc+0-3.5` holds the first four and goes on from the sixth. So a coin stays
// the same coin on every device, however its purchase was split up since.
const PART = /^(.+?)\+(\d+(?:-\d+)?(?:\.\d+(?:-\d+)?)*)$/
export const purchaseOf = (id) => id.match(PART)?.[1] ?? id
export function placesOf(e) {
  const runs = (e.id.match(PART)?.[2] ?? '0').split('.').map((r) => r.split('-').map(Number))
  const out = []
  runs.forEach(([from, to = from], i) => {
    const end = i === runs.length - 1 ? Infinity : to
    for (let k = from; k <= end && out.length < e.n; k++) out.push(k)
  })
  for (let k = Math.max(...out) + 1; out.length < e.n; k++) out.push(k)
  return out
}
// The entries that hold these coins of a purchase: one, unless its id would get
// too long to say which.
export function entriesFor(purchase, places, like) {
  const runs = []
  for (const k of places) {
    const run = runs.at(-1)
    if (run && run[1] === k - 1) run[1] = k
    else runs.push([k, k])
  }
  const says = runs.map(([a, b], i) => (i === runs.length - 1 || a === b ? a : `${a}-${b}`)).join('.')
  const id = says === '0' ? purchase : `${purchase}+${says}`
  if (id.length <= 40 || runs.length === 1) return [{ ...like, id, n: places.length }]
  const cut = places.indexOf(runs[Math.ceil(runs.length / 2)][0])
  return [...entriesFor(purchase, places.slice(0, cut), like), ...entriesFor(purchase, places.slice(cut), like)]
}

export const emptyAlbum = () => ({ v: 1, started: false, entries: [], duty: DUTY, own: null, sound: false, backupAt: 0 })

// Anything read from storage or a backup file goes through here, so the page
// only ever sees well-formed records. Returns null if it isn't an album.
export function cleanAlbum(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.entries)) return null
  const last = new Map() // the last coin seen of each purchase
  const entries = []
  let room = HOLD
  for (const item of raw.entries) {
    const e = cleanEntry(item)
    if (!e || !room) continue
    e.n = Math.min(e.n, room)
    room -= e.n
    // The parts of a purchase stand together, in order. One that doesn't fit is a purchase of its own.
    const from = purchaseOf(e.id)
    const near = entries.length > 0 && purchaseOf(entries.at(-1).id) === from
    if (last.has(from) && !(near && placesOf(e)[0] > last.get(from))) {
      let k = 2
      while (last.has(`${from.slice(0, 34)}~${k}`)) k++
      e.id = `${from.slice(0, 34)}~${k}`
    }
    last.set(purchaseOf(e.id), placesOf(e).at(-1))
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

// Where coin `no` is: its entry, and its place in it.
function find(entries, no) {
  let at = 0
  for (let i = 0; i < entries.length; i++) {
    if (no <= at + entries[i].n) return { i, e: entries[i], k: no - at - 1 }
    at += entries[i].n
  }
  return null
}

// Gives one coin an entry of its own, so it can have its own price and date.
// The rest of the purchase stays around it and no coin changes its number.
export function splitOut(entries, no) {
  const { i, e, k } = find(entries, no) || {}
  if (!e) return { entries, id: null }
  if (e.n === 1) return { entries, id: e.id }
  const places = placesOf(e)
  const [one] = entriesFor(purchaseOf(e.id), [places[k]], e)
  const parts = [places.slice(0, k), places.slice(k + 1)].map((some) => (some.length ? entriesFor(purchaseOf(e.id), some, e) : []))
  return { entries: [...entries.slice(0, i), ...parts[0], one, ...parts[1], ...entries.slice(i + 1)], id: one.id }
}

// Takes out one coin, and only that one.
export function takeOut(entries, no) {
  const { i, e, k } = find(entries, no) || {}
  if (!e) return entries
  const rest = placesOf(e).filter((_, j) => j !== k)
  return [...entries.slice(0, i), ...(rest.length ? entriesFor(purchaseOf(e.id), rest, e) : []), ...entries.slice(i + 1)]
}

// Changes an entry. More coins go on after the last one its purchase has, and
// every coin that was there keeps its place and its number.
export function editEntry(entries, id, patch) {
  const i = entries.findIndex((e) => e.id === id)
  if (i < 0) return entries
  const next = { ...entries[i], ...patch, id }
  const from = purchaseOf(id)
  const places = placesOf(entries[i]).slice(0, next.n)
  const more = next.n - places.length
  let last = i
  while (last + 1 < entries.length && purchaseOf(entries[last + 1].id) === from) last++
  const end = placesOf(entries[last])
  const extra = Array.from({ length: more }, (_, k) => end.at(-1) + 1 + k)
  if (last === i || !more) return [...entries.slice(0, i), ...entriesFor(from, [...places, ...extra], next), ...entries.slice(i + 1)]
  const like = (e) => JSON.stringify([e.paid, e.date, e.karat, e.note])
  const tail = like(entries[last]) === like(next) ? entriesFor(from, [...end, ...extra], entries[last]) : [entries[last], ...entriesFor(from, extra, next)]
  return [...entries.slice(0, i), ...entriesFor(from, places, next), ...entries.slice(i + 1, last), ...tail, ...entries.slice(last + 1)]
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
