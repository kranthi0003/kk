import test from 'node:test'
import assert from 'node:assert/strict'
import {
  albumOf, cheapestOf, cleanAlbum, coinsOf, countCoins, editEntry, paceOf, placesOf, premiumOf, ratesFor, reached, readNumber, setsOf, splitOut, takeOut, totals,
} from './goldCoins.mjs'
import { backupText, loadAlbum, loadPrice, readBackup, saveAlbum } from './goldStore.mjs'
import { fromDaily, fromLive } from './goldPrice.mjs'

const TODAY = '2026-06-30'
const buy = (n, paid, date = '', karat = 22) => ({ id: `${n}-${paid}-${date}-${karat}`, n, paid, date, karat, note: '' })

test("India's rate is the world price plus duty, and 22K is 91.6% of it", () => {
  assert.deepEqual(ratesFor({ world: 10000, duty: 15, today: TODAY }), { 22: 10534, 24: 11500, own: false })
  assert.deepEqual(ratesFor({ world: 10000, duty: 0, today: TODAY }), { 22: 9160, 24: 10000, own: false })
  assert.equal(ratesFor({ world: null, today: TODAY }), null)
})

test("a rate typed in for today wins, whichever purity it's for, and yesterday's doesn't", () => {
  const today = (karat, rate) => ratesFor({ world: 10000, today: TODAY, own: { rate, karat, on: TODAY } })
  assert.deepEqual(today(22, 10992), { 22: 10992, 24: 12000, own: true })
  assert.deepEqual(today(24, 12000), { 22: 10992, 24: 12000, own: true })
  assert.equal(ratesFor({ world: 10000, today: TODAY, own: { rate: 99999, karat: 22, on: '2026-06-29' } })[22], 10534)
  assert.equal(ratesFor({ world: null, today: TODAY, own: { rate: 99999, karat: 22, on: '2026-06-29' } }), null)
  assert.equal(premiumOf(10534, 22, 10000), 15)
})

test('totals with mixed prices, blank prices and both purities', () => {
  const rates = { 22: 11000, 24: 12000 }
  const t = totals([buy(5, null), buy(2, 11500), buy(1, 10000), buy(2, 12600, '', 24)], rates)
  assert.equal(t.coins, 10)
  assert.equal(t.value, 8 * 11000 + 2 * 12000)
  assert.equal(t.priced, 5)
  assert.equal(t.unpriced, 5)
  assert.equal(t.cost, 2 * 11500 + 10000 + 2 * 12600)
  assert.equal(t.gain, 3 * 11000 + 2 * 12000 - t.cost)
  assert.ok(Math.abs(t.gainPct - (t.gain / t.cost) * 100) < 1e-9)
})

test('no price means no gain and no value, never zero', () => {
  assert.equal(totals([buy(5, null)], { 22: 11000, 24: 12000 }).gain, null)
  const t = totals([buy(5, 9000)], null)
  assert.equal(t.value, null)
  assert.equal(t.gain, null)
  assert.equal(t.cost, 45000)
  // A coin given as a gift cost nothing, which isn't the same as unknown.
  assert.equal(totals([buy(1, 0)], { 22: 11000, 24: 12000 }).gain, 11000)
})

test('prices are read the way people type them', () => {
  assert.equal(readNumber('₹11,900'), 11900)
  assert.equal(readNumber('Rs. 1,19,000.50'), 119000.5)
  assert.equal(readNumber('  '), null)
  assert.equal(readNumber('12k'), null)
  assert.equal(readNumber('-5'), null)
})

test('taking one coin out of a purchase keeps every number in place', () => {
  const entries = [buy(2, 9000), buy(5, null), buy(1, 9500)]
  const { entries: next, id } = splitOut(entries, 5)
  assert.deepEqual(next.map((e) => e.n), [2, 2, 1, 2, 1])
  assert.equal(coinsOf(next)[4].entry.id, id)
  assert.equal(new Set(next.map((e) => e.id)).size, next.length)
  assert.deepEqual(splitOut(entries, 3).entries.map((e) => e.n), [2, 1, 4, 1])
  assert.deepEqual(splitOut(entries, 7).entries.map((e) => e.n), [2, 4, 1, 1])
  assert.equal(splitOut(entries, 8).entries, entries)
})

test('a coin stays the same coin however its purchase is changed', () => {
  const at = (entries) => entries.map((e) => [e.id, placesOf(e).join()])
  let all = [{ ...buy(8, null), id: 'a' }, { ...buy(2, 9000), id: 'b' }]
  all = takeOut(all, 5)
  assert.deepEqual(at(all), [['a+0-3.5', '0,1,2,3,5,6,7'], ['b', '0,1']])
  all = splitOut(all, 6).entries
  assert.deepEqual(at(all), [['a+0-3.5', '0,1,2,3,5'], ['a+6', '6'], ['a+7', '7'], ['b', '0,1']])
  all = editEntry(all, 'a+6', { paid: 9100 })
  assert.equal(coinsOf(all)[5].entry.paid, 9100)

  // Fewer coins go from the end, and more go on after the last one.
  assert.deepEqual(at(editEntry(all, 'b', { n: 1 })), [...at(all).slice(0, 3), ['b', '0']])
  assert.deepEqual(at(editEntry(all, 'b', { n: 4 })), [...at(all).slice(0, 3), ['b', '0,1,2,3']])
  const more = editEntry(all, 'a+0-3.5', { n: 7 })
  assert.deepEqual(at(more), [['a+0-3.5', '0,1,2,3,5'], ['a+6', '6'], ['a+7', '7,8,9'], ['b', '0,1']])
  assert.equal(coinsOf(more)[5].entry.paid, 9100)
  assert.deepEqual(at(cleanAlbum({ entries: more }).entries), at(more))
  const dearer = editEntry(all, 'a+0-3.5', { n: 6, paid: 9500 })
  assert.deepEqual(dearer.map((e) => [e.n, e.paid]), [[5, 9500], [1, 9100], [1, null], [1, 9500], [2, 9000]])
})

