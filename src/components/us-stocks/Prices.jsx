import React from 'react'
import { utc } from '../../lib/btcLedger.mjs'
import { fmtClose, freshWords, rate, usdPrice, useUs } from './kit'

const OLD = 6 // days a last close can be old before something is wrong: longer than any run of holidays

// The prices behind the value, and how fresh each one is. The two exchanges keep
// different hours, so one can be live while the other is shut. Only a live price
// has a green dot.
export default function Prices({ status, reload, failed, again, loading }) {
  const { book, fresh, fx, today } = useUs()
  const priced = book.funds.filter((f) => f.price)
  const isLive = (f) => fresh[f.id].live
  const odd = priced.filter((f) => fresh[f.id].odd).map((f) => f.id)
  const trouble = !priced.length ? !loading && book.funds.some((f) => fresh[f.id]) && "Prices didn't load, so everything counts at what it cost for now."
    : failed && !priced.some(isLive) ? "Live prices didn't load. These are the last ones."
      : odd.length ? `There's no live price for ${odd.join(' and ')} right now, so the last close counts.`
        : status === 'failed' ? "Earlier prices didn't load, so the chart below is short."
          : priced.some((f) => !isLive(f) && utc(today) - utc(fresh[f.id].day) > OLD * 86400000) && "Newer prices haven't come in."
  return (
    <div className="us-prices">
      {priced.length > 0 && (
        <ul>
          {priced.map((f) => (
            <li key={f.id}>
              <span className={`kk-live ${isLive(f) ? '' : 'is-off'}`} aria-hidden="true" />
              <b>{f.id}</b> <span>{usdPrice(f.price[1])}</span> <small>{freshWords(fresh[f.id], today)}</small>
            </li>
          ))}
        </ul>
      )}
      <p className="gc-quiet">
        {!priced.length && loading && 'Loading prices\u2026 '}
        {fx > 0 && `${rate(fx)} for $1${fresh.INR.live ? '' : `, ${fmtClose(fresh.INR.day, today)}`}.`}
      </p>
      {trouble && <p className="us-trouble">{trouble} <button type="button" className="kk-link" onClick={() => { again(); if (status === 'failed') reload() }}>Try again</button></p>}
    </div>
  )
}
