import React from 'react'
import { MONEY_KINDS, UNIT_KINDS, fmtDate, qty } from '../../lib/btcLedger.mjs'
import { KIND, useBook } from './kit'

// One line of the ledger, with everything that was logged.
export default function EntryRow({ e, onEdit, onRemove }) {
  const { bk, B, L } = useBook()
  const sell = bk.sells[e.id]
  const money = MONEY_KINDS.includes(e.k)
  const units = UNIT_KINDS.includes(e.k)
  const M = e.c === 'base' ? B : L
  const sign = e.k === 'buy' ? '+' : e.k === 'sell' ? '\u2212' : ''
  const name = `${KIND[e.k]}, ${fmtDate(e.d)}`
  return (
    <li>
      <div className="gc-buy-what">
        <p><b>{KIND[e.k]}</b>{units && <span className="bp-units">{sign}{qty(e.u)} BTC</span>}{e.r && <span className="kk-chip">from the reserve</span>}</p>
        <p>{[fmtDate(e.d), e.v, e.nf > 0 && `network fee ${qty(e.nf)} BTC`, e.t > 0 && `${L(e.t)} tax deducted`].filter(Boolean).join(', ')}</p>
        {e.n && <p>{e.n}</p>}
      </div>
      <div className="gc-buy-paid">
        {money && <p><b>{M(e.a)}</b>{e.f > 0 && ` + ${M(e.f)} fee`}</p>}
        {money && e.u > 0 && <p>{M(e.a / e.u)} a Bitcoin</p>}
        {sell && <p className={sell.gainL >= 0 ? 'is-up' : 'is-down'}>{sell.gainL >= 0 ? `Gain ${L(sell.gainL)}, tax about ${L(sell.taxL)}` : `Loss ${L(-sell.gainL)}, not deductible`}</p>}
      </div>
      <div className="gc-buy-act">
        <button type="button" className="kk-ctl" onClick={() => onEdit(e)} aria-label={`Edit ${name}`}>Edit</button>
        <button type="button" className="kk-ctl" onClick={() => onRemove(e)} aria-label={`Remove ${name}`}>Remove</button>
      </div>
    </li>
  )
}
