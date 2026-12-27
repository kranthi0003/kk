import test from 'node:test'
import assert from 'node:assert/strict'
import { book, cleanEntry, dueItems, earlierOf, limitAt, monthlyAt, monthsLeft, monthsOf, nextStep, planOf, readAmount, toCsv, yearsOf } from './btcLedger.mjs'
import { backupFile, blank, forPlan, hasOld, loadState, mergeStates, newest, openOld, readBackup, retireOld, saveState } from './btcStore.mjs'
import { snapshots } from './btcMarket.mjs'
import { isAddress } from './btcWallet.js'

// A made-up plan, nothing like the real one: two years from March 2030, $100 a
// month, up 20% every five. `on` is a day in the plan's month k.
const data = { plan: { start: '2030-03', years: 2, monthly: 100, step: 0.2, every: 5, target: 5000 }, meta: { seed: { fx: 90 } } }
const on = (k, day = 5) => new Date(Date.UTC(2030, 2 + k, day)).toISOString().slice(0, 10)
const p = planOf(data, {})
const e = (k, d, a, o = {}) => cleanEntry({ id: `${k}${d}`, k, d, a, u: k === 'res' ? 0 : a / 10000, c: 'base', x: 90, ...o })
const chain = (entries, today = on(4, 10)) => {
  const bk = book(entries, { start: p.start, opening: { lots: p.openLots, where: p.openWhere } })
  const months = monthsOf(p, bk, today)
  return { bk, months, years: yearsOf(p, months), left: monthsLeft(p, months, today) }
}
const storage = (start = {}) => {
  const kept = new Map(Object.entries(start))
  return { kept, get length() { return kept.size }, key: (i) => [...kept.keys()][i], getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) }
}

test('a month is as full as what went in: part, over, cash, skipped and still to come', () => {
  const { months } = chain([
    e('buy', on(0), 40), e('buy', on(1), 200), e('buy', on(2), 80), e('res', on(2, 6), 20), e('buy', on(4, 2), 99.7),
  ])
  assert.deepEqual(months.slice(0, 6).map((m) => [m.when, m.done, m.fill.btc, m.fill.cash]), [
    ['past', false, 0.4, 0], ['past', true, 2, 0], ['past', true, 0.8, 0.2], ['past', false, 0, 0], ['now', true, 0.997, 0], ['ahead', false, 0, 0],
  ])
  assert.equal(months.length, 24)
  assert.ok(Math.abs(months[6].due - 120) < 1e-9)
})

test("a buy from the reserve shows on its block but doesn't pay for the month", () => {
  const { months, bk } = chain([e('res', on(1), 60), e('buy', on(2), 60, { r: true })])
  assert.deepEqual([months[2].fill, months[2].got, months[2].done], [{ btc: 0, cash: 0, dep: 0.6 }, 0, false])
  assert.equal(bk.reserve, 0)
  assert.equal(bk.contrib, 60)
})

test('a doubled month makes up for a skipped one, and only then is the year finished', () => {
  const buys = Array.from({ length: 12 }, (_, k) => e('buy', on(k), 100 * 1.2 ** Math.floor(k / 5)))
  const skipped = buys.filter((_, k) => k !== 3)
  assert.equal(chain(buys, on(13, 1)).years[0].done, true)
  const short = chain(skipped, on(13, 1)).years[0]
  assert.equal(short.done, false)
  assert.ok(short.share < 1)
  assert.equal(chain([...skipped, e('buy', on(8, 20), 100)], on(13, 1)).years[0].done, true)
})

test("this month counts as one to go until it's in", () => {
  assert.equal(chain([], on(0, 26)).left, 24)
  assert.equal(chain([e('buy', on(0, 26), 50)], on(0, 26)).left, 24)
  assert.equal(chain([e('buy', on(0, 26), 100)], on(0, 26)).left, 23)
  assert.equal(chain([], on(-1)).left, 24)
  assert.equal(chain([], on(40)).left, 0)
})

