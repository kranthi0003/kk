import React, { useMemo } from 'react'
import { toneOf } from './kit'

// A sunflower head of a hundred seeds, one for every percent of what's owned, each
// in the colour of its category. They sit the way a sunflower grows them, a golden
// angle apart. The emergency fund is the rings in the middle, the categories go
// round it clockwise, and the rim has a hundred beads, red for every percent that's
// owed.
const TURN = Math.PI * 2
const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const SEEDS = Array.from({ length: 100 }, (_, i) => {
  const out = Math.sqrt((i + 0.5) / 100)
  const r = 150 * out ** 1.12
  const a = (i * GOLDEN) % TURN
  return { i, a, x: r * Math.sin(a), y: -r * Math.cos(a), r: 7.6 + 6.4 * out }
})
const BEADS = Array.from({ length: 100 }, (_, i) => { const a = ((i + 0.5) / 100) * TURN; return [176 * Math.sin(a), -176 * Math.cos(a)] })

// Which category each seed belongs to, by its number. '' for one that's nobody's.
function sown(split) {
  const out = Array(100).fill('')
  const safe = split.find((s) => s.id === 'safe')?.seeds || 0
  for (let i = 0; i < safe; i++) out[i] = 'safe'
  const round = SEEDS.slice(safe).sort((a, b) => a.a - b.a)
  let at = 0
  for (const s of split) if (s.id !== 'safe') for (let k = 0; k < s.seeds; k++) out[round[at++].i] = s.id
  return out
}

// `lit` is the category that stands out while the others step back. `small` is the
// one in the form, without its rim.
export default function Flower({ split, beads = 0, lit, onLit, onOpen, small = false, label }) {
  const kinds = useMemo(() => sown(split), [split])
  const at = (e) => e.target.closest('[data-k]')?.dataset.k || null
  const edge = small ? 166 : 184
  return (
    <svg className={`wl-flower ${small ? 'is-small' : ''}`} viewBox={`${-edge} ${-edge} ${edge * 2} ${edge * 2}`} role="img" aria-label={label} aria-hidden={label ? undefined : true} data-lit={lit || undefined}
      onPointerMove={onLit && ((e) => { if (e.pointerType === 'mouse') onLit(at(e)) })}
      onPointerLeave={onLit && ((e) => { if (e.pointerType === 'mouse') onLit(null) })}
      onClick={onLit && ((e) => { const k = at(e); if (k && (lit === k || window.matchMedia('(hover: hover)').matches)) onOpen(k); else onLit(k) })}>
      {!small && BEADS.map(([x, y], i) => <circle key={i} className={`wl-bead ${i < beads ? 'is-on' : ''}`} style={{ '--i': i }} cx={x.toFixed(1)} cy={y.toFixed(1)} r={i < beads ? 3.5 : 1.9} />)}
      {SEEDS.map((s) => {
        const k = kinds[s.i]
        const look = !k ? 'is-empty' : k === 'safe' ? 'is-safe' : ''
        return <circle key={s.i} data-k={k || undefined} className={`wl-seed ${look} ${lit && k === lit ? 'is-lit' : ''}`} style={{ '--i': s.i, '--tone': k ? toneOf(k) : undefined }} cx={s.x.toFixed(1)} cy={s.y.toFixed(1)} r={(s.r - (k === 'safe' ? 1.4 : k ? 0 : 1)).toFixed(1)} />
      })}
    </svg>
  )
}
