import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blank, forPlan } from './btcStore.mjs'
import { cleanAlbum, coinsOf, countCoins, editEntry, splitOut, takeOut } from './goldCoins.mjs'
import { cleanSilver } from './silver.mjs'
import { BOOKS, bitcoin, carry, gold, silver, usStocks, wealth } from './syncBooks.mjs'
import { inFours, linkFor, newCode, readCode } from './syncCode.mjs'
import { createSync } from './syncEngine.mjs'
import { cleanEntry } from './usStocks.mjs'
import { cleanEntry as cleanWorth, thinned } from './wealth.mjs'

// ── A database that follows supabase/sync.sql, and browsers to go with it ──
function database() {
  const rows = new Map()
  let version = 100
  const db = {
    rows, down: false, lose: false, saves: 0, onSave: null,
    async call(what, { p_id: id, p_have: have, p_base: base, p_body: body }) {
      if (db.down) throw new TypeError('Failed to fetch')
      const all = rows.get(id) || []
      const newest = all.at(-1)
      if (what === 'load') return newest ? { version: newest.version, saved: 1, body: newest.version === have ? null : newest.body } : null
      if (what === 'earlier') return [...all].reverse()
      if (what === 'delete') return rows.delete(id)
      db.onSave?.()
      if (newest && newest.version !== base) return { ok: false, why: 'newer', ...newest }
      if (!newest && base) return { ok: false, why: 'gone' }
      db.saves++
      rows.set(id, [...all, { version: ++version, saved: version, body }])
      if (db.lose) { db.lose = false; throw new TypeError('Failed to fetch') } // it arrived, but the answer didn't
      return { ok: true, version, saved: version }
    },
  }
  return db
}
let clock = 1.8e12
const tick = (ms = 1000) => { clock += ms }
function browser(db) {
  const kept = new Map()
  const b = {
    db, kept, full: false, online: true, told: 0,
    store: {
      getItem: (k) => kept.get(k) ?? null, removeItem: (k) => kept.delete(k), key: (i) => [...kept.keys()][i], get length() { return kept.size },
      setItem: (k, v) => { if (b.full || k === b.fullFor) throw new Error('full'); kept.set(k, String(v)) },
    },
    album: () => gold.load(b.store).state || gold.blank(),
    ledger: () => bitcoin.load(b.store).state || blank(),
    set(change) { tick(); gold.save(cleanAlbum({ ...b.album(), ...change(b.album()) }), b.store); b.sync.touch('gold') },
    log(change) { tick(); const st = b.ledger(); bitcoin.save({ ...st, ...change(st), changedAt: clock }, b.store); b.sync.touch('bitcoin') },
    add: (id, n = 1, more = {}) => b.set((a) => ({ entries: [...a.entries, { id, n, paid: null, date: '', karat: 22, note: '', ...more }] })),
    go: async () => { tick(); await b.sync.run(); return b.sync.look().books.gold },
    count: () => countCoins(b.album().entries),
  }
  b.call = (...a) => { if (!b.online) throw new TypeError('Failed to fetch'); return db.call(...a) }
  b.sync = createSync({ store: b.store, now: () => clock, tell: () => b.told++, call: b.call })
  return b
}
async function pair(n = 0) {
  const db = database()
  const [a, b] = [browser(db), browser(db)]
  if (n) a.add('first', n)
  await a.sync.start()
  await b.sync.link(a.sync.look().code)
  return { db, a, b }
}
const buy = (id, d, more = {}) => ({ id, k: 'buy', d, u: 1, c: 'base', a: 10, f: 0, x: 80, r: false, t: 0, nf: 0, v: '', n: '', ...more })

test('one code brings every page to another device, and the database never sees a record', async () => {
  const db = database()
  const [a, b] = [browser(db), browser(db)]
  a.add('first', 7, { note: 'from the shop' })
  a.log(() => ({ entries: [buy('x', '2026-01-02')], ticks: { 'do:it': '2026-01-03' }, plan: { monthly: 50 }, oldKey: 'SEALED', quote: { price: 1 }, sound: true }))
  await a.sync.start()
  const { code } = a.sync.look()
  await b.sync.link(linkFor('gold', code, { origin: 'https://x.y', pathname: '/' }))
  assert.equal(b.count(), 7)
  assert.equal(b.album().started, true)
  const { entries, ticks, plan, oldKey, quote, sound } = b.ledger()
  assert.deepEqual([entries, ticks, plan], [a.ledger().entries, { 'do:it': '2026-01-03' }, { monthly: 50 }])
  assert.deepEqual([oldKey, quote, sound], [undefined, null, undefined])
  assert.equal(a.ledger().oldKey, 'SEALED')
  const sent = JSON.stringify([...db.rows])
  for (const word of [code, 'shop', 'SEALED', 'first']) assert.ok(!sent.includes(word))
  assert.equal(db.rows.size, BOOKS.length)
})

test('changes on both sides join up, and the coins already synced keep their numbers', async () => {
  const { a, b } = await pair(3)
  a.online = b.online = false
  a.add('from-a', 2, { note: 'A' })
  b.add('from-b', 1, { note: 'B' })
  assert.equal((await b.go()).trouble, 'waiting')
  assert.equal(b.sync.look().books.gold.ahead, true)
  a.online = b.online = true
  await a.go(); await b.go(); await a.go()
  assert.deepEqual(coinsOf(a.album().entries).map((c) => c.entry.note), ['', '', '', 'A', 'A', 'B'])
  assert.deepEqual(b.album().entries, a.album().entries)
  assert.equal(b.sync.look().books.gold.ahead, false)
})

test('one purchase split up on two devices at once is still one purchase', async () => {
  const { a, b } = await pair(20)
  const price = (no, paid) => (al) => { const { entries, id } = splitOut(al.entries, no); return { entries: editEntry(entries, id, { paid }) } }
  a.set(price(5, 100)); b.set(price(7, 200)); b.set((al) => ({ entries: takeOut(al.entries, 12) })); a.set((al) => ({ entries: takeOut(al.entries, 15) }))
  await a.go(); await b.go(); await a.go()
  assert.equal(a.count(), 18)
  assert.deepEqual(coinsOf(a.album().entries).map((c) => c.entry.paid).filter(Boolean), [100, 200])
  assert.equal(coinsOf(a.album().entries)[6].entry.paid, 200)
  assert.deepEqual(b.album().entries, a.album().entries)
})