test('step-ups stop at the limit, and none is promised after it', () => {
  const q = planOf({ ...data, plan: { ...data.plan, cap: 130 } }, {})
  assert.deepEqual([0, 5, 10, 23].map((k) => monthlyAt(q, k)), [100, 120, 130, 130])
  assert.equal(limitAt(q), 10)
  assert.deepEqual([-1, 5, 10].map((k) => nextStep(q, k)), [{ ym: '2030-08', amount: 120, last: false }, { ym: '2031-01', amount: 130, last: true }, null])
  assert.equal(limitAt(p), null)
  assert.equal(nextStep(p, 19).last, true) // the plan ends before another
  assert.equal(nextStep(p, 20), null)
})

test('what goes in before the plan joins the starting stack, oldest first, cash as well', () => {
  const q = planOf({ ...data, plan: { ...data.plan, openLots: [{ d: on(-8), u: 0.01, p: 20000, b: 200, l: 18000, tx: 'aa' }, { d: on(-3), u: 0.02, p: 30000, b: 600, l: 54000, tx: 'bb' }] } }, {})
  const entries = [e('buy', on(-6), 50), e('buy', on(0), 100), e('sell', on(-2), 5), e('res', on(-2), 30), e('res', on(-1), -10), e('buy', on(-1), 20, { r: true })]
  const bk = book(entries, { start: q.start, opening: { lots: q.openLots, where: q.openWhere } })
  assert.deepEqual(earlierOf(q, bk, entries).map((b) => [b.d, b.src, b.part]), [
    [on(-8), 'estimate', 'btc'], [on(-6), 'entry', 'btc'], [on(-3), 'estimate', 'btc'], [on(-2), 'entry', 'cash'], [on(-1), 'entry', 'dep'],
  ])
})

test("a sale uses up the oldest Bitcoin first, and only what's on the exchange", () => {
  const { bk } = chain([
    e('buy', on(0), 100), e('buy', on(1), 300, { u: 0.02 }), e('out', on(2), 0, { u: 0.015, nf: 0.001 }), e('sell', on(3), 400, { u: 0.02 }),
  ])
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`)
  const sale = bk.sells[`sell${on(3)}`]
  near(sale.q, 0.015)
  near(sale.gainB, 120)
  near(sale.gainL, 120 * 90)
  near(bk.units, 0.014)
  near(bk.cold, 0.014)
  near(bk.basisB, 210)
  assert.deepEqual(bk.problems.map((x) => x.k), ['oversell'])
})

test("the CSV says what each sale cost and made, and typed text can't run as a formula", () => {
  const entries = [e('buy', on(0), 100, { v: '=SUM(A1)', n: 'a "b", c' }), e('sell', on(1), 150, { u: 0.01, t: 46, v: '-x', n: '' })]
  const [head, buy, sale] = toCsv(entries, chain(entries).bk, { meta: { cur: { base: { code: 'USD' }, local: { code: 'INR' } } } }).split('\r\n')
  assert.equal(head, 'date,type,units,currency,amount,fee,rate_local_per_base,amount_base,amount_local,price_base,price_local,from_reserve,network_fee_units,where,note,cost_local_fifo,gain_local')
  assert.equal(buy, `${on(0)},buy,0.01,USD,100,,90,100.00,9000.00,10000.00,900000.00,,,'=SUM(A1),"a ""b"", c",,`)
  assert.equal(sale, `${on(1)},sell,0.01,USD,150,,90,150.00,13500.00,15000.00,1350000.00,,,'-x,,9000.00,4500.00`)
})

test('amounts are read the way people type them, and a blank is never zero', () => {
  assert.deepEqual(['₹12,345', '$250', ' 0.025 BTC', 'Rs. 1,19,000.50', '-20', '\u221220', '.5'].map(readAmount), [12345, 250, 0.025, 119000.5, -20, -20, 0.5])
  assert.deepEqual(['', '  ', '12k', '1.2.3', '-'].map(readAmount), [NaN, NaN, NaN, NaN, NaN])
})

