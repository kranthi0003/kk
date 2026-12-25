import React, { useMemo } from 'react'

// Pictures made of dots. A drawing is rows of characters, one per dot:
//   .  nothing
//   o  a dot in the text colour
//   #  a dot under the pen: a coloured stroke runs through its neighbours
//   -  the pen's stroke on its own, between two such dots
const PITCH = 4
const penned = (c) => c === '#' || c === '-'

function parse(rows) {
  const at = (x, y) => rows[y]?.[x] || '.'
  let ink = ''
  let on = ''
  let stroke = ''
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const c = row[x]
      const px = x * PITCH
      const py = y * PITCH
      if (c === 'o') ink += `M${px} ${py}h0`
      if (!penned(c)) continue
      if (c === '#') on += `M${px} ${py}h0`
      stroke += `M${px} ${py}h0`
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
        if (penned(at(x + dx, y + dy))) stroke += `M${px} ${py}L${px + dx * PITCH} ${py + dy * PITCH}`
      }
    }
  })
  return { ink, on, stroke, w: Math.max(...rows.map((r) => r.length)), h: rows.length }
}

export function DotArt({ rows, className = '', style }) {
  const p = useMemo(() => parse(rows), [rows])
  return (
    <svg
      className={`kk-dotart ${className}`}
      style={style}
      viewBox={`-3.5 -3.5 ${(p.w - 1) * PITCH + 7} ${(p.h - 1) * PITCH + 7}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {p.stroke && <path d={p.stroke} className="kk-dotart-pen" strokeWidth="6.6" />}
      <path d={p.ink} stroke="currentColor" strokeWidth="2.9" />
      {p.on && <path d={p.on} className="kk-dotart-on" strokeWidth="2.9" />}
    </svg>
  )
}

// Columns of dots around a middle line, brightest in the middle, like a
// recording. `heights` is the reach of each column, in dots.
export function DotWave({ heights, className = '' }) {
  const tall = Math.max(...heights)
  const shades = useMemo(() => {
    const d = ['', '', '']
    heights.forEach((h, x) => {
      for (let y = 0; y <= h; y++) {
        const k = y / Math.max(h, 1)
        const n = k < 0.4 ? 0 : k < 0.75 ? 1 : 2
        d[n] += `M${x * 7} ${-y * 7}h0`
        if (y) d[n] += `M${x * 7} ${y * 7}h0`
      }
    })
    return d
  }, [heights])
  return (
    <svg className={`kk-dotwave ${className}`} viewBox={`-2 ${-tall * 7 - 2} ${(heights.length - 1) * 7 + 4} ${tall * 14 + 4}`} preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" aria-hidden="true">
      {shades.map((d, i) => <path key={i} d={d} opacity={[1, 0.55, 0.25][i]} />)}
    </svg>
  )
}

// The dotted line that joins one card to the next. It points right when the
// cards sit side by side and down when they stack.
export function DotLink({ className = '' }) {
  return (
    <span className={`kk-dotlink ${className}`} aria-hidden="true">
      <svg viewBox="0 0 56 20" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
        <path d="M6 10h0M14 10h0M22 10h0M30 10h0M38 10h0M46 10h0M38 2h0M42 6h0M42 14h0M38 18h0" />
      </svg>
    </span>
  )
}

export function RowArrow() {
  return <DotArt rows={['o..', '.o.', '..o', '.o.', 'o..']} className="kk-row-arrow" />
}
