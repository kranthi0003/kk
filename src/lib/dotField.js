/* ------------------------------------------------------------------ *
 * The grid of dots behind the first and last screens. Dots swell and take
 * the site's colour where something passes through:
 *
 *   signal  the first screen. A voice runs along the bottom, and every
 *           pulse() sends a ripple out from a point (each new greeting).
 *   build   the last screen. Columns of dots stack up once, left to
 *           right, and stay.
 *   rest    the gold page. Still, until a pulse() sends a ripple through it
 *           (each coin that lands).
 *
 * Dots step aside for the elements in `calm`, so words are always easy to
 * read, and dots under `solid` are skipped: up to `margin` pixels outside its
 * edges, or, below 0, only that far inside them. Nothing runs while the canvas
 * is off screen, the tab is hidden, or motion is reduced; it then shows one
 * still frame.
 * ------------------------------------------------------------------ */

const PITCH = 22
const STEPS = 9 // brightness levels, so one frame is a handful of fills
const RIPPLE_MS = 2600

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const ease = (v) => v * v * (3 - 2 * v)

// How loud a voice is at a point in time, 0 to 1: words with short gaps.
const voice = (n) => {
  const burst = Math.max(0, 0.42 + Math.sin(n * 0.23) * 0.5 + Math.sin(n * 0.091 + 1.3) * 0.4)
  return Math.min(1, burst * (0.3 + 0.7 * Math.abs(Math.sin(n * 1.7) * Math.cos(n * 0.93 + 0.4))) * 1.25)
}

// Column heights for `build`: a skyline that is the same on every visit.
const tower = (i) => {
  const n = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1
  return 0.16 + 0.34 * (0.5 + 0.5 * Math.sin(i * 0.31 + 0.8)) + 0.5 * n * n
}

