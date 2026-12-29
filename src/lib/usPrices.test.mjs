import test from 'node:test'
import assert from 'node:assert/strict'
import { SOURCES, confirm, isOpen, readPrices, readQuotes, readYahoo, renew, withQuotes, worthAsking } from './usPrices.mjs'
import { fundIds } from './usStocks.mjs'

// Made-up prices. London is open from 8:00 to 16:30 and New York from 9:30 to
// 16:00, each in its own time. In January that's 8:00 and 14:30 in UTC.
const at = (text) => Date.parse(`${text}Z`)
const TUE = '2030-01-08T10:00' // a Tuesday, with London open and New York not yet
const quote = (symbol, last, last_time, more = {}) => ({ symbol, last, last_time, currencyCode: 'USD', previous_day_closing: last, curmktstatus: 'REG_MKT', ...more })
const answer = (...all) => ({ FormattedQuoteResult: { FormattedQuote: all } })
const London = (last, time, more) => quote('CNDX-GB', last, time, more)

test('each exchange is open in its own hours, and not at weekends or on its holidays', () => {
  const open = (text) => ['CNDX', 'MSFT'].map((id) => isOpen(id, at(text)))
  assert.deepEqual(['2030-01-08T07:59', TUE, '2030-01-08T15:00', '2030-01-08T17:00', '2030-01-08T21:00', '2030-01-12T15:00'].map(open),
    [[false, false], [true, false], [true, true], [false, true], [false, false], [false, false]])
  assert.deepEqual(['2030-07-09T07:30', '2030-07-09T16:00', '2030-03-15T13:45'].map(open), [[true, false], [false, true], [true, true]]) // in summer time, and when only New York has it
  assert.deepEqual(['2026-12-28T15:00', '2026-11-26T15:00', '2026-12-25T15:00'].map(open), [[false, true], [true, false], [false, false]])
  assert.deepEqual(['2030-01-08T16:40', '2030-01-08T21:05', '2030-01-08T21:15'].map((t) => worthAsking(at(t))), [true, true, false]) // for the closing price
})

// From gov.uk/bank-holidays and nyse.com/trade/hours-calendars.
test('the holidays are the ones the exchanges have', () => {
  const shut = (id, year) => Array.from({ length: 366 }, (_, i) => new Date(Date.UTC(year, 0, 1 + i, 15)).toISOString()).filter((t) => t.startsWith(year) && ![0, 6].includes(new Date(t).getUTCDay()) && !isOpen(id, Date.parse(t))).map((t) => t.slice(5, 10)).join(' ')
  assert.equal(shut('CNDX', 2025), '01-01 04-18 04-21 05-05 05-26 08-25 12-25 12-26')
  assert.equal(shut('CNDX', 2026), '01-01 04-03 04-06 05-04 05-25 08-31 12-25 12-28')
  assert.equal(shut('MSFT', 2026), '01-01 01-19 02-16 04-03 05-25 06-19 07-03 09-07 11-26 12-25')
  // Christmas, then New Year's Day, at a weekend
  assert.equal(shut('CNDX', 2027), '01-01 03-26 03-29 05-03 05-31 08-30 12-27 12-28')
  assert.equal(shut('MSFT', 2027), '01-01 01-18 02-15 03-26 05-31 06-18 07-05 09-06 11-25 12-24')
  assert.equal(shut('CNDX', 2028), '01-03 04-14 04-17 05-01 05-29 08-28 12-25 12-26')
  assert.equal(shut('MSFT', 2028), '01-17 02-21 04-14 05-29 06-19 07-04 09-04 11-23 12-25')
})