test("what's deleted stays deleted, and a device away for weeks can't undo newer changes", async () => {
  const { a, b } = await pair(2)
  a.add('gone', 1); a.add('kept', 1, { paid: 10 })
  await a.go(); await b.go()
  b.online = false
  b.set((al) => ({ entries: editEntry(al.entries, 'kept', { paid: 11 }) })) // an old change, sent weeks later
  a.set((al) => ({ entries: al.entries.filter((e) => e.id !== 'gone') }))
  a.set((al) => ({ entries: editEntry(al.entries, 'kept', { paid: 12, note: 'checked' }) }))
  await a.go()
  tick(40 * 864e5)
  b.online = true
  await b.go(); await a.go()
  for (const x of [a, b]) assert.deepEqual(x.album().entries.map((e) => [e.id, e.paid, e.note]), [['first', null, ''], ['kept', 12, 'checked']])
})

test('two edits to one purchase both stay when they touch different things', async () => {
  const { a, b } = await pair(1)
  a.set((al) => ({ entries: editEntry(al.entries, 'first', { paid: 500 }) }))
  b.set((al) => ({ entries: editEntry(al.entries, 'first', { note: 'gift' }) }))
  a.log(() => ({ entries: [buy('x', '2026-01-02')] }))
  await a.go(); await b.go(); await a.go()
  for (const x of [a, b]) assert.deepEqual(x.album().entries.map((e) => [e.paid, e.note]), [[500, 'gift']])
  // A Bitcoin entry's amounts never mix: the later edit has all of them.
  a.log((st) => ({ entries: st.entries.map((e) => ({ ...e, a: 20, u: 2 })) }))
  b.log((st) => ({ entries: st.entries.map((e) => ({ ...e, a: 30, f: 1 })) }))
  a.log((st) => ({ entries: st.entries.map((e) => ({ ...e, n: 'tx' })) }))
  await a.go(); await b.go(); await a.go()
  for (const x of [a, b]) assert.deepEqual(x.ledger().entries.map((e) => [e.a, e.u, e.f, e.n]), [[20, 2, 0, 'tx']])
})

test('an empty or unreadable browser gets its records back and deletes nothing', async () => {
  const { a, b } = await pair(9)
  for (const spoil of [() => b.kept.delete('kk_gold_v1'), () => b.kept.set('kk_gold_v1', '{"entries":[')]) {
    spoil()
    b.sync.mend()
    assert.equal(b.count(), 9)
    spoil()
    await b.go()
    assert.equal(b.count(), 9)
  }
  // Without its synced copy, or with a damaged one, it starts over from the database.
  b.kept.set('kk_sync_v1_gold', '{"doc":{"items":')
  b.kept.delete('kk_gold_v1')
  await b.go(); await a.go()
  assert.deepEqual([a.count(), b.count()], [9, 9])
  // Emptying the album on purpose is something else.
  b.set(() => ({ entries: [] }))
  await b.go(); await a.go()
  assert.equal(a.count(), 0)
})

test('a new device with records of its own is asked, and the answer can be undone', async () => {
  const db = database()
  const start = async () => {
    const [a, b] = [browser(db), browser(db)]
    a.add('a', 5); b.add('b', 4)
    await a.sync.start()
    await b.sync.link(a.sync.look().code)
    assert.deepEqual(b.sync.look().books.gold.ask, { here: 4, there: 5, both: 9 })
    assert.equal(b.count(), 4)
    return { a, b }
  }
  for (const [what, n] of [['there', 5], ['here', 4], ['both', 9]]) {
    const { a, b } = await start()
    const undo = b.sync.choose('gold', what)
    assert.equal(b.count(), n)
    await b.go(); await a.go()
    assert.equal(a.count(), 5) // not sent yet
    undo()
    assert.equal(b.count(), 4)
    assert.ok(b.sync.look().books.gold.ask)
    b.sync.choose('gold', what)
    tick(20000)
    await b.go(); await a.go()
    assert.deepEqual([a.count(), b.count()], [n, n])
    assert.equal((await b.sync.earlier('gold')).find((x) => x.here).count, 4)
  }
})

test('taking the answer back keeps what was done since', async () => {
  const { db, a } = await pair()
  a.log(() => ({ entries: [buy('a', '2026-01-02')] }))
  await a.go()
  const c = browser(db)
  c.log(() => ({ entries: [buy('c', '2026-02-02')] }))
  await c.sync.link(a.sync.look().code)
  const undo = c.sync.choose('bitcoin', 'there')
  c.log(() => ({ ticks: { 'do:it': '2026-03-03' } }))
  undo()
  assert.deepEqual([c.ledger().entries.map((e) => e.id), c.ledger().ticks], [['c'], { 'do:it': '2026-03-03' }])
  assert.ok(c.sync.look().books.bitcoin.ask)
})

test('no question when one side already has everything', async () => {
  const { a, b } = await pair(3)
  b.sync.stop()
  assert.equal(b.count(), 3)
  b.add('more', 2)
  a.set((al) => ({ entries: takeOut(al.entries, 1) }))
  await a.go()
  await b.sync.link(a.sync.look().code)
  assert.equal(b.sync.look().books.gold.ask, null)
  await a.go()
  assert.deepEqual([a.count(), b.count()], [4, 4]) // the coin deleted meanwhile doesn't come back
})

test('undo takes back its own change and nothing that came from elsewhere', async () => {
  const { a, b } = await pair(3)
  const before = a.album()
  a.set((al) => ({ entries: al.entries.filter((e) => e.id !== 'first') }))
  const after = a.album()
  b.add('from-b', 2)
  await a.go(); await b.go(); await a.go()
  assert.equal(a.count(), 2)
  a.set((al) => carry(gold, after, before, al, true))
  await a.go(); await b.go()
  for (const x of [a, b]) assert.deepEqual(x.album().entries.map((e) => [e.id, e.n]), [['first', 3], ['from-b', 2]])
})

