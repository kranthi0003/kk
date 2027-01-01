import React, { useState } from 'react'
import { DUTY } from '../../lib/goldCoins.mjs'
import { Ibja, rateFrom } from './Rate'
import { CloseIcon, Field, fmtDay, fmtTime, percent } from './kit'

export const tradeName = (price, what) => (price.from === 'india' ? `IBJA's rate, ${what}` : `World price with duty, ${what}`)

// A metal's rate, for gold and for silver: someone's own for today, and where the
// page's comes from. `read` turns what's typed into rupees, or null. `base` is the
// page's rate for the same thing, and `facts` what it works out to, as [[name, amount]].
export default function RateForm({ name, label, picker, read, example, base, own, price, facts, duty = DUTY, today, onUse, onBack, onClose }) {
  const [typed, setTyped] = useState(own ? String(own.rate) : '')
  const [tried, setTried] = useState(false)
  const rate = read(typed)
  const here = price?.from !== 'world'
  const gap = rate && base ? (rate / base - 1) * 100 : null
  return (
    <div>
      <div className="gc-card-top">
        <p className="kk-label">{name}</p>
        <button type="button" className="kk-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); setTried(true); if (rate) onUse(rate) }} noValidate className="gc-part">
        <h2 className="kk-h3">Use your shop's rate today</h2>
        <div className={`gc-form-grid ${picker ? '' : 'is-one'}`}>
          {picker}
          <Field label={label} warn={tried && !rate && example}>
            {(a) => (
              <div className="gc-money">
                <span aria-hidden="true">₹</span>
                <input {...a} data-first="" className="kk-field" inputMode="decimal" autoComplete="off" placeholder={base ? String(base) : ''} value={typed} onChange={(e) => setTyped(e.target.value)} aria-invalid={tried && !rate} />
              </div>
            )}
          </Field>
        </div>
        <p className="gc-hint">
          Before GST. It counts until midnight.{gap !== null && Math.abs(gap) < 50 && ` That's ${percent(gap)} on the page's rate.`}
        </p>
        <div className="gc-form-end">
          <button type="submit" className="btn-primary">Use this rate</button>
          {own && <button type="button" className="btn-secondary" onClick={onBack}>Use the page's rate</button>}
        </div>
      </form>

      <div className="gc-part">
        <h2 className="kk-h3">Where the rate comes from</h2>
        {price && <dl className="gc-facts">{facts.map(([what, amount]) => <div key={what} className="kk-leader"><dt>{what}</dt><dd>{amount}</dd></div>)}</dl>}
        <p className="gc-hint">
          {!price ? 'No rate has loaded yet.'
            : here ? <><Ibja /> is the jewellers' association, and its {rateFrom(price, today)} is what dealers and banks go by. Shops sell for more, and this adds what they usually do. If you sell, expect something closer to IBJA's.</>
              : `IBJA's rates didn't come in, so this starts from the world price${price.at ? ` at ${fmtTime(price.at)}` : ''}${price.day === today ? '' : ` on ${fmtDay(price.day)}`} with ${duty}% added, and then what shops usually add. India's import duty is ${DUTY}% since 13 May 2026.`}
        </p>
      </div>
    </div>
  )
}
