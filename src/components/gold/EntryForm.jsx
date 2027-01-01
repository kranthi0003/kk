import React, { useId, useRef, useState } from 'react'
import { SETS } from '../../lib/goldArt'
import { GOAL, SET, isDay, readNumber } from '../../lib/goldCoins.mjs'
import Coin from './Coin'
import { CloseIcon, Field, Purity, coinsWord, percent, rupees } from './kit'

// Buying coins, or changing a purchase already in the album. `from` is the
// number its first coin has or will have, and `room` how many it can hold.
// `scope` is for a coin that came with others: change all of them, or one.
export default function EntryForm({ entry, count = 1, from, room, scope, rates, fresh, rateWord, today, onSave, onCancel }) {
  const [n, setN] = useState(String(entry ? entry.n : count))
  const [paid, setPaid] = useState(entry && entry.paid !== null ? String(entry.paid) : '')
  const [date, setDate] = useState(entry ? entry.date : today)
  const [karat, setKarat] = useState(entry ? entry.karat : 22)
  const [note, setNote] = useState(entry ? entry.note : '')
  const [tried, setTried] = useState(false)
  const [typed, setTyped] = useState(!!entry)
  const coin = useRef(null)
  const title = useId()

  const one = !!scope?.only
  const many = one ? 1 : Number(n) || 0
  const price = readNumber(paid)
  const nBad = many < 1 ? 'At least 1.' : many > room ? `There's room for ${room}.` : ''
  const paidBad = paid.trim() && price === null ? 'Use a number, like 11900.' : ''
  const dateBad = date && (!isDay(date) || date > today) ? "That day hasn't come yet." : ''
  const shown = Math.min(Math.max(1, many), room)
  const first = one ? scope.no : from
  const set = Math.floor(((first - 1) % GOAL) / SET)
  const rate = rates?.[karat]

  // Says how much of the price is on top of the gold, and catches a total typed
  // in as the price of one. A price still being typed is always low, so that
  // side waits until the field is left.
  let paidHint = "Blank if you don't know."
  let paidWarn = paidBad
  if (price !== null) {
    const low = price < rate * 0.2
    if (rate && price > 0 && (price > rate * 1.7 || (low && typed))) paidWarn = `For one? The rate is ${rupees(rate)}.`
    paidHint = [
      shown > 1 && `${rupees(price * shown)} in all.`,
      rate && fresh && date === today && !low && `${percent((price / rate - 1) * 100)} on ${rateWord} rate.`,
    ].filter(Boolean).join(' ') || 'With GST and making.'
  }

  const step = (d) => setN(String(Math.min(room, Math.max(1, many + d))))
  const submit = (e) => {
    e.preventDefault()
    setTried(true)
    if (nBad || paidBad || dateBad) return
    const r = coin.current?.getBoundingClientRect()
    onSave(
      { n: many, paid: price, date, karat, note: note.trim() },
      r && { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width * 0.47 },
    )
  }

  return (
    <form onSubmit={submit} noValidate aria-labelledby={title}>
      <div className="gc-form-top">
        <Coin set={set} karat={karat} size={92} sway press={false} coinRef={coin} />
        <div>
          <p className="kk-label">{entry ? 'Edit' : 'Add coins'}</p>
          <h2 id={title} className="gc-form-title">{shown > 1 ? `Nos. ${first} to ${first + shown - 1}` : `No. ${first}`}</h2>
          <p className="gc-quiet">{SETS[set].name}, {((first - 1) % SET) + 1} of {SET}</p>
        </div>
        <button type="button" className="kk-icon-btn" onClick={onCancel} aria-label="Close"><CloseIcon /></button>
      </div>

      {scope && (
        <div className="gc-seg is-wide" role="group" aria-label="Which coins to change">
          <button type="button" aria-pressed={!one} onClick={() => scope.set(false)}>All {entry.n} coins</button>
          <button type="button" aria-pressed={one} onClick={() => scope.set(true)}>Just No. {scope.no}</button>
        </div>
      )}

      <div className="gc-form-grid">
        {!one && (
          <Field label="How many" warn={(tried || many > room) && nBad}>
            {(a) => (
              <div className="gc-step">
                <button type="button" onClick={() => step(-1)} disabled={many <= 1} aria-label="One fewer">−</button>
                <input {...a} className="kk-field" inputMode="numeric" autoComplete="off" value={n} onChange={(e) => setN(e.target.value.replace(/\D/g, '').slice(0, 4))} onFocus={(e) => e.target.select()} />
                <button type="button" onClick={() => step(1)} disabled={many >= room} aria-label="One more">+</button>
              </div>
            )}
          </Field>
        )}
        <Purity value={karat} onChange={setKarat} />
        <Field label="Price for one coin" hint={paidHint} warn={paidWarn}>
          {(a) => (
            <div className="gc-money">
              <span aria-hidden="true">₹</span>
              <input {...a} data-first="" className="kk-field" inputMode="decimal" autoComplete="off" value={paid} onChange={(e) => { setPaid(e.target.value); setTyped(false) }} onBlur={() => setTyped(true)} aria-invalid={!!paidBad} />
            </div>
          )}
        </Field>
        <Field label="Date" warn={dateBad} hint={date ? '' : "Blank if you don't know."}>
          {(a) => <input {...a} type="date" className="kk-field" max={today} value={date} onChange={(e) => setDate(e.target.value)} />}
        </Field>
        <div className="is-row">
          <Field label="Note">
            {(a) => <input {...a} className="kk-field" maxLength={200} autoComplete="off" placeholder="Shop, occasion, bill number" value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
        </div>
      </div>

      <div className="gc-form-end">
        <button type="submit" className="btn-primary">{entry ? 'Save' : `Add ${coinsWord(shown)}`}</button>
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