test('undo leaves alone what someone changed on the same coin or entry since', async () => {
  const { a, b } = await pair(10)
  const before = a.album()
  a.set((al) => ({ entries: editEntry(al.entries, 'first', { note: 'mine' }) }))
  const after = a.album()
  b.set((al) => ({ entries: takeOut(editEntry(al.entries, 'first', { paid: 11900 }), 10) }))
  await a.go(); await b.go(); await a.go()
  a.set((al) => carry(gold, after, before, al, true))
  await a.go(); await b.go()
  for (const x of [a, b]) assert.deepEqual(x.album().entries.map((e) => [e.n, e.paid, e.note]), [[9, 11900, '']])

  // The same in the ledger, and an entry that's already back doesn't come back twice.
  const one = buy('x', '2026-01-02')
  const was = { ...blank(), entries: [one] }
  const now = { ...was, entries: [{ ...one, a: 30, n: 'theirs' }] }
  assert.deepEqual(carry(bitcoin, { ...was, entries: [{ ...one, n: 'mine' }] }, was, now, true).entries, now.entries)
  assert.deepEqual(carry(bitcoin, { ...was, entries: [] }, was, now, true).entries, now.entries)
})

test("a price that was typed and taken back doesn't beat one that another device typed meanwhile", async () => {
  const { a, b } = await pair(1)
  const pay = (paid) => (al) => ({ entries: editEntry(al.entries, 'first', { paid }) })
  a.set(pay(40))
  b.set(pay(13))
  a.set(pay(null))
  await b.go(); await a.go(); await b.go()
  assert.deepEqual([a.album().entries[0].paid, b.album().entries[0].paid], [13, 13])
})

test("a change made here goes onto what another tab saved, and new coins come after that tab's", async () => {
  const { a } = await pair(10)
  const was = a.album()
  a.add('tab', 1)
  const mine = { ...was, entries: [...was.entries, { ...was.entries[0], id: 'mine', n: 1 }] }
  assert.deepEqual(carry(gold, was, mine, a.album()).entries.map((e) => e.id), ['first', 'tab', 'mine'])
  // An open form still says ten coins after another tab gave one of them its price.
  const { entries, id } = splitOut(was.entries, 4)
  const split = { ...was, entries: editEntry(entries, id, { paid: 777 }) }
  const form = { ...was, entries: editEntry(was.entries, 'first', { n: 10, paid: 11900 }) }
  assert.deepEqual(carry(gold, was, form, split).entries.map((e) => [e.n, e.paid]), [[10, 11900]])
})

test('more coins in part of a purchase while another device prices one of the others', async () => {
  const { a, b } = await pair(30)
  const price = (no, paid) => (al) => { const { entries, id } = splitOut(al.entries, no); return { entries: editEntry(entries, id, { paid }) } }
  a.set(price(5, 100))
  await a.go(); await b.go()
  a.set((al) => ({ entries: editEntry(al.entries, 'first', { n: 6 }) }))
  b.set(price(10, 555))
  await a.go(); await b.go(); await a.go()
  for (const x of [a, b]) assert.deepEqual([x.count(), coinsOf(x.album().entries).map((c) => c.entry.paid).filter(Boolean)], [32, [100, 555]])
  assert.equal(coinsOf(a.album().entries)[9].entry.paid, 555)
})

test("a correction holds when a save arrived but its answer didn't", async () => {
  const { db, a, b } = await pair(1)
  const pay = (paid) => (al) => ({ entries: editEntry(al.entries, 'first', { paid }) })
  a.set(pay(100)); await a.go()
  a.set(pay(900)); db.lose = true; await a.go()
  a.set(pay(100)); await a.go(); await b.go()
  assert.deepEqual([a.album().entries[0].paid, b.album().entries[0].paid], [100, 100])
  // And when it never arrived at all, the other device's change is still told apart from this one's.
  a.set(pay(200)); a.online = false; await a.go(); a.online = true
  b.set((al) => ({ entries: editEntry(al.entries, 'first', { note: 'b' }) })); await b.go()
  await a.go(); await b.go()
  assert.deepEqual(b.album().entries.map((e) => [e.paid, e.note]), [[200, 'b']])
})

test('opening the page after a plan update changes nothing that was typed since', async () => {
  const { a, b } = await pair()
  const opens = (x) => x.log((st) => ({ ...forPlan(st, { plan: { version: 3 } }), quote: { price: 1, at: clock } }))
  a.log(() => ({ planFor: 2, plan: { openLocal: 100, threshold: 9 } }))
  await a.go(); await b.go()
  opens(a)
  a.log((st) => ({ plan: { openLocal: 250 } }))
  await a.go()
  opens(b)
  await b.go(); await a.go()
  for (const x of [a, b]) assert.deepEqual([x.ledger().planFor, x.ledger().plan], [3, { openLocal: 250 }])
})

test("a number typed under a new plan counts as typed now, even if it's the old plan's", async () => {
  const { a, b } = await pair()
  a.log(() => ({ planFor: 2, plan: { openLocal: 50 } }))
  await a.go(); await b.go()
  for (const x of [a, b]) x.log((st) => forPlan(st, { plan: { version: 3 } }))
  await a.go(); await b.go(); await a.go()
  b.log(() => ({ plan: { openLocal: 70 } })) // offline, and sent later
  a.log(() => ({ plan: {} }))
  a.log(() => ({ plan: { openLocal: 50 } }))
  await a.go(); await b.go(); await a.go()
  for (const x of [a, b]) assert.deepEqual(x.ledger().plan, { openLocal: 50 })
  // A setting that a new plan starts without is always typed.
  const db = database()
  const [c, d] = [browser(db), browser(db)]
  c.log(() => ({ planFor: 2, plan: { monthly: 50 } }))
  await c.sync.start(); await d.sync.link(c.sync.look().code)
  d.log(() => ({ planFor: 3, plan: { monthly: 70 } }))
  c.log(() => ({ planFor: 3, plan: { monthly: 50 } }))
  await c.go(); await d.go(); await c.go()
  for (const x of [c, d]) assert.deepEqual(x.ledger().plan, { monthly: 50 })
})

