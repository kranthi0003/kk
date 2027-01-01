import React, { useId, useState } from 'react'
import { isDay, readNumber } from '../../lib/goldCoins.mjs'
import { FINE, gramOf, gramPaid, paidFor, readFine, readWeight, worthOf } from '../../lib/silver.mjs'
import { CloseIcon, Field, rupees } from '../gold/kit'
import { KINDS, Ornament, fineWords, weightWords } from './kit'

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

// Adding silver, or changing an entry. Only the weight has to be known. The price is
// asked for a gram, the way shops say it, and saved for all of it.
// `since` is the day the rate is from, if that isn't the newest.
export default function EntryForm({ entry, rate, since = '', today, onSave, onCancel }) {
  const usual = !entry || FINE.includes(entry.fine)
  const [g, setG] = useState(entry ? String(entry.g) : '')
  const [what, setWhat] = useState(entry?.what || '')
  const [fine, setFine] = useState(usual ? entry?.fine ?? FINE[0] : null)
  const [typed, setTyped] = useState(usual ? '' : String(entry.fine))
  const [gram, setGram] = useState(entry && entry.paid !== null ? String(gramPaid(entry)) : '')
  const [date, setDate] = useState(entry ? entry.date : today)
  const [tried, setTried] = useState(false)
  const [left, setLeft] = useState(false) // the weight is all there, so it can be judged
  const title = useId()

  const weight = readWeight(g)
  const purity = fine ?? readFine(typed)
  const price = readNumber(gram)
  const paid = weight ? paidFor(weight, price, entry) : null
  const worth = weight && purity && rate ? worthOf({ g: weight, fine: purity }, rate) : null
  const bad = {
    g: weight ? '' : g.trim() ? 'Use a weight, like 45 or 45.5.' : 'How many grams?',
    fine: purity ? '' : 'Use a number, like 83.5.',
    gram: gram.trim() && price === null ? 'Use a number, like 165.' : '',
    date: date && (!isDay(date) || date > today) ? "That day hasn't come yet." : '',
  }
  // The total is said back. One typed here by habit is many times what a gram costs,
  // even with a lot of making on it.
  const total = paid > 0 && `${rupees(paid)} in all.`
  const asTotal = total && purity && rate && price > 5 * gramOf(purity, rate) && `For one gram? That makes ${rupees(paid)} in all.`
  const hint = !total ? "With making and GST, if you paid them. Blank if you don't know."
    : worth === null ? total : `${total} The metal ${since ? 'was' : 'is'} worth ${rupees(worth)}${since || ' now'}.`

  const submit = (e) => {
    e.preventDefault()
    setTried(true)
    if (bad.g || bad.fine || bad.gram || bad.date) return
    onSave({ g: weight, what: what.trim(), fine: purity, paid, date })
  }
  return (
    <form onSubmit={submit} noValidate aria-labelledby={title}>
      <div className="gc-form-top">
        <span className="sv-form-art"><Ornament what={what} /></span>
        <div>
          <p className="kk-label">{entry ? 'Edit' : 'Add silver'}</p>
          <h2 id={title} className="gc-form-title">{weight ? weightWords(weight) : 'How much?'}</h2>
          <p className="gc-quiet">{worth !== null ? `${rupees(worth)} of silver${since}` : 'By weight'}</p>
        </div>
        <button type="button" className="kk-icon-btn" onClick={onCancel} aria-label="Close"><CloseIcon /></button>
      </div>

      <div className="gc-form-grid">
        <Field label="Weight in grams" warn={(tried || (left && g.trim())) && bad.g}>
          {(a) => <input {...a} data-first="" className="kk-field" inputMode="decimal" autoComplete="off" value={g} onChange={(e) => { setG(e.target.value); setLeft(false) }} onBlur={() => setLeft(true)} aria-invalid={tried && !!bad.g} />}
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
          <Field label="What you paid for a gram" hint={hint} warn={bad.gram || asTotal}>
            {(a) => (
              <div className="gc-money">
                <span aria-hidden="true">₹</span>
                <input {...a} className="kk-field" inputMode="decimal" autoComplete="off" value={gram} onChange={(e) => setGram(e.target.value)} aria-invalid={!!bad.gram} />
              </div>
            )}
          </Field>
        </div>
      </div>

      <div className="gc-form-end">
        <button type="submit" className="btn-primary">{entry ? 'Save' : weight ? `Add ${weightWords(weight)}` : 'Add it'}</button>
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
