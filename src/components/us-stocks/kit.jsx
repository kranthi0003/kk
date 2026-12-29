import React, { createContext, useContext, useEffect, useRef } from 'react'
import { fmtYm, isYm, localIso, nf, pct, utc } from '../../lib/btcLedger.mjs'
import { startSkyline } from '../../lib/usSkyline'
import { fmtTime } from '../gold/kit'

// Small shared pieces for the US stocks page (#/us-stocks). Panels, fields and
// charts it has in common with the other two come from ../gold and ../bitcoin.

// Everything the sections need: the records, what they add up to, the prices and
// what can be done. Made once in UsStocks.jsx.
export const Us = createContext(null)
export const useUs = () => useContext(Us)

const minus = (text) => text.replace('-', '\u2212')
const money = (locale, currency, digits) => (n, { compact = false } = {}) => {
  if (!Number.isFinite(n)) return '\u2014'
  const size = Math.abs(n)
  const places = compact ? { notation: 'compact', maximumFractionDigits: size >= 1e6 ? 2 : size >= 1e3 ? 1 : 0 } : { minimumFractionDigits: digits(size), maximumFractionDigits: digits(size) }
  return minus(nf(locale, { style: 'currency', currency, ...places }).format(size < 0.005 ? 0 : n))
}
// Cents only matter while the amounts are small.
export const usd = money('en-US', 'USD', (n) => (n >= 0.005 && n < 1000 ? 2 : 0))
export const inr = money('en-IN', 'INR', () => 0)
// A price keeps its cents, whatever its size.
export const usdPrice = money('en-US', 'USD', () => 2)
export const rate = (n) => (Number.isFinite(n) ? `\u20b9${n.toFixed(2)}` : '\u2014')
export const signed = (fmt, n) => (n > 0.005 ? `+${fmt(n)}` : fmt(n))
export function change(gain, put) {
  const share = put > 0 ? gain / put : NaN
  return !Number.isFinite(share) ? '' : Math.abs(share) < 0.0005 ? '0%' : `${share < 0 ? '\u2212' : '+'}${pct(Math.abs(share))}`
}
// Red or green, unless it rounds to nothing.
export const tone = (gain, put = 0) => (Math.abs(gain) < Math.max(0.005, put * 0.0005) ? '' : gain < 0 ? 'is-down' : gain > 0 ? 'is-up' : '')
export const unitsOf = (id, n) => `${id === 'MSFT' ? 'share' : 'unit'}${n === 1 ? '' : 's'}`

// "Mon 28 Dec", with the year when it isn't this one.
export const fmtClose = (day, today) => new Date(utc(day)).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC', year: day.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric' }).replace(',', '')
// How fresh a price is, from what withQuotes() says about it: live, with its
// time here, or the last close, with its day.
export function freshWords({ live, at, day }, today) {
  if (!at) return `Last close, ${fmtClose(day, today)}`
  const on = localIso(new Date(at))
  return `${live ? 'Live' : 'Last trade'}, ${on === today ? '' : `${fmtClose(on, today)}, `}${fmtTime(at)}`
}
// A building is a month, or one or more years.
export const fmtSpan = (id) => (isYm(id) ? fmtYm(id, 'long') : id)

// One month's building on its own, for the form. It changes as it's filled in.
export function Building({ month, size = 104 }) {
  const canvas = useRef(null)
  const stage = useRef(null)
  const look = JSON.stringify(month)
  useEffect(() => {
    stage.current = startSkyline(canvas.current, { alone: true, months: [month] })
    return () => stage.current.stop()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useRef(look)
  useEffect(() => {
    if (shown.current === look) return
    shown.current = look
    stage.current.set([month])
  }, [look]) // eslint-disable-line react-hooks/exhaustive-deps
  return <span className="us-plot"><canvas ref={canvas} style={{ width: size, height: size }} aria-hidden="true" /></span>
}
