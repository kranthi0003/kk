import React, { useEffect, useRef } from 'react'
import { drawCoin, toneOf } from '../../lib/goldArt'
import { prefersStill } from '../../lib/useOnScreen'

const TURN = Math.PI * 2
const COIN = { tone: toneOf, draw: drawCoin, side: Math.PI, label: 'Turn the coin over' }

// One coin to look at. It spins in, then sways or lies still; press it to turn
// it over, or drag it round and let go. The Bitcoin page passes a block instead:
// `piece` paints it and says how far apart its sides are, `look` says which.
export default function Coin({ set, karat, look = { set, karat }, piece = COIN, size, sway = false, press = true, coinRef }) {
  const canvas = useRef(null)
  const face = useRef(look)
  const act = useRef(null)
  face.current = look

  useEffect(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    const still = prefersStill()
    const k = Math.min(window.devicePixelRatio || 1, 3)
    el.width = el.height = Math.round(size * k)
    let tone = piece.tone(el.parentElement)
    let raf = 0
    let last = 0
    let t = 0
    let turn = still ? 0 : -TURN * 1.25
    let goal = 0
    let speed = 0
    let hold = null

    const paint = (at) => {
      ctx.setTransform(k, 0, 0, k, 0, 0)
      ctx.clearRect(0, 0, size, size)
      piece.draw(ctx, tone, { x: size / 2, y: size / 2, r: size * 0.47, turn: at, scale: k, ...face.current })
    }
    const frame = (now) => {
      raf = 0
      const dt = last ? Math.min(now - last, 40) : 16
      last = now
      t += dt
      if (!hold) {
        // a spring towards the nearest face
        speed = (speed + (goal - turn) * 0.000055 * dt) * 0.93 ** (dt / 16)
        turn += speed * dt
      }
      const settled = !hold && Math.abs(goal - turn) < 0.002 && Math.abs(speed) < 0.00004
      if (settled) { turn = goal; speed = 0 }
      paint(sway ? turn + Math.sin(t / 900) * 0.42 : turn)
      if (!settled || sway || hold) run()
      else last = 0
    }
    const run = () => { if (!raf) raf = requestAnimationFrame(frame) }
    const redraw = () => { tone = piece.tone(el.parentElement); if (still) paint(goal); else run() }

    act.current = {
      redraw,
      flip() {
        goal += piece.side
        if (still) { turn = goal; paint(goal) } else run()
      },
      grab(x) { if (!still) { hold = { x, moved: 0 }; run() } },
      move(x) {
        if (!hold) return
        const d = x - hold.x
        hold.x = x
        hold.moved += Math.abs(d)
        speed = (d * 0.016) / 16
        turn += d * 0.016
      },
      drop() {
        const moved = hold ? hold.moved : 0
        hold = null
        if (moved < 6) return false
        goal = Math.round((turn + speed * 260) / piece.side) * piece.side
        return true
      },
    }
    if (still) paint(0)
    else run()
    const themed = new MutationObserver(redraw)
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
    return () => { cancelAnimationFrame(raf); themed.disconnect(); act.current = null }
  }, [size, sway, piece])

  // A different coin: a full turn, changing as it passes edge on.
  useEffect(() => { act.current?.redraw() }, [JSON.stringify(look)]) // eslint-disable-line react-hooks/exhaustive-deps

  const picture = <canvas ref={canvas} style={{ width: size, height: size }} aria-hidden="true" />
  if (!press) return <span ref={coinRef} className="gc-coin">{picture}</span>
  let dragged = false
  return (
    <button
      ref={coinRef}
      type="button"
      className="gc-coin is-press"
      aria-label={piece.label}
      onPointerDown={(e) => { dragged = false; e.currentTarget.setPointerCapture(e.pointerId); act.current?.grab(e.clientX) }}
      onPointerMove={(e) => act.current?.move(e.clientX)}
      onPointerUp={() => { dragged = !!act.current?.drop() }}
      onPointerCancel={() => act.current?.drop()}
      onClick={() => { if (!dragged) act.current?.flip(); dragged = false }}
    >
      {picture}
    </button>
  )
}
