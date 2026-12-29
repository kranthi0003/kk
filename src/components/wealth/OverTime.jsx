import React, { useId, useMemo, useRef, useState } from 'react'
import { clamp, fmtDate, utc } from '../../lib/btcLedger.mjs'
import { pointBefore } from '../../lib/wealth.mjs'
import { Head, Seg, useWidth } from '../bitcoin/kit'
import { shortDay, useWealth } from './kit'

// Round numbers for the side of the chart, from just under the lowest point to just
// over the highest. Zero is one of them when it's anywhere near.
function ticksFor(low, high, count) {
  const [lo, hi] = [low > 0 && low < high * 0.6 ? 0 : low, high < 0 ? 0 : high]
  const raw = Math.max(hi - lo, Math.abs(hi) * 0.02, 1) / count
  const size = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * size).find((s) => s >= raw)
  const out = []
  for (let t = Math.floor(lo / step) * step; t < hi + step; t += step) out.push(Number(t.toPrecision(12)))
  return out
}

// The dates under the chart: its two ends when it's short, or else the first of
// every month, or of every few.
function datesFor(t0, t1, room) {
  const [a, b] = [new Date(t0), new Date(t1)]
  const from = a.getUTCFullYear() * 12 + a.getUTCMonth()
  const months = b.getUTCFullYear() * 12 + b.getUTCMonth() - from
  const day = (t) => new Date(t).toISOString().slice(0, 10)
  if (months < 3) return [{ t: t0, name: fmtDate(day(t0), { year: undefined }), side: 'start' }, { t: t1, name: fmtDate(day(t1), { year: undefined }), side: 'end' }]
  const step = [1, 2, 3, 6, 12, 24, 60, 120].find((s) => months / s <= room) || 240
  const out = []
  for (let m = Math.ceil((from + 1) / step) * step; m <= from + months; m += step) {
    const t = Date.UTC(Math.floor(m / 12), m % 12, 1)
    if (t <= t1) out.push({ t, name: m % 12 && step < 12 ? new Date(t).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }) : String(Math.floor(m / 12)), side: 'middle' })
  }
  return out
}

