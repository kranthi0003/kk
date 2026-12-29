// Where the Bitcoin page (#/bitcoin) keeps its records in this browser, and the
// backup files the visitor downloads. If someone links their devices, sync.js
// reads and writes the records through here too, and sends them on encrypted.
//
// The format is the one the page has always used, so older records and older
// backups open here, and a backup made here opens in an older copy of the page.
import { cleanEntry, isIso, list, localIso, num, reviewOf, reviewYear, tickKey } from './btcLedger.mjs'

const STORE = 'btc_ledger_v1'
const PREV = 'btc_ledger_v1_prev'
const LEGACY = 'sk_state_v1'
const KIND = 'ledger-backup'

export const blank = () => ({ v: 1, entries: [], ticks: {}, plan: {}, proj: {}, cycle: null, quote: null, manual: null, feedOff: false, view: 'today' })

// Anything read from storage or a file goes through here, so the page only ever
// sees well-formed records.
function normalise(raw) {
  const b = blank()
  if (!raw || typeof raw !== 'object') return b
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
  return {
    ...b, ...raw,
    entries: list(raw.entries).filter((e) => e && typeof e === 'object').map(cleanEntry),
    ticks: obj(raw.ticks), plan: obj(raw.plan), proj: obj(raw.proj),
    cycle: raw.cycle && typeof raw.cycle === 'object' ? { high: num(raw.cycle.high), at: String(raw.cycle.at || ''), used: obj(raw.cycle.used) } : null,
    quote: raw.quote && num(raw.quote.price) > 0 ? raw.quote : null,
    manual: raw.manual && num(raw.manual.price) > 0 ? raw.manual : null,
    feedOff: !!raw.feedOff,
    oldKey: typeof raw.oldKey === 'string' ? raw.oldKey : undefined,
  }
}

// What's typed in Settings and Projections belongs to the plan it was typed
// under. A new one (plan.version in the payload) starts without it, or it would
// be hidden by numbers meant for the last. These stay, as they're as true as
// before: what the starting stack cost and whether it counts, and when to move
// coins or stop saving up. Entries are never touched.
export const STAYS = ['openLocal', 'openOff', 'openUnits', 'openWhere', 'threshold', 'capMonths']
export function forPlan(st, data) {
  const version = num(data.plan.version, 1)
  if (num(st.planFor, 1) === version) return st
  // Reviews used to be ticked off by the plan's year. The day of a tick says
  // which calendar year it was for.
  const review = reviewOf(data)
  const ticks = Object.entries(st.ticks).map(([key, day]) => {
    const [id, year, ...item] = key.split(':')
    return [review && id === review.id && year?.length < 4 && isIso(day) ? tickKey(review, item.join(':'), reviewYear(review.month, day)) : key, day]
  })
  return {
    ...st, planFor: version, ticks: Object.fromEntries(ticks),
    plan: Object.fromEntries(Object.entries(st.plan).filter(([k]) => STAYS.includes(k))),
    proj: st.proj.log ? { log: st.proj.log } : {},
  }
}

// Null when the browser blocks storage: what's written to the stand-in the site
// then uses (storage.js) is gone when the tab closes.
const area = () => {
  try {
    const store = globalThis.localStorage
    return store && !store.standIn ? store : null
  } catch { return null }
}

// { st, trouble, found }. Records that can't be read are set aside, not lost.
export function loadState(store = area()) {
  let raw = null
  try {
    if (!store) return { st: blank(), trouble: 'blocked' }
    raw = store.getItem(STORE)
  } catch { return { st: blank(), trouble: 'blocked' } }
  if (!raw) return { st: blank(), trouble: '' }
  try {
    const saved = JSON.parse(raw)
    return { st: normalise(saved), trouble: '', found: Array.isArray(saved?.entries) }
  } catch {
    setAside(raw, store)
    return { st: blank(), trouble: 'unreadable' }
  }
}

// One copy of what couldn't be read, made before anything is saved over it.
function setAside(raw, store) {
  try {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i)
      if (k.startsWith(`${STORE}_orphan_`) && store.getItem(k) === raw) return
    }
    store.setItem(`${STORE}_orphan_${Date.now()}`, raw)
  } catch {}
}

export function saveState(st, store = area()) {
  try {
    store.setItem(STORE, JSON.stringify(st))
    return true
  } catch { return false }
}

// The newer of what this tab holds and what's saved. Another tab may have
// logged something since, and saving over it would lose it.
export function newest(st, store = area()) {
  let saved = null
  try { saved = JSON.parse(store.getItem(STORE)) } catch {}
  return saved && num(saved.changedAt) > num(st.changedAt) ? normalise(saved) : st
}

