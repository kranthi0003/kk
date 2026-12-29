import React, { useId, useMemo, useRef, useState } from 'react'
import { fmtDate, fmtYm, isIso, localIso, qty, readAmount, uid, ymOf } from '../../lib/btcLedger.mjs'
import { FUNDS, book as bookOf, cleanEntry, closeNear, fillIn, fundIds, inAll, onDay, sameAs } from '../../lib/usStocks.mjs'
import { StocksCoin } from '../CoinIcons'
import { Seg } from '../bitcoin/kit'
import { CloseIcon, Field, fmtTime } from '../gold/kit'
import { Building, inr, rate, unitsOf, usd, usdPrice, useUs } from './kit'

const TITLE = { buy: 'Log a buy', vest: 'Shares that vested', sell: 'Log a sale' }
const text = (n) => (n > 0 ? String(n) : '')

// Logging a buy, a sale or shares that vested, or changing one. `preset` is what
// a link brought. `units` is for a buy that was waiting for them. The building at
// the top is the month it goes into, under a crane until the units are typed.
export default function EntryForm({ initial, preset = {}, units: onlyUnits = false, onSave, onCancel }) {
  const { state, book, prices, fresh, fx, today } = useUs()
  const [f, setF] = useState(() => {
    const from = initial ? { ...initial, p: initial.k === 'vest' && initial.u > 0 ? Number((initial.a / initial.u).toFixed(4)) : 0 } : { k: preset.k || 'buy', s: preset.s || (preset.k === 'vest' ? 'MSFT' : fundIds[0]), d: preset.d || today }
    const some = (k) => text(preset[k]) || text(from[k])
    return { k: from.k, s: from.s, d: from.d, a: some('a'), f: some('f'), u: some('u'), p: some('p'), l: some('l'), n: preset.n || from.n || '' }
  })
  const [tried, setTried] = useState(false)
  const [more, setMore] = useState(!!f.n)
  const form = useRef(null)
  const title = useId()
  const set = (k) => (e) => { const v = e?.target ? e.target.value : e; setF((s) => ({ ...s, [k]: v, ...(k === 'k' && !initial ? { s: v === 'vest' ? 'MSFT' : s.k === 'vest' ? fundIds[0] : s.s } : {}) })) }

  const day = isIso(f.d) ? f.d : today
  const close = closeNear(prices, f.s, day)
  const how = fresh[f.s]
  const closed = !close ? '' // or it hasn't yet, on the day itself
    : how.at && close[0] === how.day ? `It's ${usdPrice(close[1])}${how.live ? ' now' : `, from ${fmtTime(how.at)}`}.` : `It closed at ${usdPrice(close[1])} on ${fmtDate(close[0], { year: undefined })}.`
  const n = fillIn(f, close?.[1])
  const word = unitsOf(f.s)
  const dayRate = onDay(prices?.inr, day)?.[1] || fx || 0 // rupees for a dollar that day
  const others = useMemo(() => state.entries.filter((e) => e.id !== initial?.id), [state.entries, initial])
  const total = inAll({ ...n, k: f.k })
  const typedRupees = readAmount(f.l)
  const guess = Math.round(total * dayRate)
  const entry = cleanEntry({ ...n, id: initial?.id || 'new', k: f.k, s: f.s, d: day, l: typedRupees > 0 ? typedRupees : guess, n: f.n.trim() })
  const held = useMemo(() => bookOf(others.filter((e) => e.d <= day), prices, fx).funds.find((x) => x.id === f.s)?.units || 0, [others, day, f.s, prices, fx])
  const twin = initial || !(total > 0) ? null : sameAs(state.entries, entry)

  const number = (k) => f[k].trim() && !(readAmount(f[k]) >= 0) && 'Use a number, or leave it blank.'
  const bad = { a: number('a'), f: number('f'), u: number('u'), p: number('p'), l: number('l') }
  if (f.k !== 'vest' && !(n.a > 0)) bad.a ||= 'An amount, more than zero.'
  if (f.k !== 'buy' && !(n.u > 0)) bad.u ||= 'How many, like 2.5.'
  if (f.k === 'sell' && n.u > held + 1e-6) bad.u ||= held > 0 ? `You had ${qty(held, 6)} that day.` : 'You had none that day.'
  if (f.k === 'vest' && n.u > 0 && !(n.p > 0)) bad.p ||= 'The price that day.'
  if (!isIso(f.d)) bad.d = 'Pick a date.'
  else if (f.d > localIso()) bad.d = "That day hasn't come yet."
  if (!(typedRupees > 0) && !(dayRate > 0)) bad.l ||= 'Type the rupees too. The rate for that day is missing.'
  const warn = (k) => (tried ? bad[k] : k === 'd' && f.d > localIso() ? bad.d : '')

  // hints that say back what was typed, and catch a slip
  const each = n.u > 0 && n.a > 0 ? n.a / n.u : n.p
  const off = each && close ? each / close[1] : 1
  const slip = readAmount(f.a) > 0 && readAmount(f.u) > 0 && readAmount(f.p) > 0 && Math.abs((n.u * n.p) / n.a - 1) > 0.03
    ? `${qty(n.u, 6)} at ${usdPrice(n.p)} is ${usd(n.u * n.p)}, not ${usd(n.a)}.`
    : off > 1.15 || off < 0.85 ? `That's ${usdPrice(each)} each. ${closed}` : ''
  const paidRate = typedRupees > 0 && total > 0 ? typedRupees / total : 0
  const hint = {
    a: !f.a.trim() && n.a > 0 ? `${usd(n.a)}, from the ${word} and the price.` : n.f > 0 && n.a > 0 ? `${usd(total)} ${f.k === 'sell' ? 'after' : 'with'} charges.` : '',
    u: f.k === 'buy' && !n.u ? "Blank if you don't have them yet." : !f.u.trim() && n.u > 0 ? `That makes ${qty(n.u, 6)}.` : f.k === 'sell' ? `You had ${qty(held, 6)} that day.` : '',
    p: f.p.trim() || !(n.u > 0 && n.a > 0) || f.k === 'vest' ? closed : `That's ${usdPrice(n.a / n.u)} each.`,
    l: paidRate ? (dayRate && Math.abs(paidRate / dayRate - 1) > 0.12 ? '' : `That's ${rate(paidRate)} for $1.`) : guess > 0 ? `Blank counts it as ${inr(guess)}, at ${rate(dayRate)} for $1.` : f.k === 'sell' ? 'What reached you.' : 'What it cost you, with charges.',
  }
  const farRate = paidRate && dayRate && Math.abs(paidRate / dayRate - 1) > 0.12 ? `That's ${rate(paidRate)} for $1. It was near ${rate(dayRate)} that day.` : ''

  const submit = (e) => {
    e.preventDefault()
    setTried(true)
    const first = ['a', 'u', 'p', 'f', 'd', 'l'].find((k) => bad[k])
    if (first) { requestAnimationFrame(() => form.current?.querySelector(`[data-f="${first}"]`)?.focus()); return }
    onSave({ ...entry, id: initial?.id || uid() })
  }

  // the month as it would be with this in it
  const ym = ymOf(day)
  const month = useMemo(() => {
    const m = f.k !== 'sell' && total > 0 ? bookOf([...others, entry], prices, fx).months.find((x) => x.ym === ym) : null
    return m ? { ym, put: m.put, putR: 0, worth: m.worth, worthR: 0, waiting: m.waiting } : { ym, put: 1, putR: 0, worth: 1, worthR: 0, waiting: 1 }
  }, [others, JSON.stringify(entry), prices, fx, ym, f.k, total]) // eslint-disable-line react-hooks/exhaustive-deps

  const input = (k, props) => (attrs) => <input {...attrs} data-f={k} className="kk-field" autoComplete="off" value={f[k]} onChange={set(k)} aria-invalid={!!warn(k)} {...props} />
  const money = (k, sign, props) => (attrs) => <span className="bp-num has-prefix"><span aria-hidden="true">{sign}</span>{input(k, { inputMode: 'decimal', ...props })(attrs)}</span>
  const Units = word[0].toUpperCase() + word.slice(1)
  const start = { 'data-first': '' }
  return (
    <form ref={form} onSubmit={submit} noValidate aria-labelledby={title}>
      <div className="gc-form-top">
        {f.k === 'sell' ? <span className="us-plot is-coin"><StocksCoin /></span> : <Building month={month} />}
        <div>
          <p className="kk-label">{onlyUnits ? `Add its ${word}` : initial ? 'Edit' : TITLE[f.k]}</p>
          <h2 id={title} className="gc-form-title">{fmtYm(ym, 'long')}</h2>
          <p className="gc-quiet">{total > 0 ? `${usd(total)}, ${inr(entry.l)}` : FUNDS[f.s]?.full || f.s}</p>
        </div>
        <button type="button" className="kk-icon-btn" onClick={onCancel} aria-label="Close"><CloseIcon /></button>
      </div>

      {!onlyUnits && (
        <>
          <Seg className="us-kinds" label="What to log" value={f.k} onChange={set('k')} options={[{ id: 'buy', label: 'Buy' }, { id: 'vest', label: 'Vested' }, { id: 'sell', label: 'Sale' }]} />
          <Seg className="us-kinds" label="Which one" value={f.s} onChange={set('s')} options={[...fundIds, ...(FUNDS[f.s] ? [] : [f.s])].map((id) => ({ id, label: id, aria: FUNDS[id]?.full || id }))} />
        </>
      )}
      {twin && <p className="us-twin" role="status">You've logged one like this already: {twin.s}, {fmtDate(twin.d)}, {usd(twin.a)}.</p>}

      <div className="gc-form-grid">
        {f.k !== 'vest' && !onlyUnits && <Field label={f.k === 'buy' ? 'Invested' : 'Received'} warn={warn('a')} hint={hint.a}>{money('a', '$', start)}</Field>}
        {f.k !== 'vest' && !onlyUnits && <Field label="Charges" warn={warn('f')}>{money('f', '$', { placeholder: '0' })}</Field>}
        <Field label={Units} warn={warn('u') || slip} hint={hint.u}>{input('u', { inputMode: 'decimal', ...(onlyUnits || f.k === 'vest' ? start : {}) })}</Field>
        <Field label={f.k === 'vest' ? 'Price that day' : 'Price each'} warn={warn('p')} hint={hint.p}>{money('p', '$', { placeholder: f.k === 'vest' && close ? String(close[1]) : '' })}</Field>
        <Field label="Date" warn={warn('d')}>{input('d', { type: 'date', max: localIso() })}</Field>
        <Field label="In rupees" warn={warn('l') || farRate} hint={hint.l}>{money('l', '₹', { placeholder: guess > 0 ? String(guess) : '' })}</Field>
      </div>
      {f.k === 'vest' && <p className="gc-hint us-vest">Only shares that have vested, after any that were held back. They count as put in at their value that day.</p>}

      <details className="bp-more us-note" open={more} onToggle={(e) => setMore(e.currentTarget.open)}>
        <summary><span className="kk-link">Add a note</span></summary>
        <Field label="Note">{input('n', { maxLength: 300, placeholder: 'Order number, or anything else' })}</Field>
      </details>

      <div className="gc-form-end">
        <button type="submit" className="btn-primary">Save</button>
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
