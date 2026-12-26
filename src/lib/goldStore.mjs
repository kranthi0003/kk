// Where the gold album (#/gold) is kept, and the only file that knows. Coins
// stay in this browser's localStorage and in backup files the visitor
// downloads; nothing is sent anywhere. To sync the album or make it public,
// change this file and nothing else.
import { cleanAlbum } from './goldCoins.mjs'

const KEY = 'kk_gold_v1'
const PRICE_KEY = 'kk_gold_price_v1'
const BACKUP = 'kk-gold-album'

// Null when the browser blocks storage: what's written to the stand-in the site
// then uses (storage.js) is gone when the tab closes.
const area = () => {
  try {
    const store = globalThis.localStorage
    return store && !store.standIn ? store : null
  } catch { return null }
}

// { album, trouble }. Records that can't be read are set aside, not overwritten.
export function loadAlbum(store = area()) {
  let raw = null
  try {
    if (!store) return { album: null, trouble: 'blocked' }
    raw = store.getItem(KEY)
  } catch { return { album: null, trouble: 'blocked' } }
  if (!raw) return { album: null, trouble: '' }
  let album = null
  try { album = cleanAlbum(JSON.parse(raw)) } catch {}
  if (album) return { album, trouble: '' }
  try { store.setItem(`${KEY}_unreadable`, raw) } catch {}
  return { album: null, trouble: 'unreadable' }
}

export function saveAlbum(album, store = area()) {
  try {
    store.setItem(KEY, JSON.stringify(album))
    return true
  } catch { return false }
}

// Tells this tab when another one changes the album.
export function onAlbumChange(fn) {
  const heard = (e) => {
    if (e.key !== KEY && e.key !== null) return
    fn(loadAlbum().album)
  }
  window.addEventListener('storage', heard)
  return () => window.removeEventListener('storage', heard)
}

// ── Backup files ───────────────────────────────────────────────────────────
export const backupText = (album, at = new Date()) =>
  JSON.stringify({ app: BACKUP, v: 1, at: at.toISOString(), album: { ...album, backupAt: at.getTime() } }, null, 2)

export function readBackup(text) {
  let box = null
  try { box = JSON.parse(text) } catch {}
  const album = box?.app === BACKUP ? cleanAlbum(box.album) : null
  if (!album) return { error: "That file isn't a backup from this page." }
  return { album, at: Number.isNaN(Date.parse(box.at)) ? null : new Date(box.at) }
}

// ── The last gold price that loaded ────────────────────────────────────────
export function loadPrice(store = area()) {
  try {
    const p = JSON.parse(store.getItem(PRICE_KEY))
    return p && p.world > 0 && p.at > 0 && typeof p.day === 'string' ? p : null
  } catch { return null }
}

export function savePrice(price, store = area()) {
  try { store.setItem(PRICE_KEY, JSON.stringify(price)) } catch {}
}
