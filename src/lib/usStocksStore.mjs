// Where the US stocks page (#/us-stocks) keeps its records in this browser, and
// the backup files the visitor downloads. If someone links their devices, sync.js
// reads and writes the records through here too, and sends them on encrypted.
import { cleanEntry, readPrices } from './usStocks.mjs'
import { clamp, num } from './btcLedger.mjs'

const KEY = 'kk_us_stocks_v1'
const PRICES = 'kk_us_stocks_prices_v1'
const BACKUP = 'kk-us-stocks'

// `pace` holds what was changed under "Where it's heading": a monthly amount and
// the currency it was typed in, how much it goes up each year, and how many years
// to look ahead.
export const blank = () => ({ v: 1, entries: [], pace: {}, sound: false, backupAt: 0, changedAt: 0 })

// Records read from storage or a file, or null if that isn't what they are.
function clean(raw) {
  if (!raw || !Array.isArray(raw.entries)) return null
  const ids = new Set()
  const entries = raw.entries.filter((e) => e && typeof e === 'object').map(cleanEntry).filter((e) => !ids.has(e.id) && ids.add(e.id))
  const limits = { monthly: [0, 1e7], raise: [-0.5, 1], years: [1, 40] }
  const pace = Object.fromEntries(Object.entries(limits).filter(([k]) => Number.isFinite(raw.pace?.[k])).map(([k, [lo, hi]]) => [k, clamp(raw.pace[k], lo, hi)]))
  if (pace.monthly !== undefined) pace.unit = raw.pace.unit === 'inr' ? 'inr' : 'usd'
  return { ...blank(), entries, pace, sound: raw.sound === true, backupAt: num(raw.backupAt), changedAt: num(raw.changedAt) }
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

// The newer of what this tab holds and what's saved. Another tab may have
// logged something since, and saving over it would lose it.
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
// Only the newest closes, for when the price file can't be reached.
export function keepPrices(prices, store = area()) {
  const funds = Object.fromEntries(Object.entries(prices.funds).map(([id, f]) => [id, { close: f.close.slice(-2), splits: f.splits }]))
  try { store.setItem(PRICES, JSON.stringify({ funds, inr: prices.inr.slice(-1) })) } catch {}
}
export function keptPrices(store = area()) {
  try { return readPrices(JSON.parse(store.getItem(PRICES))) } catch { return null }
}
