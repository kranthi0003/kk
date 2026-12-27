import React, { useId, useRef, useState } from 'react'
import {
  KINDS, MONEY_KINDS, UNIT_KINDS, cleanEntry, deployPlan, fmtDate, fmtYm, inBase, isIso, localIso, num, pct, qty, readAmount, splitFor, uid, utc, ymIndex, ymOf,
} from '../../lib/btcLedger.mjs'
import { CloseIcon, Field } from '../gold/kit'
import { Block, Check, KIND, Seg, monthLook, startLook, useBook, yearName } from './kit'

const TITLE = { buy: 'Log a buy', sell: 'Log a sale', out: 'Log a move', in: 'Log a move', res: 'Set cash aside' }
const AMOUNT = { buy: 'Amount paid', sell: 'Amount received', res: 'Amount set aside' }
const UNITS = { buy: 'Bitcoin bought', sell: 'Bitcoin sold', out: 'Bitcoin moved', in: 'Bitcoin moved' }
const text = (n) => (n ? String(n) : '')

// The price on a day, from the past year or the live one, for spotting a slip
// of the finger. Null when it isn't known.
function priceOn(day, year, qt, today) {
  if (day === today && qt.src === 'live') return qt.price
  const at = utc(day) + 43200000
  const near = year.reduce((m, q) => (Math.abs(q[0] - at) < Math.abs(m[0] - at) ? q : m), [0, 0])
  return Math.abs(near[0] - at) < 2 * 86400000 ? near[1] : null
}

