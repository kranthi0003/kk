// Joins the records of several devices. Plain functions, so `node --test` can
// check them. What the records are is in syncBooks.mjs, and how they travel is
// in syncEngine.mjs.
//
// A page's records are taken apart into items: one for each coin, entry and
// setting, plus the order they go in. That's a "view": { items: { key: value }, order }.
//
// What devices share is a "doc": the same items, each with the time it last
// changed: { items: { key: [value, at] }, order }. Something deleted stays in it
// as null. That's the rule everything rests on: only a null deletes. A device
// that lost its records says nothing about them, so it can't delete them
// anywhere else.

const text = (v) => JSON.stringify(v)
const same = (a, b) => a === b || text(a) === text(b)
const NONE = { was: {}, covers: () => true, parts: () => null, came: () => '' }

export const blankDoc = () => ({ items: {}, order: [] })

// A doc read from storage or the database, or null if it isn't one. Every item
// that has a place in the order gets one, so nothing can go missing by accident.
export function cleanDoc(raw, group) {
  if (!raw || typeof raw.items !== 'object' || !raw.items || !Array.isArray(raw.order)) return null
  const items = Object.fromEntries(Object.entries(raw.items).filter(([, item]) => Array.isArray(item) && item[0] !== undefined && item[1] > 0))
  return { items, order: mergeOrder([], raw.order, groupsIn(items, group)) }
}

// The records in a doc, without what was deleted.
export const viewOf = (doc) => ({
  items: Object.fromEntries(Object.entries(doc.items).filter(([, [value]]) => value !== null).map(([key, [value]]) => [key, value])),
  order: doc.order,
})

// Writes what a device holds now into its doc. What differs gets the time, and
// what's gone becomes null. A change always counts as later than everything the
// device had seen, even if its clock is behind.
//
// `was` keeps what each changed item was at the last sync. `covers` says which
// items this view could hold at all, so the others aren't taken for deleted.
// `came` names the item that a new one was copied from, if it was: nobody typed
// it just now, so it keeps that one's time.
export function note(doc, view, time, { was, covers, came = NONE.came } = NONE) {
  const at = Object.values(doc.items).reduce((m, [, t]) => Math.max(m, t + 1), time)
  const items = { ...doc.items }
  const before = { ...was }
  let changed = false
  const set = (key, value) => {
    if (!(key in before)) before[key] = doc.items[key]?.[0] ?? null
    const from = key in doc.items ? null : doc.items[came(key, doc.items)]
    items[key] = [value, from && same(from[0], value) ? from[1] : at]
    changed = true
  }
  for (const [key, value] of Object.entries(view.items)) if (!same(doc.items[key]?.[0] ?? null, value)) set(key, value)
  for (const [key, [value]] of Object.entries(doc.items)) if (value !== null && !(key in view.items) && covers(key)) set(key, null)
  return changed ? { doc: { items, order: view.order }, was: before, changed } : { doc, was: before, changed }
}

// Joins this device's doc with the newest one from the database.
export function merge(mine, theirs, group, { was, parts } = NONE) {
  const items = { ...theirs.items }
  for (const [key, a] of Object.entries(mine.items)) {
    const b = theirs.items[key]
    if (!b) items[key] = a
    else if (!same(a[0], b[0])) items[key] = settle(a, b, was[key], parts(key))
    else if (a[1] > b[1]) items[key] = a // the same on both, but it matters when it was last done
  }
  return { items, order: mergeOrder(mine.order, theirs.order, groupsIn(items, group)) }
}

// What a doc has that `base` doesn't, as what `base` had there. Empty when
// there's nothing to send.
export const against = (doc, base) => Object.fromEntries(Object.entries(doc.items)
  .filter(([key, item]) => !same(item, base.items[key])).map(([key]) => [key, base.items[key]?.[0] ?? null]))

// Two different versions of one item: the later one wins. When both devices
// edited it since they last agreed, each part comes from the one that changed it.
function settle(a, b, was, parts) {
  const late = a[1] !== b[1] ? (a[1] > b[1] ? a : b) : a[0] === null ? b : b[0] === null || text(a) > text(b) ? a : b
  if (!was || !parts || a[0] === null || b[0] === null) return late
  const value = [...late[0]]
  for (const part of parts) {
    const differs = (v) => part.some((i) => !same(v[i], was[i]))
    const from = !differs(a[0]) ? b[0] : !differs(b[0]) ? a[0] : late[0]
    for (const i of part) value[i] = from[i]
  }
  return same(value, late[0]) ? late : [value, Math.max(a[1], b[1]) + 1]
}

const groupsIn = (items, group) => new Set(Object.keys(items).filter((key) => items[key]?.[0] !== null).map(group).filter(Boolean))

// `theirs` stays in order, because coins are numbered by it. What only `mine`
// has goes before the same thing it stood before there, or else at the end.
function mergeOrder(mine, theirs, live) {
  const out = [...new Set(theirs)].filter((id) => live.has(id))
  const placed = new Set(out)
  const end = []
  let next = null
  for (const id of [...mine].reverse()) {
    if (placed.has(id)) { next = id; continue }
    if (!live.has(id)) continue
    placed.add(id)
    if (next === null) { end.unshift(id); continue }
    out.splice(out.indexOf(next), 0, id)
    next = id
  }
  return [...out, ...end, ...[...live].filter((id) => !placed.has(id))]
}

// Makes the change from one view to another on a third, and nothing else, part
// by part. That's how a change made here goes onto what another tab saved. As
// an undo, it also leaves alone whatever someone changed since.
export function redo(from, to, onto, { group, parts }, undo = false) {
  const items = { ...onto.items }
  for (const key of new Set([...Object.keys(from.items), ...Object.keys(to.items)])) {
    const [a, b, now] = [from.items[key], to.items[key], onto.items[key]]
    if (same(a, b)) continue
    if (a !== undefined && b !== undefined && now !== undefined && parts(key)) {
      const value = [...now]
      for (const part of parts(key)) {
        const differs = (x, y) => part.some((i) => !same(x[i], y[i]))
        if (differs(a, b) && !(undo && differs(a, now))) for (const i of part) value[i] = b[i]
      }
      items[key] = value
    } else if (b === undefined) { if (!undo || group(key) || same(a, now)) delete items[key] }
    else if (!undo || same(a, now)) items[key] = b
  }
  const live = new Set(Object.keys(items).map(group).filter(Boolean))
  // What's undone goes back to its old place. What's new here goes to the end.
  return { items, order: undo ? mergeOrder(onto.order, to.order, live) : mergeOrder(to.order, onto.order, live) }
}

// Whether everything in `b` is also in `a`.
export const holds = (a, b) => Object.keys(b.items).every((key) => key in a.items && same(a.items[key], b.items[key]))
export const sameView = (a, b) => holds(a, b) && holds(b, a) && same(a.order, b.order)
