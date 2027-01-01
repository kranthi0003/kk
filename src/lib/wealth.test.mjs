import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findFunds, readAmfi, readFunds, renewFunds, writeFunds } from './funds.mjs'
import { keysFor, newCode } from './syncCode.mjs'
import { note, blankDoc } from './syncDoc.mjs'
import { wealth } from './syncBooks.mjs'
import { addUp, cleanEntry, figureOf, grownTo, heldMark, isDue, isOld, kindNamed, kindOf, maybeSilver, pointBefore, pointsOf, readSum, seedsOf, thinned, twinOf, wasThinned } from './wealth.mjs'
import { bitcoinPart, goldPart, ratePart, silverPart, stocksPart } from './wealthParts.mjs'
import { backupText, blank, loadState, readBackup, saveState } from './wealthStore.mjs'
import * as btc from './btcStore.mjs'
import { inShops } from './bullion.mjs'
import { emptyAlbum } from './goldCoins.mjs'
import { blank as noSilver, totals as silverTotals } from './silver.mjs'

const today = '2030-06-15'
const entry = (e) => cleanEntry({ d: today, ...e })
const day = (n) => new Date(Date.parse('2030-06-15T00:00:00Z') - n * 864e5).toISOString().slice(0, 10)
const sum = (all) => all.reduce((t, v) => t + v, 0)

// ── Amounts and entries ────────────────────────────────────────────────────
test('amounts are read the way people type them, sums included', () => {
  for (const [typed, n] of [['1,20,000', 120000], ['₹ 5 lakh', 500000], ['1.2cr', 12000000], ['$2,500.50', 2500.5], ['50000 + 2,500', 52500], ['120.5+10.25 - 0.75', 130], ['2L+5k', 205000], ['0', 0]]) assert.equal(readSum(typed), n, typed)
  for (const typed of ['', '  ', 'abc', '12 apples', '5000 -', '1.2.3', '+', '1e5', '5 lk']) assert.ok(Number.isNaN(readSum(typed)), typed)
})

test('a category someone makes up is one entry away, and a known name is never made twice', () => {
  assert.equal(kindNamed(' art ', false), '+art')
  assert.deepEqual([kindOf('+art').name, kindOf('+art').group, kindOf('-chit fund').group], ['art', 'rest', 'owed'])
  assert.equal(kindNamed('ppf', false), 'ppf')
  assert.equal(kindNamed('Art', false, [entry({ k: '+art' })]), '+art')
  assert.equal(kindNamed('Home loan', false), '+Home loan') // a home loan given, not owed
  assert.equal(cleanEntry({ k: 'gold' }).k, 'other') // that one comes from its own page
})

test('interest is added every quarter from the day the value was typed, and stops when it matures', () => {
  const fd = entry({ k: 'fd', a: 100000, d: '2029-06-15', r: 8 })
  assert.equal(Math.round(grownTo(fd, '2030-06-15')), 108243)
  assert.equal(grownTo(fd, '2029-06-15'), 100000)
  assert.equal(grownTo(fd, '2029-01-01'), 100000)
  assert.equal(grownTo({ ...fd, m: '2030-06-15' }, '2035-01-01'), grownTo(fd, '2030-06-15'))
  assert.equal(entry({ k: 'savings', a: 5, r: 8 }).r, 0)
})

// ── Adding it up ───────────────────────────────────────────────────────────
const funds = readFunds({ day: '2030-06-14', funds: [['111111', 'A Fund', 78.1234], ['222222', 'B Fund', 10.5, '2030-06-12']] })
const parts = [{ id: 'gold', v: 254028, off: [] }, { id: 'btc', v: 215216, off: [] }, { id: 'us', v: 270458, off: [] }]

