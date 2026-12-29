import React from 'react'
import { fmtDate, qty } from '../../lib/btcLedger.mjs'
import { inAll, isWaiting } from '../../lib/usStocks.mjs'
import { change, inr, signed, tone, unitsOf, usd, useUs } from './kit'

export const KIND = { buy: 'Buy', vest: 'Vested', sell: 'Sale' }
export const nameOf = (e) => `${KIND[e.k]}, ${e.s}, ${fmtDate(e.d)}`

// One line of the log, with what it cost and how it's doing now.
export default function EntryRow({ e }) {
  const { book, edit, remove, addUnits } = useUs()
  const waiting = isWaiting(e)
  const sale = book.sales[e.id]
  const now = book.held[e.id]
  const gain = sale ? sale.gain : now && !waiting ? now.worth - now.put : null
  return (
    <li>
      <div className="gc-buy-what">
        <p>
          <b>{e.s}</b>
          {e.u > 0 && <span className="bp-units">{e.k === 'sell' ? '\u2212' : '+'}{qty(e.u, 6)} {unitsOf(e.s, e.u)}</span>}
          {e.k !== 'buy' && <span className="kk-chip">{KIND[e.k].toLowerCase()}</span>}
          {waiting && <span className="kk-chip is-tint us-chip">waiting for its {unitsOf(e.s)}</span>}
        </p>
        <p>{[fmtDate(e.d), e.f > 0 && `${usd(e.f)} in charges`].filter(Boolean).join(', ')}</p>
        {e.n && <p>{e.n}</p>}
      </div>
      <div className="gc-buy-paid">
        <p><b>{usd(inAll(e))}</b></p>
        <p>{inr(e.l)}</p>
        {gain !== null && <p className={tone(gain, sale ? sale.cost : now.put)}>{sale ? `${signed(usd, gain)} on what it cost` : `${change(gain, now.put)} since`}</p>}
        {!sale && !waiting && !now && <p>sold since</p>}
      </div>
      <div className="gc-buy-act">
        {waiting && <button type="button" className="kk-ctl us-add" onClick={() => addUnits(e)} aria-label={`Add the units of ${nameOf(e)}`}>Add units</button>}
        <button type="button" className="kk-ctl" onClick={() => edit(e)} aria-label={`Edit ${nameOf(e)}`}>Edit</button>
        <button type="button" className="kk-ctl" onClick={() => remove(e)} aria-label={`Remove ${nameOf(e)}`}>Remove</button>
      </div>
    </li>
  )
}
