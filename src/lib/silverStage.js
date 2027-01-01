/* ------------------------------------------------------------------ *
 * The picture of the silver on the Gold page (#/gold): one long anklet, laid
 * open. Strands hang from its band, a hundred grams each: ten beads on a chain,
 * and a bell at the end. So the weight can be counted off it, from a few grams
 * to many kilos. Past a kilo the strands move closer together, and then go on
 * in another row. Past twelve kilos, a bead stands for ten times as much.
 *
 * New beads slide down their chain and land on the ones below. The strands are
 * pendulums with a slack end: a bead that lands nudges its own, and a pointer
 * moving across takes them along. Nothing runs once they hang still, while the
 * tab is hidden, or while the picture is off screen. With reduced motion they
 * never move.
 * ------------------------------------------------------------------ */
import { BEAD, STRAND, unitFor } from './silver.mjs'

const TAU = Math.PI * 2
const PER = STRAND / BEAD // beads on a strand
const ROOM = 10 // strands there's always room for, so a little silver looks little
const BIG = 13 // a bead's radius, at most
const LINK = 0.45 // of a radius, between two beads
const SIDE = 18 // the canvas is this much wider at either side, for strands that swing
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const strandsIn = (grams) => Math.max(1, Math.ceil(grams / STRAND - 1e-9))

// How many rows there are, how many strands in each, and how big a bead can be.
function plan(strands, W, H) {
  let best = null
  for (let rows = 1; rows <= 8; rows++) {
    const across = Math.max(ROOM, Math.ceil(strands / rows))
    const gap = W / across
    const tall = H / rows
    const r = Math.min(BIG, gap * 0.4, (tall - 34) / (PER * (2 + LINK) + 4.6))
    if (r > 0 && (!best || r > best.r + 0.2)) best = { rows, across, gap, tall, r }
  }
  const { r, tall } = best
  // Small beads on a tall picture get more chain between them.
  const pitch = clamp((tall - 34 - r * 4.6) / PER, r * (2 + LINK), r * 3.4)
  return { ...best, pitch, slack: r * 1.5, long: r * 1.5 + PER * pitch }
}

