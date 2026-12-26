import React, { useLayoutEffect, useRef } from 'react'
import { NAME } from './name'
import { useWords } from './words'

const HOLD = 1000

// The title. How it arrives is `opening` in the payload, explained in the notes
// there. With `play` off, or reduced motion, it's simply there.
export default function Wordmark({ wordRef, play, onDone }) {
  const { opening } = useWords()
  const box = useRef(null)
  useLayoutEffect(() => {
    if (!play) return undefined
    const el = box.current
    const moves = []
    const go = (node, frames, opts) => moves.push(node.animate(frames, { fill: 'both', ...opts }))
    el.dataset.wait = '' // nothing shows until the fonts are here
    const start = () => {
      delete el.dataset.wait
      const [parts, texts] = [el.querySelectorAll('.lt-part'), el.querySelectorAll('.lt-opening b')]
      opening.forEach(({ keep: [from, to] }, i) => {
        const letters = [...texts[i].children]
        const a = letters[from].getBoundingClientRect()
        const b = parts[i].getBoundingClientRect()
        const at = `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.height / b.height})`
        go(parts[i], [{ transform: at, opacity: 0 }, { transform: at, opacity: 1, offset: 0.12 }, { transform: at, offset: 0.52, easing: 'cubic-bezier(.62, 0, .16, 1)' }, { transform: 'none' }], { duration: HOLD + 1080 })
        // the others go one at a time, starting from the outer end
        letters.forEach((node, n) => {
          if (n >= from && n < to) return
          const [turn, side] = n < from ? [n, -1] : [letters.length - 1 - n, 1]
          go(node, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 })
          go(node, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate(${side * 40}%, 0) scale(.6)` }], { duration: 420, delay: HOLD - 60 + turn * 80, easing: 'ease-in', fill: 'forwards' })
        })
      })
      moves[0].finished.then(onDone, () => {})
    }
    let gone = false
    document.fonts.ready.then(() => { if (!gone) start() })
    const hurry = () => moves.forEach((m) => m.finish())
    const calls = ['wheel', 'touchmove', 'keydown', 'pointerdown']
    calls.forEach((c) => window.addEventListener(c, hurry, { passive: true }))
    return () => { gone = true; moves.forEach((m) => m.cancel()); calls.forEach((c) => window.removeEventListener(c, hurry)) }
  }, [play])

  return (
    <h1 className="font-heading lt-word" ref={(el) => { box.current = el; wordRef.current = el }}>
      <span className="sr-only">{NAME}</span>
      <span aria-hidden="true">
        <i className="lt-cap" />
        {opening.map(({ text, keep, kern }) => <span key={text} className="lt-part" style={{ marginLeft: kern }}>{text.slice(...keep)}</span>)}
        <i className="lt-cap" />
        {play && (
          <span className="lt-opening">
            {opening.map(({ text, keep: [from, to] }) => (
              <b key={text}>{[...text].map((c, i) => <span key={i} className={i >= from && i < to ? 'is-kept' : undefined}>{c}</span>)}</b>
            ))}
          </span>
        )}
      </span>
    </h1>
  )
}
