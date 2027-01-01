import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { isIso, localIso, pct, uid } from '../../lib/btcLedger.mjs'
import { addUp, cleanEntry, grownTo, isOwed, kindOf, readSum, saysSilver, twinOf, worthOf } from '../../lib/wealth.mjs'
import { FUNDS } from '../../lib/usStocks.mjs'
import { Check, Seg } from '../bitcoin/kit'
import { CloseIcon, Field } from '../gold/kit'
import Flower from './Flower'
import FundField, { nav } from './FundField'
import Pick from './Pick'
import { inr, shortDay, usd, useWealth } from './kit'

// What to type for a category, where it isn't obvious or could be counted twice.
const NOT_SILVER = 'Not the coins or the silver on your Gold page. Those are in already.'
const TELL = {
  metal: 'Not the coins in your album. Those are in already.', crypto: "Not your Bitcoin. That's in already.",
  vested: 'Not the shares on your US stocks page. Those are in already.', property: 'What it would sell for today.', vehicle: 'What it would sell for today.',
  insurance: "What you'd get if you gave it up today. Term cover has none.", epf: "The balance in your passbook, with your employer's part.", card: "What's due now.",
  rd: 'What has gone in so far, with interest if you know it.', lent: 'What they still owe you.', business: 'Your share of what it would sell for.',
}
const HOLD = {
  savings: 'Bank or account', cash: 'Where it is', fd: 'Bank, or what it\'s for', rd: 'Bank, or what it\'s for', bonds: 'Who issued it', shares: 'Broker or company', vested: 'Company', property: 'Which one',
  vehicle: 'Which one', insurance: 'Policy', lent: 'Who has it', borrowed: 'Who lent it', card: 'Which card', metal: 'Bars, jewellery', crypto: 'Which one', epf: 'Employer', other: 'What it is', debt: 'What it is',
}
const START = 'Type an amount, like 50,000 or 1.2 lakh.'
const text = (n) => (n > 0 ? String(n) : '')

// What a typed name says is on one of the other pages already. `silver` is whether
// any comes in from there.
function doubled(e, silver) {
  if (isOwed(e.k) || e.s) return ''
  if (/\b(bitcoin|btc)\b/i.test(e.n)) return 'Your Bitcoin is in already, from its own page. This would count it twice.'
  if (silver && saysSilver(e)) return "If this is the silver on your Gold page, it's in already."
  if (e.k === 'metal' && /\bcoins?\b/i.test(e.n)) return 'If these are in your album, they are in already.'
  const held = ['shares', 'rest'].includes(kindOf(e.k).group) && Object.entries(FUNDS).find(([id, f]) => [id, f.name].some((w) => e.n.toLowerCase().split(/[^a-z0-9&]+/).join(' ').includes(w.toLowerCase())))
  return held ? `If this is the ${held[1].name} on your US stocks page, it's in already.` : ''
}

