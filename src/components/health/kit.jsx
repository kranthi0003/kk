import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { SCALE, fromKey } from '../../lib/healthJournal.mjs'

// Building blocks for the skin & hair journal (#/health). Styles for the
// .hj-* classes live in HealthJournal.jsx.

export const ACCENT = '#14b8a6'
export const tint = (c, p = 55) => `color-mix(in oklab, ${c} ${p}%, var(--color-foreground))`
export const wash = (c, p = 14) => `color-mix(in oklab, ${c} ${p}%, transparent)`
export const CARD = { border: '1px solid var(--color-border)', background: 'color-mix(in oklab, var(--color-card) 55%, transparent)' }
export const RULE = '1px solid var(--hj-line)'
export const TONE = { good: '#22c55e', warn: '#f59e0b', bad: '#ef4444', info: '#3b82f6', muted: '#94a3b8' }
export const SEVERITY = ['#22c55e', '#84cc16', '#eab308', '#f59e0b', '#f97316', '#ef4444']
export const AREA_TONE = { hair: '#8b5cf6', skin: '#f59e0b' }

export function Chip({ tone = 'muted', children, title }) {
  const c = TONE[tone] || tone
  return (
    <span title={title} className="inline-flex items-center px-2 py-0.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap leading-[18px]"
      style={{ background: wash(c, 16), color: tint(c, 42) }}>
      {children}
    </span>
  )
}

export function Btn({ kind = 'secondary', small, className = '', type = 'button', ...props }) {
  return <button type={type} className={`hj-btn hj-btn-${kind} ${small ? 'hj-btn-sm' : ''} ${className}`} {...props} />
}

