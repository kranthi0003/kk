import React, { useEffect, useRef } from 'react'
import { prefersStill } from '../../lib/useOnScreen'
import { rupees } from './kit'

// Rupees that count up to a new total instead of jumping.
export default function Money({ value, className }) {
  const el = useRef(null)
  const shown = useRef(value)
  useEffect(() => {
    const from = shown.current
    const show = (n) => { shown.current = n; el.current.textContent = rupees(n) }
    if (from === value || prefersStill()) { show(value); return undefined }
    let raf = 0
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 520)
      show(t === 1 ? value : from + (value - from) * (1 - (1 - t) ** 3))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <span ref={el} className={className}>{rupees(shown.current)}</span>
}