export function startStage({ canvas, onBead = () => {}, onRub = () => {} }) {
  const ctx = canvas.getContext('2d')
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  let tone = null
  let scale = 1
  let W = 0
  let H = 0
  let shape = null // the plan things are moving towards
  let now = null // where they are on the way: { r, pitch, slack, long }
  let strands = [] // { x, y, a, v, b, w }: its hook, the angle it hangs at, and that of its end
  let by = 1 // how many times as much a bead stands for (unitFor)
  let grams = 0 // what hangs there, divided by that, without what's still on its way
  let wish = 0 // what's being typed, as outlines
  let falls = [] // beads on their way down: { i, size, at, ms }
  let lit = null // [from, to] in grams
  let raf = 0
  let last = 0
  let T = 0
  let rate = 1
  let seen = false
  let onScreen = false
  let done = null
  let heard = -1000
  const sprites = new Map()

  // ── Colours and the two things that are drawn over and over ──────────────
  function colours() {
    const probe = document.createElement('i')
    probe.style.cssText = 'position:absolute;visibility:hidden'
    canvas.parentElement.appendChild(probe)
    const read = (name) => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color }
    tone = { face: read('--k-silver'), lit: read('--k-silver-lit'), edge: read('--k-silver-edge'), deep: read('--k-silver-deep'), ink: read('--k-silver-ink'), faint: read('--k-ink-3'), text: read('--k-text'), strong: read('--color-foreground'), font: getComputedStyle(probe).getPropertyValue('--font-mono') || 'monospace' }
    probe.remove()
    sprites.clear()
  }
  function ball(c, r) {
    const shine = c.createRadialGradient(-r * 0.38, -r * 0.42, r * 0.05, -r * 0.1, -r * 0.12, r * 1.12)
    shine.addColorStop(0, tone.lit)
    shine.addColorStop(0.42, tone.face)
    shine.addColorStop(1, tone.edge)
    c.fillStyle = shine
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.fill()
  }
  const PAINT = {
    bead(c, r) {
      ball(c, r)
      if (r * scale < 7) return
      // the seam where its two halves meet, in dots like the coins' engravings
      c.strokeStyle = tone.deep
      c.globalAlpha = 0.55
      c.lineCap = 'round'
      c.lineWidth = r * 0.13
      c.setLineDash([0, r * 0.31])
      c.beginPath()
      c.ellipse(0, 0, r * 0.86, r * 0.2, 0, 0.12, Math.PI - 0.12)
      c.stroke()
    },
    bell(c, r) {
      c.strokeStyle = tone.edge
      c.lineWidth = r * 0.26
      c.beginPath()
      c.arc(0, -r * 1.12, r * 0.26, 0, TAU)
      c.stroke()
      ball(c, r)
      c.strokeStyle = c.fillStyle = tone.deep
      c.lineCap = 'round'
      // the rim around its middle, and the slit that lets it ring
      c.globalAlpha = 0.5
      c.lineWidth = r * 0.1
      for (const y of [-0.1, 0.14]) {
        c.beginPath()
        c.ellipse(0, r * y, r * 0.95, r * 0.2, 0, 0.16, Math.PI - 0.16)
        c.stroke()
      }
      c.globalAlpha = 1
      c.beginPath()
      c.arc(0, r * 0.56, r * 0.16, 0, TAU)
      c.fill()
      c.lineWidth = r * 0.14
      c.beginPath()
      c.moveTo(0, r * 0.56)
      c.lineTo(0, r * 0.9)
      c.stroke()
    },
  }
  function stamp(kind, r, x, y, angle = 0) {
    const size = Math.max(2, Math.round(r * scale * 2) / 2)
    const key = `${kind}${size}`
    let s = sprites.get(key)
    if (!s) {
      if (sprites.size > 60) sprites.clear() // sizes on the way from one plan to another
      s = document.createElement('canvas')
      s.width = s.height = Math.ceil(size * 3.2)
      const c = s.getContext('2d')
      c.translate(s.width / 2, s.height / 2)
      c.scale(scale, scale)
      PAINT[kind](c, size / scale)
      sprites.set(key, s)
    }
    const w = (s.width / scale) * (r / (size / scale))
    if (angle) { ctx.save(); ctx.translate(x, y); ctx.rotate(-angle); ctx.drawImage(s, -w / 2, -w / 2, w, w); ctx.restore() } else ctx.drawImage(s, x - w / 2, y - w / 2, w, w)
  }

  // ── Where everything hangs ───────────────────────────────────────────────
  function arrange(jump = false) {
    if (!W) return
    shape = plan(strandsIn(Math.max(grams, wish, ...falls.map((f) => (f.i + 1) * BEAD))), W, H)
    const many = strandsIn(Math.max(grams, wish, ...falls.map((f) => (f.i + 1) * BEAD)))
    const place = (i) => ({ x: ((i % shape.across) + 0.5) * shape.gap, y: Math.floor(i / shape.across) * shape.tall + 15 })
    strands = Array.from({ length: many }, (_, i) => {
      const to = place(i)
      const was = strands[i]
      return was ? { ...was, tx: to.x, ty: to.y, ...(jump && { x: to.x, y: to.y }) } : { ...to, tx: to.x, ty: to.y, a: 0, v: 0, b: 0, w: 0, grown: jump || still.matches ? 1 : 0 }
    })
    if (jump || !now || still.matches) {
      now = { r: shape.r, pitch: shape.pitch, slack: shape.slack, long: shape.long }
      for (const s of strands) { s.x = s.tx; s.y = s.ty }
    }
    run()
  }
  // A point on a strand, `d` from its hook.
  function at(s, d) {
    const u = d / now.long
    const angle = s.a + (s.b - s.a) * u
    return { x: s.x + now.long * (s.a * u + ((s.b - s.a) * u * u) / 2), y: s.y + d - (d * angle * angle) / 3, angle }
  }
  const spot = (k) => now.slack + (PER - 0.5 - k) * now.pitch // of a strand's bead, the first at the bottom
  const sizeOf = (share) => now.r * (share >= 1 ? 1 : Math.max(0.42, Math.cbrt(share)))

  // The band, in dots: a flower at every hook, swags from one to the next, and a ring
  // to close it at either end.
  function band(y) {
    const { gap, across } = shape
    const dots = (path, wide, apart) => { ctx.lineWidth = wide; ctx.setLineDash([0, apart]); ctx.beginPath(); path(); ctx.stroke() }
    const r = clamp(gap * 0.15, 4.4, 7.4)
    const ring = clamp(gap * 0.12, 3.8, 6.5)
    const ends = gap / 2 > r + ring * 2 + 2 ? ring * 2 + 4 : 1 // there's no room for the rings with many strands
    ctx.strokeStyle = ctx.fillStyle = tone.ink
    dots(() => { ctx.moveTo(ends + 1, y - 10); ctx.lineTo(W - ends, y - 10) }, 2.4, 5.4)
    if (ends > 1) for (const x of [ring + 1, W - ring - 1]) dots(() => ctx.arc(x, y - 4, ring, 0, TAU), 2.2, (TAU * ring) / 9)
    if (gap < 18) { dots(() => { ctx.moveTo(gap / 2, y - 1); ctx.lineTo(W - gap / 2 + 0.5, y - 1) }, 3.6, gap); ctx.setLineDash([]); return }
    dots(() => {
      for (let i = 0; i < across - 1; i++) {
        const x = (i + 0.5) * gap
        ctx.moveTo(x + r * 1.25, y + 1)
        ctx.quadraticCurveTo(x + gap / 2, y + Math.min(21, gap * 0.42), x + gap - r * 1.2, y + 1)
      }
    }, 2, 4.4)
    ctx.setLineDash([])
    for (let i = 0; i < across; i++) {
      const x = (i + 0.5) * gap
      ctx.beginPath()
      ctx.arc(x, y - 1, r * 0.34, 0, TAU)
      for (let k = 0; k < 6; k++) {
        const a = (k * TAU) / 6 + TAU / 12
        const [px, py] = [x + Math.cos(a) * r * 0.82, y - 1 + Math.sin(a) * r * 0.82]
        ctx.moveTo(px + r * 0.27, py)
        ctx.arc(px, py, r * 0.27, 0, TAU)
      }
      ctx.fill()
    }
  }

  // Takes the chain away behind a bead that can be seen through.
  function hole(x, y, r) {
    ctx.globalCompositeOperation = 'destination-out'
    ctx.globalAlpha = 1
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
  }

  function paint() {
    if (!now) return // it has had no size yet: reading mode hides it
    const shade = lit && [lit[0] / by, lit[1] / by]
    ctx.setTransform(scale, 0, 0, scale, SIDE * scale, 0)
    ctx.clearRect(-SIDE, 0, W + 2 * SIDE, H)
    ctx.lineCap = 'round'
    const { r } = now

    const rows = Math.ceil(strands.length / shape.across)
    for (let row = 0; row < rows; row++) band(row * shape.tall + 15)

    const whole = Math.max(grams, wish)
    strands.forEach((s, i) => {
      const from = i * STRAND
      const has = grams > from || falls.some((f) => Math.floor(f.i / PER) === i && T >= f.at - 260)
      const wanted = !has && wish > from
      if (!has && !wanted) return
      const long = now.long * (s.grown < 1 ? 1 - (1 - s.grown) ** 3 : 1)
      const end = at(s, long)
      const mid = at(s, long / 2)
      const dim = shade && !(shade[0] < from + STRAND && shade[1] > from)
      ctx.globalAlpha = dim ? 0.3 : 1
      ctx.strokeStyle = wanted ? tone.faint : tone.ink
      ctx.lineWidth = clamp(r * 0.24, 1.3, 2.8)
      ctx.setLineDash([0, Math.max(3.4, r * 0.5)])
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      ctx.quadraticCurveTo(2 * mid.x - (s.x + end.x) / 2, 2 * mid.y - (s.y + end.y) / 2, end.x, end.y)
      ctx.stroke()
      ctx.setLineDash([])
      if (has) stamp('bell', r * 1.04, end.x + end.angle * r, end.y + r * 1.3, end.angle)

      for (let k = 0; k < PER; k++) {
        const low = from + k * BEAD
        const share = clamp((grams - low) / BEAD, 0, 1)
        const p = spot(k) < long ? at(s, spot(k)) : null
        if (!p) continue
        if (share > 0) {
          const size = sizeOf(share)
          if (shade && !(shade[0] < low + BEAD * share && shade[1] > low)) { hole(p.x, p.y + (now.r - size), size); ctx.globalAlpha = 0.28 } else ctx.globalAlpha = 1
          stamp('bead', size, p.x, p.y + (now.r - size), p.angle)
        } else if (wish > low) {
          const size = sizeOf(clamp((wish - low) / BEAD, 0, 1))
          hole(p.x, p.y + (now.r - size), size)
          ctx.globalAlpha = 1
          ctx.strokeStyle = tone.ink
          ctx.lineWidth = 1.7
          ctx.setLineDash([0, (TAU * size) / Math.max(8, Math.round(size * 1.3))])
          ctx.beginPath()
          ctx.arc(p.x, p.y + (now.r - size), Math.max(0.5, size - 1), 0, TAU)
          ctx.stroke()
          ctx.setLineDash([])
        }
      }

      // The weight so far under full strands: each of a few, and then every fifth or tenth.
      const step = [1, 5, 10, 20, 50].find((n) => shape.gap * n >= (whole * by >= 1000 ? 44 : 27)) || 50
      if ((i + 1) % step === 0 && whole >= from + STRAND && now.r > 3) {
        const n = (i + 1) * STRAND * by
        ctx.globalAlpha = lit ? 0.45 : 1
        ctx.fillStyle = tone.text
        ctx.font = `400 10.5px ${tone.font}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'alphabetic'
        const text = n < 1000 ? String(n) : `${n / 1000} kg`
        const half = ctx.measureText(text).width / 2
        ctx.fillText(text, clamp(s.tx, half, W - half), s.ty + shape.long + r * 2.4 + 13)
      }
    })
    ctx.globalAlpha = 1
    for (const f of falls) {
      const s = strands[Math.floor(f.i / PER)]
      const t = (T - f.at) / f.ms
      if (!s || t < 0) continue
      const p = at(s, now.r + (spot(f.i % PER) - now.r) * Math.min(1, t) ** 2)
      stamp('bead', sizeOf(f.size), p.x, p.y, p.angle)
    }
  }

  // ── Moving ───────────────────────────────────────────────────────────────
  function move(dt) {
    let busy = false
    const near = 1 - Math.exp(-dt / 110)
    for (const key of ['r', 'pitch', 'slack', 'long']) {
      const gone = shape[key] - now[key]
      if (Math.abs(gone) > 0.05) { now[key] += gone * near; busy = true } else now[key] = shape[key]
    }
    const pull = 34 / Math.max(90, now.long) // a long strand swings slower
    strands.forEach((s, i) => {
      for (const [x, tx] of [['x', 'tx'], ['y', 'ty']]) {
        const gone = s[tx] - s[x]
        if (Math.abs(gone) > 0.1) { s[x] += gone * near; busy = true } else s[x] = s[tx]
      }
      if (s.grown < 1 && (Math.max(grams, wish) > i * STRAND || falls.some((f) => Math.floor(f.i / PER) === i && T >= f.at - 260))) { s.grown = Math.min(1, s.grown + dt / 260); busy = true }
      const k = dt / 16
      s.v = (s.v - s.a * pull * 0.11 * k) * 0.982 ** k
      s.a = clamp(s.a + s.v * k, -0.5, 0.5)
      s.w = (s.w - (s.b - s.a) * pull * 0.3 * k) * 0.965 ** k
      s.b = clamp(s.b + s.w * k, -0.75, 0.75)
      if (Math.abs(s.a) + Math.abs(s.b) < 0.002 && Math.abs(s.v) + Math.abs(s.w) < 0.0002) s.a = s.b = s.v = s.w = 0
      else busy = true
    })
    for (const f of [...falls]) {
      busy = true
      if (T - f.at < f.ms) continue
      falls.splice(falls.indexOf(f), 1)
      grams = Math.max(grams, f.i * BEAD + f.size * BEAD)
      const s = strands[Math.floor(f.i / PER)]
      if (s) s.w += (f.i % 2 ? 1 : -1) * 0.006
      // A bell for each, but never more than can be told apart.
      if (T - heard > 55 * rate) { heard = T; onBead() }
      if (!falls.length) { rate = 1; done?.(); done = null }
    }
    return busy
  }
  function frame(time) {
    raf = 0
    const dt = last ? Math.min(40, time - last) * rate : 16
    last = time
    T += dt
    const busy = move(dt)
    paint()
    if (busy) run()
    else last = 0
  }
  function run() {
    if (!W || raf) return
    // Beads on their way have to land, whether or not anyone is looking.
    if (still.matches || ((!onScreen || document.hidden) && !falls.length)) { paint(); return }
    raf = requestAnimationFrame(frame)
  }

  function fit() {
    const box = canvas.getBoundingClientRect()
    if (box.width <= 2 * SIDE) return
    scale = Math.min(window.devicePixelRatio || 1, 3)
    W = box.width - 2 * SIDE
    H = box.height
    canvas.width = Math.round(box.width * scale)
    canvas.height = Math.round(H * scale)
    sprites.clear()
    arrange(true)
  }
  colours()
  fit()
  const sized = new ResizeObserver(fit)
  sized.observe(canvas)
  const themed = new MutationObserver(() => { colours(); run() })
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  // The first time it's seen, as if a hand went along it.
  const looked = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting
    if (onScreen && !seen && e.intersectionRatio > 0.3) {
      seen = true
      if (!still.matches) strands.forEach((s, i) => { s.v += 0.012 * Math.cos(i * 0.55); s.w += 0.018 * Math.cos(i * 0.55 + 0.6) })
    }
    if (onScreen) run()
  }, { threshold: [0, 0.35] })
  looked.observe(canvas)
  document.addEventListener('visibilitychange', run)

  // ── A hand in it ─────────────────────────────────────────────────────────
  let hand = null
  let rang = 0
  function rub(px, y, time) {
    const x = px - SIDE
    const was = hand
    hand = { x, y, time }
    if (!was || still.matches || !shape || time - was.time > 120) return
    const dx = clamp(x - was.x, -60, 60)
    if (!dx) return
    let most = 0
    for (const s of strands) {
      if (y < s.y || y > s.y + now.long + now.r * 3) continue
      const close = 1 - Math.min(1, Math.abs(s.x + s.a * (y - s.y) - x) / (shape.gap * 1.1 + 8))
      if (!close) continue
      const push = dx * close * 0.0011
      s.v += push * 0.5
      s.w += push
      most = Math.max(most, Math.abs(push))
    }
    if (most > 0.004 && time - rang > 85) { rang = time; onRub(clamp(most * 40, 0.25, 1)) }
    run()
  }

  function measure(total) {
    const next = unitFor(total)
    if (next === by) return
    grams *= by / next
    by = next
    strands = []
  }

  return {
    // What hangs there from now on, with no ceremony, and what's being typed.
    show(total, typed = 0) {
      if (falls.length) return
      measure(Math.max(total, typed))
      grams = total / by
      wish = typed / by
      arrange()
    },
    // Lets beads down until `total` hangs there. Resolves when the last one lands.
    // Any that are still on their way from before are there at once.
    add(all) {
      wish = 0
      if (falls.length) {
        const f = falls.at(-1)
        grams = Math.max(grams, (f.i + f.size) * BEAD)
        falls = []
        rate = 1
        done?.()
        done = null
      }
      measure(all)
      const total = all / by
      const first = Math.floor(grams / BEAD + 1e-9)
      if (grams % BEAD > 1e-6) grams = Math.min(total, (first + 1) * BEAD) // the small one grows first
      const from = Math.ceil(grams / BEAD - 1e-9)
      const to = Math.ceil(total / BEAD - 1e-9)
      const n = to - from
      if (still.matches || n <= 0 || !W) { grams = total; arrange(); onBead(); return Promise.resolve() }
      const wait = Math.min(85, 2300 / n)
      falls = Array.from({ length: n }, (_, k) => {
        const i = from + k
        return { i, size: clamp(total / BEAD - i, 0, 1), at: T + 300 + k * wait, ms: 190 + 26 * (PER - (i % PER)) }
      })
      arrange()
      return new Promise((ok) => { done = ok })
    },
    hurry() { if (falls.length) rate = 5 },
    // Lights a stretch of it, in grams, and leaves the rest in shade.
    light(range) { if (String(lit) !== String(range)) { lit = range; run(); if (!raf) paint() } },
    // How many grams along a point of the picture is, or null where there's no bead.
    find(x, y) {
      if (!shape) return null
      const i = Math.floor(y / shape.tall) * shape.across + clamp(Math.floor((x - SIDE) / shape.gap), 0, shape.across - 1)
      const s = strands[i]
      if (!s) return null
      const k = clamp(Math.floor(PER - (y - s.y - now.slack) / now.pitch), 0, PER - 1)
      const g = i * STRAND + k * BEAD
      return y > s.y && g < grams ? Math.min(g + BEAD / 2, (g + grams) / 2) * by : null
    },
    rub,
    stop() {
      cancelAnimationFrame(raf)
      raf = -1
      sized.disconnect()
      themed.disconnect()
      looked.disconnect()
      document.removeEventListener('visibilitychange', run)
      done?.()
    },
  }
}
