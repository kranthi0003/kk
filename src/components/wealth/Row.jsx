import React from 'react'
import { qty } from '../../lib/btcLedger.mjs'
import { showWeight } from '../../lib/silver.mjs'
import { hasMatured, isOld, isOwed, kindOf, monthsOld, nameOf } from '../../lib/wealth.mjs'
import { NextIcon, coinsWord } from '../gold/kit'
import { Swatch, agoWords, listOf, shortDay, upper, useWealth, whenOf } from './kit'

const PAGE = { gold: '#/gold', silver: '#/gold/silver', btc: '#/bitcoin', us: '#/us-stocks' }
const DATE = /([A-Z][a-z]{2} )?\d+ [A-Z][a-z]{2,3}\b( \d{4})?/g

// What's said about a line besides its name and its value: how it's made up, and the
// day it's from. `note` is what's worth a look: a price that's missing, or a value
// that's old. `known` is what it says next to it already. The table is `brief`, and
// leaves what a deposit started with to the form that opens.
export function useDetails() {
  const { today, hidden, inr, usd, count } = useWealth()
  const amount = (e, n = e.a) => (e.c === 'usd' ? usd(n) : inr(n))
  const ofEntry = ({ e, fund, v, why }, known = '', brief = false) => {
    const said = kindOf(e.k).name
    const from = shortDay(e.d, today)
    const until = e.m ? ` until ${shortDay(e.m, today)}` : ''
    const guess = brief && e.r > 0 && e.d !== today // it has grown since the day it was typed
    const about = [
      said !== nameOf(e) && said !== known && said,
      e.s ? `${count(qty(e.u, 4))} units ${e.d === today ? 'as of today' : `on ${from}`}`
        : e.c === 'usd' || (e.r > 0 && !brief) ? `${amount(e)} ${e.d === today ? 'today' : `on ${from}`}` : !guess && `from ${from}`,
      guess ? `an estimate: ${e.r}% a year from ${from}${until}` : e.r > 0 && `growing at ${e.r}%${until}`,
      fund && `price from ${shortDay(fund.day, today)}`,
    ].filter(Boolean).join(', ')
    const note = v === null ? (why === 'fund' ? 'Its price is missing.' : 'The dollar rate is missing.')
      : hasMatured(e, today) ? `It matured on ${shortDay(e.m, today)}. What is it now?` : isOld(e, today) && `That's ${agoWords(monthsOld(e, today))}.`
    return { about, note }
  }
  const ofPart = ({ id, n, usd: dollars, off, day, at, own, waiting, from = [], cost = [] }) => {
    const none = off.includes('none')
    const when = own ? 'your own price' : day ? `price from ${whenOf(day, at, today)}` : ''
    if (id === 'btc') return { about: none ? "Only what you started with. Nothing you've bought since is on this device." : [`${count(qty(n))} BTC`, usd(dollars), n > 0 && when].filter(Boolean).join(', ') }
    if (none) return { about: 'Nothing is saved on this device.' }
    if (id === 'gold') return { about: !n ? 'No coins.' : [coinsWord(n).replace(/^\d+/, count), when].filter(Boolean).join(', '), note: off.includes('blank') && 'Its price is missing.' }
    if (id === 'silver') return { about: [hidden ? `${count(n)} g` : showWeight(n).join(' '), when].filter(Boolean).join(', '), note: off.includes('blank') && 'Its price is missing.' }
    if (!n) return { about: 'Nothing logged.' }
    // With the oldest time of a day, because they're never more than a few minutes apart.
    const days = new Map()
    for (const f of from) days.set(f.day, [...(days.get(f.day) || []), f])
    const priced = days.size > 1 ? listOf([...days].map(([d, some]) => `${listOf(some.map((f) => f.id))} from ${whenOf(d, Math.min(...some.map((f) => f.at)), today)}`)) : when.replace('price', 'prices')
    const atCost = off.includes('blank') ? ['everything'] : [waiting > 0 && (waiting === 1 ? 'one buy' : `${waiting} buys`), ...cost].filter(Boolean)
    return { about: [usd(dollars), priced, atCost.length > 0 && `${listOf(atCost)} at what it cost`].filter(Boolean).join(', ') }
  }
  return { ofEntry, ofPart }
}

// What's in a row, in the order it's read: a name, its value, what share that is of
// everything owned, and a bar as long as the value is of the most there is. The
// details start with what it's called itself, if that's not its name here.
export function Line({ name, v, minus, dot, share, most, own, about, note }) {
  const { inr } = useWealth()
  const words = (own ? about : about && upper(about))?.replace(DATE, (day) => day.replace(/ /g, '\u00a0')) // a date stays on one line
  return (
    <>
      {dot && <Swatch k={dot} />}
      <b className="wl-what">{name}</b>
      <span className="wl-worth">{v === null ? '\u2014' : inr(minus && v ? -v : v)}</span>
      {share && <span className="wl-share">{share}<span className="sr-only"> of what you own.</span></span>}
      {v > 0 && <span className="wl-bar" aria-hidden="true"><i style={{ width: `${(v / most) * 100}%` }} /></span>}
      {about && <span className="wl-about">{own && <><b>{own}</b>, </>}{words}{note && <>. <span className="is-old">{note}</span></>}</span>}
    </>
  )
}

// One thing: something typed, which opens to be updated, or a page's own, which is a
// link to it. `name` is its category's, for when there's nothing else in it.
export default function Row({ line, name, dot, share, most }) {
  const { open } = useWealth()
  const { ofEntry, ofPart } = useDetails()
  const { e, part, k, v } = line
  const { about, note } = part ? ofPart(part) : ofEntry(line, kindOf(k).name, true)
  const inside = <><Line name={name || nameOf(e)} own={name && e?.n !== name ? e?.n : ''} v={v} minus={isOwed(k)} {...{ dot, share, most, about, note }} /><NextIcon /></>
  const look = `wl-row wl-line ${name ? '' : 'is-small'}`
  return part ? <a id={`wl-${line.id}`} className={look} href={PAGE[part.id]}>{inside}</a> : <button type="button" id={`wl-${line.id}`} className={look} onClick={() => open(e.id)}>{inside}</button>
}