// Adding something, or changing all of it. First what it is, then how much. The
// small flower is the whole of it as it would be with this in, and what's being
// typed stands out.
export default function EntryForm({ initial, preset = {}, onSave, onCancel, onTwin }) {
  const { state, parts, silver, rate, funds, today } = useWealth()
  const [k, setK] = useState(initial?.k || preset.k || '')
  const [f, setF] = useState(() => {
    const e = initial || {}
    return { by: e.id && e.k === 'mf' && !e.s ? 'amount' : 'fund', s: e.s || '', n: e.n || '', c: e.c || 'inr', a: e.id && !e.s ? String(e.a) : '', u: text(e.u), d: e.d || today, r: text(e.r), m: e.m || '', e: !!e.e, t: e.t || '' }
  })
  const [tried, setTried] = useState(false)
  const [left, setLeft] = useState(false) // the amount has been typed, and it's someone's turn to read the hint
  const form = useRef(null)
  const heading = useRef(null)
  const title = useId()
  const amountId = useId()
  // One step gives way to the next, and what was pressed goes with it. With a mouse
  // or a keyboard the cursor goes on to the next field. On a phone that would open the
  // keyboard, so there it's only the heading.
  const was = useRef([k, f.s])
  useEffect(() => {
    const [k0, s0] = was.current
    was.current = [k, f.s]
    if (k0 === k && s0 === f.s) return
    const field = window.matchMedia('(hover: hover)').matches && form.current?.querySelector(k0 === k && f.s ? '[data-f="u"]' : '[data-first]')
    ;(field || heading.current)?.focus()
  }, [k, f.s])
  const set = (key) => (e) => { const v = e?.target ? e.target.value : e; setF((s) => ({ ...s, [key]: v })) }
  const pick = (id) => {
    setK(id)
    if (id !== 'mf' && f.s) setF((s) => ({ ...s, s: '', n: '' })) // the name was the fund's
  }
  const byFund = k === 'mf' && f.by === 'fund'
  const owed = !!k && isOwed(k)

  const a = readSum(f.a)
  const u = readSum(f.u)
  const r = k === 'fd' && f.r.trim() ? readSum(f.r.replace('%', '')) : 0
  const entry = cleanEntry({ ...f, id: initial?.id || 'new', k: k || 'other', s: byFund ? f.s : '', a, u, r, d: f.d })
  const fund = byFund && funds?.get(f.s)
  const { v } = worthOf(entry, { fx: rate.fx, funds, today })
  const others = useMemo(() => state.entries.filter((e) => e.id !== initial?.id), [state.entries, initial])
  const whole = useMemo(() => addUp({ entries: v > 0 ? [...others, entry] : others, parts, fx: rate.fx, funds, today }), [others, JSON.stringify(entry), v, parts, rate.fx, funds, today]) // eslint-disable-line react-hooks/exhaustive-deps
  const twin = initial ? null : twinOf(state.entries, entry)
  const double = doubled(entry, silver)

  const bad = {}
  if (byFund) {
    if (!f.s) bad.s = 'Pick a fund from the list.'
    if (!(u > 0)) bad.u = f.u.trim() ? 'Use a number, like 120.345.' : 'How many units you have.'
  } else if (!(initial ? a >= 0 : a > 0)) bad.a = f.a.trim() && a <= 0 ? 'An amount, more than zero.' : START
  if (!isIso(f.d)) bad.d = 'Pick a date.'
  else if (f.d > localIso()) bad.d = "That day hasn't come yet."
  if (!(r >= 0 && r <= 30)) bad.r = 'A percentage a year, like 7.1.'
  if (r > 0 && f.m && f.m <= f.d) bad.m = 'After the day above.'
  const warn = (key) => (tried ? bad[key] : (key === 'd' && f.d > localIso()) || (key === 'a' && left && f.a.trim() && Number.isNaN(a)) ? bad[key] : '')

  const submit = (e) => {
    e.preventDefault()
    setTried(true)
    const first = ['s', 'a', 'u', 'd', 'r', 'm'].find((key) => bad[key])
    if (first) { requestAnimationFrame(() => form.current?.querySelector(`[data-f="${first}"]`)?.focus()); return }
    onSave({ ...entry, id: initial?.id || uid(), n: entry.n || (fund ? fund.name : '') })
  }
  const input = (key, props) => (attrs) => <input {...attrs} data-f={key} className="kk-field" autoComplete="off" value={f[key]} onChange={set(key)} aria-invalid={!!warn(key)} {...props} />

  // The amount said back, because a zero too many is easy to miss.
  const said = !(a > 0) ? (warn('a') || (k === 'metal' && silver && NOT_SILVER) || TELL[k] || (owed ? "What's left to pay today." : 'What it is worth today.'))
    : f.c === 'usd' ? `${usd(a)}, ${v === null ? 'and the dollar rate is missing' : `which is ${inr(v)}`}.` : `${inr(a)}.`
  const grown = r > 0 && a > 0 && !bad.d ? grownTo(entry, today) : 0
  const share = v > 0 && !owed && whole.own > 0 ? `${pct(v / whole.own)} of what you own` : ''

  if (!k) {
    return (
      <div>
        <div className="gc-form-top">
          <div><p className="kk-label">{initial ? 'Edit' : 'Add'}</p><h2 ref={heading} tabIndex={-1} className="gc-form-title">What is it?</h2></div>
          <button type="button" className="kk-icon-btn" onClick={onCancel} aria-label="Close"><CloseIcon /></button>
        </div>
        <Pick owed={preset.owed || (initial && isOwed(initial.k))} picked={initial?.k} onPick={pick} />
      </div>
    )
  }
  return (
    <form ref={form} onSubmit={submit} noValidate aria-labelledby={title}>
      <div className="gc-form-top">
        <span className="wl-mini"><Flower small split={whole.split} lit={v > 0 && !owed ? (entry.e ? 'safe' : k) : null} /></span>
        <div>
          <p className="kk-label">{initial ? 'Edit' : owed ? 'You owe' : 'Add'}</p>
          <h2 id={title} ref={heading} tabIndex={-1} className="gc-form-title">{kindOf(k).name}</h2>
          <p className="gc-quiet">{[v > 0 && inr(v), share].filter(Boolean).join(', ') || <button type="button" className="kk-link" onClick={() => setK('')}>Pick another category</button>}</p>
        </div>
        <button type="button" className="kk-icon-btn" onClick={onCancel} aria-label="Close"><CloseIcon /></button>
      </div>

      {k === 'mf' && <Seg className="wl-by" label="How to add it" value={f.by} onChange={set('by')} options={[{ id: 'fund', label: 'By its units' }, { id: 'amount', label: 'Just an amount' }]} />}
      <div className="gc-form-grid">
        {byFund ? (
          <div className="is-row"><FundField value={f.s} warn={warn('s')} onPick={(x) => setF((s) => ({ ...s, s: x?.code || '', n: x ? x.name : '' }))} /></div>
        ) : (
          <div className="is-row"><Field label="Name">{input('n', { maxLength: 80, placeholder: HOLD[k] || 'If you have more than one', ...(initial ? {} : { 'data-first': '' }) })}</Field></div>
        )}
        {byFund ? (
          <Field label="Units" warn={warn('u')} hint={u > 0 && fund ? `${inr(u * fund.price)} at ${nav(fund.price)}.` : 'All of them, as your statement says.'}>{input('u', { inputMode: 'decimal' })}</Field>
        ) : (
          <div className="gc-field">
            <div className="bp-field-top">
              <label htmlFor={amountId}>{owed ? 'Left to pay' : 'Amount'}</label>
              <Seg className="bp-cur" label="Currency" value={f.c} onChange={set('c')} options={[{ id: 'inr', label: '₹', aria: 'Rupees' }, { id: 'usd', label: '$', aria: 'Dollars' }]} />
            </div>
            <span className="bp-num has-prefix"><span aria-hidden="true">{f.c === 'usd' ? '$' : '₹'}</span>{input('a', { inputMode: 'text', onBlur: () => setLeft(true) })({ id: amountId, 'aria-describedby': `${amountId}-hint` })}</span>
            <p id={`${amountId}-hint`} className={`gc-hint ${warn('a') ? 'is-warn' : ''}`}>{said}</p>
          </div>
        )}
        <Field label="As of" warn={warn('d')} hint={f.d === today ? 'Today.' : ''}>{input('d', { type: 'date', max: localIso() })}</Field>
        {k === 'fd' && <Field label="Interest a year" warn={warn('r')} hint={grown ? `About ${f.c === 'usd' ? usd(grown) : inr(grown)} today, an estimate.` : "Optional. With it, the value grows by itself."}>{(attrs) => <span className="bp-num has-suffix">{input('r', { inputMode: 'decimal' })(attrs)}<span aria-hidden="true">%</span></span>}</Field>}
        {k === 'fd' && r > 0 && <Field label="Matures on" warn={warn('m')} hint={f.m ? '' : 'Optional. It stops growing then.'}>{input('m', { type: 'date' })}</Field>}
      </div>

      {(double || twin) && (
        <p className="wl-twin" role="status">
          {double || <>You have {twin.s ? 'this fund' : 'one like this'} already{twin.d ? `, from ${shortDay(twin.d, today)}` : ''}. <button type="button" className="kk-link" onClick={() => onTwin(twin.id)}>Update that one</button></>}
        </p>
      )}
      {!owed && <div className="wl-safe"><Check on={f.e} onChange={set('e')}>Part of my emergency fund</Check>{f.e && <p className="gc-hint">It counts in the total, on a line of its own, and not with your investments.</p>}</div>}
      {initial && <p className="wl-again"><button type="button" className="kk-link" onClick={() => setK('')}>Change the category</button></p>}
      <details className="bp-more" open={!!f.t || undefined}>
        <summary><span className="kk-link">{f.t ? 'Note' : 'Add a note'}</span></summary>
        <Field label="Note">{input('t', { maxLength: 300, placeholder: 'Account number, nominee, anything else' })}</Field>
      </details>

      <div className="gc-form-end">
        <button type="submit" className="btn-primary">{initial ? 'Save' : 'Add it'}</button>
        <button type="button" className="btn-secondary" onClick={initial || preset.k ? onCancel : () => setK('')}>{initial || preset.k ? 'Cancel' : 'Back'}</button>
      </div>
    </form>
  )
}
