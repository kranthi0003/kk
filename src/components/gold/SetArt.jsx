import React, { useMemo } from 'react'

const PITCH = 4

// A set's engraving as a picture. It fills with gold from the bottom up, a
// tenth for every coin, so a diya lights its flame with the last one.
export default function SetArt({ rows, part = 1, className = '' }) {
  const { lit, rest, w, h } = useMemo(() => {
    const all = []
    const wide = Math.max(...rows.map((r) => r.length))
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === 'o') all.push([x, y]) })
    all.sort((a, b) => b[1] - a[1] || Math.abs(a[0] - (wide - 1) / 2) - Math.abs(b[0] - (wide - 1) / 2))
    const cut = part > 0 ? Math.max(1, Math.round(all.length * Math.min(1, part))) : 0
    const path = (list) => list.map(([x, y]) => `M${x * PITCH} ${y * PITCH}h0`).join('')
    return { lit: path(all.slice(0, cut)), rest: path(all.slice(cut)), w: wide, h: rows.length }
  }, [rows, part])
  return (
    <svg className={`gc-art ${className}`} viewBox={`-2 -2 ${(w - 1) * PITCH + 4} ${(h - 1) * PITCH + 4}`} fill="none" strokeLinecap="round" strokeWidth="2.9" aria-hidden="true">
      {rest && <path d={rest} className="gc-art-rest" />}
      {lit && <path d={lit} className="gc-art-lit" />}
    </svg>
  )
}