function Chart({ points, fmt, hidden }) {
  const box = useRef(null)
  const W = useWidth(box, 900)
  const [at, setAt] = useState(null)
  const descId = useId()
  const n = points.length
  const narrow = W < 560
  const H = narrow ? 230 : 300
  const [left, right, top, bottom] = [hidden ? 12 : narrow ? 56 : 70, narrow ? 10 : 16, 14, 30]
  const { x, y, ticks, dates, line, area } = useMemo(() => {
    const [t0, t1] = [utc(points[0].d), utc(points[n - 1].d)]
    const all = points.map((p) => p.v)
    const steps = ticksFor(Math.min(...all), Math.max(...all), narrow ? 3 : 4)
    const [lo, hi] = [steps[0], steps.at(-1)]
    const across = (d) => left + ((utc(d) - t0) / (t1 - t0 || 1)) * (W - left - right)
    const up = (v) => top + (1 - (v - lo) / (hi - lo)) * (H - top - bottom)
    const path = points.map((p, i) => `${i ? 'L' : 'M'}${across(p.d).toFixed(1)},${up(p.v).toFixed(1)}`).join('')
    const floor = up(clamp(0, lo, hi)).toFixed(1)
    return {
      x: across, y: up, ticks: steps, line: path, area: lo <= 0 ? `${path}L${across(points[n - 1].d).toFixed(1)},${floor}L${left},${floor}Z` : '',
      dates: datesFor(t0, t1, Math.max(2, Math.floor((W - left - right) / 62))).map((m) => ({ ...m, x: left + ((m.t - t0) / (t1 - t0 || 1)) * (W - left - right) })),
    }
  }, [points, W, H, n, narrow, left, right])

  const move = (e) => {
    const px = e.clientX - box.current.getBoundingClientRect().left
    setAt(points.reduce((best, p, i) => (Math.abs(x(p.d) - px) <= Math.abs(x(points[best].d) - px) ? i : best), 0))
  }
  const onKey = (e) => {
    const to = { ArrowLeft: at === null ? n - 1 : at - 1, ArrowRight: at === null ? 0 : at + 1, Home: 0, End: n - 1 }[e.key]
    if (e.key === 'Escape') setAt(null)
    if (to === undefined) return
    e.preventDefault()
    setAt(clamp(to, 0, n - 1))
  }
  const p = at === null ? null : points[Math.min(at, n - 1)]
  return (
    <div ref={box} className="bp-lines wl-lines" tabIndex={0} role="group" aria-label={`The total from ${fmtDate(points[0].d)} to ${fmtDate(points[n - 1].d)}`} aria-describedby={descId}
      onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={onKey}>
      <svg width={W} height={H} aria-hidden="true">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} className={t === 0 && ticks[0] < 0 ? 'wl-zero' : 'bp-gridline'} />
            {!hidden && <text x={left - 10} y={y(t)} className="bp-axis" textAnchor="end" dominantBaseline="middle">{fmt(t, { compact: true })}</text>}
          </g>
        ))}
        {dates.map((m) => <text key={m.t} x={m.x} y={H - 8} className="bp-axis" textAnchor={m.side}>{m.name}</text>)}
        {area && <path d={area} className="bp-area" />}
        <path d={line} className="bp-line is-mid" />
        {n <= 40 && points.map((q) => <circle key={q.d} cx={x(q.d)} cy={y(q.v)} r="2.6" className="wl-day" />)}
        {p && (
          <g>
            <line x1={x(p.d)} x2={x(p.d)} y1={top} y2={H - bottom} className="bp-rule" />
            <circle cx={x(p.d)} cy={y(p.v)} r="4.5" className="bp-point is-mid" />
          </g>
        )}
      </svg>
      {p && (
        <div className="kk-sheet bp-readout" style={{ left: clamp(x(p.d), 108, W - 108) }} aria-hidden="true">
          <p>{fmtDate(p.d)}</p>
          <p className="kk-leader"><span>Total</span><b>{fmt(p.v)}</b></p>
          {p.owe > 0 && <><p className="kk-leader"><span>Owned</span><b>{fmt(p.own)}</b></p><p className="kk-leader"><span>Owed</span><b>{fmt(p.owe)}</b></p></>}
        </div>
      )}
      <p id={descId} className="sr-only">Use the arrow keys to read it day by day.</p>
      <p className="sr-only" aria-live="polite">{p ? `${fmtDate(p.d)}: ${fmt(p.v)}` : ''}</p>
    </div>
  )
}

// The total on every day the page was open, up to now. `points` come oldest first,
// and it takes two of them to draw a line.
export default function OverTime({ points }) {
  const { inr, usd, today, hidden } = useWealth()
  const [cur, setCur] = useState('inr')
  const dollars = cur === 'usd'
  const fmt = dollars ? usd : inr
  const line = useMemo(() => points.map((p) => { const by = (dollars && p.fx) || 1; return { d: p.d, v: p.total / by, own: p.own / by, owe: p.owe / by } }), [points, dollars])
  if (line.length < 2) {
    return (
      <section className="kk-section" id="wl-time" aria-labelledby="wl-time-h">
        <div className="kk-wrap">
          <Head id="wl-time-h" label="Over time" title="It starts here">
            {line.length ? `${fmt(line[0].v)} ${line[0].d === today ? 'today' : `on ${shortDay(line[0].d, today)}`} is the first figure. Open this page on another day, and a line starts to grow from it.` : 'The first figure is kept once the total is complete, and then one for each day you open this page.'}
          </Head>
        </div>
      </section>
    )
  }
  const last = line.at(-1)
  const since = pointBefore(line, today, 30)
  const change = last.v - since.v
  return (
    <section className="kk-section" id="wl-time" aria-labelledby="wl-time-h">
      <div className="kk-wrap">
        <Head id="wl-time-h" label="Over time" title={hidden || Math.abs(change) < 0.5 ? 'The total so far' : `${change > 0 ? 'Up' : 'Down'} ${fmt(Math.abs(change))} since ${shortDay(since.d, today)}`}>
          One figure for each day you opened this page{Math.abs(change) >= 0.5 && ', with everything you added or took out since'}.
        </Head>
        <Seg className="bp-small wl-cur" label="Currency" value={cur} onChange={setCur} options={[{ id: 'inr', label: 'Rupees' }, { id: 'usd', label: 'Dollars' }]} />
        <div className="kk-sheet bp-card"><Chart points={line} fmt={fmt} hidden={hidden} /></div>
      </div>
    </section>
  )
}