test("settings that both devices carried over don't make a failed save look like it arrived", async () => {
  const { db, a, b } = await pair()
  a.log(() => ({ planFor: 2, plan: { openLocal: 50 }, entries: [buy('x', '2026-01-02')] }))
  await a.go(); await b.go()
  b.log((st) => ({ ...forPlan(st, { plan: { version: 3 } }), entries: st.entries.map((e) => ({ ...e, n: 'mine' })) }))
  db.onSave = () => { throw new TypeError('Failed to fetch') }
  await b.go()
  db.onSave = null
  a.log((st) => ({ ...forPlan(st, { plan: { version: 3 } }), entries: st.entries.map((e) => ({ ...e, a: 99 })) }))
  await a.go(); await b.go(); await a.go()
  for (const x of [a, b]) assert.deepEqual(x.ledger().entries.map((e) => [e.a, e.n]), [[99, 'mine']])
})

test('when turning on stops halfway, the page that was missed still asks', async () => {
  const db = database()
  const [a, b] = [browser(db), browser(db)]
  a.add('a', 2); a.log(() => ({ entries: [buy('a1', '2026-01-02'), buy('a2', '2026-02-02')] }))
  b.log(() => ({ entries: [buy('b1', '2026-01-02')] }))
  db.onSave = () => { if (db.saves === 1) throw new TypeError('Failed to fetch') }
  await a.sync.start()
  db.onSave = null
  assert.equal(db.rows.size, 1)
  await b.sync.link(a.sync.look().code)
  await a.go()
  assert.deepEqual(a.sync.look().books.bitcoin.ask, { here: 2, there: 1, both: 3 })
  assert.deepEqual([a.ledger().entries.length, b.ledger().entries.length], [2, 1])
  // A first save that did arrive is recognised, whatever changed since.
  const c = browser(database())
  c.add('c', 3)
  c.db.lose = true
  await c.sync.start()
  c.set((al) => ({ entries: editEntry(al.entries, 'c', { paid: 5 }) }))
  await c.go()
  assert.deepEqual([c.sync.look().books.gold.ask, c.sync.look().books.gold.ahead, c.album().entries[0].paid], [null, false, 5])
})

test('going back to before a plan update keeps the settings that still count', async () => {
  const db = database()
  const [a, b] = [browser(db), browser(db)]
  const fit = (id, st) => (id === 'bitcoin' ? forPlan(st, { plan: { version: 3 } }) : st)
  b.sync = createSync({ store: b.store, now: () => clock, call: b.call, fit })
  a.log(() => ({ planFor: 3, entries: [buy('a', '2026-01-02')], plan: { openLocal: 250 } }))
  b.log(() => ({ planFor: 2, entries: [buy('b', '2026-01-02')], plan: { openLocal: 300, monthly: 5 } }))
  await a.sync.start()
  await b.sync.link(a.sync.look().code)
  b.sync.choose('bitcoin', 'there')()
  assert.deepEqual([b.ledger().entries.map((e) => e.id), b.ledger().plan], [['b'], { openLocal: 300 }])
  b.sync.choose('bitcoin', 'here')
  assert.deepEqual([b.ledger().entries.map((e) => e.id), b.ledger().plan], [['b'], { openLocal: 300 }])
  const { before, after } = b.sync.bringBack('bitcoin', bitcoin.view({ ...blank(), planFor: 2, entries: [buy('old', '2025-01-02')], plan: { openLocal: 70, monthly: 5 } }))
  assert.deepEqual([before.plan, after.planFor, after.plan], [{ openLocal: 300 }, 3, { openLocal: 70 }])
})

test('a tab that never heard the browser was linked joins in, and makes no code of its own', async () => {
  const { a, b } = await pair(3)
  const { code } = a.sync.look()
  const tab = createSync({ store: b.store, now: () => clock, call: b.call })
  await tab.start()
  assert.equal(tab.look().code, code)
})

test('a browser with room for the records but not for the synced copy goes back to what it had', async () => {
  const { a, b } = await pair(3)
  a.set((al) => ({ entries: editEntry(al.entries, 'first', { paid: 500 }) }))
  await a.go()
  b.fullFor = 'kk_sync_v1_gold'
  assert.equal((await b.go()).trouble, 'space')
  assert.equal(b.album().entries[0].paid, null)
  a.set((al) => ({ entries: editEntry(al.entries, 'first', { paid: 600 }) }))
  await a.go()
  b.fullFor = ''
  await b.go(); await a.go()
  assert.deepEqual([a.album().entries[0].paid, b.album().entries[0].paid], [600, 600])
})

test('an earlier copy can be brought back on every device', async () => {
  const { a, b } = await pair(6)
  a.set(() => ({ entries: [] }))
  a.add('new', 1)
  await a.go(); await b.go()
  assert.equal(b.count(), 1)
  const old = (await b.sync.earlier('gold')).find((x) => x.count === 6)
  const { before, after } = b.sync.bringBack('gold', old.view)
  assert.deepEqual([countCoins(before.entries), countCoins(after.entries)], [1, 6])
  await b.go(); await a.go()
  assert.deepEqual([a.count(), b.count()], [6, 6])
})

test('a wrong code changes nothing, and stopping or deleting keeps the records', async () => {
  const { db, a, b } = await pair(4)
  const c = browser(db)
  c.add('c', 2)
  await assert.rejects(c.sync.link(newCode()), { why: 'unknown' })
  await assert.rejects(c.sync.link(`${inFours(a.sync.look().code).slice(0, -1)}#`), { why: 'typo' })
  db.down = true
  await assert.rejects(c.sync.link(a.sync.look().code))
  db.down = false
  assert.deepEqual([c.sync.look().on, c.count(), c.kept.has('kk_sync_v1')], [false, 2, false])

  await a.sync.erase()
  assert.deepEqual([db.rows.size, a.sync.look().on, a.count()], [0, false, 4])
  b.add('later', 1)
  assert.equal((await b.go()).trouble, 'gone')
  assert.deepEqual([db.rows.size, b.count()], [0, 5])
  await b.sync.again()
  assert.deepEqual([db.rows.size, b.sync.look().books.gold.trouble], [BOOKS.length, ''])
})

