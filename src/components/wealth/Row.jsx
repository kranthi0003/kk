import React from 'react'
import { qty } from '../../lib/btcLedger.mjs'
import { hasMatured, isOld, isOwed, kindOf, monthsOld, nameOf } from '../../lib/wealth.mjs'
import { NextIcon, coinsWord } from '../gold/kit'
import { Swatch, agoWords, listOf, shortDay, useWealth, whenOf } from './kit'

const PAGE = { gold: '#/gold', btc: '#/bitcoin', us: '#/us-stocks' }

// What a line says under its name: how it's made up, and the day it's from.
export function useDetails() {
  const { today, inr, usd, count } = useWealth()
  const amount = (e, n = e.a) => (e.c === 'usd' ? usd(n) : inr(n))
  const ofEntry = ({ e, fund, v, why }, within = '') => {
    const said = kindOf(e.k).name
    const from = shortDay(e.d, today)
    const old = isOld(e, today) && agoWords(monthsOld(e, today))
    const about = [
      said !== nameOf(e) && said !== within && said,
      e.s ? `${count(qty(e.u, 4))} units ${e.d === today ? 'as of today' : `on ${from}`}` : e.c === 'usd' || e.r ? `${amount(e)} ${e.d === today ? 'today' : `on ${from}`}` : `from ${from}`,
      e.r > 0 && `growing at ${e.r}%${e.m ? ` until ${shortDay(e.m, today)}` : ''}`,
      fund && `price from ${shortDay(fund.day, today)}`,
      v === null && (why === 'fund' ? 'its price is missing' : 'the dollar rate is missing'),
    ].filter(Boolean).join(', ')
    return { about: about[0].toUpperCase() + about.slice(1), old: hasMatured(e, today) ? `It matured on ${shortDay(e.m, today)}. What is it now?` : old && `That's ${old}.` }
  }
  const ofPart = ({ id, n, usd: dollars, off, day, at, own, waiting, from = [], cost = [] }) => {
    const none = off.includes('none')
    const when = own ? 'your own price' : day ? `price from ${whenOf(day, at, today)}` : ''
    if (id === 'btc') return { about: none ? "Only what you started with. Nothing you've bought since is on this device." : [`${count(qty(n))} BTC`, usd(dollars), n > 0 && when].filter(Boolean).join(', ') }
    if (none) return { about: 'Nothing is saved on this device.' }
    if (id === 'gold') return { about: !n ? 'No coins.' : [coinsWord(n).replace(/^\d+/, count), when].filter(Boolean).join(', ') }
    if (!n) return { about: 'Nothing logged.' }
    const times = new Map()
    for (const f of from) { const t = whenOf(f.day, f.at, today); times.set(t, [...(times.get(t) || []), f.id]) }
    const priced = times.size > 1 ? listOf([...times].map(([t, ids]) => `${listOf(ids)} from ${t}`)) : when.replace('price', 'prices')
    const atCost = off.includes('blank') ? ['everything'] : [waiting > 0 && (waiting === 1 ? 'one buy' : `${waiting} buys`), ...cost].filter(Boolean)
    return { about: [usd(dollars), priced, atCost.length > 0 && `${listOf(atCost)} at what it cost`].filter(Boolean).join(', ') }
  }
  return { ofEntry, ofPart }
}

// One line: something typed, which opens to be updated, or a page's own, which is
// a link to it. `within` is the category the card already says.
export default function Row({ line, within }) {
  const { open, inr } = useWealth()
  const { ofEntry, ofPart } = useDetails()
  const { e, part, k, v } = line
  const { about, old } = part ? ofPart(part) : ofEntry(line, within)
  const inside = (
    <>
      <Swatch k={k} />
      <span className="wl-what"><b>{part ? kindOf(k).name : nameOf(e)}{e?.r > 0 && <i className="kk-chip">estimate</i>}</b><span>{about}</span>{old && <span className="is-old">{old}</span>}</span>
      <span className="wl-worth">{v === null ? '\u2014' : inr(v && isOwed(k) ? -v : v)}</span>
      <NextIcon />
    </>
  )
  return (
    <li id={`wl-${line.id}`}>
      {part ? <a className="wl-row" href={PAGE[part.id]} title={`Open the ${kindOf(k).name} page`}>{inside}</a> : <button type="button" className="wl-row" onClick={() => open(e.id)} title="Update it">{inside}</button>}
    </li>
  )
}
