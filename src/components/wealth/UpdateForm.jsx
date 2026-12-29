import React, { useId, useRef, useState } from 'react'
import { isIso, localIso, qty } from '../../lib/btcLedger.mjs'
import { cleanEntry, grownTo, isOwed, kindOf, nameOf, readSum, worthOf } from '../../lib/wealth.mjs'
import { Seg } from '../bitcoin/kit'
import { CloseIcon, Field } from '../gold/kit'
import { nav } from './FundField'
import { inr, upper, usd, useWealth } from './kit'
import { useDetails } from './Row'

// The quick way to a new value: tap a line, type, save. Money that went in, or was
// paid off, can be typed on its own. Everything else about it is behind "Edit".
export default function UpdateForm({ e, onSave, onEdit, onRemove, onCancel }) {
  const { today, rate, funds } = useWealth()
  const { ofEntry } = useDetails()
  const [how, setHow] = useState('new')
  const [typed, setTyped] = useState('')
  const [d, setD] = useState(today)
  const [tried, setTried] = useState(false)
  const field = useRef(null)
  const title = useId()
  const id = useId()
  const owed = isOwed(e.k)
  const now = { fx: rate.fx, funds, today }
  const line = { e, ...worthOf(e, now) }
  const { about, note } = ofEntry(line, kindOf(e.k).name)
  const fund = e.s && funds?.get(e.s)
  const write = (n) => (e.s ? `${qty(n, 4)} units` : e.c === 'usd' ? usd(n) : inr(n))

  const was = e.s ? e.u : e.r > 0 ? Math.round(grownTo(e, today)) : e.a // money goes on top of the interest so far
  const n = readSum(typed)
  const next = how === 'new' ? n : owed ? was - n : was + n
  const changed = cleanEntry({ ...e, [e.s ? 'u' : 'a']: next, d, m: e.m && e.m <= today ? '' : e.m })
  const { v } = worthOf(changed, now)
  const bad = Number.isNaN(n) ? (e.s ? 'Type the units, like 120.345.' : 'Type an amount, like 50,000 or 1.2 lakh.') : next < 0 ? (owed ? "That's more than is left to pay." : 'That goes below zero.') : how === 'more' && !(n > 0) ? 'More than zero.' : ''
  const dayBad = !isIso(d) ? 'Pick a date.' : d > localIso() ? "That day hasn't come yet." : ''
  const said = Number.isNaN(n) || bad ? '' : `${how === 'more' || e.s || typed !== String(n) ? `That makes ${write(next)}` : write(next)}${(e.s || e.c === 'usd') && v !== null ? `, worth ${inr(v)}` : ''}.`

  const submit = (ev) => {
    ev.preventDefault()
    setTried(true)
    if (bad) { field.current.focus(); return }
    if (!dayBad) onSave(changed)
  }
  return (
    <form onSubmit={submit} noValidate aria-labelledby={title}>
      <div className="gc-form-top">
        <div>
          <p className="kk-label">{kindOf(e.k).name}</p>
          <h2 id={title} className="gc-form-title wl-name">{nameOf(e)}</h2>
          <p className="gc-quiet">{line.v === null ? '' : `${inr(line.v)}. `}{upper(about)}.{note && <span className="is-old"> {note}</span>}</p>
          {e.t && <p className="gc-quiet wl-note">{e.t}</p>}
        </div>
        <button type="button" className="kk-icon-btn" onClick={onCancel} aria-label="Close"><CloseIcon /></button>
      </div>
      <Seg className="wl-by" label="What to type" value={how} onChange={(x) => { setHow(x); field.current.focus() }} options={[{ id: 'new', label: e.s ? 'All the units now' : owed ? "What's left now" : 'What it is now' }, { id: 'more', label: owed ? 'What I paid off' : e.s ? 'Units I bought' : 'What I put in' }]} />
      <div className="gc-form-grid">
        <div className="gc-field">
          <label htmlFor={id}>{e.s ? 'Units' : 'Amount'}</label>
          <span className={`bp-num ${e.s ? '' : 'has-prefix'}`}>
            {!e.s && <span aria-hidden="true">{e.c === 'usd' ? '$' : '₹'}</span>}
            <input ref={field} id={id} data-first="" className="kk-field" inputMode={e.s ? 'decimal' : 'text'} autoComplete="off" placeholder={how === 'new' ? String(was) : ''} value={typed} onChange={(ev) => setTyped(ev.target.value)} aria-invalid={tried && !!bad} aria-describedby={`${id}-hint`} />
          </span>
          <p id={`${id}-hint`} className={`gc-hint ${(tried && bad) || (bad && next < 0) ? 'is-warn' : ''}`}>{(tried && bad) || (next < 0 && bad) || said || (fund ? `${nav(fund.price)} a unit.` : how === 'new' ? 'It replaces the old one.' : 'It goes on top.')}</p>
        </div>
        <Field label="As of" warn={(tried || d > localIso()) && dayBad} hint={d === today ? 'Today.' : ''}>{(attrs) => <input {...attrs} type="date" className="kk-field" max={localIso()} value={d} onChange={(ev) => setD(ev.target.value)} />}</Field>
      </div>
      <div className="gc-form-end">
        <button type="submit" className="btn-primary">Save</button>
        <button type="button" className="btn-secondary" onClick={onEdit}>Edit</button>
        <button type="button" className="btn-secondary" onClick={onRemove}>Remove</button>
      </div>
    </form>
  )
}
