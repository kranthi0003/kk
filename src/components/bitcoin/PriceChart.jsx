import React, { useMemo, useRef, useState } from 'react'
import { clamp, fmtDate, inBase, localIso, money, num, pct, utc } from '../../lib/btcLedger.mjs'
import { useBook, useWidth } from './kit'

const ROWS = 22
const SHADES = [1, 0.72, 0.5, 0.34, 0.22] // from the top of a column down

// A year of prices as columns of dots, with the levels the buying rules change
// at drawn across it and a ring wherever something was bought. Point at it, or
// use the arrow keys, to read a day.
export default function PriceChart() {
  const { data, st, bk, qt, year, zone, base, B } = useBook()
  const box = useRef(null)
  const wide = useWidth(box, 560)
  const [at, setAt] = useState(null)
  const pitch = wide < 420 ? 6 : 7
  const right = 66 // the levels' names
  const cols = Math.max(12, Math.floor((wide - right) / pitch))
  const W = cols * pitch
  const top = 20
  const H = top + ROWS * pitch

  const { heights, t0, t1, y, levels } = useMemo(() => {
    const now = Math.max(Date.now(), num(year[year.length - 1]?.[0]) + 1)
    const from = year.length ? year[0][0] : now - 365 * 86400000
    const marks = data.plan.ladder.slice(1).map((r, i) => ({ zone: i + 1, name: `\u2212${pct(num(r.from), 0)}`, v: qt.high * (1 - num(r.from)) }))
    const vals = [...year.map((q) => q[1]), qt.price]
    const lo = Math.min(...vals, ...marks.map((l) => l.v)) * 0.95
    const hi = Math.max(...vals, qt.high) * 1.04
    const up = (v) => top + (1 - (v - lo) / (hi - lo || 1)) * ROWS * pitch
    // what each column stands for: the average of its few days, and the last one is now
    const sums = Array.from({ length: cols }, () => [0, 0])
    for (const [t, v] of year) { const c = sums[clamp(Math.floor(((t - from) / (now - from)) * cols), 0, cols - 1)]; c[0] += v; c[1]++ }
    const tall = sums.map(([sum, n]) => (n ? sum / n : NaN))
    for (let i = 1; i < cols; i++) if (Number.isNaN(tall[i])) tall[i] = tall[i - 1]
    tall[cols - 1] = qt.price
    return { heights: tall, t0: from, t1: now, y: up, levels: marks }
  }, [year, qt.price, qt.high, cols, pitch, data])

  const { rest, lit } = useMemo(() => {
    const off = []
    const on = SHADES.map(() => [])
    heights.forEach((v, i) => {
      const x = (i + 0.5) * pitch
      const tip = Number.isNaN(v) ? ROWS : clamp(Math.round((y(v) - top) / pitch - 0.5), 0, ROWS - 1)
      for (let r = 0; r < ROWS; r++) {
        const d = `M${x} ${top + (r + 0.5) * pitch}h0`
        if (r < tip) off.push(d)
        else on[Math.min(SHADES.length - 1, r === tip ? 0 : 1 + Math.floor((r - tip - 1) / 3))].push(d)
      }
    })
    return { rest: off.join(''), lit: on.map((d) => d.join('')) }
  }, [heights, y, pitch])

  // Everything bought in the past year, at the price it was bought at.
  const buys = useMemo(() => [
    ...(bk.open?.lots || []).filter((l) => l.p > 0).map((l) => ({ d: l.d, v: l.p })),
    ...st.entries.filter((e) => e.k === 'buy' && e.u > 0).map((e) => ({ d: e.d, v: inBase(e, e.a) / e.u })),
  ].filter((b) => b.v > 0 && utc(b.d) + 43200000 > t0).map((b) => ({ x: ((Math.min(utc(b.d) + 43200000, t1) - t0) / (t1 - t0)) * W, y: y(b.v) })), [bk.open, st.entries, t0, t1, y, W])

  const short = (v) => money(v, base, { compact: true, always: true })
  const day = (i) => new Date(t0 + ((i + 0.5) / cols) * (t1 - t0))
  const said = at === null ? '' : `${at === cols - 1 ? 'Now' : fmtDate(localIso(day(at)))}: ${B(heights[at])}`
  const move = (e) => {
    const r = box.current.getBoundingClientRect()
    const i = Math.floor((e.clientX - r.left) / pitch)
    setAt(year.length && i >= 0 && i < cols ? i : null)
  }
  const onKey = (e) => {
    const to = { ArrowLeft: at === null ? cols - 1 : at - 1, ArrowRight: at === null ? 0 : at + 1, Home: 0, End: cols - 1 }[e.key]
    if (e.key === 'Escape') setAt(null)
    if (to === undefined || !year.length) return
    e.preventDefault()
    setAt(clamp(to, 0, cols - 1))
  }
  // the start of every third month along the bottom
  const months = useMemo(() => {
    const out = []
    const d = new Date(t0)
    for (let m = d.getMonth() + 1; ; m++) {
      const on = new Date(d.getFullYear(), m, 1).getTime()
      if (on > t1) break
      const x = ((on - t0) / (t1 - t0)) * W
      if (new Date(on).getMonth() % 3 === 0 && x > 8 && x < W - 40 && !(x - out[out.length - 1]?.x < 34)) out.push({ x, name: new Date(on).toLocaleDateString('en-GB', { month: 'short' }) })
    }
    return out
  }, [t0, t1, W])

  return (
    <div ref={box} className="bp-year" role="group" tabIndex={0} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={onKey}
      aria-label={`The past year of prices${year.length ? `, from ${B(year[0][1])} to ${B(qt.price)} now` : ''}. The high was ${B(qt.high)}. Use the arrow keys to read it.`}>
      <svg width={W + right} height={H + 24} aria-hidden="true">
        <path d={rest} className="bp-dots" />
        {lit.map((d, i) => <path key={i} d={d} className="bp-dots is-lit" opacity={SHADES[i]} />)}
        <line x1="0" x2={W} y1={y(qt.high)} y2={y(qt.high)} className="bp-level" />
        <text x="0" y={y(qt.high) - 7} className="bp-axis">High {short(qt.high)}</text>
        {levels.map((l) => (
          <g key={l.zone} className={l.zone === zone ? 'is-now' : undefined}>
            <line x1="0" x2={W + 4} y1={y(l.v)} y2={y(l.v)} className="bp-level" />
            <text x={W + 10} y={y(l.v) - 2} className="bp-axis">{l.name}<tspan x={W + 10} dy="13">{short(l.v)}</tspan></text>
          </g>
        ))}
        {buys.map((b, i) => <circle key={i} cx={b.x} cy={b.y} r="3.6" className="bp-bought" />)}
        {months.map((m) => <text key={m.name + m.x} x={m.x} y={H + 17} className="bp-axis">{m.name}</text>)}
        <text x={W} y={H + 17} textAnchor="end" className="bp-axis">Now</text>
        {at !== null && <line x1={(at + 0.5) * pitch} x2={(at + 0.5) * pitch} y1={top} y2={H} className="bp-rule" />}
      </svg>
      {at !== null && <p className="bp-tip" style={{ left: clamp((at + 0.5) * pitch, 76, W - 60) }} aria-hidden="true">{said}</p>}
      <p className="sr-only" aria-live="polite">{said}</p>
    </div>
  )
}
