// Keeps this browser's records in step with the ones in the database. It knows
// nothing about pages or timers: sync.js runs it, syncBooks.mjs says what the
// records are, and supabase/sync.sql is the other end.
//
// Each page's own records stay where they always were, and are what the page
// reads. Next to them this keeps the doc they share with other devices, which
// also shows what changed here since. If the page's records go missing, that
// doc brings them back.
import { BOOKS, carry } from './syncBooks.mjs'
import { keysFor, newCode, readCode } from './syncCode.mjs'
import { against, blankDoc, cleanDoc, holds, merge, note, sameView, viewOf } from './syncDoc.mjs'

export const LINK = 'kk_sync_v1'
const keptAt = (id) => `${LINK}_${id}`
const asideAt = (id) => `${LINK}_${id}_before`
const seenAt = (id) => `${LINK}_${id}_at` // when it was last in step
const FORMAT = 1
const HOLD = 12000 // a choice waits this long before it's sent, so Undo needs nothing from the others

// `why` is what the page says about it (syncWords in components/sync).
const problem = (why) => Object.assign(new Error(`Sync: ${why}`), { why })
const theirsOnly = { was: {}, parts: () => null, covers: () => true }

export function createSync({ store, call, now = Date.now, books = BOOKS, alone = (fn) => fn(), tell = () => {}, changed = () => {}, fit = (id, state) => state }) {
  const read = (at) => { try { return JSON.parse(store.getItem(at)) } catch { return null } }
  const write = (at, value) => { try { store.setItem(at, JSON.stringify(value)); return true } catch { return false } }
  const drop = (at) => { try { store.removeItem(at) } catch { /* nothing to drop */ } }
  const bookOf = (id) => books.find((b) => b.id === id)
  const asks = new Map() // what the other devices have, while someone chooses
  const troubles = new Map()
  const keys = new Map()
  let paused = false

  const code = () => readCode(read(LINK)?.code)
  const keysOf = (book, mine = code()) => {
    const at = `${mine} ${book.id}`
    if (!keys.has(at)) keys.set(at, keysFor(mine, book.id))
    return keys.get(at)
  }

  // ── What's kept beside a page's records ──────────────────────────────────
  // { doc, version, was, sent, ahead, joined, hold }: the shared doc and the
  // version it goes with, what changed here since, what's on its way, and whether
  // there's something to send. `since` ties it to the code it was made under.
  function keptOf(book) {
    const kept = read(keptAt(book.id))
    const doc = kept?.since === read(LINK)?.since ? cleanDoc(kept?.doc, book.group) : null
    return doc ? { ...kept, doc, was: kept.was || {}, version: kept.version || 0 }
      : { doc: blankDoc(), version: 0, was: {}, ahead: false, joined: false }
  }
  function put(book, kept) {
    if (!write(keptAt(book.id), { ...kept, since: read(LINK)?.since })) throw problem('space')
    return kept
  }
  // Gives the page the records in a doc, and keeps the doc. The records go first,
  // so if this stops halfway nothing looks deleted. If there's no room for the
  // doc, the page gets back what it had.
  function keep(book, doc, kept) {
    const view = viewOf(doc)
    const { state, trouble } = book.load(store)
    const next = state && sameView(book.view(state), view) ? null : book.from(view, state || book.blank())
    if (next && (trouble === 'blocked' || !book.save(next, store))) throw problem('space')
    try { put(book, { ...kept, doc }) } catch (e) {
      if (next && state) book.save(state, store)
      throw e
    }
    if (next) tell(book.id, next)
    return { ...kept, doc }
  }

  // Writes down what changed here. A page whose records are missing or can't be
  // read has changed nothing: it gets them back from the doc.
  function noteNow(book) {
    const kept = keptOf(book)
    if (!kept.joined) return kept
    const { state } = book.load(store)
    if (!state) return keep(book, kept.doc, kept)
    const { doc, was, changed: any } = note(kept.doc, book.view(state), now(), { was: kept.was, covers: book.covers(state), came: book.came })
    return any ? put(book, { ...kept, doc, was, ahead: true }) : kept
  }

  // ── One round for one page ───────────────────────────────────────────────
  async function syncOne(book) {
    const mine = code()
    const { id, seal, open } = await keysOf(book)
    // Everything after a wait has to check that syncing wasn't stopped meanwhile.
    const ask = async (what, args) => {
      const got = await call(what, args)
      if (code() !== mine) throw problem('stopped')
      return got
    }
    let newest = await ask('load', { p_id: id, p_have: noteNow(book).version })
    for (let tries = 0; tries < 8; tries++) {
      let kept
      if (newest?.body) {
        const theirs = await openDoc(open, newest.body, book)
        if (paused || code() !== mine) return // the page is busy: it's taken in later
        kept = noteNow(book)
        // Something that was never saved from here hasn't met this copy yet, so it
        // joins it like on any new device, unless this copy is its own first save.
        if (kept.joined && !kept.version && !kept.again && !arrived(kept, theirs)) { drop(keptAt(book.id)); kept = keptOf(book) }
        kept = kept.joined ? takeIn(book, kept, theirs, newest.version) : join(book, theirs, newest.version)
        if (!kept) return
      } else {
        kept = noteNow(book)
        if (!newest && kept.version) throw problem('gone')
        if (!kept.joined) kept = join(book, null, 0)
        if (kept.sent) kept = put(book, { ...kept, was: agreed(kept, null), sent: undefined })
      }
      if (!kept.ahead || kept.hold > now()) { write(seenAt(book.id), now()); return }

      const sent = kept.doc
      put(book, { ...kept, was: {}, sent: Object.fromEntries(Object.entries(kept.was).filter(([key]) => book.parts(key)).map(([key, was]) => [key, [was, sent.items[key][1]]])) })
      const got = await ask('save', { p_id: id, p_base: kept.version, p_body: await seal({ v: FORMAT, ...sent }) })
      if (got.ok) {
        const was = against(keptOf(book).doc, sent) // it may have changed again on the way
        put(book, { ...keptOf(book), version: got.version, was, sent: undefined, again: undefined, ahead: Object.keys(was).length > 0 })
        newest = { version: got.version }
      } else if (got.why === 'newer') newest = got
      else throw problem(got.why || 'waiting')
    }
  }
  async function openDoc(open, body, book) {
    let raw = null
    try { raw = await open(body) } catch { throw problem('broken') }
    if (raw?.v > FORMAT) throw problem('old') // saved by a newer version of the page
    const doc = cleanDoc(raw, book.group)
    if (!doc) throw problem('broken')
    return doc
  }
  function takeIn(book, kept, theirs, version) {
    const doc = merge(kept.doc, theirs, book.group, { was: agreed(kept, theirs), parts: book.parts })
    const was = against(doc, theirs)
    return keep(book, doc, { ...kept, version, was, sent: undefined, again: undefined, ahead: Object.keys(was).length > 0 })
  }
  // A save can arrive without its answer getting back. Then `theirs` has
  // something that was sent, with the time it had.
  const arrived = ({ sent = {} }, theirs) => Object.entries(sent).some(([key, [, at]]) => theirs?.items[key]?.[1] === at)
  // What each changed item was when the devices last agreed. If the last save
  // did arrive, what it sent is what they agree on.
  const agreed = (kept, theirs) => (arrived(kept, theirs) ? kept.was
    : { ...kept.was, ...Object.fromEntries(Object.entries(kept.sent || {}).map(([key, [before]]) => [key, before])) })

  // ── The first time ───────────────────────────────────────────────────────
  const records = (view, book) => ({ items: Object.fromEntries(Object.entries(view.items).filter(([key]) => book.group(key))) })
  // What's here, as old as can be, so whatever the other devices know wins.
  const hereOf = (book, fitted = (state) => state) => {
    const { state: raw, trouble } = book.load(store)
    if (trouble === 'blocked') throw problem('space')
    const state = fitted(raw || book.blank())
    const view = book.view(state)
    return { raw, state, view, doc: note(blankDoc(), view, 1).doc }
  }
  // Joins this device's records with the synced ones. If each side has some the
  // other doesn't, someone has to choose: the same coins may have been typed twice.
  function join(book, theirs, version) {
    const here = hereOf(book)
    if (!theirs) {
      const { doc, was } = note(blankDoc(), here.view, now())
      return put(book, { doc, version, was, ahead: true, joined: true })
    }
    const [a, b] = [records(here.view, book), records(viewOf(theirs), book)]
    if (!holds(a, b) && !holds(b, a)) { asks.set(book.id, { theirs, version }); return null }
    return settleOn(book, here, merge(here.doc, theirs, book.group, theirsOnly), theirs, version)
  }
  function settleOn(book, here, doc, theirs, version, hold = 0) {
    // Whatever this would drop from here is put aside first, or it doesn't happen.
    const keeps = holds(records(viewOf(doc), book), records(here.view, book))
    if ((hold || !keeps) && !write(asideAt(book.id), { at: now(), state: here.raw })) throw problem('space')
    const was = against(doc, theirs)
    return keep(book, doc, { version, was, ahead: Object.keys(was).length > 0, joined: true, hold })
  }
  // `what` is 'there' (the synced ones), 'here' (this device's) or 'both'.
  // Returns how to take it back.
  function choose(id, what) {
    const book = bookOf(id)
    if (keptOf(book).joined) { asks.delete(id); changed(); return () => {} } // answered in another tab
    const { theirs, version } = asks.get(id)
    const here = hereOf(book, (state) => fit(id, state))
    const doc = what === 'there' ? theirs
      : what === 'both' ? merge(here.doc, theirs, book.group, theirsOnly)
        : note(theirs, here.view, now(), { was: {}, covers: book.covers(here.state) }).doc
    settleOn(book, here, doc, theirs, version, now() + HOLD)
    const after = book.load(store).state
    asks.delete(id)
    changed()
    return () => {
      const before = carry(book, after, here.state, book.load(store).state || after, true)
      if (!book.save(before, store)) return
      tell(id, before)
      drop(keptAt(id))
      asks.set(id, { theirs, version })
      changed()
    }
  }

  // ── Everything a page can ask for ────────────────────────────────────────
  // One round for these pages, one tab at a time.
  const run = (ids = books.map((b) => b.id)) => alone(async () => {
    for (const id of ids) {
      if (!code()) break
      try {
        await syncOne(bookOf(id))
        troubles.delete(id)
      } catch (e) { if (e.why !== 'stopped') troubles.set(id, e.why || 'waiting') }
    }
    changed()
  })
  // Everything but what was put aside, also for pages that this code is too old to know.
  const clear = () => {
    const all = []
    try { for (let i = 0; i < store.length; i++) all.push(store.key(i)) } catch { /* nothing there */ }
    all.filter((at) => at.startsWith(LINK) && !at.endsWith('_before')).forEach(drop)
    asks.clear()
    troubles.clear()
  }
  const useCode = (mine) => {
    clear()
    if (!write(LINK, { code: mine, since: now() })) throw problem('space')
    changed()
  }

  return {
    run,
    choose,
    // Before a page reads its records: puts back any that went missing, and what an
    // older version of the page left out because it didn't know it (`lacks`).
    mend() {
      if (!code()) return
      for (const book of books) {
        try {
          const { state } = book.load(store)
          if (state && !book.lacks?.(state)) continue
          const kept = noteNow(book)
          if (state && kept.joined) keep(book, kept.doc, kept)
        } catch { /* it reads what it can */ }
      }
    },
    // After a page saves something, so the change gets the right time.
    touch(id) {
      if (!code()) return
      try { noteNow(bookOf(id)) } catch (e) { troubles.set(id, e.why || 'space') }
      changed()
    },
    pause(on) { paused = on },
    // Turns syncing on. If that fails it's off again, unless some of it was saved
    // before the connection went: then the rest follows by itself.
    async start() {
      if (code()) { await run(); return } // another tab has just done it
      useCode(newCode())
      await run()
      const [why] = troubles.values()
      if (!why) return
      const saved = books.filter((book) => keptOf(book).version)
      if (saved.length && why === 'waiting') return
      try { for (const book of saved) await call('delete', { p_id: (await keysOf(book)).id }) } catch { /* it keeps a place for nothing */ }
      clear()
      changed()
      throw problem(why)
    },
    // Links this device with a code from another one. Nothing changes here
    // unless the code opens something.
    async link(typed) {
      const mine = readCode(typed)
      if (!mine) throw problem('typo')
      if (mine === code()) { await run(); return }
      const found = await Promise.all(books.map(async (b) => call('load', { p_id: (await keysOf(b, mine)).id, p_have: 0 })))
      if (!found.some(Boolean)) throw problem('unknown')
      useCode(mine)
      await run()
    },
    // The records stay here in both cases.
    stop() { clear(); changed() },
    async erase() {
      for (const book of books) await call('delete', { p_id: (await keysOf(book)).id })
      clear()
      changed()
    },
    // Starts the synced copy again after it was deleted.
    async again() {
      for (const book of books) { const kept = keptOf(book); if (kept.joined) put(book, { ...kept, version: 0, ahead: true, again: true }) }
      await run()
    },
    // Copies the database kept, newest first, and what this device had before it was linked.
    async earlier(id) {
      const book = bookOf(id)
      const { id: at, open } = await keysOf(book)
      const count = (view) => book.count(book.from(view, book.blank()))
      const out = []
      for (const { saved, version, body } of await call('earlier', { p_id: at })) {
        if (version === keptOf(book).version) continue
        const doc = await openDoc(open, body, book).catch(() => null)
        if (doc) out.push({ at: saved, view: viewOf(doc), count: count(viewOf(doc)) })
      }
      const aside = read(asideAt(id))
      if (aside?.state) out.push({ at: aside.at, view: book.view(aside.state), count: book.count(aside.state), here: true })
      return out
    },
    // Makes an earlier copy the current one, everywhere. Returns the records before and after.
    bringBack(id, view) {
      const book = bookOf(id)
      const kept = noteNow(book)
      const { state: before } = book.load(store)
      const target = fit(id, book.from(view, book.blank()))
      const { doc, was } = note(kept.doc, book.view(target), now(), { was: kept.was, covers: book.covers(target) })
      keep(book, doc, { ...kept, was, ahead: true })
      changed()
      return { before, after: book.load(store).state }
    },
    // The items that were deleted on some device, so nothing old brings them back.
    gone: (id) => new Set(Object.entries(keptOf(bookOf(id)).doc.items).filter(([, [value]]) => value === null).map(([key]) => key)),
    look() {
      const mine = code()
      return {
        on: !!mine, code: mine,
        books: Object.fromEntries(books.map((book) => {
          const { joined, ahead, hold } = mine ? keptOf(book) : {}
          return [book.id, { joined: !!joined, ahead: !!ahead, at: read(seenAt(book.id)) || 0, hold: hold || 0, trouble: mine ? troubles.get(book.id) || '' : '', ask: !joined && asks.has(book.id) ? counts(book) : null }]
        })),
      }
    },
  }
  function counts(book) {
    const { theirs } = asks.get(book.id)
    const here = hereOf(book)
    const count = (view) => book.count(book.from(view, book.blank()))
    return { here: count(here.view), there: count(viewOf(theirs)), both: count(viewOf(merge(here.doc, theirs, book.group, theirsOnly))) }
  }
}