test("a quote is a price from the session or its close, whatever CNBC's status says", () => {
  const read = (q, now) => readQuotes(answer(q), at(now)).CNDX
  const midday = London('1,608.20', '2030-01-08T09:58:36.000+0000', { previous_day_closing: '1,606.60' })
  assert.deepEqual(read(midday, TUE), { price: 1608.2, day: '2030-01-08', at: at('2030-01-08T09:58:36'), was: 1606.6 })
  const evening = London('1,610.00', '2030-01-08T16:35:10.000+0000')
  assert.deepEqual([read(evening, '2030-01-08T20:00').at, read(evening, '2030-01-09T10:00').at], [0, 0])
  assert.deepEqual(readQuotes(answer(quote('MSFT', '463.73', '2030-01-07', { curmktstatus: 'PRE_MKT' })), at(TUE)).MSFT, { price: 463.73, day: '2030-01-07', at: 0, was: 463.73 })
  for (const odd of [{ last: '0.00' }, { last: null }, { currencyCode: 'GBp' }, { last_time: 'soon' }, { symbol: 'X' }]) assert.equal(read({ ...midday, ...odd }, TUE), undefined)
  assert.deepEqual(readQuotes({ FormattedQuoteResult: {} }, at(TUE)), {})
})

const file = readPrices({
  funds: { CNDX: { close: [['2030-01-04', 100], ['2030-01-07', 110]], splits: [['2030-01-04', 2]] }, MSFT: { close: [['2030-01-07', 40]] } },
  inr: [['2030-01-04', 80], ['2030-01-07', 81]],
})
const live = (price, o = {}) => ({ price, day: '2030-01-08', at: at('2030-01-08T09:58'), was: 110, ...o })

test('a live price goes on the end of the closes, and only counts as live for a while', () => {
  const quotes = { CNDX: live(112), MSFT: { price: 40, day: '2030-01-07', at: 0, was: 40 }, INR: live(82, { was: 81 }) }
  const { prices, fresh } = withQuotes(file, quotes, at(TUE))
  assert.deepEqual([prices.funds.CNDX.close.at(-1), prices.funds.CNDX.splits, prices.inr.at(-1)], [['2030-01-08', 112], [['2030-01-04', 2]], ['2030-01-08', 82]])
  assert.deepEqual([fresh.CNDX, fresh.MSFT], [{ live: true, at: quotes.CNDX.at, day: '2030-01-08', odd: false }, { live: false, at: 0, day: '2030-01-07', odd: false }])
  assert.equal(prices.funds.MSFT.close.length, 1)
  assert.equal(file.funds.CNDX.close.length, 2)
  const says = (now) => { const { live: is, at: when } = withQuotes(file, quotes, at(now)).fresh.CNDX; return [is, when > 0] }
  assert.deepEqual([says('2030-01-08T10:20'), says('2030-01-08T17:00')], [[false, true], [false, true]]) // it's from then, and not a close
  // before the closes have loaded, or if they don't
  assert.deepEqual(withQuotes(null, { CNDX: live(112) }, at(TUE)).prices, { funds: { CNDX: { splits: [], close: [['2030-01-08', 112]] } }, inr: [] })
  assert.deepEqual(withQuotes(file, null, at(TUE)).prices.funds.CNDX, file.funds.CNDX)
})

test("a price that can't be right gives way to the last close", () => {
  const odd = (q, now = TUE) => { const { prices, fresh } = withQuotes(file, { CNDX: q }, at(now)); return [prices.funds.CNDX.close.at(-1)[1], fresh.CNDX.live, fresh.CNDX.odd] }
  for (const q of [undefined, live(56), live(150), live(112, { day: '2030-01-04', at: 0 })]) assert.deepEqual(odd(q), [110, false, true])
  assert.deepEqual(odd(undefined, '2030-01-08T20:00'), [110, false, false]) // nothing is missing while it's shut
})

const yahoo = (rows, more = {}) => ({ chart: { result: [{
  meta: { currency: 'USD', exchangeTimezoneName: 'Europe/London', currentTradingPeriod: { regular: { start: at('2030-01-08T08:00') / 1000, end: at('2030-01-08T16:30') / 1000 } }, ...more },
  timestamp: rows.map(([d]) => at(`${d}T08:00`) / 1000), indicators: { quote: [{ open: rows.map((r) => r[1]), close: rows.map((r) => r[2]), volume: rows.map((r) => r[3] ?? 9) }] },
}] } })