export function Card({ title, sub, action, children, className = '', id }) {
  const headingId = useId()
  return (
    <section id={id} className={`rounded-3xl p-4 sm:p-5 ${className}`} style={CARD} aria-labelledby={title ? headingId : undefined}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            {title && <h2 id={headingId} className="text-[17px] font-semibold leading-snug">{title}</h2>}
            {sub && <p className="text-[13px] text-muted-foreground mt-0.5">{sub}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Field({ label, hint, error, as = 'input', className = '', ...props }) {
  const id = useId()
  const Tag = as
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[13px] font-medium mb-1.5">{label}</label>
      <Tag id={id} className="hj-in" aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} {...props} />
      {hint && <p id={`${id}-hint`} className="mt-1 text-[12px] text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-err`} className="mt-1 text-[12.5px] font-medium" style={{ color: tint(TONE.bad, 70) }}>{error}</p>}
    </div>
  )
}

// A row of chips that work like radio buttons or checkboxes.
export function Choice({ legend, type = 'radio', options, value, onChange, className = '' }) {
  const name = useId()
  const on = (v) => (type === 'radio' ? value === v : value.includes(v))
  const pick = (v) => (type === 'radio' ? onChange(v) : onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]))
  return (
    <fieldset className={`min-w-0 ${className}`}>
      {legend && <legend className="text-[13px] font-medium mb-1.5">{legend}</legend>}
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, label]) => (
          <label key={v} className="hj-opt relative cursor-pointer">
            <input type={type} name={name} value={v} checked={on(v)} onChange={() => pick(v)} className="sr-only" />
            <span className="inline-flex items-center min-h-[38px] px-3.5 rounded-full text-[14px] font-medium transition-colors"
              style={on(v)
                ? { background: wash(ACCENT, 18), boxShadow: `inset 0 0 0 1.5px ${wash(ACCENT, 70)}`, color: tint(ACCENT, 40) }
                : { boxShadow: 'inset 0 0 0 1px var(--color-border)', color: 'var(--color-foreground)' }}>
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

// One 0–5 rating. Tapping the chosen number again clears it.
export function Rating({ label, value, onChange }) {
  const name = useId()
  return (
    <fieldset className="relative pt-3 pb-1">
      <legend className="sr-only">{label}</legend>
      <div className="flex items-baseline justify-between gap-3 mb-2" aria-hidden="true">
        <span className="text-[15px] font-medium">{label}</span>
        <span className="text-[12.5px] text-muted-foreground">{value == null ? 'Not rated' : SCALE[value]}</span>
      </div>
      <div className="flex gap-1.5">
        {SCALE.map((meaning, v) => {
          const on = value === v
          return (
            <label key={v} className="hj-opt flex-1 min-w-0 cursor-pointer">
              <input type="radio" name={name} value={v} checked={on} aria-label={`${v}, ${meaning}`} className="sr-only"
                onChange={() => onChange(v)} onClick={() => { if (on) onChange(undefined) }} />
              <span className="flex items-center justify-center h-10 rounded-xl text-[15px] font-semibold tabular-nums transition-colors"
                style={on
                  ? { background: wash(SEVERITY[v], 26), boxShadow: `inset 0 0 0 1.5px ${wash(SEVERITY[v], 80)}`, color: tint(SEVERITY[v], 35) }
                  : { boxShadow: 'inset 0 0 0 1px var(--color-border)', color: 'var(--hj-muted)' }}>
                {v}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

// A panel that slides up on phones and sits in the middle on bigger screens.
// `readLabel` makes a text-only body focusable, so it can be scrolled with keys.
export function Sheet({ title, onClose, children, footer, wide, className = '', panelClass = '', readLabel }) {
  const panel = useRef(null)
  const close = useRef(onClose)
  close.current = onClose
  const titleId = useId()
  useEffect(() => {
    const before = document.activeElement
    panel.current?.focus({ preventScroll: true })
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close.current() }
      if (e.key !== 'Tab' || !panel.current) return
      const items = [...panel.current.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')]
        .filter((el) => el.getClientRects().length > 0)
      if (!items.length) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      root.style.overflow = overflow
      if (before && document.contains(before)) before.focus({ preventScroll: true })
    }
  }, [])
  return (
    <div className={`hj-sheet fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-6 ${className}`} style={{ background: 'rgba(0,0,0,.55)' }}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className={`hj-sheet-panel w-full ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'} max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl overflow-hidden ${panelClass}`}
        style={{ background: 'var(--color-background)', boxShadow: '0 -10px 50px -10px rgba(0,0,0,.5), inset 0 0 0 1px var(--color-border)' }}>
        <div className="hj-noprint flex items-center justify-between gap-3 px-5 pt-4 pb-3" style={{ borderBottom: RULE }}>
          <h2 id={titleId} className="text-[17px] font-semibold leading-snug">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 -mr-2 rounded-full grid place-items-center text-muted-foreground hover:text-foreground hover:bg-muted/50">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="hj-sheet-body flex-1 overflow-y-auto overscroll-contain px-5 py-4" {...(readLabel ? { tabIndex: 0, role: 'region', 'aria-label': readLabel } : {})}>{children}</div>
        {footer && <div className="hj-noprint flex flex-wrap items-center justify-end gap-2 px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))]" style={{ borderTop: RULE }}>{footer}</div>}
      </div>
    </div>
  )
}

function useWidth(ref) {
  const [w, setW] = useState(320)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const measure = () => setW(Math.max(120, Math.round(el.getBoundingClientRect().width)))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return w
}

// A small line chart over real dates. `band` shades the lab's normal range;
// `markers` draw a dashed line on the dates a treatment changed.
export function Spark({ points, min, max, band, markers = [], from, to, height = 64, label, color = ACCENT }) {
  const ref = useRef(null)
  const W = useWidth(ref)
  if (!points.length) return <div ref={ref} className="w-full min-w-0" />
  const H = height, P = 7
  const tFrom = from || points[0].date
  const tTo = to || points[points.length - 1].date
  const t0 = fromKey(tFrom).getTime(), t1 = fromKey(tTo).getTime()
  const x = (k) => (t1 === t0 ? W / 2 : P + ((fromKey(k).getTime() - t0) / (t1 - t0)) * (W - 2 * P))
  const values = points.map((p) => p.value)
  const lowB = Number.isFinite(band?.low) ? band.low : null
  const highB = Number.isFinite(band?.high) ? band.high : null
  let lo = Math.min(...values)
  let hi = Math.max(...values)
  if (min != null || max != null) {
    lo = min ?? lo
    hi = max ?? hi
  } else {
    // Show the edge of the lab range that matters: always the lower one, and
    // the upper one only when readings come near it, so a wide range like
    // 30–400 doesn't flatten the line.
    if (lowB != null) { lo = Math.min(lo, lowB); hi = Math.max(hi, lowB) }
    if (highB != null && highB <= hi + (hi - lo || Math.abs(hi) || 1) * 0.5) { lo = Math.min(lo, highB); hi = Math.max(hi, highB) }
    const pad = (hi - lo) * 0.15 || Math.abs(hi) * 0.1 || 1
    lo -= pad
    hi += pad
  }
  const y = (v) => H - P - ((v - lo) / (hi - lo || 1)) * (H - 2 * P)
  const line = points.map((p) => `${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  const bandTop = y(Math.min(highB ?? hi, hi))
  const bandBottom = y(Math.max(lowB ?? lo, lo))
  return (
    <div ref={ref} className="w-full min-w-0 overflow-hidden">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block">
        {(lowB != null || highB != null) && bandBottom > bandTop && (
          <rect x="0" width={W} y={bandTop} height={bandBottom - bandTop} fill={wash(TONE.good, 12)} />
        )}
        <line x1="0" x2={W} y1={H - P + 0.5} y2={H - P + 0.5} stroke="var(--hj-line)" />
        {markers.filter((d) => d >= tFrom && d <= tTo).map((d) => (
          <line key={d} x1={x(d)} x2={x(d)} y1="2" y2={H - P} stroke="var(--hj-muted)" strokeOpacity=".55" strokeDasharray="3 3" />
        ))}
        {points.length > 1 && <polyline points={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
        {points.map((p, i) => <circle key={`${p.date}-${i}`} cx={x(p.date)} cy={y(p.value)} r={i === points.length - 1 ? 4 : 3} fill={color} />)}
      </svg>
    </div>
  )
}

export function Empty({ children, action }) {
  return (
    <div className="rounded-2xl px-4 py-5 text-center" style={{ background: 'color-mix(in oklab, var(--color-foreground) 4%, transparent)' }}>
      <p className="text-[14px] text-muted-foreground leading-relaxed">{children}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

export function AreaTag({ area, children }) {
  return <Chip tone={AREA_TONE[area] || TONE.muted}>{children}</Chip>
}

// Saves a file the browser has built, such as a backup or a calendar event.
export function download(name, content, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
