import React, { useId, useMemo, useRef, useState } from 'react'
import { clamp, fmtDate, utc } from '../../lib/btcLedger.mjs'
import { niceTicks } from '../bitcoin/LineChart'
import { useWidth } from '../bitcoin/kit'
import { change, tone } from './kit'

// Where the dates under the chart go: every month, or every few, or every few years.
function marksOf(t0, t1, room) {
  const first = new Date(t0)
  const from = first.getUTCFullYear() * 12 + first.getUTCMonth()
  const last = new Date(t1)
  const months = last.getUTCFullYear() * 12 + last.getUTCMonth() - from
  if (months < 2) return [t0, t1].map((t, i) => ({ t, name: fmtDate(new Date(t).toISOString().slice(0, 10), { year: undefined }), end: !!i }))
  const step = [1, 2, 3, 6, 12, 24, 60, 120].find((s) => months / s <= room) || 240
  const out = []
  for (let m = Math.ceil((from + 1) / step) * step; m <= from + months; m += step) {
    const t = Date.UTC(Math.floor(m / 12), m % 12, 1)
    if (t <= t1) out.push({ t, name: m % 12 && step < 12 ? new Date(t).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }) : String(Math.floor(m / 12)) })
  }
  return out
}

// What went in against what it was worth, at every close. Point at it, or use
// the arrow keys, to read a day. `points` is [{ d, put, worth }], oldest first.
export default function TimeChart({ points, fmt }) {
  const box = useRef(null)
  const W = useWidth(box, 900)
  const [at, setAt] = useState(null)
  const descId = useId()
  const n = points.length
  const narrow = W < 560
  const H = narrow ? 240 : 300
  const padL = narrow ? 52 : 64
  const padR = narrow ? 58 : 128
  const padT = 14
  const padB = 30
  const { x, y, ticks, marks, lines } = useMemo(() => {
    const iw = Math.max(20, W - padL - padR)
    const ih = H - padT - padB
    const [t0, t1] = [utc(points[0].d), utc(points[n - 1].d)]
    const steps = niceTicks(Math.max(...points.map((p) => Math.max(p.put, p.worth))) * 1.04, narrow ? 4 : 5)
    const top = steps[steps.length - 1]
    const across = (t) => padL + ((t - t0) / (t1 - t0 || 1)) * iw
    const up = (v) => padT + (1 - v / top) * ih
    const line = (k) => points.map((p, i) => `${i ? 'L' : 'M'}${across(utc(p.d)).toFixed(1)},${up(p[k]).toFixed(1)}`).join('')
    return { x: across, y: up, ticks: steps, marks: marksOf(t0, t1, Math.max(2, Math.floor(iw / 62))), lines: { put: line('put'), worth: line('worth') } }
  }, [points, W, H, padL, padR, n, narrow])
  const end = points[n - 1]
  // the two names at the right, kept apart
  const names = [{ id: 'mid', name: 'Worth', v: end.worth }, { id: 'paid', name: 'Put in', v: end.put }].map((s) => ({ ...s, at: y(s.v) })).sort((a, b) => a.at - b.at)
  if (names[1].at - names[0].at < 17) { const mid = (names[0].at + names[1].at) / 2; names[0].at = mid - 8.5; names[1].at = mid + 8.5 }
  if (names[1].at > H - padB) { names[1].at = H - padB; names[0].at = Math.min(names[0].at, H - padB - 17) }

  const move = (e) => {
    const t = e.clientX - box.current.getBoundingClientRect().left
    let best = 0
    for (let i = 1; i < n; i++) if (Math.abs(x(utc(points[i].d)) - t) <= Math.abs(x(utc(points[best].d)) - t)) best = i
    setAt(best)
  }
  const onKey = (e) => {
    const jump = e.shiftKey ? 21 : 1 // with Shift, about a month
    const to = { ArrowLeft: at === null ? n - 1 : at - jump, ArrowRight: at === null ? 0 : at + jump, Home: 0, End: n - 1 }[e.key]
    if (e.key === 'Escape') setAt(null)
    if (to === undefined) return
    e.preventDefault()
    setAt(clamp(to, 0, n - 1))
  }
  const p = at === null ? null : points[Math.min(at, n - 1)]
  const gain = p ? p.worth - p.put : 0
  return (
    <div ref={box} className="bp-lines" tabIndex={0} role="group" aria-label={`What went in and what it was worth, from ${fmtDate(points[0].d)} to ${fmtDate(end.d)}`} aria-describedby={descId}
      onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={onKey}>
      <svg width={W} height={H} aria-hidden="true">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} className="bp-gridline" />
            <text x={padL - 10} y={y(t)} className="bp-axis" textAnchor="end" dominantBaseline="middle">{fmt(t, { compact: true })}</text>
          </g>
        ))}
        {marks.map((m) => <text key={m.t} x={x(m.t)} y={H - 8} className="bp-axis" textAnchor={m.end === undefined ? 'middle' : m.end ? 'end' : 'start'}>{m.name}</text>)}
        <path d={`${lines.worth}L${x(utc(end.d)).toFixed(1)},${H - padB}L${x(utc(points[0].d)).toFixed(1)},${H - padB}Z`} className="bp-area" />
        <path d={lines.put} className="bp-line is-paid" />
        <path d={lines.worth} className="bp-line is-mid" />
        {names.map((s) => (
          <text key={s.id} x={W - padR + 10} y={s.at} className="bp-axis bp-line-name" dominantBaseline="middle"><tspan>{s.name}</tspan>{!narrow && <tspan dx="6" className="is-strong">{fmt(s.v, { compact: true })}</tspan>}</text>
        ))}
        {p && (
          <g>
            <line x1={x(utc(p.d))} x2={x(utc(p.d))} y1={padT} y2={H - padB} className="bp-rule" />
            <circle cx={x(utc(p.d))} cy={y(p.put)} r="4.5" className="bp-point is-paid" />
            <circle cx={x(utc(p.d))} cy={y(p.worth)} r="4.5" className="bp-point is-mid" />
          </g>
        )}
      </svg>
      {p && (
        <div className="kk-sheet bp-readout" style={{ left: clamp(x(utc(p.d)), 108, W - 108) }} aria-hidden="true">
          <p>{fmtDate(p.d)}</p>
          <p className="kk-leader"><span>Put in</span><b>{fmt(p.put)}</b></p>
          <p className="kk-leader"><span>Worth</span><b>{fmt(p.worth)}</b></p>
          <p className="kk-leader"><span>{gain < 0 ? 'Loss' : 'Profit'}</span><b className={tone(gain, p.put)}>{change(gain, p.put)}</b></p>
        </div>
      )}
      <p id={descId} className="sr-only">Use the arrow keys to read it day by day, or with Shift about a month at a time.</p>
      <p className="sr-only" aria-live="polite">{p ? `${fmtDate(p.d)}: ${fmt(p.put)} put in, worth ${fmt(p.worth)}` : ''}</p>
    </div>
  )
}
