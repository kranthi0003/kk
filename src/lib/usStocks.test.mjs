import test from 'node:test'
import assert from 'node:assert/strict'
import { ahead, book, cleanEntry, fillIn, history, paceOf, readLink, readPrices, sameAs, waitingFor } from './usStocks.mjs'
import { backupText, blank, loadState, newest, readBackup, saveState } from './usStocksStore.mjs'

// Made-up buys and prices, nothing like the real ones: two weeks of January
// 2030, with a gap for the weekend.
const e = (k, s, d, a, o = {}) => cleanEntry({ id: `${k}${s}${d}`, k, s, d, a, ...o })
const prices = readPrices({
  funds: { CNDX: { close: [['2030-01-03', 100], ['2030-01-04', 110], ['2030-01-07', 90], ['2030-01-08', 120]] }, MSFT: { close: [['2030-01-07', 40], ['2030-01-08', 50]] } },
  inr: [['2030-01-03', 80], ['2030-01-08', 100]],
})
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`)
const store = (kept = {}) => ({ getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v) }, kept })

test('charges count as put in, and the rupee profit includes the currency', () => {
  const b = book([e('buy', 'CNDX', '2030-01-03', 198, { f: 2, l: 16000, u: 2 })], prices, 100)
  assert.deepEqual([b.put, b.worth, b.putR, b.worthR], [200, 240, 16000, 24000])
  near(b.funds[0].average, 100)
  assert.equal(b.day, '2030-01-08')
  assert.deepEqual([b.held['buyCNDX2030-01-03'].put, b.held['buyCNDX2030-01-03'].worth], [200, 240])
})

test('a buy counts at what it cost until its units are in', () => {
  const wait = e('buy', 'CNDX', '2030-01-07', 99, { f: 1, l: 9000 })
  const b = book([e('buy', 'CNDX', '2030-01-03', 100, { l: 8000, u: 1 }), wait], prices, 100)
  assert.deepEqual([b.put, b.worth, b.worthR, b.waiting.length], [200, 220, 21000, 1])
  assert.deepEqual([b.funds[0].units, b.funds[0].average], [1, 100]) // it isn't in the average either
  const alone = book([wait], prices, 100)
  assert.deepEqual([alone.worth - alone.put, alone.worthR - alone.putR, alone.day], [0, 0, ''])
})

test('shares that vest count at their value that day, and a sale takes the oldest first', () => {
  const b = book([
    e('vest', 'MSFT', '2030-01-07', 400, { l: 32000, u: 10 }), e('buy', 'MSFT', '2030-01-04', 60, { l: 4800, u: 2 }),
    e('sell', 'MSFT', '2030-01-08', 250, { f: 10, l: 24000, u: 5 }),
  ], prices, 100)
  const sale = b.sales['sellMSFT2030-01-08']
  near(sale.cost, 60 + 3 * 40)
  near(sale.gain, 240 - 180)
  near(sale.gainR, 24000 - 4800 - 9600)
  assert.deepEqual([b.funds[0].units, b.put, b.worth, b.problems.length], [7, 280, 350, 0])
})

test("selling more than there is only counts what was there, and says so", () => {
  const b = book([e('buy', 'CNDX', '2030-01-03', 100, { l: 8000, u: 1 }), e('sell', 'CNDX', '2030-01-08', 240, { l: 24000, u: 2 })], prices, 100)
  near(b.sales['sellCNDX2030-01-08'].gain, 20)
  assert.deepEqual([b.funds.length, b.worth, b.problems.map((p) => p.id)], [0, 0, ['sellCNDX2030-01-08']])
})

test('units bought before a split count as what they became', () => {
  const split = readPrices({ funds: { CNDX: { close: [['2030-01-03', 50], ['2030-01-08', 60]], splits: [['2030-01-07', 2]] } }, inr: [['2030-01-03', 80]] })
  const b = book([e('buy', 'CNDX', '2030-01-03', 100, { l: 8000, u: 1 }), e('buy', 'CNDX', '2030-01-08', 60, { l: 4800, u: 1 })], split, 80)
  assert.deepEqual([b.funds[0].units, b.worth], [3, 180])
  assert.equal(history([e('buy', 'CNDX', '2030-01-03', 100, { u: 1 })], split)[0].worth, 100)
})

test('without prices everything counts at what it cost', () => {
  const b = book([e('buy', 'CNDX', '2030-01-03', 100, { l: 8000, u: 1 })], null, null)
  assert.deepEqual([b.put, b.worth, b.worthR, b.day], [100, 100, 8000, ''])
  assert.ok(Number.isNaN(book([e('buy', 'CNDX', '2030-01-03', 100, { l: 8000, u: 1 })], prices, null).worthR)) // no exchange rate isn't ₹0
  assert.deepEqual(history([e('buy', 'CNDX', '2030-01-03', 100, { u: 1 })], null), [])
})

test('the history has a point for every close since the first buy, in both currencies', () => {
  const h = history([e('buy', 'CNDX', '2030-01-05', 90, { l: 7200, u: 1 }), e('buy', 'CNDX', '2030-01-08', 50, { l: 5000 })], prices)
  assert.deepEqual(h, [
    { d: '2030-01-07', put: 90, putR: 7200, worth: 90, worthR: 7200 },
    { d: '2030-01-08', put: 140, putR: 12200, worth: 170, worthR: 17000 },
  ])
})

test("the pace is what went in a month, and a new month doesn't count until something has", () => {
  const buys = [e('buy', 'CNDX', '2030-01-20', 100, { l: 8000 }), e('buy', 'CNDX', '2030-03-20', 200, { l: 19000 })]
  assert.deepEqual(['2030-03-31', '2030-04-30', '2030-05-01'].map((d) => paceOf(buys, d)), [{ monthly: 100, monthlyR: 9000, months: 3, end: '2030-03' }, { monthly: 100, monthlyR: 9000, months: 3, end: '2030-03' }, { monthly: 75, monthlyR: 6750, months: 4, end: '2030-04' }])
  assert.deepEqual(paceOf([buys[0]], '2030-01-20'), { monthly: 100, monthlyR: 8000, months: 1, end: '2030-01' })
  assert.equal(paceOf(buys, '2031-03-31').monthly, 200 / 12) // only the past year
  // shares that vest, sold to buy something else, are only counted once
  assert.equal(paceOf([e('vest', 'MSFT', '2030-01-10', 100), e('sell', 'MSFT', '2030-01-10', 60), e('buy', 'CNDX', '2030-01-10', 60)], '2030-01-31').monthly, 100)
  assert.equal(paceOf([], '2030-01-31'), null)
})

test('the years ahead start from today and grow at each rate', () => {
  const { paid, runs } = ahead({ worth: 1000, put: 700, monthly: 100, raise: 0.1, years: 2 })
  assert.deepEqual(paid.map(Math.round), [700, 1900, 3220]) // what it has made so far didn't go in
  assert.deepEqual(runs.map((r) => r.values[0]), [1000, 1000, 1000])
  assert.ok(runs[0].values[2] > paid[2] && runs[1].values[2] > runs[0].values[2] && runs[2].values[2] > runs[1].values[2])
})

test('two of amount, units and price give the third, and a blank stays blank', () => {
  assert.deepEqual(fillIn({ k: 'buy', a: '$1,000', f: '2', u: '', p: '400' }), { a: 1000, f: 2, u: 2.5, p: 400 })
  assert.deepEqual(fillIn({ k: 'buy', a: '', f: '', u: '2.5', p: '400' }), { a: 1000, f: 0, u: 2.5, p: 400 })
  assert.deepEqual(fillIn({ k: 'sell', a: '1000', f: '', u: '2.5', p: '' }), { a: 1000, f: 0, u: 2.5, p: 400 })
  assert.deepEqual(fillIn({ k: 'buy', a: '1000', f: 'x', u: '', p: '' }, 400), { a: 1000, f: 0, u: 0, p: 0 }) // still waiting for its units
  assert.deepEqual(fillIn({ k: 'vest', a: '9', f: '9', u: '3', p: '' }, 40.005), { a: 120.02, f: 0, u: 3, p: 40.005 })
})

test('a link fills in the form, and leaves out what it cannot read', () => {
  assert.deepEqual(readLink('fund=cndx&date=2030-01-31&amount=$1,234.50&charges=1&units=2&price=617.25&rupees=₹99,000&note=a%20b'),
    { k: 'buy', s: 'CNDX', d: '2030-01-31', a: 1234.5, f: 1, l: 99000, u: 2, p: 617.25, n: 'a b' })
  assert.deepEqual(readLink('fund=GOLD&date=31-01-2030&amount=-5&units=abc&rupees=10&kind=gift'), { k: 'buy', s: '', d: '', a: 0, f: 0, l: 10, u: 0, p: 0, n: '' })
  assert.equal(readLink('hello=1'), null)
})

test("units in a link go to the buy that's waiting for them, and a second copy is noticed", () => {
  const all = [e('buy', 'CNDX', '2030-01-03', 100), e('buy', 'CNDX', '2030-01-07', 100, { u: 1 })]
  const link = (o) => readLink(new URLSearchParams({ fund: 'CNDX', date: '2030-01-03', units: 1, ...o }).toString())
  assert.equal(waitingFor(all, link()), all[0])
  assert.equal(waitingFor(all, link({ date: '' })), all[0])
  assert.equal(waitingFor(all, link({ amount: 250 })), null)
  assert.equal(waitingFor(all, link({ units: '' })), null)
  assert.equal(sameAs(all, e('buy', 'CNDX', '2030-01-07', 100, { id: 'new' })), all[1])
  assert.equal(sameAs(all, all[1]), null)
})

test("records survive storage, and ones that can't be read are set aside", () => {
  const box = store()
  const state = { ...blank(), entries: [e('buy', 'CNDX', '2030-01-03', 100, { n: 'Order 7' })], pace: { monthly: 250, unit: 'inr' }, changedAt: 5 }
  assert.ok(saveState(state, box))
  assert.deepEqual(loadState(box), { state, trouble: '' })
  assert.deepEqual(newest({ ...blank(), changedAt: 4 }, box).entries, state.entries)
  assert.equal(newest({ ...blank(), changedAt: 6 }, box).entries.length, 0)
  const bad = store({ kk_us_stocks_v1: '{"entries":' })
  assert.deepEqual(loadState(bad), { state: null, trouble: 'unreadable' })
  assert.equal(bad.kept.kk_us_stocks_v1_unreadable, '{"entries":')
  assert.equal(loadState(store()).trouble, '')
})

test('a backup brings the records back, and other files are turned away', () => {
  const state = { ...blank(), entries: [e('vest', 'MSFT', '2030-01-07', 400, { u: 10 }), e('buy', 'LATER', '2030-01-07', 5)], pace: { years: 15, raise: 0.05 } }
  const at = new Date(Date.UTC(2030, 0, 31))
  const back = readBackup(backupText(state, at))
  assert.deepEqual([back.state, back.at], [{ ...state, backupAt: at.getTime() }, at])
  for (const text of ['hello', '{}', '{"app":"kk-gold-album","album":{"entries":[]}}', '{"app":"kk-us-stocks","state":{}}']) assert.ok(readBackup(text).error)
})
