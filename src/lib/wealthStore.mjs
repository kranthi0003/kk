// Where the Wealth page (#/wealth) keeps its records in this browser, and the
// backup files the visitor downloads. If someone links their devices, sync.js reads
// and writes the records through here too, and sends them on encrypted. What Gold,
// Bitcoin and US stocks are worth isn't in them: that's worked out every time.
import { num } from './btcLedger.mjs'
import { readFunds } from './funds.mjs'
import { cleanDays, cleanEntry } from './wealth.mjs'

const KEY = 'kk_wealth_v1'
const PRICES = 'kk_wealth_prices_v1'
const BACKUP = 'kk-wealth'
const MOST = 1000 // entries

// `days` is the total so far, a figure for each day (wealth.mjs), and `apart` the
// entries that were looked at since silver comes in from the Gold page, and aren't
// the same silver. It's undefined in records an older page saved. Two things each device keeps to itself: `hidden`, whether the
// amounts are, and `none`, the other pages someone has said they have nothing on.
export const blank = () => ({ v: 1, entries: [], days: {}, apart: [], hidden: false, none: [], backupAt: 0, changedAt: 0 })

// Records read from storage or a file, or null if that isn't what they are.
function clean(raw) {
  if (!raw || !Array.isArray(raw.entries)) return null
  const ids = new Set()
  const entries = raw.entries.filter((e) => e && typeof e === 'object').map(cleanEntry).filter((e) => !ids.has(e.id) && ids.add(e.id)).slice(0, MOST)
  const apart = Array.isArray(raw.apart) ? entries.map((e) => e.id).filter((id) => raw.apart.includes(id)) : undefined
  return { ...blank(), entries, days: cleanDays(raw.days), apart, hidden: raw.hidden === true, none: ['gold', 'btc', 'us'].filter((id) => Array.isArray(raw.none) && raw.none.includes(id)), backupAt: num(raw.backupAt), changedAt: num(raw.changedAt) }
}

// Null when the browser blocks storage: what's written to the stand-in the site
// then uses (storage.js) is gone when the tab closes.
const area = () => {
  try {
    const store = globalThis.localStorage
    return store && !store.standIn ? store : null
  } catch { return null }
}

// { state, trouble }. Records that can't be read are set aside, not lost.
export function loadState(store = area()) {
  let raw = null
  try {
    if (!store) return { state: null, trouble: 'blocked' }
    raw = store.getItem(KEY)
  } catch { return { state: null, trouble: 'blocked' } }
  if (!raw) return { state: null, trouble: '' }
  let state = null
  try { state = clean(JSON.parse(raw)) } catch {}
  if (state) return { state, trouble: '' }
  try { store.setItem(`${KEY}_unreadable`, raw) } catch {}
  return { state: null, trouble: 'unreadable' }
}

export function saveState(state, store = area()) {
  try {
    store.setItem(KEY, JSON.stringify(state))
    return true
  } catch { return false }
}

// The newer of what this tab holds and what's saved. Another tab may have saved
// something since, and saving over it would lose it.
export function newest(state, store = area()) {
  const { state: saved } = loadState(store)
  return saved && saved.changedAt > state.changedAt ? saved : state
}

// Tells this tab when another one changes the records. A phone can freeze a
// tab, and then it hears nothing, so it looks again when it's back.
export function onStateChange(fn) {
  const heard = (e) => { if (e.key === KEY || e.key === null) fn(loadState().state || blank()) }
  const back = () => { const { state } = loadState(); if (state && document.visibilityState === 'visible') fn(state) }
  window.addEventListener('storage', heard)
  window.addEventListener('pageshow', back)
  document.addEventListener('visibilitychange', back)
  return () => {
    window.removeEventListener('storage', heard)
    window.removeEventListener('pageshow', back)
    document.removeEventListener('visibilitychange', back)
  }
}

// ── Backup files ───────────────────────────────────────────────────────────
export const backupText = (state, at = new Date()) =>
  JSON.stringify({ app: BACKUP, v: 1, at: at.toISOString(), state: { ...state, backupAt: at.getTime() } }, null, 2)

export function readBackup(text) {
  let box = null
  try { box = JSON.parse(text) } catch {}
  const state = box?.app === BACKUP ? clean(box.state) : null
  if (!state) return { error: "That file isn't a backup from this page." }
  return { state, at: Number.isNaN(Date.parse(box.at)) ? null : new Date(box.at) }
}

// ── The last prices that loaded ────────────────────────────────────────────
// Bitcoin's, and those of the funds that are held, for when they can't be reached.
// Gold's and the US stocks' are kept by their own pages.
const kept = (store) => { try { return JSON.parse(store.getItem(PRICES)) || {} } catch { return {} } }
function keep(part, store) {
  try { store.setItem(PRICES, JSON.stringify({ ...kept(store), ...part })) } catch {}
}
export const keepQuote = ({ price, local, fx, high, highAt, at }, store = area()) => keep({ btc: { price, local, fx, high, highAt, at } }, store)
export const keptQuote = (store = area()) => { const { btc } = kept(store); return num(btc?.price) > 0 && num(btc.at) > 0 ? btc : null }
export const keepFunds = (funds, store = area()) => keep({ funds: funds.map((f) => [f.code, f.name, f.price, f.day]) }, store)
export const keptFunds = (store = area()) => readFunds(kept(store))
