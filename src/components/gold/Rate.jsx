import React from 'react'
import { fmtDay, fmtTime } from './kit'

export const Ibja = () => <a className="gc-src" href="https://ibjarates.com/" target="_blank" rel="noopener noreferrer">IBJA</a>
// Which of its two rates a day, and which day's.
export const rateFrom = (price, today) => `${price.part === 'am' ? 'opening' : 'closing'} rate ${price.day === today ? 'today' : `of ${fmtDay(price.day, { year: undefined }).replace(' ', '\u00a0')}`}`
// Whether a price is as new as it can be. IBJA has none at weekends, so Friday's is.
export const isNewest = (price, own, today) => !!own || (!!price && (price.from === 'india' ? !price.late : price.day === today))

// The rate a metal is counted at, where it comes from, and what to do about it. For
// gold and for silver. `price` is from priceOf (bullion.mjs), and `own` is whether
// it's a rate someone typed in.
export default function Rate({ metal, name, text, price, own, status, today, onRetry, onChange }) {
  const good = isNewest(price, own, today)
  const at = price?.at ? `, ${fmtTime(price.at)}` : ''
  return (
    <div className="gc-rate">
      {text ? (
        <p>
          <span className={`kk-live ${good ? 'is-on' : ''}`} style={good ? undefined : { '--dot': 'var(--k-warn)' }} aria-hidden="true" />
          <b>{name}</b> {text} a gram
        </p>
      ) : <p>{status === 'loading' ? `Loading the ${metal} price\u2026` : `The ${metal} price didn't load.`}</p>}
      <p className="gc-quiet">
        {own ? <span>Your rate for today.</span>
          : price && (
            <span>
              About what shops charge, before GST. {price.from === 'india' ? <>From <Ibja />'s {rateFrom(price, today)}.{price.late && " A newer one hasn't come in."}</>
                : `From the world price${price.day === today ? at : ` of ${fmtDay(price.day)}${at}`}.`}
            </span>
          )}
        {status === 'failed' && !good && <button type="button" className="kk-link" onClick={onRetry}>Try again</button>}
        <button type="button" className="kk-link" onClick={onChange}>{text ? 'Change the rate' : "Type today's rate"}</button>
      </p>
    </div>
  )
}