test('the total is exactly the sum of the rupees on the page, less what is owed', () => {
  const entries = [
    entry({ id: 'fd', k: 'fd', a: 400000.49, r: 7.1, d: '2030-01-03' }), entry({ id: 'mf', k: 'mf', s: '111111', u: 245.123 }), entry({ id: 'usd', k: 'savings', c: 'usd', a: 333.33 }),
    entry({ id: 'safe', k: 'savings', a: 600000, e: true }), entry({ id: 'art', k: '+Art', a: 1234.5 }), entry({ id: 'loan', k: 'homeloan', a: 150000.5 }), entry({ id: 'card', k: 'card', a: 999 }),
  ]
  const all = addUp({ entries, parts, fx: 90.4, funds, today })
  const v = Object.fromEntries(all.lines.map((l) => [l.id, l.v]))
  assert.deepEqual([v.mf, v.usd, v.art, v.loan], [Math.round(245.123 * 78.1234), Math.round(333.33 * 90.4), 1235, 150001])
  assert.ok(all.lines.every((l) => Number.isInteger(l.v)))
  assert.equal(all.own, sum(all.lines.filter((l) => !['loan', 'card'].includes(l.id)).map((l) => l.v)))
  assert.equal(all.total, all.own - v.loan - v.card)
  assert.equal(all.total, sum(all.rest.kinds.map((x) => x.v)) + all.safe.v - all.owed.v)
  assert.deepEqual([all.safe.v, all.safe.lines.length], [600000, 1])
  assert.ok(!all.rest.lines.some((l) => l.id === 'safe'))
  assert.equal(sum(all.split.map((s) => s.seeds)), 100)
  assert.equal(all.beads, Math.round((all.owe / all.own) * 100))
})

test("what can't be known is left out of the sums and still shown", () => {
  const all = addUp({ entries: [entry({ id: 'usd', k: 'savings', c: 'usd', a: 500 }), entry({ id: 'mf', k: 'mf', s: '999999', u: 5 }), entry({ id: 'cash', k: 'cash', a: 700 })], parts: [{ id: 'gold', v: null, off: ['blank'] }], fx: null, funds, today })
  assert.deepEqual(all.lines.map((l) => [l.id, l.v, l.why]), [['gold', null, undefined], ['mf', null, 'fund'], ['usd', null, 'rate'], ['cash', 700, undefined]])
  assert.equal(all.total, 700)
})

test('each part goes from its biggest category to its smallest, and so does what is in one', () => {
  const all = addUp({
    entries: [
      entry({ id: 'cash', k: 'cash', a: 700 }), entry({ id: 'small', k: 'mf', a: 40 }), entry({ id: 'gone', k: 'mf', s: '999999', u: 5 }), entry({ id: 'big', k: 'mf', a: 900 }),
      entry({ id: 'usd', k: 'bonds', c: 'usd', a: 500 }), entry({ id: 'art', k: '+Art', a: 700 }), entry({ id: 'safe', k: 'cash', a: 5000, e: true }), entry({ id: 'card', k: 'card', a: 30 }), entry({ id: 'loan', k: 'carloan', a: 60 }),
    ],
    parts: [{ id: 'gold', v: 800, off: [] }, { id: 'us', v: 0, off: [] }], fx: null, funds, today,
  })
  const order = ({ kinds }) => kinds.map((x) => [x.k, x.v, x.lines.map((l) => l.id).join()])
  // The same amount keeps the usual order. What nobody knows the value of is last, after what's worth nothing.
  assert.deepEqual(order(all.rest), [['mf', 940, 'big,small,gone'], ['gold', 800, 'gold'], ['cash', 700, 'cash'], ['+Art', 700, 'art'], ['us', 0, 'us'], ['bonds', null, 'usd']])
  assert.deepEqual([order(all.safe), order(all.owed)], [[['cash', 5000, 'safe']], [['carloan', 60, 'loan'], ['card', 30, 'card']]])
})

test('owing more than is owned gives a negative total and a full rim', () => {
  const all = addUp({ entries: [entry({ k: 'cash', a: 100 }), entry({ k: 'study', a: 350 })], parts: [], fx: 90, funds, today })
  assert.deepEqual([all.total, all.beads, all.split.length], [-250, 100, 1])
  const none = addUp({ entries: [entry({ k: 'study', a: 350 })], parts: [], fx: 90, funds, today })
  assert.deepEqual([none.total, none.beads, none.split], [-350, 100, []])
})

test('there are always a hundred seeds, each within one of its exact share', () => {
  let x = 7
  const rnd = (n) => { x = (x * 48271) % 2147483647; return x % n }
  for (let i = 0; i < 200; i++) {
    const values = Array.from({ length: 1 + rnd(28) }, () => rnd(5) ? rnd(1e6) : rnd(50))
    const seeds = seedsOf(values)
    const all = sum(values)
    assert.equal(sum(seeds), all ? 100 : 0)
    if (all) seeds.forEach((s, k) => assert.ok(Math.abs(s - (values[k] / all) * 100) < 1))
  }
})

