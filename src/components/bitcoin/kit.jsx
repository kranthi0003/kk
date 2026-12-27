import React, { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import { SIGN, SPELL, YEARS, blockTone, drawBlock } from '../../lib/btcArt'
import { clamp, fmtDate, fmtYm, list, localIso, monthIndex, num } from '../../lib/btcLedger.mjs'
import { prefersStill } from '../../lib/useOnScreen'
import Coin from '../gold/Coin'

// Small shared pieces for the Bitcoin page (#/bitcoin). Panels, fields and
// icons it has in common with the gold album come from ../gold.

// Everything the sections need: the records, the book worked out from them, the
// price, and what they can do. Made once in BitcoinPlan.jsx.
export const Book = createContext(null)
export const useBook = () => useContext(Book)

// ── Blocks ─────────────────────────────────────────────────────────────────
// What the gold album's stage and Coin need to know to handle a block.
export const BLOCK = {
  tone: blockTone, draw: drawBlock, side: Math.PI / 2, label: 'Turn the block',
  look: ({ face, no, btc, cash, dep }) => ({ face, no, btc, cash, dep }),
  first: 0, row: 12, spell: SPELL, tall: 0.66,
}
export const Block = (props) => <Coin piece={BLOCK} {...props} />

export const isFull = ({ btc, cash, dep }) => btc + cash + dep > 0.985
// How a month's block looks. `halvings` is the months one is expected in.
export const monthLook = (m, halvings) => ({ face: halvings.has(m.ym) ? 'half' : Math.floor(m.k / 12), no: m.k + 1, ...m.fill })
// One from before the plan, by its place in that row and what it's made of.
export const startLook = (i, part = 'btc') => ({ face: 'sign', no: 1001 + i, btc: 0, cash: 0, dep: 0, [part]: 1 })
export const yearName = (i) => YEARS[i]?.name || `Year ${i + 1}`
export const yearArt = (i) => YEARS[i]?.rows || SIGN

// ── Words ──────────────────────────────────────────────────────────────────
export const KIND = { buy: 'Buy', sell: 'Sell', out: 'To my wallet', in: 'Back to exchange', res: 'Reserve cash' }
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
// Twelve months: the calendar year they make, or their first and last.
export const spanOf = (from, to) => (from.endsWith('-01') ? from.slice(0, 4) : `${fmtYm(from)} to ${fmtYm(to)}`)
// The month the plan starts in, with its year when that isn't obvious.
export const startMonth = (p, today) => { const ym = fmtYm(p.start, 'long'); return monthIndex(p, today) > -12 ? ym.split(' ')[0] : ym }
export const fmtTime = (at) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
export const fmtWhen = (at) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
// Where the price on the page came from.
export function sourceOf(qt, today) {
  const day = qt.at ? localIso(new Date(qt.at)) : ''
  return {
    live: `Live, ${fmtTime(qt.at)}.`,
    manual: 'Your own price.',
    cached: `Last price, ${day === today ? fmtTime(qt.at) : fmtWhen(qt.at)}.`,
    seed: `Price from ${fmtDate(day)}.`,
  }[qt.src]
}

// A number that counts up to a new value instead of jumping.
export function Count({ value, format, className }) {
  const el = useRef(null)
  const shown = useRef(value)
  const say = useRef(format)
  say.current = format
  useEffect(() => {
    const from = shown.current
    const box = el.current // a last frame can come once the page is closing
    const show = (n, moving) => { shown.current = n; box.textContent = say.current(n, moving) }
    if (from === value || !Number.isFinite(from) || !Number.isFinite(value) || prefersStill()) { show(value); return undefined }
    let raf = 0
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 620)
      show(t === 1 ? value : from + (value - from) * (1 - (1 - t) ** 3), t < 1)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); shown.current = value }
  }, [value])
  return <span ref={el} className={className}>{format(shown.current)}</span>
}

// ── Controls ───────────────────────────────────────────────────────────────
// One of a few, as radio buttons under the skin. `options` is [{ id, label }].
export function Seg({ value, options, onChange, label, className = '' }) {
  const name = useId()
  return (
    <div className={`gc-seg ${className}`} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <label key={o.id}>
          <input type="radio" name={name} checked={value === o.id} onChange={() => onChange(o.id)} aria-label={o.aria} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  )
}

export function Check({ on, onChange, children }) {
  return (
    <label className="bp-check">
      <input type="checkbox" checked={!!on} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  )
}

