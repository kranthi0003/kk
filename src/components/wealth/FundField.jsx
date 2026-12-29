import React, { useId, useRef, useState } from 'react'
import { findFunds } from '../../lib/funds.mjs'
import { shortDay, useWealth } from './kit'

export const nav = (price) => `\u20b9${price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`

// Finds a mutual fund by typing part of its name. The list is under the field, the
// arrow keys go through it and Enter takes the one that's marked. The names come
// with the page, so nothing that's typed here is sent anywhere.
export default function FundField({ value, onPick, warn }) {
  const { funds, fundsStatus, today } = useWealth()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const id = useId()
  const list = useRef(null)
  const fund = value && funds?.get(value)
  const found = open ? findFunds(funds, text) : []
  const pick = (f) => { onPick(f); setText(''); setOpen(false) }
  const onKeyDown = (e) => {
    const to = { ArrowDown: at + 1, ArrowUp: at - 1 }[e.key]
    if (to !== undefined && found.length) {
      e.preventDefault()
      const i = (to + found.length) % found.length
      setAt(i)
      list.current.children[i].scrollIntoView({ block: 'nearest' }) // in a short window the sheet ends before the list does
    }
    if (e.key === 'Enter' && found.length) { e.preventDefault(); pick(found[at]) }
    if (e.key === 'Escape' && found.length) { e.preventDefault(); e.stopPropagation(); setOpen(false) }
  }
  // The list can open, change or scroll under a mouse that's lying still, and that
  // isn't choosing. Safari sends a move after a scroll as well, but one of no distance.
  const onMove = (e, i) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) setAt(i) }
  if (value) {
    return (
      <div className="gc-field">
        <p className="wl-label">Fund</p>
        <div className="wl-fund">
          <p><b>{fund?.name || 'A fund that has no price any more'}</b>{fund && <span>{nav(fund.price)} on {shortDay(fund.day, today)}</span>}</p>
          <button type="button" className="kk-ctl" onClick={() => onPick(null)}>Change</button>
        </div>
      </div>
    )
  }
  const hint = fundsStatus === 'failed' && !funds ? "The list of funds didn't load. Type an amount for now." : text.trim() && open && !found.length ? (funds ? 'No fund like that. Only direct growth plans are here, so for another kind type an amount.' : 'Loading the list\u2026') : 'Direct growth plans, at the price AMFI gives every evening.'
  return (
    <div className="gc-field wl-find">
      <label htmlFor={id}>Fund</label>
      <input id={id} data-first="" data-f="s" className="kk-field" type="text" role="combobox" aria-expanded={found.length > 0} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={found.length ? `${id}-${at}` : undefined} aria-invalid={!!warn} aria-describedby={`${id}-hint`}
        autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="Part of its name" value={text} onKeyDown={onKeyDown} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onChange={(e) => { setText(e.target.value); setOpen(true); setAt(0) }} />
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Funds" hidden={!found.length}>
        {found.map((f, i) => (
          // Pressing one would take the focus off the field, which closes the list first.
          <li key={f.code} id={`${id}-${i}`} role="option" aria-selected={i === at} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(f)} onPointerMove={(e) => onMove(e, i)}><span>{f.name}</span><span>{nav(f.price)}</span></li>
        ))}
      </ul>
      <p id={`${id}-hint`} className={`gc-hint ${warn ? 'is-warn' : ''}`}>{warn || hint}</p>
    </div>
  )
}
