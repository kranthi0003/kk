import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dueRate, fromDaily, fromLive, isLate, priceOf, readIbja, readRates, renewRates } from './bullion.mjs'

// IBJA's page, as it's laid out, with made-up numbers.
const row = (part, day, gold, silver) => `<tr><td class="x" data-label="${part}"><strong>${day}</strong></td><td class="x" data-label="Gold 999">${gold}</td><td data-label="Gold 916">1</td><td data-label="Silver 999">${silver} </td></tr>`
const page = (...rows) => `<table><thead><tr class="hdie"><th>999</th></tr></thead><tbody>${rows.join('\n')}</tbody></table>`
const india = (iso) => Date.parse(`${iso}+05:30`)

test("the newest opening or closing rate is taken from IBJA's page, for each metal", () => {
  const html = page(row('AM', '06/01/2027', 101000, 102000), row('AM', '05/01/2027', 99000, 98000), row('PM', '05/01/2027', 100000, '1,00,500'), row('PM', '04/01/2027', 1, 1))
  assert.deepEqual(readIbja(html), { gold: { day: '2027-01-06', part: 'am', gram: 10100 }, silver: { day: '2027-01-06', part: 'am', gram: 102 } })
  // Silver isn't out yet, so it stays at the closing rate of the day before.
  assert.deepEqual(readIbja(html.replace('102000', '')).silver, { day: '2027-01-05', part: 'pm', gram: 100.5 })
  for (const not of ['', '<html>Just a moment...</html>', page(row('AM', '06/01/2027', 'NA', 'NA')), page(row('AM', '31/02/2027', 101000, 102000))]) assert.throws(() => readIbja(not))
})

test('a file that is damaged is no rates at all, and a build never goes back or believes a slip', () => {
  const rate = (day, part, gram) => ({ day, part, gram })
  assert.equal(readRates({ gold: rate('2027-01-06', 'am', 5), silver: { day: 'x' } }), null)
  assert.equal(readRates(null), null)
  const was = { gold: rate('2027-01-05', 'pm', 10000), silver: rate('2027-01-05', 'pm', 100) }
  assert.deepEqual(renewRates(was, null), was)
  assert.deepEqual(renewRates(null, was), was)
  assert.deepEqual(renewRates(was, { gold: rate('2027-01-05', 'am', 9000), silver: rate('2027-01-06', 'am', 110) }), { gold: was.gold, silver: rate('2027-01-06', 'am', 110) })
  assert.equal(renewRates(was, { silver: rate('2027-01-06', 'am', 10 * 100) }).silver.gram, 100) // a zero too many
  assert.equal(renewRates(was, { silver: rate('2027-01-14', 'am', 150) }).silver.gram, 150)
})

test("a weekend or a holiday doesn't make a rate old, and a missing one does", () => {
  const friday = { day: '2027-01-08', part: 'pm' }
  for (const time of ['2027-01-08T21:00', '2027-01-09T12:00', '2027-01-10T23:59', '2027-01-11T14:59']) assert.equal(isLate(friday, india(time)), false, time)
  assert.equal(isLate(friday, india('2027-01-11T15:01')), true) // Monday's opening rate should be here
  assert.equal(isLate({ day: '2027-01-11', part: 'am' }, india('2027-01-11T19:59')), false)
  assert.equal(isLate({ day: '2027-01-11', part: 'am' }, india('2027-01-11T20:01')), true)
  // Republic Day is a Tuesday in 2027, and there are two holidays in a row in April.
  assert.deepEqual(dueRate(india('2027-01-26T22:00')), { day: '2027-01-25', part: 'pm' })
  assert.deepEqual(dueRate(india('2027-04-15T22:00')), { day: '2027-04-13', part: 'pm' })
  // The clock is India's wherever the page is open.
  assert.deepEqual(dueRate(Date.parse('2027-01-12T20:30:00-05:00')), { day: '2027-01-12', part: 'pm' })
  // A year whose holidays aren't known gets the benefit of the doubt.
  assert.equal(isLate({ day: '2030-03-07', part: 'pm' }, india('2030-03-11T21:00')), false)
  assert.equal(isLate({ day: '2030-03-07', part: 'pm' }, india('2030-03-13T21:00')), true)
})

test("India's rate comes first, and without it there's the world price plus duty", () => {
  const time = india('2027-01-10T12:00')
  const today = '2027-01-10'
  const rate = { day: '2027-01-08', part: 'pm', gram: 11000 }
  const world = { world: 10000, day: today, at: 5, exact: true }
  assert.deepEqual(priceOf({ india: rate, world }, { today, time }), { pure: 11000, day: '2027-01-08', at: 0, from: 'india', part: 'pm', late: false })
  assert.deepEqual(priceOf({ india: null, world }, { today, time }), { pure: 11500, day: today, at: 5, from: 'world', late: false })
  assert.equal(priceOf({ world }, { duty: 20, today, time }).pure, 12000)
  // One that's over a week old gives way to the estimate, and still beats an older one.
  const old = { ...rate, day: '2026-12-31' }
  assert.equal(priceOf({ india: old, world }, { today, time }).from, 'world')
  assert.deepEqual([priceOf({ india: old, world: { ...world, day: '2026-12-20' } }, { today, time }).from, priceOf({ india: old }, { today, time }).late], ['india', true])
  assert.equal(priceOf({}, { today, time }), null)
  assert.equal(priceOf(undefined, { today, time }), null)
})

test("both world feeds become rupees per gram with their own day, and one metal's price isn't taken for the other's", () => {
  const ounce = (gram) => gram * 31.1034768
  const live = fromLive({ currency: 'INR', price: ounce(10000), updatedAt: '2026-06-30T09:00:00Z' })
  assert.ok(Math.abs(live.world - 10000) < 1e-6)
  const daily = fromDaily({ date: '2026-06-29', xag: { inr: ounce(120) } }, 'silver')
  assert.ok(Math.abs(daily.world - 120) < 1e-9)
  assert.equal(daily.day, '2026-06-29')
  const at = { currency: 'INR', updatedAt: '2026-06-30T09:00:00Z' }
  assert.throws(() => fromLive({ ...at, currency: 'USD', price: 4000 }))
  assert.throws(() => fromLive({ ...at, price: 0 }))
  assert.throws(() => fromLive({ ...at, price: ounce(120) }))
  assert.throws(() => fromLive({ ...at, price: ounce(10000) }, 'silver'))
  assert.throws(() => fromDaily({ date: '2026-06-29', xau: {} }))
})
