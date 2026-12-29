import React from 'react'
import { ymOf } from '../../lib/btcLedger.mjs'
import { CloseIcon } from '../gold/kit'
import EntryRow from './EntryRow'
import { change, fmtSpan, inr, signed, tone, usd, useUs } from './kit'

// A building, opened: everything that went in that month, or in those years.
export default function SpanCard({ id, onClose }) {
  const { state, book } = useUs()
  const [from, to = from] = id.split(' to ')
  const inside = (ym) => ym.slice(0, from.length) >= from && ym.slice(0, to.length) <= to
  const all = book.months.filter((m) => inside(m.ym)).reduce((t, m) => ({ put: t.put + m.put, worth: t.worth + m.worth, worthR: t.worthR + m.worthR, waiting: t.waiting + m.waiting }), { put: 0, worth: 0, worthR: 0, waiting: 0 })
  const gain = all.worth - all.put
  const entries = state.entries.filter((e) => inside(ymOf(e.d))).sort((a, b) => (a.d < b.d ? 1 : -1))
  return (
    <div>
      <div className="gc-card-top">
        <p className="kk-label">{fmtSpan(id)}</p>
        <button type="button" className="kk-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
      </div>
      <h2 className="gc-form-title">{usd(all.worth)}</h2>
      <p className="gc-quiet">{inr(all.worthR)}</p>
      <p className="us-span-gain">
        {all.waiting >= all.worth ? 'Counted at what it cost, until the units are in.' : <><b className={tone(gain, all.put)}>{signed(usd, gain)} ({change(gain, all.put)})</b> on the {usd(all.put)} that went in</>}
      </p>
      <ul className="gc-buys bp-card-list us-card-list">{entries.map((e) => <EntryRow key={e.id} e={e} />)}</ul>
    </div>
  )
}
