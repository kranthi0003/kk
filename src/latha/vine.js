/* ------------------------------------------------------------------ *
 * The vine: one stem with heart-shaped leaves, drawn in the site's dots. It
 * climbs through the name at the top of the page, then grows down beside
 * everything below it as the page is read. What has grown stays.
 *
 * Its way is a list of points: the ones through the name (vineWay.js), then
 * every [data-vine] marker on the page, in order, so the page decides where it
 * goes at each width. It stops at "you are here" on the road. The rest of the
 * road, marked data-vine="ghost", is only dots at rest: it hasn't grown yet.
 *
 * It's painted on a stack of canvases that scroll with the page, and only the
 * ones near the screen exist. One more lies over the name, for the places
 * where the stem passes in front of a letter. A frame repaints only the part
 * that changed. Leaves stir in a gust now and then, or when the pointer
 * brushes them. Between those, nothing runs. With reduced motion the whole
 * vine is simply there, still.
 * ------------------------------------------------------------------ */
import { clamp, shade } from './leaf'
import { NARROW, WIDE } from './vineWay'

const TAU = Math.PI * 2
const STEPS = 10 // sizes of dot, so a frame is a handful of fills
const TILE = 660 // the height of one canvas: a whole number of rows at every pitch
const OPEN = 230 // how much more the vine grows while a leaf unfolds
const START = 3000 // the climb through the name
const [LEAF, ROSE, GHOST] = [0, 1, 2]

const swell = (t) => (t >= 1 ? 1 : t <= 0 ? 0 : 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2)
const inOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
const rad = (deg) => (deg * TAU) / 360

// A smooth line through points (centripetal, so it never loops back on itself),
// sampled every few pixels: s is the distance so far, k which point it's near.
function curve(points) {
  const at = [{ ...points[0], s: 0, k: 0 }]
  const p = [points[0], ...points, points.at(-1)]
  const gap = (a, b) => Math.max(1e-3, Math.hypot(a.x - b.x, a.y - b.y) ** 0.5)
  for (let i = 1; i < p.length - 2; i++) {
    const [a, b, c, d] = [p[i - 1], p[i], p[i + 1], p[i + 2]]
    const [m, n, o] = [gap(a, b), gap(b, c), gap(c, d)]
    const near = (q) => (m < 0.01 ? b[q] : (m * m * c[q] - n * n * a[q] + (2 * m * m + 3 * m * n + n * n) * b[q]) / (3 * m * (m + n)))
    const far = (q) => (o < 0.01 ? c[q] : (o * o * b[q] - n * n * d[q] + (2 * o * o + 3 * o * n + n * n) * c[q]) / (3 * o * (o + n)))
    const [x1, y1, x2, y2] = [near('x'), near('y'), far('x'), far('y')]
    const count = Math.max(2, Math.ceil(Math.hypot(c.x - b.x, c.y - b.y) / 3))
    for (let j = 1; j <= count; j++) {
      const t = j / count
      const r = 1 - t
      const x = r ** 3 * b.x + 3 * r * r * t * x1 + 3 * r * t * t * x2 + t ** 3 * c.x
      const y = r ** 3 * b.y + 3 * r * r * t * y1 + 3 * r * t * t * y2 + t ** 3 * c.y
      const last = at.at(-1)
      at.push({ x, y, s: last.s + Math.hypot(x - last.x, y - last.y), k: i - 1 + t, over: b.over })
    }
  }
  return at
}

