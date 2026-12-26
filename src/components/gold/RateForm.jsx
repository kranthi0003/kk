import React, { useState } from 'react'
import { DUTY, FINENESS, premiumOf, readNumber } from '../../lib/goldCoins.mjs'
import { CloseIcon, Field, Purity, fmtDay, fmtTime, rupees } from './kit'

// Where the rate comes from, and the two ways to change it: a shop's rate for
// today, or a different percentage on top of the world price.
export default function RateForm({ album, price, rates, today, onChange, onClose }) {
  const own = album.own && album.own.on === today ? album.own : null
  const [rate, setRate] = useState(own ? String(own.rate) : '')
  const [karat, setKarat] = useState(own ? own.karat : 22)
  const [duty, setDuty] = useState(String(album.duty))
  const [tried, setTried] = useState(false)

  const typed = readNumber(rate)
  const pct = readNumber(duty)
  const rateBad = !(typed >= 1000 && typed <= 1e6) ? 'Use the price of one gram, like 11500.' : ''
  const dutyBad = pct === null || pct > 100 ? 'Use a number from 0 to 100.' : ''
  const world = price?.world
  const gap = !rateBad && world && price.day === today ? premiumOf(typed, karat, world) : null
  const useRate = (e) => {
    e.preventDefault()
    setTried(true)
    if (rateBad) return
    onChange({ own: { rate: typed, karat, on: today } }, `Using ${rupees(typed)} for ${karat}K today.`)
  }
  const useDuty = (e) => {
    e.preventDefault()
    if (dutyBad) return
    onChange({ duty: pct, own: null }, pct === album.duty ? 'Back to the estimate.' : `Adding ${pct}% to the world price.`)
  }

  return (
    <div>
      <div className="gc-card-top">
        <p className="kk-label">Gold rate</p>
        <button type="button" className="kk-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
      </div>
      <form onSubmit={useRate} noValidate className="gc-part">
        <h2 className="kk-h3">Use your shop's rate today</h2>
        <div className="gc-form-grid">
          <Purity value={karat} onChange={setKarat} label="Rate for" />
          <Field label={`${karat}K, one gram`} warn={(tried || typed > 1e6) && rateBad}>
            {(a) => (
              <div className="gc-money">
                <span aria-hidden="true">₹</span>
                <input {...a} data-first="" className="kk-field" inputMode="decimal" autoComplete="off" placeholder={rates ? String(rates[karat]) : ''} value={rate} onChange={(e) => setRate(e.target.value)} aria-invalid={tried && !!rateBad} />
              </div>
            )}
          </Field>
        </div>
        <p className="gc-hint">
          Before GST. It counts until midnight, then the estimate is back.
          {gap !== null && gap >= 0 && gap <= 100 && gap !== album.duty && <> That's {gap}% over the world price. <button type="button" className="kk-link" onClick={() => onChange({ duty: gap, own: null }, `Adding ${gap}% to the world price from now on.`)}>Use {gap}% every day</button></>}
        </p>
        <div className="gc-form-end">
          <button type="submit" className="btn-primary">Use this rate</button>
          {own && <button type="button" className="btn-secondary" onClick={() => onChange({ own: null }, 'Back to the estimate.')}>Use the estimate</button>}
        </div>
      </form>

      <form onSubmit={useDuty} noValidate className="gc-part">
        <h2 className="kk-h3">How the estimate works</h2>
        <dl className="gc-facts">
          <div className="kk-leader"><dt>World price, 24K</dt><dd>{world ? rupees(world) : 'Not loaded'}</dd></div>
          <div className="kk-leader"><dt>With {dutyBad ? album.duty : pct}% added, 24K</dt><dd>{world ? rupees(world * (1 + (dutyBad ? album.duty : pct) / 100)) : '\u2014'}</dd></div>
          <div className="kk-leader"><dt>22K, {(FINENESS[22] * 100).toFixed(1)}% of that</dt><dd>{world ? rupees(world * (1 + (dutyBad ? album.duty : pct) / 100) * FINENESS[22]) : '\u2014'}</dd></div>
        </dl>
        <Field label="Percentage added" warn={dutyBad} hint={`${DUTY}% is India's import duty since 13 May 2026.`}>
          {(a) => (
            <div className="gc-duty">
              <input {...a} className="kk-field" inputMode="decimal" autoComplete="off" value={duty} onChange={(e) => setDuty(e.target.value)} aria-invalid={!!dutyBad} />
              <button type="submit" className="btn-secondary">Save</button>
            </div>
          )}
        </Field>
        {price && <p className="gc-hint">From {price.source}, {fmtDay(price.day)}{price.exact ? ` ${fmtTime(price.at)}` : ''}.</p>}
      </form>
    </div>
  )
}