test("a database put back to an earlier day doesn't delete what came after", async () => {
  const { db, a, b } = await pair(2)
  const old = new Map([...db.rows].map(([id, all]) => [id, [...all]]))
  a.add('after', 3)
  await a.go(); await b.go()
  for (const [id, all] of old) db.rows.set(id, all)
  await b.go(); await a.go()
  assert.deepEqual([a.count(), b.count()], [5, 5])
})

test('a full browser stops syncing without losing anything', async () => {
  const { a, b } = await pair(2)
  a.add('more', 1)
  await a.go()
  b.full = true
  assert.equal((await b.go()).trouble, 'space')
  assert.equal(b.count(), 2)
  b.full = false
  await b.go()
  assert.equal(b.count(), 3)
})

test("a browser too full to put its records aside keeps them, and doesn't switch", async () => {
  const { a } = await pair(5)
  const c = browser(a.db)
  c.add('c', 4)
  await c.sync.link(a.sync.look().code)
  c.full = true
  assert.throws(() => c.sync.choose('gold', 'there'), { why: 'space' })
  assert.equal(c.count(), 4)
  c.full = false
  c.sync.choose('gold', 'there')
  assert.equal(c.count(), 5)
})

test('two tabs of one browser share everything, and a question answered in one is answered in the other', async () => {
  const { a } = await pair(5)
  const b = browser(a.db)
  b.add('b', 4)
  await b.sync.link(a.sync.look().code)
  const tab = createSync({ store: b.store, now: () => clock, call: a.db.call })
  await tab.run()
  assert.ok(tab.look().books.gold.ask)
  b.sync.choose('gold', 'both')
  assert.equal(tab.look().books.gold.ask, null)
  tab.choose('gold', 'there')
  assert.equal(b.count(), 9)
  tick(20000)
  await Promise.all([b.go(), tab.run(), b.go(), tab.run()])
  await a.go()
  assert.deepEqual([a.count(), b.count()], [9, 9])
})

test('stopping while a save is on its way leaves nothing behind', async () => {
  const { db, a } = await pair(2)
  a.add('more', 1)
  db.onSave = () => a.sync.stop()
  await a.go()
  assert.deepEqual([...a.kept.keys()].filter((k) => k.startsWith('kk_sync')), [])
})

test("a plan's settings stay with the plan they were made for, and a new high starts its steps over", () => {
  const st = { ...blank(), plan: { monthly: 5 }, cycle: { high: 100, at: '2026-01-01', used: { 0: '2026-02-01' } } }
  const next = bitcoin.from(bitcoin.view({ ...st, planFor: 2, plan: { monthly: 9 } }), st)
  assert.deepEqual([next.planFor, next.plan], [2, { monthly: 9 }])
  assert.equal(bitcoin.covers(next)('p/1/monthly'), false)
  assert.deepEqual(bitcoin.from(bitcoin.view(st), blank()).cycle, { ...st.cycle, at: '' })
  assert.deepEqual(bitcoin.from(bitcoin.view(st), { ...blank(), cycle: { high: 120, at: '2026-03-01', used: {} } }).cycle, { high: 120, at: '2026-03-01', used: {} })
})

test('codes are read the way people type them, and typos are caught', () => {
  const code = newCode()
  assert.equal(readCode(` ${inFours(code).toLowerCase()} `), code)
  assert.equal(readCode(inFours(code).replace(/0/g, 'o').replace(/1/g, 'l')), code)
  assert.equal(readCode(code.slice(1)), '')
  assert.equal(readCode((code[0] === '7' ? '8' : '7') + code.slice(1)), '')
  assert.equal(readCode(linkFor('bitcoin', code, { origin: 'https://x.y', pathname: '/' })), code)
})

test('devices that each know the price high from another day agree, and then go quiet', async () => {
  const { db, a, b } = await pair()
  a.log(() => ({ cycle: { high: 100, at: '2026-01-01', used: { 0: '2026-02-01' } } }))
  b.log(() => ({ cycle: { high: 100, at: '2026-01-02', used: { 1: '2026-02-02' } } }))
  for (let i = 0; i < 3; i++) { await a.go(); await b.go() }
  const quiet = db.saves
  for (let i = 0; i < 3; i++) { await a.go(); await b.go() }
  assert.equal(db.saves, quiet)
  for (const x of [a, b]) assert.deepEqual(x.ledger().cycle.used, { 0: '2026-02-01', 1: '2026-02-02' })
})