export function startVine({ page, word }) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const back = page.querySelector('.lt-vine')
  const front = page.querySelector('.lt-front')
  let pitch = 0
  let first = 0 // where the first dot of a row sits
  let lip = 0 // how much higher a canvas starts, so its edge falls between two rows
  let cols = 0
  let width = 0
  let scale = 1
  let tiles = [] // { el, ctx, cells, leaves } from the top of the page down
  let fore = null // the same, over the name
  let leaves = []
  let way = [] // the living stem, with how far down the page it has been (low)
  let climbed = 0 // where the climb through the name ends
  let grown = 0
  let began = 0
  let last = 0
  let raf = 0
  let timer = 0
  let gust = null
  let tones = []

  const seen = (what) => [...page.querySelectorAll(what)].filter((el) => el.getClientRects().length)
  // Where something belongs, even while the scroll flow is moving it.
  const spot = (el) => {
    let [x, y] = [0, 0]
    for (let n = el; n && n !== page; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight }
  }

  // Everything the vine is made of, worked out from where things are now.
  function lay() {
    const o = page.getBoundingClientRect()
    const from = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height } }
    const [a, b] = [...word.querySelectorAll('.lt-cap')].map(from)
    width = page.clientWidth
    scale = Math.min(window.devicePixelRatio || 1, 2)
    const narrow = width < 700
    // the same grid as the resting dots behind it, only finer
    pitch = 22 / (narrow ? 6 : a.h < 225 ? 5 : 4)
    first = 11 % pitch
    lip = Math.floor(first - pitch / 2)
    cols = Math.ceil(width / pitch) + 1
    const [W, H] = [b.x - a.x, a.h]
    const above = narrow ? a.y - 60 : H
    const unit = narrow ? clamp(above * 1.1, W * 0.94, W * 1.16) : H
    const wide = pitch * (narrow ? 0.7 : 0.78)
    const rows = Math.round(TILE / pitch)
    const was = tiles
    tiles = Array.from({ length: Math.ceil(page.clientHeight / TILE) }, () => ({ cells: new Map(), leaves: [] }))
    was.forEach((t, i) => { if (!t.el) return; if (tiles[i]) { tiles[i].el = t.el; tiles[i].ctx = t.ctx } else t.el.remove() })
    fore = { cells: new Map(), leaves: [], cuts: [], gap: pitch * (narrow ? 4 : 4.6) }
    leaves = []

    // dots along a line, by how close they are to it
    const draw = (at, thick, start = 0, tone = LEAF) => {
      const reach = thick + pitch * 0.62
      const n = Math.ceil(reach / pitch)
      for (const p of at) {
        const [c, r] = [Math.round((p.x - first) / pitch), Math.round((p.y - first) / pitch)]
        for (let row = r - n; row <= r + n; row++) {
          for (let col = Math.max(0, c - n); col <= c + n && col < cols; col++) {
            const d = Math.hypot(first + col * pitch - p.x, first + row * pitch - p.y)
            const level = clamp((reach - d) / (pitch * 0.72)) * 0.86
            const { cells } = (p.over ? fore : tiles[Math.floor(row / rows)]) || {}
            const key = row * 4096 + col
            if (level > 0.05 && cells && !(cells.get(key)?.level >= level)) cells.set(key, { col, row, level, tone, born: tone === GHOST ? -1e9 : start + p.s })
          }
        }
      }
    }
    // a leaf on a stalk that bends towards it
    const sprout = (p, [ox, oy], turn, size, tone, start = 0) => {
      const [x, y] = [p.x + ox, p.y + oy]
      const born = start + p.s + Math.hypot(ox, oy)
      draw(curve([p, { x: p.x + ox * 0.62 - oy * 0.12, y: p.y + oy * 0.44 + ox * 0.06 }, { x, y }]), pitch * 0.2, start + p.s, tone === GHOST ? GHOST : LEAF)
      leaves.push({ x, y, turn, size, tone, lit: leaves.length % 2 ? 1 : -1, born: tone === GHOST ? -1e9 : born, sway: 0, speed: 0 })
    }
    // a tendril: out from the stem, then round and round into itself
    const curl = (p, turn, r, spin, start = 0) => {
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      let far = 0
      let was = p
      draw(Array.from({ length: 91 }, (_, i) => {
        const t = i / 90
        const [q, z] = [turn + spin * t * 8.2, r * (1 - t) ** 1.25]
        const next = { x: p.x + c * r - Math.cos(q) * z, y: p.y + s * r - Math.sin(q) * z, over: p.over }
        far += Math.hypot(next.x - was.x, next.y - was.y)
        was = next
        return { ...next, s: far }
      }), pitch * 0.22, start + p.s)
    }

    const [main, ...branches] = narrow ? NARROW : WIDE
    const points = (stem) => stem.way.map(([u, v, over]) => ({ x: a.x + u * W, y: a.y + v * (v < 0 ? above : H), over: !!over }))
    const top = points(main)
    top[0].x = Math.min(top[0].x, -20) // in from the edge of the screen
    const knots = seen('[data-vine]').map((el) => ({ ...spot(el), ghost: el.dataset.vine === 'ghost' }))
    const alive = top.length + knots.filter((k) => !k.ghost).length - 1
    const all = curve([...top, ...knots])
    way = all.filter((p) => p.k <= alive)
    const rest = all.filter((p) => p.k >= alive)
    climbed = way.find((p) => p.k >= top.length - 1).s
    let low = -Infinity
    for (const p of way) p.low = low = Math.max(low, p.y)

    for (const stem of [main, ...branches]) {
      const line = stem === main ? way : curve(points(stem))
      const start = stem === main ? 0 : way.find((p) => p.k >= stem.from).s
      const at = (k) => line.find((p) => p.k >= k)
      draw(line, wide, start)
      line.forEach((p, i) => { if (p.over && !line[i - 1]?.over) fore.cuts.push(line.slice(i, line.findIndex((q, j) => j > i && !q.over))) })
      for (const [k, turn, size, spin] of stem.curls || []) curl(at(k), rad(turn), size * unit, spin, start)
      for (const [k, dx, dy, turn, size, rose] of stem.leaves) sprout(at(k), [dx * unit, dy * unit], rad(turn), size * unit, rose ? ROSE : LEAF, start)
    }
    if (rest.length > 1) draw(rest, wide * 0.8, 0, GHOST)

    // On the road, a leaf points at each step.
    const spots = seen('[data-leaf]').map((el) => ({ ...spot(el), kind: el.dataset.leaf }))
    const line = [...way.slice(-400), ...rest]
    for (const { x, y, kind } of spots) {
      const p = line.reduce((best, q) => (Math.hypot(q.x - x, q.y - y + 14) < Math.hypot(best.x - x, best.y - y + 14) ? q : best))
      const side = x < p.x ? -1 : 1
      const turn = side < 0 ? rad(158) : rad(22)
      const size = narrow ? 24 : 44
      if (kind !== 'hearts') { sprout(p, [x - p.x, y - p.y], turn, size, kind === 'leaf' ? LEAF : GHOST); continue }
      sprout(p, [(x - p.x) * 0.8, y - p.y - size * 0.5], side < 0 ? rad(140) : rad(40), size * 1.15, GHOST)
      sprout(p, [(x - p.x) * 0.9, y - p.y + size * 0.55], side < 0 ? rad(112) : rad(68), size * 0.78, GHOST)
    }

    // Down the page, leaves wherever there's room beside the words. The same
    // ones on every visit.
    const calm = seen('[data-calm]').map(spot)
    const spare = (x, y, r) => x > -r * 0.3 && x < width + r * 0.3 && !calm.some((c) => x + r > c.x - 12 && x - r < c.x + c.w + 12 && y + r > c.y - 12 && y - r < c.y + c.h + 12)
    let seed = 7
    const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    let side = 1
    const end = way.at(-1).s - 60
    for (let s = climbed + 90, n = 0; s < end; s += (narrow ? 150 : 128) + dice() * 90, n++) {
      const i = way.findIndex((p) => p.s >= s)
      const [p, q] = [way[i], way[Math.min(i + 6, way.length - 1)]]
      const dir = Math.atan2(q.y - p.y, q.x - p.x)
      const bend = rad(46 + dice() * 26)
      const big = (narrow ? 26 : 46) + dice() * (narrow ? 12 : 34)
      if (n % 4 === 3 && !narrow) {
        const turn = dir - side * bend
        if (spare(p.x + Math.cos(turn) * 34, p.y + Math.sin(turn) * 34, 34)) { curl(p, turn, 24 + dice() * 8, side); continue }
      }
      for (const [way2, size] of [[side, big], [-side, big], [side, big * 0.66], [-side, big * 0.66]]) {
        const turn = dir + way2 * bend
        const off = [Math.cos(turn) * size * 0.34, Math.sin(turn) * size * 0.34]
        const mid = [p.x + off[0] + Math.cos(turn) * size * 0.42, p.y + off[1] + Math.sin(turn) * size * 0.42]
        if (!spare(...mid, size * 0.62)) continue
        sprout(p, off, turn, size, LEAF)
        side = -way2
        break
      }
    }

    tiles.forEach((t, i) => {
      t.leaves = leaves.filter((l) => l.y + l.size * 1.4 > i * TILE && l.y - l.size * 1.4 < (i + 1) * TILE)
      const xs = [...[...t.cells.values()].flatMap((c) => [first + c.col * pitch - pitch, first + c.col * pitch + pitch]), ...t.leaves.flatMap((l) => [l.x - l.size * 1.3, l.x + l.size * 1.3])]
      t.x = xs.length ? Math.max(0, Math.floor(Math.min(...xs))) : 0
      t.w = xs.length ? Math.min(width, Math.ceil(Math.max(...xs))) - t.x : 0
    })
    for (const t of [...tiles, fore]) t.list = [...t.cells.values()].map((c) => ({ ...c, x: first + c.col * pitch, y: first + c.row * pitch }))
    tone()
  }

  // Colours come from the stylesheet, so they follow the theme.
  let ground = ''
  function tone() {
    const css = getComputedStyle(back)
    tones = [css.color, css.caretColor, css.outlineColor]
    ground = css.borderTopColor
  }

  // ── Painting ─────────────────────────────────────────────────────────────
  const groups = [LEAF, ROSE, GHOST].map(() => Array.from({ length: STEPS + 1 }, () => []))
  const dot = (tone, x, y, level) => { const step = Math.min(STEPS, Math.round(level * STEPS)); if (step > 0) groups[tone][step].push(x, y) }

  // The box around everything that has changed on a canvas since it was last
  // painted, or null.
  function changed(t, all) {
    if (all || t.at === undefined) return [t.x, t.y, t.x + t.w, t.y + t.h]
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
    const add = (x, y, r) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r) }
    const grew = t.at < grown
    if (grew) for (const c of t.list) if (c.born < grown && c.born + pitch * 10 > t.at) add(c.x, c.y, pitch)
    for (const l of t.leaves) if (l.stir || (grew && l.born < grown && l.born + OPEN > t.at)) add(l.x, l.y, l.size * 1.45)
    return x1 < x0 ? null : [Math.max(t.x, Math.floor(x0)), Math.max(t.y, Math.floor(y0)), Math.min(t.x + t.w, Math.ceil(x1)), Math.min(t.y + t.h, Math.ceil(y1))]
  }

  function paint(t, all) {
    const box = changed(t, all)
    t.at = grown
    if (!box || box[2] <= box[0] || box[3] <= box[1]) return
    const { ctx } = t
    const [L, T, R, B] = box
    const inside = (x, y, r) => x + r > L && x - r < R && y + r > T && y - r < B
    ctx.save()
    ctx.beginPath()
    ctx.rect(L, T, R - L, B - T)
    ctx.clip()
    ctx.clearRect(L, T, R - L, B - T)
    const soft = pitch * 10
    // where the stem is in front of a letter, the letter makes room for it
    ctx.strokeStyle = ground
    ctx.lineWidth = t.gap
    for (const cut of t.cuts || []) {
      ctx.beginPath()
      for (const p of cut) if (p.s < grown) ctx.lineTo(p.x, p.y)
      ctx.stroke()
    }
    const taken = new Set()
    for (const l of t.leaves) {
      const size = l.size * swell((grown - l.born) / OPEN)
      if (size < pitch || !inside(l.x, l.y, l.size * 1.45)) continue
      const [cos, sin] = [Math.cos(l.turn + l.sway), Math.sin(l.turn + l.sway)]
      const full = l.tone === ROSE ? 1 : 0.84
      const r = size * 1.12
      const [x0, y0] = [l.x + cos * size * 0.34, l.y + sin * size * 0.34]
      const [top, end, left, right] = [Math.max(T - pitch, y0 - r), Math.min(B + pitch, y0 + r), Math.max(L - pitch, x0 - r), Math.min(R + pitch, x0 + r)].map((v) => Math.round((v - first) / pitch))
      for (let row = top; row <= end; row++) {
        for (let col = left; col <= right; col++) {
          const [x, y] = [first + col * pitch, first + row * pitch]
          const u = ((x - l.x) * cos + (y - l.y) * sin) / size
          const v = ((y - l.y) * cos - (x - l.x) * sin) / size / full
          const level = shade(u, v, size, pitch, l.lit, l.tone === ROSE)
          const key = row * 4096 + col
          if (!level || taken.has(key)) continue
          if (level > 0.15) taken.add(key)
          dot(l.tone, x, y, level)
        }
      }
    }
    for (const c of t.list) if (inside(c.x, c.y, pitch) && !taken.has(c.row * 4096 + c.col)) dot(c.tone, c.x, c.y, c.level * swell((grown - c.born) / soft))
    groups.forEach((set, i) => {
      ctx.fillStyle = tones[i]
      set.forEach((list, step) => {
        if (!list.length) return
        const k = step / STEPS
        const r = pitch * (0.1 + 0.32 * k)
        ctx.globalAlpha = 0.3 + 0.7 * k
        ctx.beginPath()
        for (let n = 0; n < list.length; n += 2) { ctx.moveTo(list[n] + r, list[n + 1]); ctx.arc(list[n], list[n + 1], r, 0, TAU) }
        ctx.fill()
        list.length = 0
      })
    })
    ctx.restore()
  }

  // Gives a stretch of the page its canvas, only while it's near the screen.
  function hang(t, x, y, w, h, el) {
    if (!t.el) { t.el = el || back.appendChild(document.createElement('canvas')); t.ctx = t.el.getContext('2d') }
    Object.assign(t, { x, y, w, h })
    t.el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`
    t.el.width = Math.round(w * scale)
    t.el.height = Math.round(h * scale)
    t.ctx.setTransform(scale, 0, 0, scale, -x * scale, -y * scale)
    t.hung = true
    t.at = undefined
  }

  // Everything on or near the screen that has changed.
  function show(all) {
    const top = -page.getBoundingClientRect().top
    const vh = window.innerHeight
    tiles.forEach((t, i) => {
      const y = i * TILE + lip
      const near = t.w > 0 && y < top + vh * 1.5 && y + TILE > top - vh * 0.5
      if (near && !t.hung) hang(t, t.x, y, t.w, TILE)
      if (!near && t.hung) { t.el.width = 0; t.hung = false }
      if (near) paint(t, all)
    })
    front.hidden = !fore.cells.size
    if (top < vh * 1.5 && fore.cells.size) {
      if (!fore.hung) {
        const list = [...fore.cells.values()]
        const [x, y] = [Math.floor(Math.min(...list.map((c) => c.col)) * pitch - 20), Math.floor(Math.min(...list.map((c) => c.row)) * pitch - 20)]
        hang(fore, x, y, Math.ceil(Math.max(...list.map((c) => c.col)) * pitch + 28 - x), Math.ceil(Math.max(...list.map((c) => c.row)) * pitch + 28 - y), front)
      }
      paint(fore, all)
    }
  }

  // ── Moving ───────────────────────────────────────────────────────────────
  // How far the vine has come when it has reached a height on the page.
  function by(y) {
    let [lo, hi] = [0, way.length - 1]
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (way[mid].low <= y) lo = mid; else hi = mid - 1 }
    return way[lo].s
  }

  function frame(now) {
    raf = 0
    const dt = last ? Math.min(now - last, 40) : 16
    last = now
    began ||= now
    const top = -page.getBoundingClientRect().top
    const vh = window.innerHeight
    // through the name on its own, then after the reader, never above the screen
    grown = Math.max(grown, climbed * inOut(clamp((now - began) / START)), top > vh * 0.5 ? by(top - 60) : 0)
    const goal = now - began < START && top < vh * 0.5 ? 0 : Math.max(climbed, by(top + vh * 0.76))
    if (goal > grown) grown = Math.min(goal, grown + dt * Math.max(0.5, (goal - grown) * 0.004))
    let busy = now - began < START || goal > grown

    if (gust) {
      gust.x += dt * 1.5
      if (gust.x > width + 300) gust = null
      busy = true
    }
    for (const l of leaves) {
      l.stir = false
      if (l.tone === GHOST) continue
      if (gust && l.y > gust.top && l.y < gust.end) { const d = gust.x - l.x; if (d > 0 && d < 240) l.speed += dt * 0.0000105 * Math.sin((d / 240) * Math.PI) }
      if (!l.speed && !l.sway) continue
      l.speed += (-l.sway * 0.00006 - l.speed * 0.0042) * dt
      l.sway += l.speed * dt
      if (Math.abs(l.sway) < 0.004 && Math.abs(l.speed) < 0.00002) { l.sway = 0; l.speed = 0 }
      l.stir = true
      busy = true
    }
    show()
    if (busy) run()
    else { last = 0; rest() }
  }
  function run() { if (!raf && !still.matches && !document.hidden) raf = requestAnimationFrame(frame) }
  // a gust every few seconds, while there's anything on screen to stir
  function rest() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const top = -page.getBoundingClientRect().top
      const end = top + window.innerHeight
      if (document.hidden || !leaves.some((l) => l.tone !== GHOST && l.y > top && l.y < end)) { rest(); return }
      gust = { x: -200, top: top - 200, end: end + 200 }
      run()
    }, 5000 + Math.random() * 4000)
  }

  function redo() {
    lay()
    if (still.matches) grown = 1e9
    show(true)
    run()
  }
  redo()

  // Something that opens further down doesn't move the vine.
  const place = () => [page.clientWidth, ...seen('[data-vine], [data-leaf], .lt-cap').flatMap((el) => { const { x, y } = spot(el); return [x, y] })].join()
  let was = place()
  const resized = new ResizeObserver(() => { if (place() !== was) { was = place(); redo() } })
  resized.observe(page)
  const onScroll = () => { show(); run() }
  window.addEventListener('scroll', onScroll, { passive: true })
  const onVisible = () => { last = 0; run() }
  document.addEventListener('visibilitychange', onVisible)
  const themed = new MutationObserver(() => { tone(); show(true) })
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  still.addEventListener('change', redo)
  // a leaf the pointer brushes swings the way the pointer was going
  const onMove = (e) => {
    if (e.pointerType !== 'mouse' || still.matches) return
    const o = page.getBoundingClientRect()
    const [x, y] = [e.clientX - o.left, e.clientY - o.top]
    for (const l of leaves) {
      const [cx, cy] = [l.x + Math.cos(l.turn) * l.size * 0.4, l.y + Math.sin(l.turn) * l.size * 0.4]
      if (l.tone === GHOST || Math.hypot(cx - x, cy - y) > l.size * 0.62) continue
      const push = Math.cos(l.turn) * e.movementY - Math.sin(l.turn) * e.movementX
      l.speed = clamp(l.speed + push * 0.00006, -0.0022, 0.0022)
      run()
    }
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  return {
    stop() {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      resized.disconnect()
      themed.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisible)
      still.removeEventListener('change', redo)
      tiles.forEach((t) => t.el?.remove())
    },
  }
}
