import React, { useId } from 'react'

// Small coins for the nav, lit like the ones on #/gold: a bright rim, two bands
// of light, and a symbol simple enough to read at this size.
function Coin({ metal, children }) {
  const id = `coin-${useId().replace(/:/g, '')}`
  return (
    <svg className={`kk-coin is-${metal}`} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1=".15" y1=".1" x2=".85" y2=".9">
          <stop offset="0" stopColor="var(--lit)" />
          <stop offset=".45" stopColor="var(--face)" />
          <stop offset="1" stopColor="var(--edge)" />
        </linearGradient>
        <clipPath id={`${id}-face`}><circle cx="16" cy="16" r="14" /></clipPath>
      </defs>
      <circle cx="16" cy="16" r="15.5" fill={`url(#${id})`} stroke="var(--rim)" />
      <circle cx="16" cy="16" r="13.6" fill="var(--face)" />
      <g clipPath={`url(#${id}-face)`}>
        <path className="kk-coin-shine" d="M6.5-1h5L.5 23h-5zM14-1h1.5l-11 24H3z" fill="var(--lit)" />
      </g>
      {children}
    </svg>
  )
}

const BITCOIN = 'M5.5 13v1.25c0 .138.112.25.25.25h1a.25.25 0 0 0 .25-.25V13h.5v1.25c0 .138.112.25.25.25h1a.25.25 0 0 0 .25-.25V13h.084c1.992 0 3.416-1.033 3.416-2.82 0-1.502-1.007-2.323-2.186-2.44v-.088c.97-.242 1.683-.974 1.683-2.19C11.997 3.93 10.847 3 9.092 3H9V1.75a.25.25 0 0 0-.25-.25h-1a.25.25 0 0 0-.25.25V3h-.573V1.75a.25.25 0 0 0-.25-.25h-1a.25.25 0 0 0-.25.25V3l-1.998.011a.25.25 0 0 0-.25.25v.989c0 .137.11.25.248.25l.755.005a.75.75 0 0 1 .745.75v5.505a.75.75 0 0 1-.75.75l-.755.005a.25.25 0 0 0-.248.25v.977c0 .137.11.25.248.25L5.5 13zm1.427-8.513h1.719c.906 0 1.438.498 1.438 1.312 0 .871-.575 1.362-1.877 1.362h-1.3V4.487zm0 4.051h1.985c1.03 0 1.62.354 1.62 1.318 0 .922-.605 1.36-1.612 1.36H6.927V8.538z'
const DIYA = 'M16 5.2c2.7 2.9 4 5 4 7a4 4 0 0 1-8 0c0-2 1.3-4.1 4-7zM16 9.6c-1.2 1.4-1.7 2.3-1.7 3.1a1.7 1.7 0 0 0 3.4 0c0-.8-.5-1.7-1.7-3.1zM7.2 17.2c1.1 1 2.2 1.3 3.7 1.3h10.2c1.5 0 2.6-.3 3.7-1.3-.3 3.7-2.5 6.2-5.6 6.9v1.3h-6.4v-1.3c-3.1-.7-5.3-3.2-5.6-6.9z'
const GIVE = 'M16 17.2c-4.3-3.1-6.7-5.5-6.7-8.4 0-2 1.55-3.5 3.45-3.5 1.35 0 2.5.75 3.25 1.9.75-1.15 1.9-1.9 3.25-1.9 1.9 0 3.45 1.5 3.45 3.5 0 2.9-2.4 5.3-6.7 8.4zM6.2 18.9c2.3-.5 4 .1 5.6 1.3h4.6c1.7 0 1.7 2.4 0 2.4h-2.6c2 .3 3.5 0 5-1.1l3.4-2.4c1.6-1.1 3.2.9 1.8 2.3-2.6 2.7-5 4.3-8 4.3-2.1 0-3.6-.5-5.3-1.3-1.5 0-2.8-.4-3.3-2.2z'
const TOWERS = 'M8.2 17.4h4.2v6.4H8.2zM13.9 13h4.2v10.8h-4.2zM19.6 8.4h1.6V6.2h1v2.2h1.6v15.4h-4.2z'
const WINDOWS = 'M9.6 19.2h1.4v1.4H9.6zM15.3 14.8h1.4v1.4h-1.4zM15.3 18.4h1.4v1.4h-1.4zM21 10.6h1.4V12H21zM21 14.2h1.4v1.4H21zM21 17.8h1.4v1.4H21z'

// The middle of the sunflower on #/wealth: seeds a golden angle apart.
const SEEDS = 'M14.4 14.6a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M16.3 18.1a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M10.7 15.7a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M17.9 13.3a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M13.5 21.0a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M11.4 11.3a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M20.3 17.6a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M8.6 19.0a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M16.8 9.4a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M17.2 22.8a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M7.3 12.7a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M22.2 13.6a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M10.1 23.4a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0M12.5 7.4a1.62 1.62 0 1 0 3.24 0a1.62 1.62 0 1 0-3.24 0'

export function BitcoinCoin() {
  return (
    <Coin metal="bitcoin">
      <g transform="rotate(12 16 16) translate(5.3 5.4) scale(1.33)">
        <path d={BITCOIN} transform="translate(.45 .4)" fill="var(--edge)" />
        <path d={BITCOIN} fill="var(--mark)" stroke="var(--mark)" strokeWidth=".3" />
      </g>
    </Coin>
  )
}

// The lamp from the first set of coins in the album.
export function GoldCoin() {
  return (
    <Coin metal="gold">
      <path d={DIYA} transform="translate(.45 .55)" fill="var(--lit)" fillRule="evenodd" />
      <path d={DIYA} fill="var(--mark)" fillRule="evenodd" />
    </Coin>
  )
}

// Three towers from the skyline on that page, or a chart going up.
export function StocksCoin() {
  return (
    <Coin metal="stocks">
      <path d={TOWERS} transform="translate(.45 .5)" fill="var(--edge)" />
      <path d={TOWERS} fill="var(--mark)" />
      <path d={WINDOWS} fill="var(--edge)" />
    </Coin>
  )
}

// The flower on the Wealth page, which has a seed for everything the others hold.
export function WealthCoin() {
  return (
    <Coin metal="wealth">
      <path d={SEEDS} transform="translate(.4 .5)" fill="var(--edge)" />
      <path d={SEEDS} fill="var(--mark)" />
    </Coin>
  )
}

// A hand holding a heart: LATHA Trust.
export function GiveCoin() {
  return (
    <Coin metal="rose">
      <path d={GIVE} transform="translate(.45 .5)" fill="var(--edge)" />
      <path d={GIVE} fill="var(--mark)" />
    </Coin>
  )
}