// Three devices going on and off line, losing answers, doing anything in any
// order. `last` is the last thing anyone did to each coin and entry, which is
// what has to be left. Price is all that's edited, so it stands for the item.
// Something that was gone and came back may keep a price that another device
// typed meanwhile, so there it's enough that the coin exists.
test('whatever happens in whatever order, the last thing done to each coin and entry is what every device has', async () => {
  const items = (d) => Object.fromEntries([
    ...Object.entries(gold.view(d.album()).items).map(([key, v]) => [key, v[0]]),
    ...Object.entries(bitcoin.view(d.ledger()).items).map(([key, v]) => [key, v[4]]),
  ].sort())
  for (let seed = 1; seed <= 25; seed++) {
    let x = seed * 7919
    const rnd = (n) => { x = (x * 48271) % 2147483647; return x % n }
    const { a, b, db } = await pair(4 + rnd(20))
    const c = browser(db)
    await c.sync.link(a.sync.look().code)
    const all = [a, b, c]
    const last = new Map(Object.entries(items(a)))
    const undo = new Map()
    const back = new Set()
    for (let step = 1; step <= 70; step++) {
      const d = all[rnd(3)]
      const { entries } = d.album()
      const ledger = d.ledger().entries
      const no = 1 + rnd(Math.max(1, countCoins(entries)))
      const e = entries[rnd(Math.max(1, entries.length))]
      const line = ledger[rnd(Math.max(1, ledger.length))]
      const what = rnd(17)
      if (what > 12) { await d.go(); continue }
      if (what === 12) { d.online = !d.online; continue }
      if (what === 11) { db.lose = true; continue }
      const was = items(d)
      const before = d.album()
      if (what < 3) d.add(`p${step}`, 1 + rnd(4))
      else if (what === 3 && e) d.set(() => ({ entries: takeOut(entries, no) }))
      else if (what < 6 && e) { const cut = splitOut(entries, no); d.set(() => ({ entries: editEntry(cut.entries, cut.id, { paid: step }) })) }
      else if (what === 6 && entries.length > 3) d.set(() => ({ entries: entries.filter((y) => y !== e) }))
      else if (what === 7 && e) d.set(() => ({ entries: editEntry(entries, e.id, { n: 1 + rnd(e.n + 3) }) }))
      else if (what === 8 && undo.has(d)) { const [from, to] = undo.get(d); d.set((al) => carry(gold, from, to, al, true)); undo.delete(d) }
      else if (what === 9) d.log(() => ({ entries: [...ledger, buy(`b${step}`, '2026-01-02')] }))
      else if (what === 10 && line) d.log(() => ({ entries: rnd(2) ? ledger.filter((y) => y !== line) : ledger.map((y) => (y === line ? { ...line, a: step } : y)) }))
      // Not after a price: one typed and taken back counts as not changed, so another device's stays (tested above).
      if (what < 8 && what !== 4 && what !== 5 && rnd(2)) undo.set(d, [d.album(), before])
      const is = items(d)
      for (const key of new Set([...Object.keys(was), ...Object.keys(is)])) if (was[key] !== is[key]) {
        if (!(key in was) && last.has(key)) back.add(key)
        last.set(key, key in is ? is[key] : 'gone')
      }
    }
    for (const d of all) d.online = true
    db.lose = false
    for (let i = 0; i < 2; i++) for (const d of all) await d.go()
    const sure = (all) => Object.fromEntries(all.filter(([, v]) => v !== 'gone').map(([key, v]) => [key, back.has(key) ? 'there' : v]).sort())
    for (const d of all) {
      assert.deepEqual(sure(Object.entries(items(d))), sure([...last]), `seed ${seed}`)
      assert.deepEqual(d.album().entries, a.album().entries, `seed ${seed}`)
      assert.deepEqual(d.ledger().entries, a.ledger().entries, `seed ${seed}`)
      assert.equal(d.sync.look().books.gold.ahead, false)
    }
    const quiet = db.saves
    for (const d of all) await d.go()
    assert.equal(db.saves, quiet, `seed ${seed}`)
  }
})

test('a US stocks buy gets its units on one device, and a note, another buy and a new pace on the other', async () => {
  const { a, b } = await pair()
  const at = (x, change) => {
    const st = usStocks.load(x.store).state || usStocks.blank()
    if (change) { tick(); usStocks.save({ ...st, ...change(st) }, x.store); x.sync.touch('us-stocks') }
    return usStocks.load(x.store).state
  }
  const bought = (id) => cleanEntry({ id, k: 'buy', s: 'CNDX', d: '2026-01-02', a: 100, f: 1, l: 9000 }) // no units yet
  at(a, () => ({ entries: [bought('x')], pace: { monthly: 9000, unit: 'inr', years: 15 }, backupAt: 5, sound: true }))
  await a.go(); await b.go()
  assert.deepEqual({ ...at(b), changedAt: 0 }, { ...at(a), sound: false, changedAt: 0 })
  a.online = b.online = false
  at(b, (st) => ({ entries: [...st.entries.map((e) => ({ ...e, n: 'first one' })), bought('y')], pace: { monthly: 120, unit: 'usd', raise: 0.1 } }))
  at(a, (st) => ({ entries: st.entries.map((e) => ({ ...e, u: 2 })), pace: { ...st.pace, monthly: 12000 } }))
  a.online = b.online = true
  await a.go(); await b.go(); await a.go()
  for (const x of [a, b]) {
    assert.deepEqual(at(x).entries.map((e) => [e.id, e.u, e.n]), [['x', 2, 'first one'], ['y', 0, '']])
    assert.deepEqual(at(x).pace, { monthly: 12000, raise: 0.1, unit: 'inr' }) // the amount keeps its own currency
  }
})

const worthAt = (x, change) => {
  const st = wealth.load(x.store).state || wealth.blank()
  if (change) { tick(); wealth.save({ ...st, ...change(st) }, x.store); x.sync.touch('wealth') }
  return wealth.load(x.store).state
}
const owned = (id, more) => cleanWorth({ id, k: 'savings', d: '2026-12-01', a: 100, ...more })
const dayAgo = (n) => new Date(Date.parse('2026-12-29T00:00:00Z') - n * 864e5).toISOString().slice(0, 10)

test('the Wealth page joins devices that were linked before it, and what each adds while apart comes together', async () => {
  const { db, a, b } = await pair(3)
  const older = BOOKS.filter((x) => x !== wealth)
  for (const x of [a, b]) x.sync = createSync({ store: x.store, now: () => clock, call: x.call, books: older })
  db.rows.clear(); a.sync.stop(); b.sync.stop()
  await a.sync.start(); await b.sync.link(a.sync.look().code)
  assert.equal(db.rows.size, older.length)
  // Both get the new page, and only one of them is on it when something is added.
  for (const x of [a, b]) x.sync = createSync({ store: x.store, now: () => clock, call: x.call })
  worthAt(a, () => ({ entries: [owned('x', { n: 'Everyday' }), owned('fund', { k: 'mf', s: '111111', u: 5 })], days: { [dayAgo(1)]: [100, 0, 90, 1, 1] }, hidden: true }))
  await a.go(); await b.go()
  assert.equal(db.rows.size, BOOKS.length)
  assert.deepEqual({ ...worthAt(b), changedAt: 0 }, { ...worthAt(a), hidden: false, changedAt: 0 }) // hiding is each device's own

  a.online = b.online = false
  a.add('coin', 1) // on the gold page
  worthAt(a, (st) => ({ entries: [...st.entries.map((e) => (e.id === 'x' ? { ...e, a: 250, d: '2026-12-28' } : e)), owned('from-a')], days: { ...st.days, [dayAgo(0)]: [350, 0, 90, 5, 1] } }))
  worthAt(b, (st) => ({ entries: [...st.entries.map((e) => (e.id === 'x' ? { ...e, e: true, n: 'For emergencies' } : e.id === 'fund' ? { ...e, u: 7 } : e)), owned('from-b', { k: '-Chit fund' })], days: { ...st.days, [dayAgo(2)]: [90, 0, 90, 5, 1] } }))
  a.online = b.online = true
  await a.go(); await b.go(); await a.go()
  for (const x of [a, b]) {
    assert.deepEqual(worthAt(x).entries.map((e) => [e.id, e.k, e.n, e.a, e.d, e.u, e.e]).sort(), [
      ['from-a', 'savings', '', 100, '2026-12-01', 0, false], ['from-b', '-Chit fund', '', 100, '2026-12-01', 0, false],
      ['fund', 'mf', '', 0, '2026-12-01', 7, false], ['x', 'savings', 'For emergencies', 250, '2026-12-28', 0, true],
    ])
    assert.deepEqual(Object.keys(worthAt(x).days), [dayAgo(2), dayAgo(1), dayAgo(0)])
    assert.equal(x.count(), 4)
  }
})