test("records survive storage, and ones that can't be read are set aside once", () => {
  const store = storage()
  const st = { ...blank(), entries: [e('buy', on(0), 100)], changedAt: 5 }
  assert.equal(saveState(st, store), true)
  assert.deepEqual(loadState(store).st.entries, st.entries)

  const broken = storage({ btc_ledger_v1: '{"entries":[{' })
  assert.equal(loadState(broken).trouble, 'unreadable')
  assert.equal(loadState(broken).trouble, 'unreadable')
  saveState(blank(), broken)
  assert.deepEqual([...broken.kept].filter(([k]) => k.startsWith('btc_ledger_v1_orphan_')).map(([, v]) => v), ['{"entries":[{'])

  const shut = { getItem() { throw new Error('no') }, setItem() { throw new Error('no') } }
  assert.equal(loadState(shut).trouble, 'blocked')
  assert.equal(saveState(blank(), shut), false)
})

// A review every June, in a plan that starts in March.
const june = { ...data, plan: { ...data.plan, version: 2 }, sections: { plan: [{ type: 'checklist', id: 'look', per: 'year', month: 6, items: [{ id: 'keys' }] }] } }
const reviews = (today, ticks = {}) => dueItems({ data: june, st: { ...blank(), ticks }, p, bk: chain([]).bk, qt: { price: 1 }, zone: 0, today }).filter((d) => d.id === 'review').map((d) => d.year)

test('the yearly review is due in its month and the next, once the plan has begun', () => {
  assert.deepEqual(['2029-06-10', '2030-05-31', '2030-06-01', '2030-07-31', '2030-08-01', '2032-06-01'].map((d) => reviews(d)), [[], [], [2030], [2030], [], []])
  assert.deepEqual(reviews('2031-06-01', { 'look:2030:keys': '2030-06-03' }), [2031])
  assert.deepEqual(reviews('2031-06-01', { 'look:2031:keys': '2031-06-01' }), [])
})

test("a new plan isn't hidden by numbers typed under the last one, and the records stay", () => {
  const was = {
    ...blank(), entries: [e('buy', on(-1), 40)], plan: { monthly: 650, start: '2030-01', cap: 90, target: 1, openBase: 5, openLocal: 2500, threshold: 700, surcharge: 0.1 },
    proj: { monthly: 9, years: 3, log: 1 }, ticks: { 'set:key': '2030-02-01', 'look:1:keys': '2030-02-01', 'look:2:keys': '2031-07-02' }, sound: true,
  }
  const now = forPlan(was, june)
  assert.deepEqual([now.entries, now.sound, now.proj], [was.entries, true, { log: 1 }])
  assert.deepEqual(now.plan, { openLocal: 2500, threshold: 700 })
  assert.deepEqual(now.ticks, { 'set:key': '2030-02-01', 'look:2030:keys': '2030-02-01', 'look:2031:keys': '2031-07-02' })
  assert.deepEqual(planOf(june, { plan: { surcharge: 0.1 } }), planOf(june, {})) // a setting the page no longer has
  // what's typed under this one counts, and comes back from its backup
  const own = { ...now, plan: { ...now.plan, monthly: 120 } }
  assert.equal(forPlan(own, june), own)
  assert.equal(planOf(june, own).monthly, 120)
})

test("another tab's newer records win, and older ones don't", () => {
  const theirs = { ...blank(), entries: [e('buy', on(0), 100)], changedAt: 9 }
  const store = storage({ btc_ledger_v1: JSON.stringify(theirs) })
  assert.equal(newest({ ...blank(), changedAt: 5 }, store).entries.length, 1)
  assert.equal(newest({ ...blank(), changedAt: 12 }, store).entries.length, 0)
})