test("Yahoo's rows are closes only if the day is over, the exchange was open and someone traded", () => {
  const rows = [['2029-12-31', 1, 10], ['2030-01-01', 1, 11], ['2030-01-02', 1, null], ['2030-01-03', 1, 99, 0], ['2030-01-07', 1, 12], ['2030-01-08', 1, 13]]
  const { close, blank } = readYahoo(yahoo(rows), 'CNDX', at(TUE))
  assert.deepEqual([close, blank], [[['2029-12-31', 10], ['2030-01-07', 12]], ['2030-01-02', '2030-01-03']])
  assert.equal(readYahoo(yahoo(rows), 'CNDX', at('2030-01-08T17:00')).close.length, 3)
  assert.throws(() => readYahoo(yahoo(rows, { currency: 'GBp' }), 'CNDX', at(TUE)), /GBp/)
  // the rupee closes at the first price of the next day
  assert.deepEqual(readYahoo(yahoo([['2030-01-04', 80, 80.1, 0], ['2030-01-07', 81, 81.1, 0], ['2030-01-08', 82, 82.1, 0]], { currency: 'INR' }), 'INR', at(TUE)).close, [['2030-01-04', 81], ['2030-01-07', 82]])
})

const days = (n, price = 10) => Array.from({ length: n }, (_, i) => [new Date(Date.UTC(2029, 0, 1 + i)).toISOString().slice(0, 10), price + i])

test("Yahoo's new answer replaces the kept one, even if it ends earlier", () => {
  const all = days(30)
  const kept = { close: [...all, ['2029-01-31', 7]], splits: [] } // the last one was a mistake
  assert.deepEqual(renew(kept, { close: all, blank: [], splits: [] }).close, all)
  // what Yahoo has no price for is filled in from before, unless shares were split since
  const gap = all.filter((_, i) => i !== 20)
  assert.deepEqual(renew(kept, { close: gap, blank: [all[20][0]], splits: [] }).close, all)
  assert.deepEqual(renew(kept, { close: gap, blank: [all[20][0]], splits: [['2029-01-25', 2]] }).close, gap)
  // and an answer that's clearly cut short changes nothing
  for (const cut of [[], all.slice(10), all.slice(0, 19)]) assert.equal(renew(kept, { close: cut, blank: [], splits: [] }), kept)
  assert.deepEqual(renew({ close: [], splits: [] }, { close: all, blank: [], splits: [] }).close, all)
})

test('the last close is checked against CNBC', () => {
  const close = [['2030-01-03', 100], ['2030-01-04', 101], ['2030-01-07', 95.0743]]
  const shut = (price, day) => ({ price, day, at: 0, was: 100 })
  // a day nothing traded after all: before the next session, and during it
  assert.deepEqual(confirm(close, 'CNDX', { CNDX: shut(101, '2030-01-04') }), close.slice(0, 2))
  assert.deepEqual(confirm(close, 'CNDX', { CNDX: live(102, { was: 101 }) }), close.slice(0, 2))
  // one that Yahoo hasn't got yet
  assert.deepEqual(confirm(close, 'CNDX', { CNDX: shut(96, '2030-01-08') }).at(-1), ['2030-01-08', 96])
  assert.deepEqual(confirm(close.slice(0, 2), 'CNDX', { CNDX: live(96, { was: 95.07 }) }).at(-1), ['2030-01-07', 95.07])
  // CNBC is stuck on this one, or has a price that can't be right, or has nothing
  assert.deepEqual(confirm(close, 'CNDX', { CNDX: shut(101, '2030-01-04'), CSPX: shut(9, '2030-01-07') }), close)
  assert.deepEqual(confirm(close, 'CNDX', { CNDX: shut(9, '2030-01-08') }), close)
  assert.deepEqual(confirm(close, 'CNDX', { MSFT: shut(9, '2030-01-04') }), close)
})

test('every fund on the page has its prices looked up, and no close is from a day off', () => {
  assert.deepEqual(Object.keys(SOURCES), [...fundIds, 'INR'])
  const { funds } = readPrices({ funds: { CNDX: { close: [['2026-12-24', 5], ['2026-12-28', 6]] }, MSFT: { close: [['2026-12-24', 5], ['2026-12-28', 6]] } } })
  assert.deepEqual([funds.CNDX.close.length, funds.MSFT.close.length], [1, 2])
})