test("days that were thinned out stay out, and going back to an older copy keeps the days since", async () => {
  const { a, b } = await pair()
  const all = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [dayAgo(i), [1000 - i, 0, 90, 1, 1]]))
  worthAt(a, () => ({ entries: [owned('x')], days: Object.fromEntries(Object.entries(all).filter(([d]) => d <= dayAgo(5))) }))
  await a.go(); await b.go()
  const copy = wealth.view(worthAt(b))
  const kept = thinned(all)
  worthAt(a, () => ({ entries: [owned('x', { a: 5 })], days: kept }))
  await a.go(); await b.go(); await a.go()
  for (const x of [a, b]) assert.deepEqual(Object.keys(worthAt(x).days), Object.keys(kept).sort())

  b.sync.bringBack('wealth', copy)
  await b.go(); await a.go()
  for (const x of [a, b]) {
    assert.equal(worthAt(x).entries[0].a, 100)
    assert.ok([0, 1, 2, 3, 4].every((n) => dayAgo(n) in worthAt(x).days))
  }
  // Records that lack some of those days, from a backup say, take none away from another device.
  worthAt(a, () => ({ entries: [owned('x', { a: 7 })], days: Object.fromEntries(Object.entries(kept).filter(([d]) => d <= dayAgo(30))) }))
  await a.go(); await b.go()
  assert.deepEqual([worthAt(b).entries[0].a, dayAgo(0) in worthAt(b).days, dayAgo(20) in worthAt(b).days], [7, true, true])
})

test("an entry that isn't the Gold page's silver is only asked about once, and an older page can't forget it", async () => {
  const { a, b } = await pair()
  worthAt(a, () => ({ entries: [owned('x', { k: 'metal' }), owned('y', { k: 'metal' })], apart: ['x'] }))
  await a.go(); await b.go()
  assert.deepEqual(worthAt(b).apart, ['x'])
  // The page as it was before there was silver knows nothing of it, and saves without it.
  const forget = ({ apart, ...st }) => st // eslint-disable-line no-unused-vars
  const older = {
    ...wealth, view: (st) => wealth.view(forget(st)), from: (doc, st) => forget(wealth.from(doc, st)), covers: () => (key) => /^(e\/|s\/backupAt$)/.test(key),
    save: (st, store) => wealth.save(forget(st), store),
  }
  b.sync = createSync({ store: b.store, now: () => clock, call: b.call, books: BOOKS.map((x) => (x === wealth ? older : x)) })
  worthAt(b, (st) => ({ entries: st.entries.map((e) => ({ ...e, a: 250 })), apart: undefined }))
  await b.go(); await a.go()
  assert.deepEqual([worthAt(a).entries.map((e) => e.a), worthAt(a).apart], [[250, 250], ['x']])
  // Then that device gets the new page. What it doesn't know isn't something it took back.
  older.save(worthAt(b), b.store)
  assert.equal(worthAt(b).apart, undefined)
  b.sync = createSync({ store: b.store, now: () => clock, call: b.call })
  b.sync.mend() // as every page does first
  assert.deepEqual(worthAt(b).apart, ['x'])
  await b.go(); await a.go(); await b.go()
  for (const x of [a, b]) assert.deepEqual(worthAt(x).apart, ['x'])
  worthAt(b, (st) => ({ entries: st.entries.filter((e) => e.id !== 'x'), apart: [] }))
  await b.go(); await a.go(); await b.go()
  for (const x of [a, b]) assert.deepEqual([worthAt(x).entries.map((e) => e.id), worthAt(x).apart], [['y'], []])
})

const silverAt = (x, change) => {
  const st = silver.load(x.store).state || silver.blank()
  if (change) { tick(); silver.save(cleanSilver({ ...st, ...change(st), changedAt: clock }), x.store); x.sync.touch('silver') }
  return silver.load(x.store).state
}
const weight = (id, g, more) => ({ id, g, what: '', fine: 92.5, paid: null, date: '', ...more })

test("silver reaches devices that were linked before it, and one that's still on the older Gold page can't drop it", async () => {
  const { db, a, b } = await pair(3)
  const older = BOOKS.filter((x) => x !== silver)
  for (const x of [a, b]) { x.sync.stop(); x.kept.delete('kk_silver_v1'); x.sync = createSync({ store: x.store, now: () => clock, call: x.call, books: older }) }
  db.rows.clear()
  await a.sync.start(); await b.sync.link(a.sync.look().code)
  const coins = [a, b].map((x) => x.kept.get('kk_gold_v1'))

  // One of them gets the new page, and adds silver. Nothing about the coins changes, not even a letter.
  a.sync = createSync({ store: a.store, now: () => clock, call: a.call })
  silverAt(a, () => ({ entries: [weight('x', 120, { what: 'Anklets', paid: 15000 })] }))
  await a.go()
  assert.deepEqual([a, b].map((x) => x.kept.get('kk_gold_v1')), coins)
  // The other goes on with the older one, on both sides.
  b.add('from-b', 1)
  await b.go(); await a.go()
  assert.deepEqual([a.count(), b.count(), silverAt(a).entries.length, silverAt(b)], [4, 4, 1, null])
  // A tab of the first that's still open with the older page saves the album too.
  const tab = createSync({ store: a.store, now: () => clock, call: a.call, books: older })
  gold.save(cleanAlbum({ ...a.album(), duty: 12 }), a.store); tab.touch('gold')
  await tab.run()
  assert.equal(silverAt(a).entries.length, 1)

  b.sync = createSync({ store: b.store, now: () => clock, call: b.call })
  await b.go()
  assert.deepEqual(silverAt(b).entries, silverAt(a).entries)
})

