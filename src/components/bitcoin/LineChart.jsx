import React, { useId, useRef, useState } from 'react'
import { EPS, clamp } from '../../lib/btcLedger.mjs'
import { useWidth } from './kit'

export function niceTicks(max, count = 5) {
  if (!(max > 0)) return [0, 1]
  const raw = max / count
  const mag = Math.pow(10, Math.floor(Math.log10(raw)))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw - EPS)
  const out = [0]
  while (out[out.length - 1] < max - EPS) out.push(Number((out[out.length - 1] + step).toPrecision(12)))
  return out
}
function logTicks(min, max) {
  const all = []
  for (let e = Math.floor(Math.log10(min)) - 1; e <= Math.ceil(Math.log10(max)) + 1; e++) for (const m of [1, 2, 5]) all.push(m * Math.pow(10, e))
  const lo = [...all].reverse().find((t) => t <= min * (1 + EPS)) || all[0]
  const hi = all.find((t) => t >= max * (1 - EPS)) || all[all.length - 1]
  return all.filter((t) => t >= lo && t <= hi)
}

// Lines by year, each named at its end. Point at it, or use the arrow keys, to
// read a year. `series` is [{ id, label, dash, fill, values }].
export default function LineChart({ series, labels, target, targetLabel, fmt, title, log }) {
  const box = useRef(null)
  const W = useWidth(box, 900)
  const [at, setAt] = useState(null)
  const descId = useId()
  const n = labels.length
  const narrow = W < 560
  const H = narrow ? 260 : 340
  const padL = narrow ? 46 : 60
  const padR = narrow ? 62 : 128
  const padT = 14
  const padB = 30
  const iw = Math.max(20, W - padL - padR)
  const ih = H - padT - padB
  const vals = series.flatMap((s) => s.values).filter((v) => Number.isFinite(v) && v > 0)
  const top = Math.max(1, target || 0, ...vals)
  let ticks
  let y
  if (log) {
    ticks = logTicks(Math.max(1, Math.min(...vals, target || Infinity)), top * 1.02)
    const lo = ticks[0]
    const a = Math.log10(lo)
    const b = Math.log10(ticks[ticks.length - 1])
    y = (v) => padT + (1 - (Math.log10(Math.max(v, lo)) - a) / (b - a || 1)) * ih
  } else {
    ticks = niceTicks(top * 1.04)
    const hi = ticks[ticks.length - 1]
    y = (v) => padT + (1 - Math.max(0, v) / hi) * ih
  }
  const x = (i) => padL + (n > 1 ? (i / (n - 1)) * iw : iw / 2)
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 46))))
  const path = (vs) => vs.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  // the names at the right, kept apart
  const names = series.map((s) => ({ ...s, end: s.values[n - 1], at: y(s.values[n - 1]) })).sort((a, b) => a.at - b.at)
  for (let i = 1; i < names.length; i++) names[i].at = Math.max(names[i].at, names[i - 1].at + 17)
  for (let i = names.length - 1, floor = H - padB; i >= 0; i--) { names[i].at = Math.min(names[i].at, floor); floor = names[i].at - 17 }

  const move = (e) => {
    const r = box.current.getBoundingClientRect()
    if (n > 1) setAt(clamp(Math.round(((e.clientX - r.left - padL) / iw) * (n - 1)), 0, n - 1))
  }
  const onKey = (e) => {
    const to = { ArrowLeft: at === null ? n - 1 : at - 1, ArrowRight: at === null ? 0 : at + 1, Home: 0, End: n - 1 }[e.key]
    if (e.key === 'Escape') setAt(null)
    if (to === undefined) return
    e.preventDefault()
    setAt(clamp(to, 0, n - 1))
  }
  return (
    <div ref={box} className="bp-lines" tabIndex={0} role="group" aria-label={title} aria-describedby={descId}
      onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={onKey}>
      <svg width={W} height={H} aria-hidden="true">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} className="bp-gridline" />
            <text x={padL - 10} y={y(t)} className="bp-axis" textAnchor="end" dominantBaseline="middle">{fmt(t, true)}</text>
          </g>
        ))}
        {labels.map((l, i) => (i % every === 0 || i === n - 1) && (i === n - 1 || n - 1 - i >= every / 2) && (
          <text key={i} x={x(i)} y={H - 8} className="bp-axis" textAnchor="middle">{l}</text>
        ))}
        {target > 0 && (
          <g>
            <line x1={padL} x2={W - padR} y1={y(target)} y2={y(target)} className="bp-target" />
            <text x={padL + 2} y={y(target) - 8} className="bp-axis is-strong">{targetLabel}</text>
          </g>
        )}
        {series.filter((s) => s.fill).map((s) => <path key={s.id} d={`${path(s.values)}L${x(n - 1).toFixed(1)},${H - padB}L${x(0).toFixed(1)},${H - padB}Z`} className="bp-area" />)}
        {series.map((s) => <path key={s.id} d={path(s.values)} className={`bp-line is-${s.id}`} />)}
        {names.map((s) => (
          <text key={s.id} x={W - padR + 10} y={s.at} className="bp-axis bp-line-name" dominantBaseline="middle"><tspan>{s.label}</tspan>{!narrow && <tspan dx="6" className="is-strong">{fmt(s.end, true)}</tspan>}</text>
        ))}
        {at !== null && (
          <g>
            <line x1={x(at)} x2={x(at)} y1={padT} y2={H - padB} className="bp-rule" />
            {series.map((s) => <circle key={s.id} cx={x(at)} cy={y(s.values[at])} r="4.5" className={`bp-point is-${s.id}`} />)}
          </g>
        )}
      </svg>
      {at !== null && (
        <div className="kk-sheet bp-readout" style={{ left: clamp(x(at), 108, W - 108) }} aria-hidden="true">
          <p>{labels[at]}</p>
          {series.map((s) => <p key={s.id} className="kk-leader"><span>{s.label}</span><b>{fmt(s.values[at])}</b></p>)}
        </div>
      )}
      <p id={descId} className="sr-only">Use the arrow keys to read it year by year.</p>
      <p className="sr-only" aria-live="polite">{at === null ? '' : `${labels[at]}: ${series.map((s) => `${s.label} ${fmt(s.values[at])}`).join(', ')}`}</p>
    </div>
  )
}
