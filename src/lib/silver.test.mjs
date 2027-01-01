import { test } from 'node:test'
import assert from 'node:assert/strict'
import { backupText, readBackup } from './goldStore.mjs'
import { cleanAlbum } from './goldCoins.mjs'
import { STRAND, blank, cleanSilver, gainOf, gramOf, gramPaid, paidFor, rateFor, readFine, readWeight, showWeight, totals, unitFor, worthOf } from './silver.mjs'
import { loadState, newest, saveState } from './silverStore.mjs'

const TODAY = '2026-06-30'
const some = (id, g, more = {}) => ({ id, g, what: '', fine: 92.5, paid: null, date: '', ...more })
const storage = () => { const kept = new Map(); return { kept, getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) } }

test('weights and purities are read the way people type them', () => {
  for (const [typed, g] of [['250', 250], ['250gm', 250], ['1,250 g', 1250], ['1.2 kg', 1200], ['.5kg', 500], ['12.345', 12.35], ['2 tola', 23.33], ['60 gms.', 60]]) assert.equal(readWeight(typed), g, typed)
  assert.equal(readWeight('1000 kg'), 1e6)
  for (const typed of ['', ' ', '0', '-5', 'abc', '5 lb', '1.2.3', '5 5 g x', '1001 kg', '999999999999']) assert.equal(readWeight(typed), null, typed)
  for (const [typed, fine] of [['92.5', 92.5], ['925', 92.5], ['999', 99.9], ['80%', 80], ['100', 100], ['835', 83.5]]) assert.equal(readFine(typed), fine, typed)
  for (const typed of ['', '0', '1000', '-80', 'pure']) assert.equal(readFine(typed), null, typed)
})

test('a weight is in grams up to a kilo and in kilos from there, to the gram', () => {
  for (const [g, said] of [[5, '5 g'], [312.3, '312.3 g'], [999.99, '999.99 g'], [1000, '1 kg'], [2500, '2.5 kg'], [3275, '3.275 kg'], [4546.86, '4.547 kg'], [25000, '25 kg']]) assert.equal(showWeight(g).join(' '), said)
  for (const g of [312.3, 2500, 3275]) assert.equal(readWeight(showWeight(g).join(' ')), g) // and can be typed back
})

test('there is always a picture that can be drawn: never more than 120 strands, and a few grams still show', () => {
  for (const g of [5, 100, 12000, 12000.01, 45678, 1e6, 3e7]) assert.ok(g / unitFor(g) / STRAND <= 120, g)
  for (const g of [0, 5, 312.3, 5000, 12000]) assert.equal(unitFor(g), 1, g)
})

test('it is worth its silver, and a total is exactly the sum of what each is worth', () => {
  const rate = rateFor({ pure: 140.005, today: TODAY })
  assert.deepEqual(rate, { gram: 140.01, own: false })
  assert.equal(worthOf(some('a', 100), { gram: 140 }), 12950)
  assert.equal(worthOf(some('a', 100, { fine: 99.9 }), { gram: 140 }), 14000) // what the rate is for
  assert.ok(Math.abs(gramOf(80, { gram: 140 }) - 112) < 1e-9)
  const all = [some('a', 33.33), some('b', 7.77, { fine: 80, paid: 1000 }), some('c', 5, { fine: 99.9, paid: 500 })]
  const t = totals(all, rate)
  assert.equal(t.value, all.reduce((s, e) => s + worthOf(e, rate), 0))
  assert.deepEqual([t.g, t.priced, t.unpriced, t.cost], [46.1, 12.77, 33.33, 1500])
  assert.equal(t.gain, worthOf(all[1], rate) + worthOf(all[2], rate) - 1500)
})