// Logging one of the five kinds of entry, or changing one. The block at the top
// is the month it goes into, filling up as the amount is typed.
export default function EntryForm({ initial, preset = {}, onSave, onCancel }) {
  const { data, st, p, bk, bookOf, qt, zone, today, year, halvings, B, L } = useBook()
  const cur = data.meta.cur
  const ladder = data.plan.ladder
  const [f, setF] = useState(() => (initial
    ? { ...initial, u: text(initial.u), a: text(initial.a), f: text(initial.f), x: text(initial.x), t: text(initial.t), nf: text(initial.nf) }
    : { k: preset.k || 'buy', d: preset.d || today, u: '', c: cur.entry === 'base' ? 'base' : 'local', a: '', f: '', x: null, r: !!preset.reserve, t: '', nf: '', v: '', n: '' }))
  const [more, setMore] = useState(!!(preset.reserve || initial?.r || initial?.f || (initial?.v && initial.k !== 'out' && initial.k !== 'in') || initial?.n))
  const [tried, setTried] = useState(false)
  const [without] = useState(() => (initial ? bookOf(st.entries.filter((e) => e.id !== initial.id)) : null))
  const form = useRef(null)
  const block = useRef(null)
  const title = useId()
  const set = (k) => (e) => { const v = e?.target ? e.target.value : e; setF((s) => ({ ...s, [k]: v })) }

  const money = MONEY_KINDS.includes(f.k)
  const units = UNIT_KINDS.includes(f.k)
  const move = f.k === 'out' || f.k === 'in'
  const u = readAmount(f.u)
  const a = readAmount(f.a)
  const x = f.x === null ? Math.round(qt.fx * 100) / 100 : readAmount(f.x)
  const fee = readAmount(f.f)
  const usd = a / (f.c === 'base' ? 1 : x)
  const cash = (n) => (f.c === 'base' ? B(n) : L(n * x))

  // the month it goes into, and how full this makes it
  const months = (without || bookOf(st.entries)).months
  const k = isIso(f.d) ? ymIndex(ymOf(f.d)) - ymIndex(p.start) : -1
  const m = f.k === 'buy' || f.k === 'res' ? months[k] : null
  const adds = usd > 0 && Number.isFinite(usd) ? inBase({ c: f.c, x }, a + (f.k === 'buy' && fee > 0 ? fee : 0)) : 0
  const part = f.k === 'res' ? 'cash' : f.r ? 'dep' : 'btc'
  const look = m ? monthLook(m, halvings) : startLook(0, part)
  if (m && adds) look[part] += m.due > 0 ? adds / m.due : 1

  // what's still to go in, to fill in with one tap
  const split = m && splitFor(p, ladder, zone, bk.reserve, m.due)
  const left = !m ? 0 : f.k === 'buy' && f.r ? deployPlan(ladder, zone, bk.reserve, st.cycle?.used).total
    : m.when !== 'now' ? m.due - m.got : f.k === 'res' ? split.res - m.res : split.core - m.core

  const bad = {}
  if (!isIso(f.d)) bad.d = 'Pick a date.'
  else if (f.d > localIso()) bad.d = "That day hasn't come yet."
  if (units && !(u > 0)) bad.u = 'An amount of Bitcoin, like 0.025.'
  if (money && f.k !== 'res' && !(a > 0)) bad.a = 'An amount, more than zero.'
  if (f.k === 'res' && !(Number.isFinite(a) && a !== 0)) bad.a = 'An amount. A minus takes cash back out.'
  if (money && !(x > 0)) bad.x = 'A rate, like 92.5.'
  if (f.f && (f.k === 'buy' || f.k === 'sell') && !(fee >= 0)) bad.f = 'Use a number, or leave it blank.'
  if (f.t && f.k === 'sell' && !(readAmount(f.t) >= 0)) bad.t = 'Use a number, or leave it blank.'
  if (move && f.nf && !(readAmount(f.nf) >= 0)) bad.nf = 'Use a number, or leave it blank.'
  else if (move && readAmount(f.nf) >= u) bad.nf = 'It has to be less than what moved.'
  const warn = (key) => (tried ? bad[key] : key === 'd' && f.d > localIso() ? bad.d : '')

  // hints that say what was typed back, and catch a slip
  const fair = isIso(f.d) ? priceOn(f.d, year, qt, today) : null
  const each = units && money && u > 0 && usd > 0 ? usd / u : 0
  const off = each && fair ? each / fair : 1
  const unitsHint = each ? `${B(each)} a Bitcoin, ${L(each * x)}.` : units && money && usd > 0 && fair ? `About ${qty(usd / fair, usd < 100 ? 8 : 5)} at ${f.d === today ? "today's" : "that day's"} price.` : ''
  const unitsWarn = off > 1.35 || off < 0.65 ? `That's ${B(each)} a Bitcoin. ${f.d === today ? `Today's price is ${B(fair)}.` : `It was near ${B(fair)} that day.`}` : ''
  const amountHint = usd > 0 && x > 0 ? (f.c === 'base' ? L(a * x) : B(usd))
    : left > 0.5 && !f.a ? <><button type="button" className="kk-link" onClick={() => set('a')(String(f.c === 'base' ? Math.round(left * 100) / 100 : Math.round(left * x)))}>{cash(left)}</button> {f.r ? 'to buy now' : f.k === 'res' ? 'to set aside' : `left for ${fmtYm(m.ym, 'long').split(' ')[0]}`}</>
      : f.k === 'res' ? 'A minus takes cash back out.' : ''

  const submit = (e) => {
    e.preventDefault()
    setTried(true)
    const first = ['a', 'u', 'd', 'x', 'nf', 't', 'f'].find((key) => bad[key])
    if (first) {
      if (first === 'f') setMore(true)
      requestAnimationFrame(() => form.current?.querySelector(`[data-f="${first}"]`)?.focus())
      return
    }
    const zero = (v) => { const n = readAmount(v); return n > 0 ? n : 0 }
    const entry = cleanEntry({
      id: initial?.id || uid(), k: f.k, d: f.d, u: units ? u : 0, c: f.c, a: money ? a : 0, f: f.k === 'buy' || f.k === 'sell' ? zero(f.f) : 0,
      x: money ? x : 0, r: f.k === 'buy' && f.r, t: f.k === 'sell' ? zero(f.t) : 0, nf: move ? zero(f.nf) : 0, v: f.v.trim(), n: f.n.trim(),
    })
    const r = block.current?.getBoundingClientRect()
    onSave(entry, r && { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width * 0.47 })
  }

  const where = move ? (f.k === 'out' ? bk.exch : bk.cold) : bk.exch
  const heading = m ? fmtYm(m.ym, 'long') : f.k === 'buy' || f.k === 'res' ? (k < 0 ? 'Before the plan' : 'After the plan') : KIND[f.k]
  const under = m ? (f.k === 'buy' && f.r ? `${B(m.dep + adds)} from the reserve` : `${B(m.got + adds)} of ${B(m.due)}`)
    : f.k === 'buy' ? (isIso(f.d) ? fmtDate(f.d) : '')
      : f.k === 'res' ? `${B(bk.reserve)} set aside so far`
        : `${qty(where)} BTC ${f.k === 'in' ? 'in your wallet' : 'on the exchange'}`
  const amountId = useId()
  const input = (key, props) => (attrs) => <input {...attrs} data-f={key} className="kk-field" autoComplete="off" value={f[key]} onChange={set(key)} aria-invalid={!!warn(key)} {...props} />
  const sign = f.c === 'base' ? cur.base.sym : cur.local.sym
  const priced = (key, props) => (attrs) => (
    <span className="bp-num has-prefix"><span aria-hidden="true">{key === 't' ? cur.local.sym : sign}</span>{input(key, { inputMode: 'decimal', placeholder: '0', ...props })(attrs)}</span>
  )

  return (
    <form ref={form} onSubmit={submit} noValidate aria-labelledby={title}>
      <div className="gc-form-top">
        <Block look={look} size={104} sway press={false} coinRef={block} />
        <div>
          <p className="kk-label">{initial ? 'Edit' : TITLE[f.k]}</p>
          <h2 id={title} className="gc-form-title">{heading}</h2>
          <p className="gc-quiet">{m && !f.r ? `${yearName(Math.floor(m.k / 12))}, ${(m.k % 12) + 1} of 12. ` : ''}{under}</p>
        </div>
        <button type="button" className="kk-icon-btn" onClick={onCancel} aria-label="Close"><CloseIcon /></button>
      </div>

      <Seg className="bp-kinds" label="What to log" value={f.k} onChange={set('k')} options={['buy', 'sell', 'res', 'out', 'in'].filter((id) => KINDS.includes(id)).map((id) => ({ id, label: KIND[id] }))} />

      <div className="gc-form-grid">
        {money && (
          <div className="gc-field">
            <div className="bp-field-top">
              <label htmlFor={amountId}>{AMOUNT[f.k]}</label>
              <Seg className="bp-cur" label="Currency" value={f.c} onChange={set('c')} options={[{ id: 'local', label: cur.local.sym, aria: cur.local.code }, { id: 'base', label: cur.base.sym, aria: cur.base.code }]} />
            </div>
            {priced('a', { 'data-first': '', placeholder: undefined })({ id: amountId, 'aria-describedby': `${amountId}-hint` })}
            <p id={`${amountId}-hint`} className={warn('a') ? 'gc-hint is-warn' : 'gc-hint'}>{warn('a') || amountHint}</p>
          </div>
        )}
        {units && (
          <Field label={UNITS[f.k]} warn={warn('u') || unitsWarn} hint={unitsHint}>
            {input('u', { inputMode: 'decimal', placeholder: '0.00000000', ...(move ? { 'data-first': '' } : {}) })}
          </Field>
        )}
        {move && <Field label="Network fee" warn={warn('nf')} hint="In Bitcoin, out of what moved.">{input('nf', { inputMode: 'decimal', placeholder: '0' })}</Field>}
        <Field label="Date" warn={warn('d')}>{input('d', { type: 'date', max: localIso() })}</Field>
        {money && (
          <Field label={`Rate, ${cur.local.sym} for ${cur.base.sym}1`} warn={warn('x')} hint={f.x === null ? (f.d === today ? "Today's rate." : "Today's. Change it for an older one.") : ''}>
            {(attrs) => <input {...attrs} data-f="x" className="kk-field" inputMode="decimal" autoComplete="off" value={f.x === null ? text(x) : f.x} onChange={set('x')} aria-invalid={!!warn('x')} />}
          </Field>
        )}
        {f.k === 'sell' && (
          <div className="is-row">
            <Field label="Tax deducted" warn={warn('t')} hint={usd > 0 ? `Usually ${pct(num(data.plan.tax?.tds))} of the sale: ${L(usd * x * num(data.plan.tax?.tds))}.` : ''}>{priced('t')}</Field>
          </div>
        )}
        {move && <Field label="Place">{input('v', { maxLength: 80, placeholder: 'Exchange or wallet' })}</Field>}
        {move && <div className="is-row"><Field label="Note">{input('n', { maxLength: 300, placeholder: 'Transaction ID' })}</Field></div>}
      </div>

      {money && (
        <details className="bp-more" open={more} onToggle={(e) => setMore(e.currentTarget.open)}>
          <summary><span className="kk-link">{{ buy: 'Fee, place, note, reserve', sell: 'Fee, place, note', res: 'Place, note' }[f.k]}</span></summary>
          <div className="gc-form-grid">
            {f.k !== 'res' && <Field label="Fee" warn={warn('f')}>{priced('f')}</Field>}
            <Field label="Place">{input('v', { maxLength: 80, placeholder: 'Exchange or wallet' })}</Field>
            <div className={f.k === 'res' ? undefined : 'is-row'}><Field label="Note">{input('n', { maxLength: 300, placeholder: 'Transaction ID, order number' })}</Field></div>
            {f.k === 'buy' && <div className="is-row"><Check on={f.r} onChange={set('r')}>Paid from the reserve</Check></div>}
          </div>
        </details>
      )}

      <div className="gc-form-end">
        <button type="submit" className="btn-primary">{initial ? 'Save' : 'Log it'}</button>
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