export function startDotField(canvas, { scene = 'signal', calm = () => [], solid = () => [], margin = -6 } = {}) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return { pulse() {}, stop() {} }
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const groups = Array.from({ length: STEPS + 1 }, () => [])
  let cells = []
  let grid = [] // the resting dots, as one path per opacity
  let width = 0
  let height = 0
  let ripples = []
  let t = 9000
  let built = 0
  let last = 0
  let raf = 0
  let onScreen = false

  function fit() {
    const box = canvas.getBoundingClientRect()
    const scale = Math.min(window.devicePixelRatio || 1, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    // The section may be mid-shrink from the scroll flow; undo its scale.
    const k = box.width ? width / box.width : 1
    const inside = (el) => {
      const r = el.getBoundingClientRect()
      return [(r.left - box.left) * k, (r.top - box.top) * k, (r.right - box.left) * k, (r.bottom - box.top) * k]
    }
    const words = calm().filter(Boolean).map(inside)
    const covered = solid().filter(Boolean).map(inside)
    const tall = Math.min(190, height * 0.2)
    cells = []
    grid = [0.25, 0.5, 0.75, 1].map((alpha) => ({ alpha, path: new Path2D() }))
    // `build` stands on the bottom edge, so its rows are counted up from there.
    const first = scene === 'build' ? (height - PITCH / 2) % PITCH : PITCH / 2
    for (let y = first; y < height; y += PITCH) {
      for (let x = PITCH / 2, i = 0; x < width; x += PITCH, i++) {
        if (covered.some(([l, a, r, b]) => x > l - margin && x < r + margin && y > a - margin && y < b + margin)) continue
        let away = Infinity
        for (const [l, a, r, b] of words) away = Math.min(away, Math.hypot(Math.max(l - x, 0, x - r), Math.max(a - y, 0, y - b)))
        const shade = Math.ceil(clamp01((away - 7) / 34) * 4)
        if (shade) {
          grid[shade - 1].path.moveTo(x + 1.2, y)
          grid[shade - 1].path.arc(x, y, 1.2, 0, 7)
        }
        cells.push({
          x, y, i,
          // distance from the line the voice runs along, in reaches
          off: Math.abs(y - (height - 88)) / tall,
          // rows up from the bottom edge
          row: Math.floor((height - y) / PITCH),
          soft: ease(clamp01((away - 5) / 60)),
        })
      }
    }
  }

  const ripple = (c, level = 0) => {
    for (const r of ripples) {
      const near = 1 - Math.abs(Math.hypot(c.x - r.x, c.y - r.y) - r.d) / 74
      if (near > 0) level = Math.max(level, near * r.power)
    }
    return level * c.soft
  }
  const signal = (c) => {
    const n = c.x / 118 - t / 1700
    const reach = (0.42 + 0.34 * Math.sin(n) + 0.2 * Math.sin(n * 2.3 + 1)) * (0.4 + 0.6 * voice(c.x / 34 - t / 460))
    return ripple(c, reach > c.off ? (1 - c.off / reach) ** 0.8 * (0.35 + 0.65 * reach) : 0)
  }

  const rows = () => Math.max(5, Math.min(9, Math.round(height / PITCH / 5)))
  const build = (c) => {
    const grow = ease(clamp01(built * 1.7 - (c.x / Math.max(1, width)) * 0.7))
    const top = tower(c.i) * rows() * grow
    if (c.row >= top) return 0
    return (1 - (c.row / rows()) * 0.85) * Math.min(1, top - c.row) * c.soft
  }

  function draw() {
    ctx.clearRect(0, 0, width, height)
    // Both colours come from the stylesheet, so they follow the theme.
    const css = getComputedStyle(canvas)
    ctx.fillStyle = css.caretColor
    for (const g of grid) {
      ctx.globalAlpha = g.alpha
      ctx.fill(g.path)
    }
    const level = { signal, build, rest: (c) => ripple(c) }[scene]
    for (const c of cells) {
      const step = Math.round(level(c) * STEPS)
      if (step > 0) groups[Math.min(step, STEPS)].push(c)
    }
    ctx.fillStyle = css.color
    groups.forEach((list, step) => {
      if (!list.length) return
      const size = 1.1 + (step / STEPS) * 3.1
      ctx.globalAlpha = 0.12 + (step / STEPS) * 0.8
      ctx.beginPath()
      for (const c of list) {
        ctx.moveTo(c.x + size, c.y)
        ctx.arc(c.x, c.y, size, 0, 7)
      }
      ctx.fill()
      list.length = 0
    })
    ctx.globalAlpha = 1
  }

  function frame(now) {
    raf = 0
    const dt = last ? Math.min(now - last, 60) : 16
    last = now
    t += dt
    built = Math.min(1, built + dt / 2400)
    ripples = ripples.filter((r) => t - r.at < RIPPLE_MS)
    for (const r of ripples) {
      const age = (t - r.at) / RIPPLE_MS
      r.d = r.from + age * RIPPLE_MS * 0.42
      r.power = r.full * (1 - age) ** 1.4
    }
    draw()
    if (scene === 'build' && built >= 1) return // finished: nothing left to move
    // disco keeps changing the colours, so there it never rests
    if (scene === 'rest' && !ripples.length && !document.documentElement.classList.contains('disco')) { last = 0; return }
    run()
  }

  function run() {
    if (!raf && onScreen && !still.matches && !document.hidden) raf = requestAnimationFrame(frame)
  }
  function pause() {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    last = 0
  }
  function rest() {
    pause()
    if (still.matches) {
      built = 1
      ripples = []
    }
    draw()
    run()
  }

  // No size means the page is hidden, or closing: while the next one loads,
  // React hides this one and clears the refs that `calm` and `solid` read.
  const refit = () => { if (canvas.clientWidth) { fit(); rest() } }
  const resized = new ResizeObserver(refit)
  resized.observe(canvas)
  const seen = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting
    if (onScreen) run()
    else pause()
  }, { threshold: scene === 'build' ? 0.25 : 0 })
  seen.observe(canvas)
  const onVisible = () => (document.hidden ? pause() : run())
  document.addEventListener('visibilitychange', onVisible)
  still.addEventListener('change', rest)
  // A finished or still picture has to be redrawn when the theme changes.
  const themed = new MutationObserver(() => { if (!raf) { draw(); run() } })
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  document.fonts?.ready.then(refit)

  return {
    // `from` is how far out the ripple starts, `full` how bright.
    pulse(el, { from = 30, full = 0.62 } = {}) {
      if (!el || !onScreen || still.matches || document.hidden) return
      const box = canvas.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      ripples.push({ x: (r.left + r.right) / 2 - box.left, y: (r.top + r.bottom) / 2 - box.top, at: t, from, full, d: 0, power: 0 })
      run()
    },
    stop() {
      pause()
      resized.disconnect()
      seen.disconnect()
      themed.disconnect()
      document.removeEventListener('visibilitychange', onVisible)
      still.removeEventListener('change', rest)
    },
  }
}