test('a price is typed for a gram and kept as the total, and a total that was there never moves by itself', () => {
  assert.equal(paidFor(84.5, 152.5), 12886.25)
  assert.equal(gramPaid(some('a', 84.5, { paid: 12886.25 })), 152.5) // so it comes back as it was typed
  assert.deepEqual([paidFor(84.5, null), gramPaid(some('a', 84.5)), gramPaid(null)], [null, null, null])
  // Totals that were typed whole, and don't divide evenly.
  for (const [g, paid] of [[7, 1000], [48, 5200], [333.33, 41000], [9.99, 1234.56], [1, 0], [0.01, 5]]) {
    const was = some('a', g, { paid })
    assert.equal(paidFor(g, gramPaid(was), was), paid, `${paid} for ${g} g`)
    assert.equal(paidFor(g * 2, gramPaid(was), was), paid * 2) // twice the weight at the same price, not at a rounded one
  }
  const was = some('a', 7, { paid: 1000 })
  assert.equal(gramPaid(was), 142.86)
  assert.deepEqual([paidFor(7, 150, was), paidFor(7, null, was)], [1050, null])
})

test("a gain is the difference between the two amounts shown, and the page's is the sum of them", () => {
  const rate = { gram: 160 }
  const all = [some('a', 84.5, { paid: paidFor(84.5, 165) }), some('b', 33.3, { paid: paidFor(33.3, 151.25) }), some('c', 10)]
  assert.equal(all[0].paid, 13942.5)
  assert.deepEqual(all.map((e) => gainOf(e, rate)), [12506 - 13943, 4928 - 5037, null])
  const t = totals(all, rate)
  assert.deepEqual([t.cost, t.gain], [13943 + 5037, 12506 - 13943 + 4928 - 5037])
  assert.equal(gainOf(all[0], null), null)
})

test('no price is no value, never zero, and his own rate wins for its day', () => {
  const t = totals([some('a', 100, { paid: 9000 })], null)
  assert.deepEqual([t.g, t.value, t.gain, t.cost], [100, null, null, 9000])
  assert.equal(totals([some('a', 100)], { gram: 140 }).gain, null)
  assert.equal(rateFor({ pure: null, today: TODAY }), null)
  assert.deepEqual(rateFor({ pure: null, own: { rate: 155, on: TODAY }, today: TODAY }), { gram: 155, own: true })
  assert.deepEqual(rateFor({ pure: 140, own: { rate: 155, on: '2026-06-29' }, today: TODAY }), { gram: 140, own: false })
})

test("records come back as they were saved, and what isn't one is left out or set aside", () => {
  const store = storage()
  const state = cleanSilver({ entries: [some('a', 120, { what: 'Anklets', paid: 15000, date: '2026-02-01' }), some('b', 40.5, { fine: 80 })], own: { rate: 150, on: TODAY }, changedAt: 7 })
  assert.equal(saveState(state, store), true)
  assert.deepEqual(loadState(store), { state, trouble: '' })
  assert.deepEqual(newest({ ...blank(), changedAt: 3 }, store), state)
  const messy = cleanSilver({ entries: [null, { g: 0 }, { g: 'abc' }, { id: 'x', g: '12.5', fine: 'abc', paid: 'abc', date: '2026-02-30' }, { id: 'x', g: 9 }], own: { rate: 5 } })
  assert.deepEqual([messy.entries, messy.own], [[some('x', 12.5)], null])
  assert.equal(cleanSilver({ coins: 3 }), null)
  store.setItem('kk_silver_v1', '{broken')
  assert.deepEqual([loadState(store).trouble, store.kept.get('kk_silver_v1_unreadable')], ['unreadable', '{broken'])
  const shut = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
  assert.deepEqual([loadState(shut).trouble, saveState(state, shut)], ['blocked', false])
})

test("a backup has the silver too, and one without any says nothing about it", () => {
  const album = cleanAlbum({ entries: [{ id: 'g', n: 2, paid: 9000, date: '2026-02-01', karat: 22, note: '' }] })
  const silver = cleanSilver({ entries: [some('a', 120, { what: 'Anklets' })] })
  const both = readBackup(backupText(album, new Date(), silver))
  assert.deepEqual([both.album.entries, both.silver.entries], [album.entries, silver.entries])
  for (const text of [backupText(album), backupText(album, new Date(), blank())]) assert.equal(readBackup(text).silver, null)
})
