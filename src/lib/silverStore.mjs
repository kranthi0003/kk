// Where the silver on the Gold page (#/gold) is kept in this browser. It has a key
// of its own, because a tab that's still open from before there was any would drop
// it from the album's. The page's backup files have both (goldStore.mjs). If someone
// links their devices, sync.js reads and writes the records through here too.
import { cleanSilver } from './silver.mjs'

const KEY = 'kk_silver_v1'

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
  try { state = cleanSilver(JSON.parse(raw)) } catch {}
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

// The newer of what this tab holds and what's saved. Another tab may have added
// something since, and saving over it would lose it.
export function newest(state, store = area()) {
  const { state: saved } = loadState(store)
  return saved && saved.changedAt > state.changedAt ? saved : state
}

// Tells this tab when another one changes the records. A phone can freeze a tab,
// and then it hears nothing, so it looks again when it's back.
export function onStateChange(fn) {
  const heard = (e) => { if (e.key === KEY || e.key === null) fn(loadState().state) }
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