test('the same thing typed twice is noticed', () => {
  const entries = [entry({ id: 'a', k: 'epf', n: 'Office' }), entry({ id: 'b', k: 'mf', s: '111111', u: 5, n: 'A Fund' }), entry({ id: 'c', k: 'cash' })]
  assert.equal(twinOf(entries, entry({ id: 'x', k: 'epf', n: 'office' })).id, 'a')
  assert.equal(twinOf(entries, entry({ id: 'x', k: 'mf', s: '111111', u: 9, n: 'Other name' })).id, 'b')
  assert.equal(twinOf(entries, entry({ id: 'x', k: 'cash' })).id, 'c')
  assert.equal(twinOf(entries, entry({ id: 'x', k: 'cash', n: 'At home' })), null)
  assert.equal(twinOf(entries, entries[0]), null)
})

test('an old value is noted sooner for what changes every month', () => {
  assert.deepEqual([isOld(entry({ k: 'savings', d: day(100) }), today), isOld(entry({ k: 'savings', d: day(130) }), today)], [false, true])
  assert.deepEqual([isOld(entry({ k: 'property', d: day(300) }), today), isOld(entry({ k: 'property', d: day(370) }), today)], [false, true])
})

// ── The total over time ────────────────────────────────────────────────────
test('days are thinned to weeks and then months, and the newest always stays', () => {
  const days = Object.fromEntries(Array.from({ length: 1300 }, (_, i) => [day(i), [i, 0, 90, 600, 1]]))
  const kept = thinned(days)
  const ages = Object.keys(kept).map((d) => (Date.parse(today) - Date.parse(d)) / 864e5)
  assert.equal(ages.filter((a) => a <= 60).length, 61)
  assert.equal(ages.filter((a) => a > 60 && a <= 400).length, 49)
  assert.ok(ages.filter((a) => a > 400).length <= 31)
  assert.deepEqual(thinned(kept), kept)
  assert.ok(day(0) in kept)
  // A day that's missing because it was thinned out, and one that these records never had.
  assert.equal(wasThinned(kept, day(200)), !(day(200) in kept))
  const older = Object.fromEntries(Object.entries(kept).filter(([d]) => d < day(20)))
  assert.equal(wasThinned(older, day(3)), false)
})

test("today's figure follows what's held at once, and what it's worth once an hour", () => {
  const at = (min, own = 100, held = 1) => [own, 0, 90, min, held]
  assert.equal(isDue(undefined, at(600)), true)
  assert.equal(isDue(at(600), at(640, 101)), false)
  assert.equal(isDue(at(600), at(660, 101)), true)
  assert.equal(isDue(at(600), at(900)), false) // nothing changed
  assert.equal(isDue(at(600), at(601, 150, 2)), true) // a coin came in
  assert.equal(isDue(at(601, 150, 2), at(602, 100, 1), { done: 1 }), false) // another device knows more: no taking turns
  assert.deepEqual(figureOf({ own: 5, owe: 2 }, 90.4321, 77, new Date(2030, 5, 15, 10, 5)), [5, 2, 90.43, 605, 77])

  const own = [entry({ id: 'a', k: 'cash', a: 5 }), entry({ id: 'b', k: 'mf', s: '111111', u: 2 })]
  const mark = heldMark([{ held: [3, 0], v: 10 }], own)
  assert.equal(heldMark([{ held: [3, 0], v: 99 }], [...own].reverse()), mark) // a price, or the order they're in
  assert.equal(heldMark([{ held: [3, 0], v: 10 }], own.map((e) => ({ ...e, n: 'Name', t: 'note', d: day(5) }))), mark)
  assert.notEqual(heldMark([{ held: [4, 0], v: 10 }], own), mark)
  assert.notEqual(heldMark([{ held: [3, 0], v: 10 }], [own[0], { ...own[1], u: 3 }]), mark)

  const points = pointsOf({ [day(40)]: at(1, 10), [day(20)]: at(1, 20), [today]: at(1, 30) }, { day: today, figure: [35, 5, 90, 2, 1] })
  assert.deepEqual(points.map((p) => p.total), [10, 20, 30])
  assert.deepEqual([pointBefore(points, today, 30).own, pointBefore(points, today, 90).own], [10, 10])
})

