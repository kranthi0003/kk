import { useEffect, useRef, useSyncExternalStore } from 'react'
import { SUPABASE_KEY, SUPABASE_URL } from './supabase'
import { LINK, createSync } from './syncEngine.mjs'
import { codeTaken, codeWaiting } from './syncLink'

// Runs the sync engine while a page that syncs is open: when it opens, when
// someone comes back to it, soon after a change, and now and then while it's on
// screen. A browser that isn't linked never contacts the database.
const SOON = 700 // after a change
const LOOK = 10000 // while the page is on screen
const RETRY = [4000, 15000, 60000, 300000] // after a failure

const area = () => {
  try {
    const store = globalThis.localStorage
    return store && !store.standIn ? store : null
  } catch { return null }
}

async function call(what, args) {
  const body = JSON.stringify(args)
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/kk_sync_${what}`, {
    method: 'POST', body, headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
    cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(20000),
    keepalive: body.length < 60000, // so it still goes out if the tab closes
  })
  if (r.status === 404) throw Object.assign(new Error('Sync: the database has no sync functions'), { why: 'unset' })
  if (!r.ok) throw new Error(`Sync: the database answered ${r.status}`)
  return r.json()
}

const listeners = new Set()
const pages = new Map() // the open page: what it does with records that come in, and how it fits old ones to today's plan
let view = null
let timer = 0
let running = null
let again = false
let fails = 0

const redraw = () => { view = null; listeners.forEach((fn) => fn()) }
const engine = createSync({
  store: area(), call, changed: redraw, tell: (id, state) => pages.get(id)?.take(state), fit: (id, state) => pages.get(id)?.fit?.(state) ?? state,
  // One tab at a time. A phone can freeze a tab in the middle of its turn, so
  // the others don't wait for long: going together is slower, not unsafe.
  alone: (fn) => (navigator.locks && AbortSignal.timeout ? navigator.locks.request('kk-sync', { signal: AbortSignal.timeout(8000) }, fn).catch(fn) : fn()),
})
function look() {
  if (view) return view
  const now = engine.look()
  const first = Object.values(now.books).some((b) => !b.joined || !b.at)
  view = { ...now, syncing: !!running && first, able: !!area() } // later rounds go by without a word
  return view
}

function plan() {
  clearTimeout(timer)
  if (!pages.size || document.visibilityState === 'hidden' || !look().on) return
  const all = Object.values(look().books)
  const held = Math.max(0, ...all.filter((b) => b.ahead && b.hold > Date.now()).map((b) => b.hold - Date.now()))
  const failing = all.some((b) => b.trouble)
  timer = setTimeout(round, failing ? RETRY[Math.min(fails, RETRY.length) - 1] || RETRY[0] : held ? held + 100 : LOOK, failing || held ? undefined : [...pages.keys()])
}
// Every page's records, or only those of the pages in `ids`.
function round(ids) {
  clearTimeout(timer)
  if (running) { again = true; return running }
  if (!look().on) return Promise.resolve()
  running = engine.run(ids).finally(() => {
    running = null
    fails = Object.values(look().books).some((b) => b.trouble) ? fails + 1 : 0
    redraw()
    if (again) { again = false; round() } else plan()
  })
  redraw()
  return running
}
const soon = () => { clearTimeout(timer); timer = setTimeout(round, SOON) }
// One round for a page that opens, also when it shows several pages' records.
let opening = false
function onOpen() {
  if (opening) return
  opening = true
  queueMicrotask(() => { opening = false; if (pages.size) round() })
}

function onShow() {
  if (document.visibilityState !== 'visible') return
  redraw() // another tab may have linked this browser while this one was asleep
  fails = 0
  round()
}
// Leaving: what hasn't been sent goes now, while it still can.
function onHide() {
  if (document.visibilityState !== 'hidden') return
  clearTimeout(timer)
  if (Object.values(look().books).some((b) => b.ahead)) round()
}
const onOther = (e) => { if (e.key === null || e.key.startsWith(LINK)) redraw() }
function watch(on) {
  const each = on ? 'addEventListener' : 'removeEventListener'
  document[each]('visibilitychange', onShow)
  document[each]('visibilitychange', onHide)
  window[each]('pageshow', onShow)
  window[each]('online', onShow)
  window[each]('storage', onOther)
}

// Safari clears what a site saved after a week without a visit, and other
// browsers when they run out of room. This asks them not to.
const stay = () => navigator.storage?.persist?.().catch(() => {})

export const sync = {
  // Before a page reads its records.
  mend: () => engine.mend(),
  // After it saves some.
  touch(id) { engine.touch(id); if (look().on) soon() },
  start: async () => { stay(); await engine.start(); plan() },
  link: async (code) => { await engine.link(code); stay(); plan() },
  again: () => engine.again().then(plan),
  choose(id, what) { const undo = engine.choose(id, what); plan(); return () => { undo(); plan() } },
  stop: () => engine.stop(),
  erase: () => engine.erase(),
  earlier: (id) => engine.earlier(id),
  gone: (id) => engine.gone(id),
  bringBack(id, copy) { const both = engine.bringBack(id, copy); soon(); return both },
  now: () => { fails = 0; return round() },
  look: (id) => ({ on: look().on, code: look().code, ...look().books[id] }),
}

// For the page `id`. `onTake` gets records that came in from another device. A page
// that shows what's on others too uses this once for each: all of them sync while
// it's open.
// While `busy` is true nothing comes in, so the page doesn't change under
// someone's hands. `fit` makes old records ones for today's plan, if the page
// has such a thing.
export function useSync(id, { onTake, busy, fit }) {
  const all = useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn) }, look)
  const page = useRef(null)
  page.current = { onTake, fit }
  useEffect(() => {
    if (!pages.size) watch(true)
    pages.set(id, { take: (state) => page.current.onTake(state), fit: (state) => page.current.fit?.(state) })
    onOpen()
    return () => {
      pages.delete(id)
      if (pages.size) return
      watch(false)
      clearTimeout(timer)
      if (Object.values(look().books).some((b) => b.ahead)) round()
    }
  }, [id])
  useEffect(() => {
    engine.pause(busy)
    if (!busy) return undefined
    return () => { engine.pause(false); if (look().on) soon() }
  }, [busy])
  const { on, code, able, syncing } = all
  return { ...all.books[id], id, on, code, able, syncing }
}

// Calls `open` when a link has brought a code, now or while the page is open.
export function useCodeWaiting(open) {
  const go = useRef(open)
  go.current = open
  useEffect(() => {
    const check = () => { if (codeWaiting()) go.current() }
    check()
    window.addEventListener('hashchange', check)
    return () => window.removeEventListener('hashchange', check)
  }, [])
}

export { codeTaken, codeWaiting }