test('an id that says too much, or the same as another, is sorted out without losing a coin', () => {
  let all = [{ ...buy(60, null), id: 'abcdefghijkl' }]
  for (let no = 2; no < 30; no += 1) all = takeOut(all, no)
  assert.equal(countCoins(all), 32)
  assert.ok(all.every((e) => e.id.length <= 40))
  assert.equal(new Set(all.flatMap((e) => placesOf(e))).size, 32)
  const twice = { entries: [{ ...buy(3, 1), id: 'a' }, { ...buy(2, 2), id: 'b' }, { ...buy(3, 3), id: 'a' }, { ...buy(1, 4), id: 'a+1' }] }
  const clean = cleanAlbum(twice).entries
  assert.deepEqual(clean.map((e) => [e.id, e.n, e.paid]), [['a', 3, 1], ['b', 2, 2], ['a~2', 3, 3], ['a~3', 1, 4]])
  assert.deepEqual(cleanAlbum(twice).entries, clean)
})

test('the pace needs a second purchase and a month to go on', () => {
  assert.equal(paceOf([buy(30, null)], TODAY), null)
  assert.equal(paceOf([buy(30, null, '2026-01-01')], TODAY), null)
  assert.equal(paceOf([buy(3, null, '2026-06-10'), buy(1, null, '2026-06-20')], TODAY), null)
  // 30 undated coins, then 10 more over the 100 days since the first dated one.
  const p = paceOf([buy(30, null), buy(5, null, '2026-03-22'), buy(4, null, '2026-05-01'), buy(6, null, '2026-06-15')], TODAY)
  assert.equal(p.added, 10)
  assert.equal(p.wait, 550) // 55 left at one every ten days
  assert.equal(p.on, '2028-01-01')
  assert.equal(paceOf([buy(60, null, '2026-01-01'), buy(40, null, '2026-06-01')], TODAY), null)
})

test('the cheapest buy waits for two prices to compare', () => {
  assert.equal(cheapestOf([buy(4, 9000), buy(2, null)]), null)
  assert.equal(cheapestOf([buy(4, 9000), buy(2, null), buy(3, 8800), buy(1, 9100)]).no, 7)
})

test('sets, badges and what happens after coin 100', () => {
  const sets = setsOf([buy(8, null, '2026-01-05'), buy(4, null, '2026-02-09')])
  assert.deepEqual(sets.slice(0, 3).map((s) => [s.have, s.full, s.done]), [[10, true, '2026-02-09'], [2, false, ''], [0, false, '']])
  assert.equal(setsOf([buy(10, null)])[0].done, '')
  assert.deepEqual(reached(8, 26), { sets: [0, 1], milestones: [25] })
  assert.deepEqual(reached(26, 27), { sets: [], milestones: [] })
  assert.deepEqual([0, 1, 100, 101].map(albumOf), [0, 0, 0, 1])
  assert.equal(setsOf([buy(104, null)], 1)[0].have, 4)
})

test('an album survives storage and a backup file, and nothing else is accepted', () => {
  const kept = new Map()
  const store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }
  const album = cleanAlbum({ entries: [buy(3, 9000, '2026-02-01'), buy(2, null, '', 24)], duty: 12.5, own: { rate: 11000, karat: 22, on: TODAY } })
  assert.equal(saveAlbum(album, store), true)
  assert.deepEqual(loadAlbum(store), { album, trouble: '' })
  assert.deepEqual(readBackup(backupText(album)).album.entries, album.entries)
  assert.ok(readBackup('{"entries":[]}').error)
  assert.ok(readBackup('hello').error)

  const messy = cleanAlbum({ entries: [{ n: 0 }, null, { n: '3', paid: 'abc', date: '2026-02-30', karat: 18 }, { n: 5000 }], duty: 'x', own: { rate: 5 } })
  assert.deepEqual(messy.entries.map((e) => [e.n, e.paid, e.date, e.karat]), [[3, null, '', 22], [1000, null, '', 22]])
  assert.equal(countCoins(cleanAlbum({ entries: Array(9).fill({ n: 1000 }) }).entries), 5000)
  assert.equal(messy.duty, 15)
  assert.equal(messy.own, null)

  kept.set('kk_gold_v1', '{broken')
  assert.equal(loadAlbum(store).trouble, 'unreadable')
  assert.equal(kept.get('kk_gold_v1_unreadable'), '{broken')
})

test('blocked storage is reported, not thrown', () => {
  const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
  assert.equal(loadAlbum(blocked).trouble, 'blocked')
  assert.equal(saveAlbum(cleanAlbum({ entries: [] }), blocked), false)
  assert.equal(loadPrice(blocked), null)
})

test('both price feeds become rupees per gram with their own date', () => {
  const live = fromLive({ currency: 'INR', price: 311034.768, updatedAt: '2026-06-30T09:00:00Z' })
  assert.ok(Math.abs(live.world - 10000) < 1e-6)
  const daily = fromDaily({ date: '2026-06-29', xau: { inr: 311034.768 } })
  assert.ok(Math.abs(daily.world - 10000) < 1e-6)
  assert.equal(daily.day, '2026-06-29')
  assert.throws(() => fromLive({ currency: 'USD', price: 4000, updatedAt: '2026-06-30T09:00:00Z' }))
  assert.throws(() => fromLive({ currency: 'INR', price: 0, updatedAt: '2026-06-30T09:00:00Z' }))
  assert.throws(() => fromDaily({ date: '2026-06-29', xau: {} }))
})
