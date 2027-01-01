import React, { createContext, useContext } from 'react'
import { nf, utc } from '../../lib/btcLedger.mjs'
import { kindOf } from '../../lib/wealth.mjs'

// Small shared pieces for the Wealth page (#/wealth). Panels, fields and charts it
// has in common with the other three come from ../gold and ../bitcoin.

// Everything the sections need: the records, what they add up to, the prices, and
// what can be done. Made once in Wealth.jsx. `inr` and `usd` in it write an amount,
// or dots in its place while amounts are hidden.
export const Wealth = createContext(null)
export const useWealth = () => useContext(Wealth)

const minus = (text) => text.replace('-', '\u2212')
const money = (locale, currency, digits) => (n, { compact = false } = {}) => {
  if (!Number.isFinite(n)) return '\u2014'
  const size = Math.abs(n)
  const places = compact && size >= 1e3 ? { notation: 'compact', maximumFractionDigits: size >= 1e5 ? 2 : 1 } : { minimumFractionDigits: digits(size), maximumFractionDigits: digits(size) }
  return minus(nf(locale, { style: 'currency', currency, ...places }).format(size < 0.005 ? 0 : n))
}
export const inr = money('en-IN', 'INR', () => 0)
export const usd = money('en-US', 'USD', (n) => (n >= 0.005 && n < 1000 ? 2 : 0)) // as on the US stocks page
export const HIDDEN = { inr: () => '\u20b9\u2022\u2022\u2022\u2022\u2022', usd: () => '$\u2022\u2022\u2022\u2022\u2022', count: () => '\u2022\u2022\u2022' }

// A day, with its year when it isn't this one.
const written = (day, today, more) => new Date(utc(day)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC', year: day.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric', ...more }).replace(',', '')
export const shortDay = (day, today) => (day === today ? 'today' : written(day, today))
// When a price is from: a time today, or a day.
export const whenOf = (day, at, today) => (day !== today ? written(day, today, { weekday: 'short' }) : at ? new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : 'today')
export const agoWords = (months) => (months >= 24 ? `${Math.floor(months / 12)} years ago` : months >= 12 ? 'a year ago' : `${months} months ago`)
export const upper = (text) => text[0].toUpperCase() + text.slice(1)
export const listOf = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0] || '')

// ── Colours ────────────────────────────────────────────────────────────────
// Every category has its own. Those of a kind sit together on the colour wheel, in
// the order they go round the flower, and those from other pages keep the colour
// they have there.
const TONES = {
  us: '76% .15 163', shares: '62% .1 178', vested: '86% .13 145',
  gold: '81% .148 85', silver: '80% .012 255', metal: '90% .05 95',
  btc: '75.5% .165 61', crypto: '64% .15 46',
  property: '67% .16 25', vehicle: '79% .1 12',
  epf: '70% .15 345', ppf: '81% .09 338', nps: '60% .15 352', post: '88% .05 330',
  mf: '70% .15 303',
  fd: '67% .15 275', rd: '79% .09 266', bonds: '58% .12 285',
  savings: '77% .11 233', cash: '88% .06 222',
  insurance: '74% .07 205', lent: '63% .05 200', business: '55% .05 215', other: '66% .02 230',
}
const MORE = ['78% .1 115', '66% .1 130', '72% .09 70', '64% .09 40', '80% .07 20', '72% .08 320', '64% .08 255', '78% .08 190']
export function toneOf(id) {
  if (id === 'safe') return 'var(--color-foreground)'
  if (kindOf(id).group === 'owed') return 'var(--wl-owed)'
  const hash = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7)
  return `oklch(${TONES[id] || MORE[hash % MORE.length]})`
}
export const Swatch = ({ k }) => <i className={`wl-swatch ${k === 'safe' ? 'is-safe' : ''}`} style={{ '--tone': toneOf(k) }} aria-hidden="true" />

const Icon = ({ children }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
export const EyeIcon = ({ off }) => <Icon><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M4 20 20 4" />}</Icon>
export const PlusIcon = () => <Icon><path d="M12 5v14M5 12h14" /></Icon>