test('a backup brings the records back, never holds the old key, and other files are turned away', async () => {
  const st = { ...blank(), entries: [e('buy', on(0), 100, { n: 'Order 7' }), e('sell', on(1), 60, { t: 46 })], plan: { monthly: 120 }, oldKey: 'secret' }
  const file = backupFile(st, 'bitcoin', Date.UTC(2026, 11, 26, 6))
  assert.ok(!file.text.includes('secret'))
  const back = await readBackup(file.text)
  assert.deepEqual([back.st.entries, back.st.plan], [st.entries, st.plan])
  assert.equal(back.st.entries[1].t, 46) // no longer shown, but part of the record
  assert.equal((await readBackup('hello')).error, 'format')
  assert.equal((await readBackup('{"app":"kk-gold-album","album":{"entries":[]}}')).error, 'format')
})

test('records sealed by the old page open with their key, and stay put until they are saved', async () => {
  const b64 = (bytes) => Buffer.from(bytes).toString('base64')
  const raw = crypto.getRandomValues(new Uint8Array(32))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt'])
  const older = { ...blank(), entries: [e('buy', on(-2), 30), e('buy', on(0), 1)], plan: { monthly: 70 }, ticks: { a: '1' } }
  const box = { iv: b64(iv), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(older))))) }

  const store = storage({ sk_state_v1: JSON.stringify(box) })
  await assert.rejects(openOld(b64(crypto.getRandomValues(new Uint8Array(32))), store))
  assert.equal(hasOld(store), true)
  const opened = await openOld(b64(raw), store)
  assert.equal(hasOld(store), true)

  const now = { ...blank(), entries: [e('buy', on(0), 100)], plan: { monthly: 120 }, ticks: { b: '2' } }
  const both = mergeStates(now, opened)
  assert.deepEqual(both.entries.map((x) => [x.d, x.a]), [[on(-2), 30], [on(0), 100]])
  assert.deepEqual([both.plan, both.ticks], [{ monthly: 120 }, { a: '1', b: '2' }])
  retireOld(store)
  assert.deepEqual([hasOld(store), store.kept.get('sk_state_v1_moved')], [false, JSON.stringify(box)])

  const sealed = JSON.stringify({ kind: 'ledger-backup', v: 1, at: '2026-11-20T00:00:00Z', ...box })
  assert.equal((await readBackup(sealed)).error, 'locked')
  assert.equal((await readBackup(sealed, b64(new Uint8Array(32)))).error, 'key')
  assert.deepEqual((await readBackup(sealed, b64(raw))).st.entries, older.entries)
})

test('who added Bitcoin is measured from an earlier day, one snapshot a day', () => {
  const day = (h) => ({ companies: { list: [{ n: 'Acme', h }] }, governments: { list: [] } })
  const first = snapshots(null, day(10), '2026-12-01')
  assert.equal(first.since.companies, null)
  const again = snapshots(first.kept, day(11), '2026-12-01')
  assert.deepEqual([again.since.companies, again.kept.companies.length], [null, 1])
  const later = snapshots(again.kept, day(15), '2026-12-03')
  assert.deepEqual(later.since.companies, { d: '2026-12-01', h: { Acme: 10 } })
  assert.equal(snapshots(later.kept, day(15), '2027-03-01').since.companies, null)
})

// The examples from BIP 173 and BIP 350.
test('a mistyped wallet address is caught', () => {
  const real = ['bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4', 'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0']
  for (const address of real) {
    assert.equal(isAddress(address), true)
    for (let i = 3; i < address.length; i++) assert.equal(isAddress(`${address.slice(0, i)}${address[i] === 'q' ? 'p' : 'q'}${address.slice(i + 1)}`), false)
  }
  for (const wrong of ['', undefined, 'bc1', real[0].slice(0, -1), real[0].slice(3), `${real[0].slice(0, 9)}${real[0][10]}${real[0][9]}${real[0].slice(11)}`]) assert.equal(isAddress(wrong), false)
})