// A number that saves itself shortly after typing stops, on Enter and on blur.
// `scale` shows fractions as percentages (0.1 as 10). Blank commits null. Left
// alone, it always shows what was really saved.
export function NumField({ label, value, onCommit, prefix, suffix, min = -Infinity, max = Infinity, scale = 1, hint, placeholder }) {
  const id = useId()
  const shown = (v) => (v === undefined || v === null || v === '' ? '' : String(Math.round(Number(v) * scale * 1e8) / 1e8))
  const [text, setText] = useState(() => shown(value))
  const [focus, setFocus] = useState(false)
  const timer = useRef(null)
  const typed = useRef(text)
  const commitTo = useRef(onCommit)
  commitTo.current = onCommit
  useEffect(() => { if (!focus && timer.current === null) setText(shown(value)) }, [value, focus]) // eslint-disable-line react-hooks/exhaustive-deps
  const flush = () => {
    if (timer.current === null) return
    clearTimeout(timer.current)
    timer.current = null
    const n = num(typed.current.trim(), NaN)
    if (!typed.current.trim()) commitTo.current(null)
    else if (Number.isFinite(n)) commitTo.current(clamp(n, min, max) / scale)
  }
  useEffect(() => flush, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="gc-field">
      <label htmlFor={id}>{label}</label>
      <span className={`bp-num ${prefix ? 'has-prefix' : ''} ${suffix ? 'has-suffix' : ''}`}>
        {prefix && <span aria-hidden="true">{prefix}</span>}
        <input id={id} className="kk-field" type="text" inputMode="decimal" autoComplete="off" value={text} placeholder={placeholder} aria-describedby={hint ? `${id}-hint` : undefined}
          onFocus={() => setFocus(true)}
          onBlur={() => { flush(); setFocus(false) }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); flush() } }}
          onChange={(e) => {
            setText(e.target.value)
            typed.current = e.target.value
            clearTimeout(timer.current)
            timer.current = setTimeout(flush, 450)
          }} />
        {suffix && <span aria-hidden="true">{suffix}</span>}
      </span>
      {hint && <p id={`${id}-hint`} className="gc-hint">{hint}</p>}
    </div>
  )
}

// A section's heading.
export function Head({ id, label, title, children }) {
  return (
    <div className="kk-head">
      <p className="kk-label">{label}</p>
      <h2 id={id} className="kk-h2" tabIndex={-1}>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  )
}

// Four figures on one strip.
export const Four = ({ items }) => (
  <ul className="kk-sheet gc-steps bp-four">
    {items.map((it) => (
      <li key={it.label}>
        <div>
          <p className="kk-label">{it.label}</p>
          <p className="bp-four-value">{it.value}</p>
          <p className="gc-quiet">{it.note}</p>
        </div>
      </li>
    ))}
  </ul>
)

// Tabs over a pad, as on the home page. The arrow keys go between them.
export function Tabs({ id: at, label, tabs, tab, onTab, children }) {
  const id = useId()
  const onKeyDown = (e) => {
    const i = tabs.findIndex((t) => t.id === tab)
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const next = tabs[(to + tabs.length) % tabs.length].id
    onTab(next)
    document.getElementById(`${id}-${next}`).focus()
  }
  return (
    <div id={at} className="bp-tabs">
      <div role="tablist" aria-label={label} className="kk-tabs" onKeyDown={onKeyDown}>
        {tabs.map((t) => (
          <button key={t.id} id={`${id}-${t.id}`} type="button" role="tab" className="kk-tab" aria-selected={t.id === tab} aria-controls={`${id}-panel`} tabIndex={t.id === tab ? 0 : -1}
            onClick={(e) => { onTab(t.id); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: prefersStill() ? 'instant' : 'smooth' }) }}>
            <span>{t.label}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} className="kk-sheet kk-pad bp-pad">{children}</div>
    </div>
  )
}

// How full something is, in dots.
export function DotBar({ value, max, label, tone = '' }) {
  const share = max > 0 ? clamp(value / max, 0, 1) : 0
  return (
    <div className={`bp-dotbar ${tone ? `is-${tone}` : ''}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}>
      <span style={{ '--share': `${share * 100}%` }} />
    </div>
  )
}

// How wide an element is, as it changes.
export function useWidth(ref, first = 600) {
  const [w, setW] = useState(first)
  useEffect(() => {
    const el = ref.current
    const set = () => setW(Math.max(200, Math.round(el.clientWidth)))
    set()
    const seen = new ResizeObserver(set)
    seen.observe(el)
    return () => seen.disconnect()
  }, [ref])
  return w
}

export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

// A wide table that keyboard users can scroll too.
export function Table({ label, head, children, className = '' }) {
  return (
    <div className="bp-table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table className={`bp-table ${className}`}>
        <thead><tr>{list(head).map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

const Icon = ({ children }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
export const MenuIcon = () => <Icon><path d="M4 7h16M4 12h16M4 17h10" /></Icon>