test('thirty years of visits every day still fit in one synced record', async () => {
  const entries = Array.from({ length: 80 }, (_, i) => entry({ id: `entry-number-${i}`, k: 'fd', n: `Deposit number ${i} at a bank`, a: 123456 + i, r: 7.25, m: '2031-02-03', t: 'A note about this one' }))
  const every = Object.fromEntries(Array.from({ length: 30 * 365 }, (_, i) => [day(i), [2845310 + i * 137, 210000 + i, 90.41, (i * 37) % 1440, (i * 7919) % 100000]]))
  const days = thinned(every)
  const { doc } = note(blankDoc(), wealth.view({ ...blank(), entries, days }), 1.9e12)
  // Something deleted stays in the record without its value, and so do the days in between.
  Object.keys(every).forEach((d, i) => { if (!(d in days)) doc.items[`h/${d}`] = [null, 1.9e12 - i * 864e5] })
  const { seal } = await keysFor(newCode(), 'wealth')
  const body = await seal({ v: 1, ...doc })
  assert.ok(body.length < 120000, `${body.length} characters`)
})

// ── What comes from the other pages ────────────────────────────────────────
const linked = { on: true, joined: true }
const coins = { ...emptyAlbum(), started: true, entries: [{ id: 'g', n: 3, paid: null, date: '', karat: 22, note: '' }] }

test('gold: its own rate, the last price when a new one fails, and nothing here is not zero', () => {
  const world = { world: 10000, day: today, at: 5, exact: true }
  const of = (more, price) => goldPart({ album: coins, price: { metal: 'gold', world, status: 'ok', ...price }, today, link: { on: false }, time: Date.parse('2030-06-15T12:00+05:30'), ...more })
  assert.deepEqual([of().v, of().off, of().at], [3 * Math.round(inShops('gold', 11500) * 0.916), [], 5])
  assert.deepEqual(of({}, { world: { ...world, day: day(2) }, status: 'failed' }).off, ['late'])
  assert.deepEqual(of({}, { world: { ...world, day: day(2) } }).off, [])
  assert.deepEqual(of({}, { world: { ...world, day: day(2) }, status: 'loading' }).off, ['wait'])
  assert.deepEqual([of({}, { world: null, status: 'failed' }).v, of({}, { world: null, status: 'failed' }).off], [null, ['blank']])
  const own = { album: { ...coins, own: { rate: 12000, karat: 22, on: today } } }
  assert.deepEqual([of(own, { world: null, status: 'failed' }).v, of(own, { world: null, status: 'failed' }).off], [36000, []])
  // India's rate is from Friday and today is a Saturday, so nothing's wrong, whatever else didn't load.
  const india = { day: day(1), part: 'pm', gram: 11000 }
  for (const status of ['ok', 'loading', 'failed']) assert.deepEqual([of({}, { india, status }).v, of({}, { india, status }).off, of({}, { india, status }).day], [3 * Math.round(inShops('gold', 11000) * 0.916), [], day(1)])
  assert.deepEqual(of({}, { india: { ...india, day: day(6) }, world: null }).off, ['late'])
  assert.deepEqual([of({ album: null }).v, of({ album: null }).off], [null, ['none']])
  assert.deepEqual([of({ album: null, link: linked }).v, of({ album: null, link: linked }).off], [0, []])
  assert.deepEqual([of({ album: null, sure: true }).v, of({ album: null, sure: true }).off], [0, []])
  assert.deepEqual(of({ link: { on: true, joined: false, ask: {} } }).off, ['apart'])
})

