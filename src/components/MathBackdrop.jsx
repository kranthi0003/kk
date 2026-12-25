import { useEffect, useRef } from 'react'

// Famous equations & identities — written with real Unicode math glyphs so they
// read like a mathematician's margin notes. They run up the left margin and
// down the right one, joined by dotted lines, and never cross the text.
const EQUATIONS = [
  'e^(iπ) + 1 = 0',
  'a² + b² = c²',
  'E = mc²',
  '∇·E = ρ/ε₀',
  '∇×B = μ₀J + μ₀ε₀ ∂E/∂t',
  'i ℏ ∂ψ/∂t = Ĥψ',
  'Δx · Δp ≥ ℏ/2',
  'ζ(s) = Σ 1/nˢ',
  'Σ 1/n² = π²/6',
  'φ = (1 + √5) / 2',
  'σ² = Σ(xᵢ − μ)² / N',
  'P(A|B) = P(B|A)·P(A) / P(B)',
  'H = −Σ pᵢ log pᵢ',
  'x = (−b ± √(b² − 4ac)) / 2a',
  'lim (1 + 1/n)ⁿ = e',
  '∫ eˣ dx = eˣ + C',
  '∂u/∂t + (u·∇)u = ν∇²u − ∇p/ρ',
  'dS ≥ 0',
  'f(x) = Σ aₙ xⁿ',
  '∮ B·dl = μ₀ I',
  'π ≈ 3.14159…',
  'cos²θ + sin²θ = 1',
]

const SPEED = 7 // pixels a second
const DOT = 9 // spacing of the dotted lines
const DOTS = 15 // dots between two equations, with a digit in the middle
const GAP = 14

export default function MathBackdrop() {
  const ref = useRef(null)

  useEffect(() => {
    const box = ref.current
    const canvases = box ? [...box.children] : []
    if (!canvases.length) return undefined
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const half = EQUATIONS.length / 2
    const sides = canvases.map((canvas, n) => ({
      ctx: canvas.getContext('2d'),
      notes: EQUATIONS.slice(n * half, (n + 1) * half).map((text) => ({ text, digit: (Math.random() * 10) | 0, w: 0 })),
      length: 0,
      turn: n ? 1 : -1,
    }))
    let height = 0
    let shown = false
    let at = 0
    let last = 0
    let raf = 0
    let font = ''

    function fit() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const css = getComputedStyle(box)
      font = `${css.fontSize} ${css.fontFamily}`
      shown = css.display !== 'none'
      height = window.innerHeight
      if (!shown) return
      sides.forEach((s, n) => {
        const w = canvases[n].clientWidth
        canvases[n].width = Math.round(w * dpr)
        canvases[n].height = Math.round(height * dpr)
        s.dpr = dpr
        s.mid = w / 2
        s.ctx.font = font
        s.length = 0
        for (const e of s.notes) {
          e.w = s.ctx.measureText(e.text).width
          s.length += e.w + GAP * 2 + DOT * (DOTS - 1)
        }
      })
    }

    function draw() {
      const color = getComputedStyle(box).color
      for (const { ctx, notes, length, turn, dpr, mid } of sides) {
        // Lay the notes out along one line, then stand that line on end.
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, mid * 2, height)
        ctx.translate(mid, turn < 0 ? height : 0)
        ctx.rotate((turn * Math.PI) / 2)
        ctx.font = font
        ctx.fillStyle = color
        ctx.textBaseline = 'middle'
        ctx.beginPath()
        for (let x = -(at % length); x < height; x += length) {
          let p = x
          for (const e of notes) {
            if (p + e.w > 0 && p < height) ctx.fillText(e.text, p, 0)
            p += e.w + GAP
            for (let i = 0; i < DOTS; i++, p += DOT) {
              if (p < -DOT || p > height) continue
              if (i === (DOTS - 1) / 2) ctx.fillText(String(e.digit), p - 3.6, 0)
              else {
                ctx.moveTo(p + 1.1, 0)
                ctx.arc(p, 0, 1.1, 0, 7)
              }
            }
            p += GAP - DOT
          }
        }
        ctx.fill()
      }
    }

    // The first and last screens have their own dots; the notes stop at them,
    // and above the visitor count and chat button in the bottom corners.
    const CORNERS = ['.kk-viewers', '.kk-chat-btn']
    function trim() {
      const top = Math.max(0, document.getElementById('home')?.getBoundingClientRect().bottom ?? 0)
      const end = document.getElementById('connect')?.getBoundingClientRect().top ?? height
      canvases.forEach((canvas, n) => {
        const corner = document.querySelector(CORNERS[n])?.getBoundingClientRect()
        const floor = Math.min(end, corner?.height ? corner.top - 22 : height)
        canvas.style.clipPath = `inset(${Math.round(top)}px 0 ${Math.max(0, Math.round(height - floor))}px)`
      })
      return shown && top < height && end > 0
    }

    function frame(now) {
      raf = 0
      const dt = last ? Math.min(now - last, 60) : 16
      last = now
      at += (dt / 1000) * SPEED
      if (Math.random() < 0.02) {
        const { notes } = sides[(Math.random() * 2) | 0]
        notes[(Math.random() * notes.length) | 0].digit = (Math.random() * 10) | 0
      }
      draw()
      run()
    }
    function run() {
      const visible = trim()
      if (!visible || still.matches || document.hidden) { last = 0; return }
      if (!raf) raf = requestAnimationFrame(frame)
    }
    function settle() {
      cancelAnimationFrame(raf)
      raf = 0
      fit()
      if (shown) draw()
      run()
    }

    settle()
    document.fonts?.ready.then(settle).catch(() => {})
    const themed = new MutationObserver(() => { if (shown && !raf) draw() })
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
    const onVisible = () => { if (!document.hidden) run() }
    window.addEventListener('resize', settle)
    window.addEventListener('scroll', run, { passive: true })
    document.addEventListener('visibilitychange', onVisible)
    still.addEventListener('change', settle)
    return () => {
      cancelAnimationFrame(raf)
      themed.disconnect()
      window.removeEventListener('resize', settle)
      window.removeEventListener('scroll', run)
      document.removeEventListener('visibilitychange', onVisible)
      still.removeEventListener('change', settle)
    }
  }, [])

  return (
    <div ref={ref} aria-hidden="true" className="math-backdrop">
      <canvas />
      <canvas />
    </div>
  )
}