// Tells this tab when another one changes the records. A phone can freeze a
// tab, and then it hears nothing, so it looks again when it's back.
export function onStateChange(fn) {
  const heard = (e) => { if (e.key === STORE || e.key === null) fn(loadState().st) }
  const back = () => { const { st, found } = loadState(); if (found && document.visibilityState === 'visible') fn(st) }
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
export function backupFile(st, name, at = Date.now()) {
  const { oldKey, ...state } = st // the key to old records never leaves this browser
  return {
    name: `${name}-backup-${localIso(new Date(at))}.json`,
    text: JSON.stringify({ kind: KIND, v: 2, at: new Date(at).toISOString(), state: { ...state, backupAt: at } }),
  }
}

// { st, at } from a backup file, or { error }: 'format' for some other file,
// 'locked' for one sealed before 24 Nov 2026 with no key here yet,
// 'key' when the key here doesn't fit it.
export async function readBackup(text, oldKey) {
  let box = null
  try { box = JSON.parse(text) } catch {}
  if (box?.kind !== KIND) return { error: 'format' }
  const at = Number.isNaN(Date.parse(box.at)) ? null : new Date(box.at)
  if (box.state && typeof box.state === 'object') return { st: normalise(box.state), at }
  if (!box.iv || !box.ct) return { error: 'format' }
  if (!oldKey) return { error: 'locked' }
  try { return { st: normalise(await openSealed(oldKey, box)), at } } catch { return { error: 'key' } }
}

// What a restore replaced, so it can be undone.
export function keepPrevious(st, store = area()) {
  try { store.setItem(PREV, JSON.stringify(st)) } catch {}
}
export function takePrevious(store = area()) {
  try {
    const raw = store.getItem(PREV)
    if (!raw) return null
    const st = normalise(JSON.parse(raw))
    store.removeItem(PREV)
    return st
  } catch { return null }
}

// ── Records from before 24 Nov 2026 ───────────────────────────────────────
// The page had another password then, and saved its records AES-GCM sealed,
// with a random key kept inside the old encrypted plan (stackPayload.js, loaded
// only for this). Opening them needs that older password once, or the unlock key
// the old page left in IndexedDB when "Keep this device unlocked" was on.
const enc = new TextEncoder()
const dec = new TextDecoder()
const fromB64 = (value) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
const oldPlan = () => import('./stackPayload.js').then((m) => m.STACK_PAYLOAD)

async function oldStateKey(key, P) {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(P.iv) }, key, fromB64(P.ct))
  const { stateKey } = JSON.parse(dec.decode(plain))
  if (!stateKey) throw new Error('No key in the old plan')
  return stateKey
}
export async function oldKeyFromPassword(passphrase, P) {
  P ||= await oldPlan()
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(P.salt), iterations: P.iter || 200000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
  )
  return oldStateKey(key, P)
}
async function openSealed(stateKey, box) {
  const key = await crypto.subtle.importKey('raw', fromB64(stateKey), 'AES-GCM', false, ['decrypt'])
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.ct))
  return JSON.parse(dec.decode(plain))
}
function vault(mode, act) {
  return new Promise((resolve) => {
    let req
    try { req = indexedDB.open('sk-vault', 1) } catch { resolve(null); return }
    req.onupgradeneeded = () => req.result.createObjectStore('keys')
    req.onerror = () => resolve(null)
    req.onblocked = () => resolve(null)
    req.onsuccess = () => {
      const db = req.result
      try {
        const tx = db.transaction('keys', mode)
        const r = act(tx.objectStore('keys'))
        tx.oncomplete = () => { db.close(); resolve(mode === 'readonly' ? r.result ?? null : true) }
        tx.onabort = () => { db.close(); resolve(null) }
      } catch { db.close(); resolve(null) }
    }
  })
}
export async function oldKeyRemembered() {
  const key = await Promise.race([vault('readonly', (s) => s.get('k')), new Promise((r) => setTimeout(() => r(null), 1500))])
  if (!key) return ''
  try { return await oldStateKey(key, await oldPlan()) } catch { return '' }
}
export const hasOld = (store = area()) => { try { return !!store.getItem(LEGACY) } catch { return false } }

// Opens the old records without moving them. Null when there's nothing to open.
export async function openOld(oldKey, store = area()) {
  const box = JSON.parse(store.getItem(LEGACY) || 'null')
  return box?.iv && box.ct ? normalise(await openSealed(oldKey, box)) : null
}
// Once they're safely in the new records: the sealed original stays aside on
// this device as a fallback, and the remembered key goes.
export function retireOld(store = area()) {
  try {
    const raw = store.getItem(LEGACY)
    if (raw) { store.setItem(`${LEGACY}_moved`, raw); store.removeItem(LEGACY) }
  } catch {}
  vault('readwrite', (s) => s.delete('k'))
}

// Earlier records join today's: entries and ticks are combined, and settings
// already made here win.
export function mergeStates(cur, old) {
  const ids = new Set(cur.entries.map((e) => e.id))
  const some = (o) => o && Object.keys(o).length > 0
  return {
    ...old, ...cur,
    entries: [...old.entries.filter((e) => !ids.has(e.id)), ...cur.entries],
    ticks: { ...old.ticks, ...cur.ticks },
    plan: some(cur.plan) ? cur.plan : old.plan,
    proj: some(cur.proj) ? cur.proj : old.proj,
    cycle: cur.cycle || old.cycle,
    backupAt: Math.max(num(cur.backupAt), num(old.backupAt)) || undefined,
  }
}