test("silver: what the Gold page says it's worth, and not a word until there is some", () => {
  const india = { day: day(1), part: 'pm', gram: 140 } // from Friday, and today is a Saturday
  const st = { ...noSilver(), entries: [{ id: 'a', g: 100, what: '', fine: 92.5, paid: null, date: '' }, { id: 'b', g: 20.5, what: 'Chain', fine: 80, paid: 2500, date: '' }] }
  const of = (more, price) => silverPart({ st, price: { metal: 'silver', india, world: null, status: 'ok', ...price }, today, link: { on: false }, time: Date.parse('2030-06-15T12:00+05:30'), ...more })
  assert.deepEqual([of().v, of().n, of().off, of().day], [silverTotals(st.entries, { gram: 155 }).value, 120.5, [], day(1)])
  for (const none of [null, noSilver()]) for (const link of [{ on: false }, linked, { on: true, joined: false }]) assert.equal(of({ st: none, link }), null)
  // A missing price is never nothing, and an old one says so.
  assert.deepEqual([of({}, { india: null, status: 'failed' }).v, of({}, { india: null, status: 'failed' }).off, of({}, { india: null, status: 'loading' }).off], [null, ['blank'], ['wait']])
  assert.deepEqual(of({}, { india: { ...india, day: day(6) } }).off, ['late'])
  assert.deepEqual([of({ st: { ...st, own: { rate: 150, on: today } } }, { india: null, status: 'failed' }).off, of({ link: { on: true, joined: false, ask: {} } }).off], [[], ['apart']])
  const sums = addUp({ entries: [], parts: [of()], fx: null, funds: null, today })
  assert.deepEqual([sums.total, sums.split.map((s) => [s.name, s.seeds])], [of().v, [['Silver', 100]]])
  // What's held changes with the silver, not with its price or what was paid.
  const mark = (more, price) => heldMark([of(more, price)], [])
  assert.equal(mark({ st: { ...st, entries: st.entries.map((e) => ({ ...e, paid: 9 })) } }, { india: { ...india, gram: 150 } }), mark())
  assert.notEqual(mark({ st: { ...st, entries: st.entries.map((e) => ({ ...e, fine: 80 })) } }), mark())
})

test('what may be the same silver typed in here too is found, and anything else is left alone', () => {
  const maybe = (k, n = '', t = '') => maybeSilver(entry({ id: 'a', k, n, t, a: 1 }))
  for (const e of [['metal'], ['metal', 'Jewellery'], ['metal', 'Gold and silver'], ['metal', 'Gold chain', 'and the silver plates'], ['+Silver'], ['+Heirlooms', 'Payal']]) assert.equal(maybe(...e), true, e.join())
  for (const e of [['metal', 'Gold chain'], ['metal', '', 'gold, from the wedding'], ['+Heirlooms', 'Paintings'], ['savings', 'Silver account'], ['-Silver loan'], ['goldloan', 'Silver']]) assert.equal(maybe(...e), false, e.join())
})

test("Bitcoin: the starting stack counts, and so do the settings that change it", () => {
  const plan = { meta: { seed: { price: 100, local: 9000, fx: 90, high: 200, at: '2030-01-01' }, feed: { url: 'x' } }, plan: { version: 3, start: '2030-01', openLots: [{ d: '2029-01-01', u: 0.5, p: 80, b: 40, l: 3600 }] } }
  const buy = { id: 'b', k: 'buy', d: '2030-02-01', u: 0.25, c: 'base', a: 25, f: 0, x: 90, r: false, t: 0, nf: 0, v: '', n: '' }
  const live = { status: 'live', price: 120, local: 10900, fx: 90.8, at: Date.parse(`${today}T06:00:00Z`) }
  const st = { ...btc.blank(), planFor: 3, entries: [buy] }
  const of = (more) => bitcoinPart({ plan, st, live, kept: null, today, link: { on: false }, ...more })
  assert.deepEqual([of().n, of().v, of().usd, of().off], [0.75, 8175, 90, []])
  assert.equal(of({ st: { ...st, plan: { openOff: true } } }).v, 2725)
  assert.deepEqual([of({ st: btc.blank() }).v, of({ st: btc.blank() }).off], [5450, ['none']]) // the stack, and maybe more elsewhere
  assert.deepEqual(of({ st: btc.blank(), link: linked }).off, [])
  const kept = { price: 110, local: 10000, fx: 90.9, at: Date.parse(`${day(3)}T06:00:00Z`) }
  const down = of({ live: { status: 'error' }, kept })
  assert.deepEqual([down.v, down.day, down.off], [7500, day(3), ['late']])
  assert.equal(of({ live: { status: 'error' }, kept, st: { ...st, quote: { ...kept, local: 9900, at: kept.at + 864e5 } } }).v, 7425) // the newer of the two
  assert.deepEqual(of({ live: { status: 'loading' } }).off, ['wait'])
  assert.deepEqual([of({ live: { status: 'error' } }).v, of({ live: { status: 'error' } }).off], [6750, ['late']]) // the plan's own price is the last resort
})