test('silver changed on two devices at once: a price stays with its weight, and the rest joins up', async () => {
  const { a, b } = await pair()
  silverAt(a, () => ({ entries: [weight('x', 100, { paid: 9000 }), weight('gone', 5)], own: { rate: 150, on: '2026-06-30' } }))
  await a.go(); await b.go()
  a.online = b.online = false
  silverAt(a, (st) => ({ entries: [...st.entries.map((e) => (e.id === 'x' ? { ...e, what: 'Anklets', fine: 80 } : e)), weight('from-a', 10)] }))
  silverAt(b, (st) => ({ entries: [...st.entries.filter((e) => e.id !== 'gone').map((e) => ({ ...e, g: 110, paid: 9900 })), weight('from-b', 20)], own: null }))
  a.online = b.online = true
  await a.go(); await b.go(); await a.go()
  for (const x of [a, b]) {
    assert.deepEqual(silverAt(x).entries.map((e) => [e.id, e.g, e.what, e.fine, e.paid]), [['x', 110, 'Anklets', 80, 9900], ['from-a', 10, '', 92.5, null], ['from-b', 20, '', 92.5, null]])
    assert.equal(silverAt(x).own, null)
  }
  // Undo on one of them leaves alone what came from the other.
  const before = silverAt(a)
  silverAt(a, (st) => ({ entries: st.entries.filter((e) => e.id !== 'from-b') }))
  const after = silverAt(a)
  silverAt(b, (st) => ({ entries: [...st.entries, weight('later', 30)] }))
  await b.go(); await a.go()
  silverAt(a, (st) => carry(silver, after, before, st, true))
  await a.go(); await b.go()
  for (const x of [a, b]) assert.deepEqual(silverAt(x).entries.map((e) => e.id), ['x', 'from-a', 'from-b', 'later'])
})

// A page that starts to sync later, as small as a book can be.
const later = {
  id: 'later', name: 'Later', words: ['line', 'lines'],
  view: (st) => ({ items: Object.fromEntries(st.lines.map((l) => [`l/${l}`, [l]])), order: st.lines }),
  from: ({ order }) => ({ lines: order }),
  group: (key) => key.slice(2), parts: () => null, covers: () => () => true, count: (st) => st.lines.length, blank: () => ({ lines: [] }),
  load: (store) => ({ state: JSON.parse(store.getItem('later_v1')), trouble: '' }),
  save: (st, store) => { store.setItem('later_v1', JSON.stringify(st)); return true },
}
const lines = (b, all) => { if (all) b.store.setItem('later_v1', JSON.stringify({ lines: all })); return later.load(b.store).state?.lines }

test("a new page syncs on devices that were linked before it came, and an older page doesn't touch it", async () => {
  const { db, a, b } = await pair(3)
  const update = (x) => { x.sync = createSync({ store: x.store, now: () => clock, call: x.call, books: [...BOOKS, later] }) }
  lines(a, ['one', 'two'])
  update(a)
  await a.go()
  assert.equal(db.rows.size, BOOKS.length + 1)

  // `b` is still on the older page: it goes on as before and leaves the new records alone.
  b.add('from-b', 1)
  await b.go(); await a.go()
  assert.deepEqual([a.count(), b.count(), lines(b)], [4, 4, undefined])
  const saved = [...db.rows.values()].map((all) => all.length)

  update(b)
  await b.go()
  assert.deepEqual(lines(b), ['one', 'two'])
  lines(b, ['one', 'two', 'three'])
  b.sync.touch('later')
  await b.go(); await a.go()
  assert.deepEqual(lines(a), ['one', 'two', 'three'])
  assert.notDeepEqual([...db.rows.values()].map((all) => all.length), saved)

  // A tab that's still open with the older page stops syncing, then links again with
  // another code. What was kept for the new page went with the old one.
  const old = createSync({ store: b.store, now: () => clock, call: b.call })
  old.stop()
  assert.equal([...b.kept.keys()].filter((k) => k.startsWith('kk_sync_v1') && !k.endsWith('_before')).length, 0)
  assert.deepEqual(lines(b), ['one', 'two', 'three'])
  await b.sync.link(a.sync.look().code)
  await b.go(); await a.go()
  assert.deepEqual([lines(a), lines(b), a.count(), b.count()], [['one', 'two', 'three'], ['one', 'two', 'three'], 4, 4])
})

test("a page leaves alone what it doesn't know in its own records", async () => {
  const { a, b } = await pair(2)
  const newer = { ...gold, view: (al) => { const v = gold.view(al); return { ...v, items: { ...v.items, 's/goal': 200 } } }, covers: () => () => true }
  a.sync = createSync({ store: a.store, now: () => clock, call: a.call, books: [newer, bitcoin] })
  await a.go()
  b.add('from-b', 1)
  await b.go(); await b.go(); await a.go()
  assert.deepEqual(JSON.parse(b.kept.get('kk_sync_v1_gold')).doc.items['s/goal'][0], 200)
  assert.equal(a.count(), 3)
})

test('every page that syncs has what the panel needs', () => {
  assert.deepEqual(BOOKS.map((b) => [b.id, b.name, b.words.length]), [['gold', 'Gold', 2], ['silver', 'Silver', 2], ['bitcoin', 'Bitcoin', 2], ['us-stocks', 'US stocks', 2], ['wealth', 'Wealth', 2]])
})
