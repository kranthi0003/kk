import React, { useId, useState } from 'react'
import { isDay, readNumber } from '../../lib/goldCoins.mjs'
import { FINE, readFine, readWeight, worthOf } from '../../lib/silver.mjs'
import { CloseIcon, Field, percent, rupees } from '../gold/kit'
import { KINDS, Ornament, fineWords, grams } from './kit'

const STAMP = { 92.5: '925', 80: '800', 99.9: '999' }

// How pure it is: one of the three that are usual, or any other.
function Fineness({ value, typed, onPick, onType, warn }) {
  const name = useId()
  const hint = useId()
  return (
    <fieldset className="gc-field is-row">
      <legend>Purity</legend>
      <div className="gc-seg sv-fine">
        {FINE.map((f) => (
          <label key={f}>
            <input type="radio" name={name} checked={value === f} onChange={() => onPick(f)} />
            <span>{fineWords(f)}<small>{STAMP[f]}</small></span>
          </label>
        ))}
        <label><input type="radio" name={name} checked={value === null} onChange={() => onPick(null)} /><span>Other</span></label>
      </div>
      {value === null && <input className="kk-field sv-other" aria-label="Purity in percent" aria-describedby={hint} inputMode="decimal" autoComplete="off" placeholder="Like 83.5, or 835" value={typed} onChange={(e) => onType(e.target.value)} aria-invalid={!!warn} />}
      <p id={hint} className={`gc-hint ${warn ? 'is-warn' : ''}`}>{warn || 'Some have it stamped on them, like 925.'}</p>
    </fieldset>
  )
}

// Adding silver, or changing an entry. Only the weight has to be known.
// `since` is the day the rate is from, if that isn't the newest.
export default function EntryForm({ entry, rate, since = '', today, onSave, onCancel }) {
  const usual = !entry || FINE.includes(entry.fine)
  const [g, setG] = useState(entry ? String(entry.g) : '')
  const [what, setWhat] = useState(entry?.what || '')
  const [fine, setFine] = useState(usual ? entry?.fine ?? FINE[0] : null)
  const [typed, setTyped] = useState(usual ? '' : String(entry.fine))
  const [paid, setPaid] = useState(entry && entry.paid !== null ? String(entry.paid) : '')
  const [date, setDate] = useState(entry ? entry.date : today)
  const [tried, setTried] = useState(false)
  const [left, setLeft] = useState(!!entry) // the price is all there, so it can be judged
  const title = useId()

  const weight = readWeight(g)
  const purity = fine ?? readFine(typed)
  const price = readNumber(paid)
  const worth = weight && purity && rate ? worthOf({ g: weight, fine: purity }, rate) : null
  const bad = {
    g: weight ? '' : g.trim() ? 'Use a weight, like 45 or 45.5.' : 'How many grams?',
    fine: purity ? '' : 'Use a number, like 83.5.',
    paid: paid.trim() && price === null ? 'Use a number, like 12500.' : '',
    date: date && (!isDay(date) || date > today) ? "That day hasn't come yet." : '',
  }
  // A price far below the metal was likely typed for a single gram. One that's still
  // being typed is always low, so that waits until the field is left.
  const over = price > 0 && worth ? (price / worth - 1) * 100 : null
  const low = over !== null && over < -75 && left
  const paidHint = !price ? "Blank if you don't know." : over === null ? 'With GST and making.'
    : over >= 0 && date === today && !since ? `${percent(over)} on the metal alone.` : `The metal ${since ? 'was' : 'is'} worth ${rupees(worth)}${since || ' now'}.`

  const submit = (e) => {
    e.preventDefault()
    setTried(true)
    if (bad.g || bad.fine || bad.paid || bad.date) return
    onSave({ g: weight, what: what.trim(), fine: purity, paid: price, date })
  }
  return (
    <form onSubmit={submit} noValidate aria-labelledby={title}>
      <div className="gc-form-top">
        <span className="sv-form-art"><Ornament what={what} /></span>
        <div>
          <p className="kk-label">{entry ? 'Edit' : 'Add silver'}</p>
          <h2 id={title} className="gc-form-title">{weight ? grams(weight) : 'How much?'}</h2>
          <p className="gc-quiet">{worth !== null ? `${rupees(worth)} of silver${since}` : 'By weight'}</p>
        </div>
        <button type="button" className="kk-icon-btn" onClick={onCancel} aria-label="Close"><CloseIcon /></button>
      </div>

      <div className="gc-form-grid">
        <Field label="Weight in grams" warn={(tried || (left && g.trim())) && bad.g}>
          {(a) => <input {...a} data-first="" className="kk-field" inputMode="decimal" autoComplete="off" value={g} onChange={(e) => setG(e.target.value)} aria-invalid={tried && !!bad.g} />}
        </Field>
        <Field label="Date" warn={bad.date} hint={date ? '' : "Blank if you don't know."}>
          {(a) => <input {...a} type="date" className="kk-field" max={today} value={date} onChange={(e) => setDate(e.target.value)} />}
        </Field>
        <div className="is-row">
          <Field label="What it is">
            {(a) => <input {...a} className="kk-field" maxLength={80} autoComplete="off" placeholder="Toe rings, a plate, anything" value={what} onChange={(e) => setWhat(e.target.value)} />}
          </Field>
          <div className="sv-kinds" role="group" aria-label="Common ones">
            {KINDS.map((k) => <button key={k} type="button" className="kk-ctl" aria-pressed={what === k} onClick={() => setWhat(what === k ? '' : k)}><Ornament what={k} />{k}</button>)}
          </div>
        </div>
        <Fineness value={fine} typed={typed} onPick={setFine} onType={setTyped} warn={(tried || typed.trim()) && bad.fine} />
        <div className="is-row">
          <Field label="Price for all of it" hint={paidHint} warn={bad.paid || (low && `For all of it? The silver alone is ${rupees(worth)}.`)}>
            {(a) => (
              <div className="gc-money">
                <span aria-hidden="true">₹</span>
                <input {...a} className="kk-field" inputMode="decimal" autoComplete="off" value={paid} onChange={(e) => { setPaid(e.target.value); setLeft(false) }} onBlur={() => setLeft(true)} aria-invalid={!!bad.paid} />
              </div>
            )}
          </Field>
        </div>
      </div>

      <div className="gc-form-end">
        <button type="submit" className="btn-primary">{entry ? 'Save' : weight ? `Add ${grams(weight)}` : 'Add it'}</button>
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