test('US stocks: rupees at the rate, and an old or missing price says so', () => {
  const st = { entries: [{ id: 'u', k: 'buy', s: 'CNDX', d: '2030-01-02', u: 2, a: 100, f: 1, l: 9000, n: '' }] }
  const priced = (d) => ({ prices: { funds: { CNDX: { close: [[d, 60]], splits: [] } }, inr: [[d, 90]] }, fresh: { CNDX: { live: false, at: 0, day: d, odd: false } } })
  const of = (more) => stocksPart({ st, ...priced(day(1)), fx: 90, asking: false, failed: false, today, link: { on: false }, ...more })
  assert.deepEqual([of().v, of().usd, of().day, of().off], [10800, 120, day(1), []]) // the last close, while the market is shut
  assert.deepEqual(of({ failed: true }).off, ['late'])
  assert.deepEqual(of({ fresh: { CNDX: { live: false, at: 0, day: day(1), odd: true } } }).off, ['late'])
  assert.deepEqual(of(priced(day(9))).off, ['late'])
  assert.deepEqual(of({ asking: true }).off, ['wait'])
  assert.deepEqual([of({ fx: null }).v, of({ fx: null }).off], [null, ['blank']])
  assert.deepEqual([of({ prices: null, fresh: {} }).v, of({ prices: null, fresh: {} }).off], [9000, ['blank']]) // counted at what it cost
  assert.deepEqual([of({ st: null }).v, of({ st: null }).off], [null, ['none']])
  assert.deepEqual([of({ st: null, link: linked }).v, of({ st: null, link: linked }).off], [0, []])
  // One that the page doesn't have any more counts at what it cost for good, so that's no reason to doubt the total.
  const gone = of({ st: { entries: [...st.entries, { ...st.entries[0], id: 'v', s: 'SPYL', l: 5000 }] } })
  assert.deepEqual([gone.v, gone.off, gone.cost], [15800, [], ['SPYL']])
})

test("the dollar: CNBC's or CoinGecko's, or else the last close", () => {
  const prices = { funds: {}, inr: [[day(3), 90]] }
  const of = (more) => ratePart({ prices, quotes: { INR: {} }, fresh: { INR: { live: false, at: 0, day: day(3) } }, asking: false, today, ...more })
  assert.deepEqual([of().fx, of().day, of().off], [90, day(3), []]) // at a weekend nobody has a newer one
  assert.deepEqual(of({ quotes: null }).off, ['late'])
  assert.deepEqual(of({ asking: true, quotes: null }).off, ['wait'])
  assert.deepEqual([of({ prices: null, quotes: null, fresh: {} }).fx, of({ prices: null, quotes: null, fresh: {} }).off], [null, ['blank']])
})

