/* ------------------------------------------------------------------ *
 * What moves in the gold album (#/gold). Two canvases:
 *
 *   board  the coins lying in the album. Drawn once and left alone, until
 *          light crosses them, one is pointed at, or another lands nearby.
 *   sky    over the whole page, for coins on their way in and the dots they
 *          throw off. Empty, and not running, the rest of the time.
 *
 * The page keeps the records and says which coins to bring in (`fly`); this
 * says when each one lands. With reduced motion nothing flies: coins fade in
 * where they belong. Nothing runs while the tab is hidden, or while the album
 * is off screen with no coin in the air.
 * ------------------------------------------------------------------ */
import { drawCoin, toneOf } from './goldArt'

const TAU = Math.PI * 2
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const mix = (a, b, t) => a + (b - a) * t
const outCubic = (t) => 1 - (1 - t) ** 3
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const inQuad = (t) => t * t
const outBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2
// A point on the curve from a to b that bends towards c.
const bend = (a, c, b, t) => (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t * t * b

const RISE = 720
const HOLD = 760
const DIVE = 780

// The finale: a hundred coins are just enough to spell their own number.
const HUNDRED = [
  '.oo..oooooo.oooooo',
  'ooo..oooooo.oooooo',
  'ooo..oo..oo.oo..oo',
  '.oo..oo..oo.oo..oo',
  '.oo..oo..oo.oo..oo',
  '.oo..oo..oo.oo..oo',
  '.oo..oooooo.oooooo',
  'oooo.oooooo.oooooo',
].flatMap((row, y) => [...row].flatMap((c, x) => (c === 'o' ? [{ x, y }] : [])))
const HOME = 5000 // when the coins start back to the album
// Bursts of dots around it: when, and where in the window.
const ROCKETS = [[1500, 0.2, 0.2], [1850, 0.82, 0.24], [2250, 0.12, 0.62], [2600, 0.9, 0.6], [3050, 0.36, 0.12], [3450, 0.68, 0.14], [3900, 0.18, 0.36], [4250, 0.84, 0.42]]

// What it moves. The Bitcoin page (#/bitcoin) passes blocks instead: how to
// read the colours and paint one, what makes two of them the same, which slot
// the finale's first one is in, how many are in a row, and what they spell.
const COIN = { tone: toneOf, draw: drawCoin, look: ({ set, karat }) => ({ set, karat }), first: 0, row: 10, spell: HUNDRED, tall: 0.56 }

export function startStage({ board, sky, slots, piece = COIN }) {
  const wide = Math.max(...piece.spell.map((p) => p.x))
  const high = Math.max(...piece.spell.map((p) => p.y))
  // a big set moves closer together, so it's no slower than a small one
  const pace = Math.min(1, 160 / piece.spell.length)
  const flat = board.getContext('2d')
  const air = sky.getContext('2d')
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  let tone = piece.tone(board.parentElement)
  let scale = 1
  let W = 0
  let H = 0
  let cells = [] // the middle of each slot, from the board's corner
  let coins = [] // what lies in each slot
  let flights = []
  let sparks = []
  let stars = []
  let veil = 0
  let veiled = false
  let shade = 0.78 // how dark the page goes behind a coin; the finale goes darker
  let sweep = 0 // when light last set off across the album
  let hot = -1
  let stale = true // whether the board needs painting
  let T = 1 // the stage's own clock, so a visitor can hurry it along
  let rate = 1
  let last = 0
  let raf = 0
  let timer = 0
  let onScreen = true
  let job = null
  let party = null

  function layout() {
    const box = board.getBoundingClientRect()
    if (!box.width) return
    scale = Math.min(window.devicePixelRatio || 1, 3)
    W = box.width
    H = box.height
    board.width = Math.round(W * scale)
    board.height = Math.round(H * scale)
    cells = slots().map((el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, r: r.width * 0.485 }
    })
    stale = true
    paintBoard()
  }

  const blank = (c) => ({ ...piece.look(c), heat: 0 })
  const same = (a, b) => a && b && Object.entries(piece.look(a)).every(([k, v]) => b[k] === v)
  const leave = (c) => (c && !still.matches ? { ...c, gone: c.gone || T } : undefined)

  // The coins in the album right now, with no ceremony: new ones come up one
  // after another, and ones that are gone shrink away. A slot can be empty.
  function show(list) {
    const before = coins
    let n = 0
    coins = Array.from({ length: Math.max(list.length, before.length) }, (_, i) => {
      if (!list[i]) return leave(before[i])
      if (same(before[i], list[i]) && !before[i].gone) return before[i]
      return { ...blank(list[i]), fade: still.matches ? 0 : T + n++ * 11 * pace }
    })
    touch()
  }

  // ── The board ────────────────────────────────────────────────────────────
  // Painting a hundred coins is most of the work here, so it only happens when
  // one of them has changed.
  const touch = () => { stale = true; run() }
  function paintBoard() {
    if (!stale) return false
    let moving = false
    flat.setTransform(scale, 0, 0, scale, 0, 0)
    flat.clearRect(0, 0, W, H)
    coins.forEach((c, i) => {
      const at = cells[i]
      if (!c || !at || c.away) return
      let dy = 0
      let grow = 1
      let turn = 0
      let light = 0
      flat.globalAlpha = 1
      if (c.gone) {
        const t = (T - c.gone) / 240
        if (t >= 1) { coins[i] = undefined; return }
        grow = 1 - inQuad(t)
        moving = true
      }
      if (c.fade) {
        const t = clamp((T - c.fade) / 260, 0, 1)
        if (t < 1) {
          flat.globalAlpha = t
          if (!still.matches) grow = 0.7 + 0.3 * outBack(t)
          moving = true
        } else c.fade = 0
      }
      if (c.land) {
        const t = (T - c.land) / 420
        if (t < 1) { grow *= 1 + Math.cos(t * 9) * (1 - t) ** 2 * 0.24; moving = true } else c.land = 0
      }
      if (c.hop) {
        const t = (T - c.hop.at) / 340
        if (t < 1) { if (t > 0) dy -= Math.sin(t * Math.PI) * c.hop.high; moving = true } else c.hop = null
      }
      if (c.spin) {
        const t = (T - c.spin) / 760
        if (t < 1) { if (t > 0) { turn = inOut(t) * TAU; dy -= Math.sin(t * Math.PI) * at.r * 0.35 } moving = true } else c.spin = 0
      }
      const want = i === hot ? 1 : 0
      if (Math.abs(c.heat - want) > 0.01) { c.heat = mix(c.heat, want, 0.22); moving = true } else c.heat = want
      if (c.gleam) {
        // the light leaves the coin on one side and comes back on the other
        const t = (T - c.gleam) / 620
        if (t < 1) { if (t > 0) light = t < 0.66 ? (t / 0.66) * 2 : (t - 1) * 3; moving = true } else c.gleam = 0
      }
      grow *= 1 + c.heat * 0.09
      piece.draw(flat, tone, { ...piece.look(c), x: at.x, y: at.y + dy, r: at.r, grow, turn, light, scale })
    })
    flat.globalAlpha = 1

    // One beam across every coin at once: it only lands on what's drawn.
    if (sweep) {
      const t = (T - sweep) / 1500
      if (t < 1) {
        const x = mix(-0.35 * W, 1.35 * W, inOut(t))
        flat.save()
        flat.globalCompositeOperation = 'source-atop'
        flat.translate(x, H / 2)
        flat.rotate(0.42)
        const beam = flat.createLinearGradient(-W * 0.12, 0, W * 0.12, 0)
        beam.addColorStop(0, 'transparent')
        beam.addColorStop(0.5, tone.lit)
        beam.addColorStop(1, 'transparent')
        flat.globalAlpha = 0.75
        flat.fillStyle = beam
        flat.fillRect(-W * 0.12, -H, W * 0.24, H * 2)
        flat.restore()
        moving = true
      } else sweep = 0
    }
    stale = moving
    return moving
  }

  // ── The sky ──────────────────────────────────────────────────────────────
  function fitSky() {
    const k = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.round(window.innerWidth * k)
    const h = Math.round(window.innerHeight * k)
    if (sky.width !== w || sky.height !== h) { sky.width = w; sky.height = h }
    air.setTransform(k, 0, 0, k, 0, 0)
    return k
  }

  // Dots flung out of a point, evenly around it. `open` leaves a gap below, for
  // the words there.
  function burst(x, y, { from, to, n, size, ms = 620, tilt = 0, open = false }) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + tilt
      if (!open || Math.sin(a) < 0.76) sparks.push({ x, y, a, from, to, size, ms, at: T, lit: i % 2 })
    }
  }

  // Coins around a landing give way and settle, nearest first.
  function ripple(i, high) {
    const at = cells[i]
    coins.forEach((c, k) => {
      if (!c || k === i || !cells[k]) return
      const d = Math.hypot(cells[k].x - at.x, cells[k].y - at.y) / (at.r * 2)
      const h = high * Math.exp(-d / 2.4)
      if (h > 0.6) c.hop = { at: T + d * 46, high: h }
    })
  }

  function land(f) {
    f.down = true
    stale = true
    coins[f.slot] = { ...blank(f.then || f), land: T, gleam: T }
    const box = board.getBoundingClientRect()
    const at = cells[f.slot]
    const x = box.left + at.x
    const y = box.top + at.y
    const loud = job.few
    burst(x, y, { from: at.r * 0.9, to: at.r * (loud ? 3.6 : 2.3), n: loud ? 18 : 10, size: loud ? 3.4 : 2.4 })
    if (loud) burst(x, y, { from: at.r, to: at.r * 2.3, n: 18, size: 2.2, tilt: TAU / 36, ms: 480 })
    ripple(f.slot, loud ? 9 : 4)
    job.onLand?.(f.slot)
  }

  // All hundred leave the album, spell it out, turn over in a wave, and go home.
  function paintParty(box, vw, vh, k) {
    const t = T - party.at
    const pitch = Math.min((vw - 28) / (wide + 1), (vh * piece.tall) / (high + 1), 60)
    const left = vw / 2 - (pitch * wide) / 2
    const top = vh * 0.4 - (pitch * high) / 2
    const wave = (from, p) => inOut(clamp((t - from - p.x * 55 - p.y * 30) / 760, 0, 1))
    if (!party.shown && t > 1500) { party.shown = true; job.onShow?.() }
    if (!party.left && t > HOME - 150) { party.left = true; veiled = false; job.onLeave?.() }
    while (party.rockets.length && t > party.rockets[0][0]) {
      const [, x, y] = party.rockets.shift()
      const far = Math.min(vw, vh) * 0.17
      burst(x * vw, y * vh, { from: 4, to: far, n: 26, size: 4.2, ms: 1200 })
      burst(x * vw, y * vh, { from: 4, to: far * 0.6, n: 16, size: 3, ms: 1000, tilt: TAU / 32 })
    }
    let up = false
    piece.spell.forEach((p, i) => {
      const c = coins[piece.first + i]
      const at = cells[piece.first + i]
      if (!c?.away || !at) return
      const go = clamp((t - i * 9 * pace) / 1050, 0, 1)
      const back = clamp((t - HOME - i * 6 * pace) / 900, 0, 1)
      if (back >= 1) {
        c.away = false
        c.land = T
        stale = true
        burst(box.left + at.x, box.top + at.y, { from: at.r * 0.9, to: at.r * 2, n: 8, size: 2.2 })
        return
      }
      up = true
      const e = back ? 1 - inOut(back) : inOut(go)
      const sx = box.left + at.x
      const sy = box.top + at.y
      const hx = left + p.x * pitch
      const hy = top + p.y * pitch
      piece.draw(air, tone, {
        ...piece.look(c),
        x: bend(sx, mix(sx, hx, 0.5), hx, e),
        y: bend(sy, Math.min(sy, hy) - vh * 0.12, hy, e),
        r: mix(at.r, pitch * 0.47, e),
        turn: go < 1 ? (inOut(go) - 1) * TAU * 2 : (wave(2500, p) + wave(3700, p) + back) * TAU,
        scale: k, loose: true,
      })
    })
    if (!up) party = null
    return up
  }

  function paintSky() {
    const k = fitSky()
    air.clearRect(0, 0, window.innerWidth, window.innerHeight)
    const box = board.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight

    const dim = veiled ? 1 : 0
    veil = Math.abs(veil - dim) < 0.01 ? dim : mix(veil, dim, 0.12 * Math.min(rate, 3))
    if (veil) {
      if (party) shade = Math.min(0.94, shade + 0.01)
      air.globalAlpha = veil * shade
      air.fillStyle = getComputedStyle(sky).color
      air.fillRect(0, 0, vw, vh)
      air.globalAlpha = 1
    }

    let waiting = party ? paintParty(box, vw, vh, k) : false
    for (const f of flights) {
      if (f.down) continue
      const at = cells[f.slot]
      if (!at) { land(f); continue }
      const t = T - f.at
      waiting = true
      if (t < 0) continue
      const tx = box.left + at.x
      const ty = box.top + at.y
      let x, y, r, turn, light = 0
      if (f.big) {
        const cx = vw / 2 + f.dx
        const cy = vh * 0.44
        if (t < RISE) {
          const p = t / RISE
          x = mix(f.from.x, cx, outCubic(p))
          y = mix(f.from.y, cy, outBack(p))
          r = mix(f.from.r, f.big, outBack(p))
          turn = -TAU * 2 * (1 - outCubic(p))
        } else if (t < f.leave) {
          if (!f.shown) {
            f.shown = true
            burst(cx, cy, { from: f.big * 1.02, to: f.big * 1.75, n: 30, size: 4, ms: 900, open: true })
            burst(cx, cy, { from: f.big * 1.02, to: f.big * 1.42, n: 30, size: 2.6, ms: 760, tilt: TAU / 60, open: true })
            stars.push({ x: cx + f.big * 0.62, y: cy - f.big * 0.66, r: f.big * 0.42, at: T + 160 })
            if (f.first) job.onShow?.()
          }
          const p = clamp((t - RISE) / HOLD, 0, 1)
          x = cx
          y = cy + Math.sin((t - RISE) / 260) * 2.5
          r = f.big
          turn = Math.sin(p * Math.PI) * 0.34
          light = p * 2
        } else {
          if (f.first && !f.left) { f.left = true; job.onLeave?.(); veiled = false }
          const p = (t - f.leave) / DIVE
          if (p >= 1) { land(f); continue }
          const e = inOut(p)
          x = bend(cx, mix(cx, tx, 0.35), tx, e)
          y = bend(cy, Math.min(cy, ty) - vh * 0.2, ty, e)
          r = mix(f.big, at.r, Math.min(1, e * 1.15))
          turn = e * TAU
        }
      } else {
        const p = t / f.ms
        if (p >= 1) { land(f); continue }
        const e = p < 0.5 ? outCubic(p * 2) * 0.5 : 0.5 + inQuad((p - 0.5) * 2) * 0.5
        x = bend(f.from.x, mix(f.from.x, tx, 0.42) + f.jx, tx, e)
        y = bend(f.from.y, Math.min(f.from.y, ty) - f.up, ty, e)
        r = at.r * (0.4 + Math.sin(Math.min(1, p * 1.05) * Math.PI) * 1.1 + p * 0.6)
        turn = (1 - e) * TAU * 2
      }
      piece.draw(air, tone, { ...piece.look(f), x, y, r, turn, light, scale: k, loose: true })
    }

    for (const [lit, colour] of [[0, tone.face], [1, tone.lit]]) {
      air.fillStyle = colour
      air.beginPath()
      for (const s of sparks) {
        const t = (T - s.at) / s.ms
        if (s.lit !== lit || t < 0 || t >= 1) continue
        const d = mix(s.from, s.to, outCubic(t))
        const size = s.size * (1 - t) ** 0.8
        const x = s.x + Math.cos(s.a) * d
        const y = s.y + Math.sin(s.a) * d
        air.moveTo(x + size, y)
        air.arc(x, y, size, 0, TAU)
      }
      air.fill()
    }
    sparks = sparks.filter((s) => T < s.at + s.ms)

    // where the light catches the rim
    air.fillStyle = tone.lit
    for (const s of stars) {
      const t = (T - s.at) / 460
      if (t < 0 || t >= 1) continue
      const r = s.r * Math.sin(t * Math.PI)
      const w = r * 0.13
      air.save()
      air.translate(s.x, s.y)
      air.rotate(t * 0.7)
      air.beginPath()
      for (let i = 0; i < 4; i++) {
        air.rotate(TAU / 4)
        air.moveTo(0, -r)
        air.quadraticCurveTo(w * 0.35, -w, w, -w * 0.9)
        air.lineTo(-w, -w * 0.9)
        air.quadraticCurveTo(-w * 0.35, -w, 0, -r)
      }
      air.rect(-w, -w, w * 2, w * 2)
      air.fill()
      air.restore()
    }
    stars = stars.filter((s) => T < s.at + 460)

    if (job && !waiting) {
      const done = job.onDone
      job = null
      flights = []
      rate = 1
      done?.()
    }
    return waiting || !!job || sparks.length > 0 || stars.length > 0 || veil > 0
  }

  // ── The clock ────────────────────────────────────────────────────────────
  function frame(now) {
    raf = 0
    T += (last ? Math.min(now - last, 50) : 16) * rate
    last = now
    const flying = job || sparks.length || stars.length || veil
    const inAir = flying ? paintSky() : false
    const moving = paintBoard()
    if (flying && !inAir) air.clearRect(0, 0, window.innerWidth, window.innerHeight)
    if (inAir || moving) run()
    else { last = 0; idle() }
  }
  function run() {
    clearTimeout(timer)
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame)
  }
  // Every so often, light crosses the album.
  function idle() {
    clearTimeout(timer)
    if (still.matches || !onScreen || document.hidden || !coins.some(Boolean)) return
    timer = setTimeout(gleam, 6500)
  }
  function gleam() {
    if (still.matches || !coins.some(Boolean)) return
    sweep = T
    touch()
  }

  // Brings coins in. `list` is [{ slot, set, karat }]; `from` is where they
  // start, in the window. A few get the full welcome, many come in a stream.
  // `then` is what one becomes when it lands, if that's not what flew.
  function fly(list, { from, onShow, onLeave, onLand, onDone } = {}) {
    if (!list.length) { onDone?.(); return }
    if (still.matches || document.hidden) {
      for (const c of list) { coins[c.slot] = { ...blank(c.then || c), fade: T }; onLand?.(c.slot) }
      onDone?.()
      touch()
      return
    }
    const few = list.length <= 5
    job = { few, onShow, onLeave, onLand, onDone }
    shade = 0.78
    const start = from || { x: window.innerWidth / 2, y: window.innerHeight * 0.9, r: 12 }
    if (few) {
      const n = list.length
      const room = Math.min(window.innerWidth - 48, 1100)
      const R = Math.min(n > 1 ? 104 : 138, window.innerHeight * 0.19, room / n / 2.24)
      veiled = true
      flights = list.map((c, i) => {
        const wait = i * 90
        return { ...c, big: R, dx: (i - (n - 1) / 2) * R * 2.24, from: start, first: i === 0, at: T + wait, leave: RISE + HOLD - wait + i * 230 }
      })
    } else {
      const gap = clamp(2400 / list.length, 24, 110)
      flights = list.map((c, i) => ({
        ...c, from: start, at: T + i * gap, ms: 860, up: 60 + (i % 5) * 34, jx: ((i * 37) % 11 - 5) * 14,
      }))
    }
    run()
  }

  function finale({ onShow, onLeave, onDone } = {}) {
    const all = piece.spell.map((_, i) => coins[piece.first + i]).filter(Boolean)
    if (still.matches || document.hidden || !all.length) { onDone?.(); return }
    job = { onShow, onLeave, onDone }
    party = { at: T, rockets: [...ROCKETS] }
    all.forEach((c) => { c.away = true })
    veiled = true
    touch()
  }

  // Each coin of a set turns over once, left to right.
  function cheer(set, delay = 0) {
    if (still.matches) return
    for (let i = 0; i < piece.row; i++) {
      const c = coins[piece.first + set * piece.row + i]
      if (c) c.spin = T + delay + i * 70
    }
    touch()
  }

  // Light runs along some of them, one after another.
  function trace(list, gap = 30) {
    if (still.matches) return
    list.forEach((i, n) => { if (coins[i]) coins[i].gleam = T + n * gap })
    touch()
  }

  const point = (i) => {
    if (hot === i) return
    hot = i
    if (coins[i] && !still.matches) coins[i].gleam = coins[i].gleam || T
    touch()
  }
  // A key or a tap while coins are coming in gets them there sooner.
  const hurry = () => { if (job) rate = 6 }

  const resized = new ResizeObserver(layout)
  resized.observe(board)
  const seen = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting
    if (onScreen && !raf) idle()
  })
  seen.observe(board)
  const themed = new MutationObserver(() => {
    const next = piece.tone(board.parentElement)
    if (next.id === tone.id) return
    tone = next
    touch()
  })
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  const onVisible = () => { last = 0; if (document.hidden) { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer) } else run() }
  document.addEventListener('visibilitychange', onVisible)
  layout()

  return {
    show, fly, cheer, finale, trace, point, hurry, layout,
    get busy() { return !!job },
    stop() {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      resized.disconnect()
      seen.disconnect()
      themed.disconnect()
      document.removeEventListener('visibilitychange', onVisible)
      job = null
    },
  }
}
