import React from 'react'
import { fill, fmtDate, fmtYm, pct, qty, signed, ymOf } from '../../lib/btcLedger.mjs'
import { BackIcon, CloseIcon, NextIcon } from '../gold/kit'
import EntryRow from './EntryRow'
import { Block, monthLook, startLook, useBook, yearName } from './kit'

const Fact = ({ name, tone, children }) => <div className="kk-leader"><dt>{name}</dt><dd className={tone}>{children}</dd></div>

// One block of the chain, up close: what went into it, what it cost and what
// it's worth. The arrows go along the chain, and so do the arrow keys.
export default function BlockCard({ i, onGo, onLog, onEdit, onRemove, onClose }) {
  const { data, st, p, early, months, halvings, qt, worthWord, base, B, L } = useBook()
  const size = Math.round(Math.min(216, Math.max(132, window.innerHeight * 0.24)))
  const lot = early[i]
  const m = lot ? null : months[i - early.length]
  const total = early.length + months.length
  const worth = (u, cost) => {
    const gain = u * qt.price - cost
    return (
      <>
        <Fact name={worthWord}>{B(u * qt.price)}</Fact>
        {cost > 0 && <Fact name={gain < 0 ? 'Loss' : 'Profit'} tone={gain < 0 ? 'is-down' : 'is-up'}>{signed(gain, base)} ({gain < 0 ? '\u2212' : '+'}{pct(Math.abs(gain) / cost)})</Fact>}
      </>
    )
  }
  const entries = m ? st.entries.filter((e) => ymOf(e.d) === m.ym).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)) : []
  const bought = m ? m.core + m.dep : 0
  const url = lot?.tx && data.meta.wallet?.txUrl ? fill(data.meta.wallet.txUrl, { t: lot.tx }) : ''
  const own = lot?.src === 'entry' ? st.entries.find((e) => e.id === lot.id) : null
  return (
    <div className="gc-card">
      <div className="gc-card-top">
        <p className="kk-label">{lot ? `Before the plan, ${i + 1} of ${early.length}` : `${yearName(Math.floor(m.k / 12))}, ${(m.k % 12) + 1} of 12`}</p>
        <button type="button" className="kk-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
      </div>
      <div className="gc-card-coin">
        <button type="button" className="kk-icon-btn" onClick={() => onGo(i - 1)} disabled={i <= 0} aria-label="Previous block"><BackIcon /></button>
        <Block look={lot ? startLook(i, lot.part) : monthLook(m, halvings)} size={size} />
        <button type="button" className="kk-icon-btn" onClick={() => onGo(i + 1)} disabled={i >= total - 1} aria-label="Next block"><NextIcon /></button>
      </div>
      <h2 className="gc-card-no" aria-live="polite">{lot ? fmtDate(lot.d) : fmtYm(m.ym, 'long')}</h2>
      {lot?.part === 'cash' ? (
        <dl className="gc-facts"><Fact name="Set aside">{B(lot.b)}, {L(lot.l)}</Fact></dl>
      ) : lot ? (
        <dl className="gc-facts">
          <Fact name={lot.src === 'entry' ? 'Bought' : 'Received'}>{qty(lot.u)} BTC</Fact>
          <Fact name="Price then">{B(p.costSet || !lot.p ? lot.b / lot.u : lot.p)}</Fact>
          <Fact name="Cost">{B(lot.b)}, {L(lot.l)}</Fact>
          {worth(lot.u, lot.b)}
        </dl>
      ) : (
        <dl className="gc-facts">
          <Fact name={m.when === 'ahead' ? 'Planned' : 'Due'}>{B(m.due)}</Fact>
          {m.when !== 'ahead' && <Fact name="In">{m.got ? `${B(m.got)} (${pct(m.due > 0 ? m.got / m.due : 1, 0)})` : m.when === 'past' ? 'Nothing' : 'Nothing yet'}</Fact>}
          {m.units > 0 && <Fact name="Bought">{qty(m.units)} BTC</Fact>}
          {m.res !== 0 && <Fact name="Set aside">{B(m.res)}</Fact>}
          {m.dep > 0 && <Fact name="From the reserve">{B(m.dep)}</Fact>}
          {m.sold > 0 && <Fact name="Sold">{B(m.sold)}</Fact>}
          {m.units > 0 && worth(m.units, bought)}
          {halvings.has(m.ym) && <Fact name="Halving">Expected</Fact>}
        </dl>
      )}
      {entries.length > 0 && <ul className="bp-card-list gc-buys">{entries.map((e) => <EntryRow key={e.id} e={e} onEdit={onEdit} onRemove={onRemove} />)}</ul>}
      <div className="gc-form-end">
        {url && <a className="btn-secondary" href={url} target="_blank" rel="noopener noreferrer">See the transaction</a>}
        {own && <button type="button" className="btn-primary" onClick={() => onEdit(own)}>Edit</button>}
        {own && <button type="button" className="btn-secondary" onClick={() => onRemove(own)}>Remove</button>}
        {m && m.when !== 'ahead' && <button type="button" className="btn-primary" onClick={() => onLog(m)}>{entries.length ? 'Log more' : 'Log a buy'}</button>}
        {m && m.when === 'ahead' && <button type="button" className="btn-secondary" onClick={onClose}>Close</button>}
      </div>
    </div>
  )
}