// ── Fund prices ────────────────────────────────────────────────────────────
const HEAD = 'Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Plan;Option;Net Asset Value;Date'
const AMFI = `${HEAD}\r\n \r\nOpen Ended Schemes(Equity)\r\n \r\nSome Mutual Fund\r\n \r
1;INF1;-;Alpha Flexi Cap Fund;Direct Plan;Growth;78.1234;14-Jun-2030\r
2;INF2;-;Alpha Flexi Cap Fund;Regular Plan;Growth;70;14-Jun-2030\r
3;INF3;INF4;Alpha Flexi Cap Fund;Direct Plan;IDCW Option;30;14-Jun-2030\r
4;INF5;INF6;Alpha Flexi Cap Fund;Direct Plan;GROWTH;31;14-Jun-2030\r
5;-;-;Beta  Liquid Fund;Direct Plan;Growth;1000;14-Jun-2030\r
6;INF7;-;Beta Liquid Fund;Direct Plan;Growth Option;3471.28;14-Jun-2030\r
7;INF8;-;Beta Gilt Fund (Formerly Known as Old (Gilt) Fund);Direct Plan;Growth;20;12-Jun-2030\r
8;INF9;-;Beta Gilt Fund;Direct Plan;Provident Fund and Trust-Growth;21;14-Jun-2030\r
9;INF10;-;Gone Fund;Direct Plan;Growth;10;02-Jul-2028\r
10;INF11;-;Index Fund;Direct Plan;;11.5;14-Jun-2030\r
11;INF12;-;Empty Fund;Direct Plan;Growth;0.0000;14-Jun-2030\r
12;INF13;-;Beta Overnight Fund;Direct Plan;Unclaimed Redemption - Growth Plan;1417;14-Jun-2030\r
`
test("AMFI's file gives every direct growth plan that's still going, once and with a clear name", () => {
  assert.deepEqual(readAmfi(AMFI).map((f) => [f.code, f.name, f.price, f.day]), [
    ['1', 'Alpha Flexi Cap Fund', 78.1234, '2030-06-14'], ['6', 'Beta Liquid Fund', 3471.28, '2030-06-14'],
    ['7', 'Beta Gilt Fund', 20, '2030-06-12'], ['8', 'Beta Gilt Fund (Provident Fund and Trust)', 21, '2030-06-14'], ['10', 'Index Fund', 11.5, '2030-06-14'],
  ])
  // The layout it had before, with the plan in the name.
  const before = 'Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Net Asset Value;Date\n1;INF1;-;Alpha Flexi Cap Fund - Direct Plan - Growth;78.1;14-Jun-2030\n2;INF2;-;Alpha Flexi Cap Fund - Regular Plan - Growth;70;14-Jun-2030\n'
  assert.deepEqual(readAmfi(before).map((f) => f.price), [78.1])
  assert.throws(() => readAmfi('<html>Down for maintenance</html>'))
})

test('fund prices never go back, a gone fund keeps its last one, and a wild one has to stand for a week', () => {
  const f = (code, price, d) => ({ code, name: `Fund ${code}`, price, day: d })
  const { funds: out, odd } = renewFunds([f('a', 10, day(1)), f('b', 20, day(1)), f('c', 30, day(1)), f('d', 40, day(8)), f('old', 5, day(500))], [f('a', 11, day(0)), f('b', 19, day(3)), f('c', 60, day(0)), f('d', 90, day(0))])
  assert.deepEqual(out.map((x) => [x.code, x.price]), [['a', 11], ['b', 20], ['c', 30], ['d', 90]])
  assert.deepEqual(odd.map(([was]) => was.code), ['c'])
  assert.deepEqual([...readFunds(JSON.parse(writeFunds(out))).values()].map((x) => [x.code, x.price, x.day]), out.map((x) => [x.code, x.price, x.day]))
  assert.equal(readFunds({ funds: [] }), null)
})

test('a fund is found by any of its words, joined up or not', () => {
  const all = readFunds({ day: today, funds: [['1', 'Omega Alpha Flexi Cap Fund', 1], ['2', 'Alpha Flexi Cap Fund', 1], ['3', 'Alpha Nifty 50 Index Fund', 1], ['4', 'Beta Small Cap Fund', 1], ['5', 'A Nifty 500 Fund', 1]] })
  assert.deepEqual(findFunds(all, 'alpha flexicap').map((f) => f.code), ['2', '1'])
  assert.deepEqual(findFunds(all, 'nifty 50 direct growth').map((f) => f.code), ['3', '5'])
  assert.deepEqual(findFunds(all, '4').map((f) => f.code), ['4'])
  assert.deepEqual([findFunds(all, 'gamma'), findFunds(all, ' ')], [[], []])
})

// ── Keeping it ─────────────────────────────────────────────────────────────
test("records come back as they were saved, and ones that can't be read are set aside", () => {
  const kept = new Map()
  const store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }
  const st = { ...blank(), entries: [entry({ id: 'a', k: 'mf', s: '111111', u: 5, e: true, n: 'A Fund' }), entry({ id: 'b', k: '-Chit fund', a: 50 })], days: { [today]: [5, 2, 90, 600, 7] }, apart: ['b'], changedAt: 7 }
  saveState(st, store)
  assert.deepEqual(loadState(store).state, st)
  assert.deepEqual({ ...readBackup(backupText(st)).state, backupAt: 0 }, st)
  assert.ok(readBackup('{"app":"kk-us-stocks","state":{"entries":[]}}').error)
  kept.set('kk_wealth_v1', '{"entries":[')
  assert.equal(loadState(store).trouble, 'unreadable')
  assert.equal(kept.get('kk_wealth_v1_unreadable'), '{"entries":[')
})
