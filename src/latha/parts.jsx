import React, { useEffect, useMemo, useRef, useState } from 'react'
import { shade } from './leaf'
import { HOME } from './name'

// Small shared pieces for the LATHA Trust page.

export const to = (part) => (part ? `${HOME}/${part}` : HOME)

// Text from the payload: [words](address) is a link, and (draft) a small label that
// stays with the word before it, after any full stop.
export function Rich({ children }) {
  return children.split(/(\[[^\]]+\]\([^)]+\)|[^ ]+ \(draft\)[.,]?)/).map((bit, i) => {
    const link = bit.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link) {
      const [, label, at] = link
      if (at.startsWith('#')) return <a key={i} className="lt-a" href={to(at.slice(1))}>{label}</a>
      return at.startsWith('tel:')
        ? <a key={i} className="lt-a lt-kept" href={at}>{label}</a>
        : <a key={i} className="lt-a" href={at} target="_blank" rel="noopener noreferrer">{label}</a>
    }
    const draft = bit.match(/^([^ ]+) \(draft\)([.,]?)$/)
    if (!draft) return bit
    const [, word, stop] = draft
    return <span key={i} className="lt-kept">{word}{stop}<span className="lt-draft">draft</span></span>
  })
}

export function Head({ part, label, title, text }) {
  return (
    <div className="kk-head" data-calm="">
      <p className="kk-label">{label}</p>
      <h2 id={`lt-${part}-title`} className="kk-h2" tabIndex={-1}>{title}</h2>
      {text && <p><Rich>{text}</Rich></p>}
    </div>
  )
}

export function Section({ part, className = '', vine = [], phone = [], children }) {
  return (
    <section id={`lt-${part}`} className={`kk-section lt-section ${className}`} aria-labelledby={`lt-${part}-title`}>
      <Knots wide={vine} phone={phone} />
      {children}
    </section>
  )
}

// Points the vine passes through, inside whatever they're placed in. A number
// is a percentage of it. 'L' and 'R' are the page's side margins, L+10 a little
// to the right of the left one. Anything else is CSS.
const place = (v) => {
  if (typeof v === 'number') return `${v}%`
  const side = v.match(/^([LR])([+-]\d+)?$/)
  return side ? `calc(var(--lt-${side[1] === 'L' ? 'left' : 'right'}) + ${side[2] || 0}px)` : v
}
export function Knots({ wide = [], phone = [] }) {
  return [[wide, 'is-wide'], [phone, 'is-phone']].map(([list, name]) => list.map(([x, y], i) => (
    <i key={`${name}${i}`} data-vine="" className={`lt-knot ${name}`} style={{ left: place(x), top: place(y) }} aria-hidden="true" />
  )))
}

// Whether the window is wide enough for two columns.
export function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 861px)').matches)
  useEffect(() => {
    const at = window.matchMedia('(min-width: 861px)')
    const change = () => setWide(at.matches)
    at.addEventListener('change', change)
    return () => at.removeEventListener('change', change)
  }, [])
  return wide
}

// True from the first time an element comes on screen.
export function useSeen() {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.35 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  return [ref, seen]
}

// One of the vine's hearts, as a picture, hanging from a stalk.
export function Heart({ size, turn, stalk, lit }) {
  const [ref, seen] = useSeen()
  const pitch = 5.5
  const { paths, w, h } = useMemo(() => {
    const by = {}
    const a = (turn * Math.PI) / 180
    const [cos, sin] = [Math.cos(a), Math.sin(a)]
    const mid = size * 0.92
    const top = Math.max(stalk, size * 0.3) // room for the two lobes, which rise above the notch
    for (let row = 0; row * pitch < size * 1.5 + top; row++) {
      for (let col = 0; col * pitch < mid * 2; col++) {
        const [x, y] = [col * pitch - mid, row * pitch - top]
        const level = shade((x * cos + y * sin) / size, (y * cos - x * sin) / size, size, pitch, lit, true)
        const step = Math.round(level * 8)
        if (step > 0) by[step] = `${by[step] || ''}M${(x + mid).toFixed(1)} ${(y + top).toFixed(1)}h0`
      }
    }
    return { paths: Object.entries(by), w: mid * 2, h: size * 1.24 + top }
  }, [size, turn, stalk, lit])
  const stem = []
  for (let y = 0; stalk && y < stalk + 4; y += pitch) stem.push(`M${(w / 2 + Math.sin((y / stalk) * 2.4) * 3).toFixed(1)} ${y}h0`)
  return (
    <span ref={ref} className={`lt-heart ${seen ? 'is-in' : ''}`} data-calm="" aria-hidden="true"><svg width={w} height={h} viewBox={`0 -3 ${w} ${h}`} fill="none" strokeLinecap="round">
      <path d={stem.join('')} className="lt-heart-stem" strokeWidth="4.4" />
      {paths.map(([step, d]) => <path key={step} d={d} strokeWidth={pitch * (0.2 + 0.08 * step)} opacity={0.3 + (0.7 * step) / 8} />)}
    </svg></span>
  )
}

// A number, as dots: `lit` of them out of `of`.
const LAYOUT = {
  field: { cols: 21, pitch: 10, r: 3.2 },
  group: { cols: 6, pitch: 35, r: 10.5 },
  stack: { cols: 10, pitch: 21, r: 6.4 },
}
const DICE = [[1, 1], [0, 0], [2, 0], [0, 2], [2, 2]]
export function Figure({ art, of, lit, leaf }) {
  const [ref, seen] = useSeen()
  const { r, w, h, rest, on } = useMemo(() => {
    const { cols, pitch, r } = LAYOUT[art] || { cols: 3, pitch: 70, r: 21 }
    const rows = art === 'dice' ? 3 : Math.ceil(of / cols)
    const at = Array.from({ length: of }, (_, i) => (art === 'dice' ? DICE[i] : [i % cols, rows - 1 - Math.floor(i / cols)]))
    // the one that's lit isn't the first in line
    if (art === 'group') [at[0], at[14]] = [at[14], at[0]]
    const path = (list) => list.map(([x, y]) => `M${x * pitch} ${y * pitch}h0`).join('')
    const parts = Math.min(lit, 14)
    return {
      r, w: (cols - 1) * pitch, h: (rows - 1) * pitch, rest: path(at.slice(lit)),
      on: Array.from({ length: parts }, (_, i) => path(at.slice(Math.floor((i * lit) / parts), Math.floor(((i + 1) * lit) / parts)))),
    }
  }, [art, of, lit])
  return (
    <svg ref={ref} className={`lt-figure-art ${leaf ? 'is-leaf' : ''} ${seen ? 'is-in' : ''}`} viewBox={`${-r - 1} ${-r - 1} ${w + 2 * r + 2} ${h + 2 * r + 2}`} fill="none" strokeLinecap="round" strokeWidth={r * 2} aria-hidden="true">
      {rest && <path d={rest} className="is-rest" strokeWidth={r * 1.5} />}
      {on.map((d, i) => <path key={i} d={d} className="is-on" style={{ '--i': i }} />)}
    </svg>
  )
}

const Icon = ({ children }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
export const PhoneIcon = () => <Icon><path d="M6.5 4h2.7l1.5 4-2 1.5a11 11 0 0 0 5.8 5.8l1.5-2 4 1.5v2.7A2.2 2.2 0 0 1 17.6 20 14 14 0 0 1 4 6.4 2.2 2.2 0 0 1 6.5 4z" /></Icon>
export const PlusIcon = () => <Icon><path d="M12 5v14M5 12h14" /></Icon>
