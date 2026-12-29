// The skyline on the US stocks page (#/us-stocks), drawn in dots: a building for
// every month money went in, as big as that money is worth now. About half its
// windows are lit when it's worth what it cost, more in profit and fewer in a
// loss. A buy that's waiting for its units is still being built, under a crane.
//
// When the months no longer fit, the oldest years become towers behind the
// others, so the city keeps growing and never has an empty place in it.
//
// planCity() decides what stands where and is a plain function. startSkyline()
// draws it, and moves only when something changes, a window goes on or off, or
// a crane swings. It stops when it's off screen or motion is reduced.

const TAU = Math.PI * 2
const GROUND = 0.85 // how far down the ground is, with water below it
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
const part = (t, from, to) => { const v = clamp((t - from) / (to - from), 0, 1); return v * v * (3 - 2 * v) }
const mix = (a, b, t) => a + (b - a) * t
// The same number for the same place on every visit.
const luck = (...at) => { let h = 2166136261; for (const n of at) { h ^= n + 0x9e37; h = Math.imul(h, 16777619); h ^= h >>> 13 } return ((h >>> 0) % 9973) / 9973 }

// How many windows are lit: about half at break even, and most by +50%.
const litFor = (b) => (b.put > 0 ? 0.52 + 0.44 * Math.tanh((b.worth / b.put - 1) * 2.4) : 0.96)
const SUMS = ['put', 'putR', 'worth', 'worthR', 'waiting']
const together = (all, id, name) => ({ id, name, ...Object.fromEntries(SUMS.map((k) => [k, all.reduce((t, m) => t + m[k], 0)])) })

// `months` is what book() gives, oldest first, and the size is in pixels. What
// it returns is counted in dots: across from the middle, and up from the ground.
// `alone` is for one building on its own, in the form.
export function planCity(months, width, height, alone = false) {
  const small = width < 420
  const most = small ? 14 : 24 // buildings that fit in front
  const front = months.map((m) => ({ ...m, id: m.ym, name: m.ym }))
  const years = []
  while (front.length > most) {
    const year = front[0].ym.slice(0, 4)
    const n = front.findIndex((m) => m.ym.slice(0, 4) !== year)
    if (n < 0) break
    years.push(together(front.splice(0, n), year, year))
  }
  // so many years that they'd be thinner than a dot stand together
  const each = Math.ceil(years.length / (small ? 16 : 28))
  const back = []
  for (let i = 0; i < years.length; i += each) {
    const some = years.slice(i, i + each)
    back.push(each === 1 ? some[0] : together(some, some[0].id, `${some[0].id} to ${some.at(-1).id}`))
  }

  const n = front.length
  const wide = n <= 3 ? 9 : n <= 7 ? 7 : n <= 14 ? 5 : 4
  const gap = n <= 7 ? 2 : 1
  // Twice the money is twice the building: mostly taller, and a little wider, so
  // a big month doesn't flatten the others.
  const tallest = Math.max(...front.map((b) => b.worth), 1)
  const widths = front.map((b, i) => Math.max(3, Math.round(wide * (b.worth / tallest) ** 0.3) + (wide > 4 && n > 1 ? Math.round(luck(i, 3) * 2) - 1 : 0)))
  const across = widths.reduce((t, w) => t + w + gap, -gap)
  // The view moves back as the city gets wider.
  const pitch = alone ? width / 15 : clamp((width * (small ? 0.94 : 0.62 + Math.min(0.3, n * 0.025))) / Math.max(1, across), small ? 4.4 : 5, small ? 9 : 11.5)
  const sky = Math.floor((height * (alone ? 0.94 : GROUND)) / pitch) // dots from the ground to the top
  const span = Math.floor(width / pitch)

  const items = []
  const stand = (all, sizes, space, top, far) => {
    const max = Math.max(...all.map((b) => b.worth), 1)
    let x = -Math.round(sizes.reduce((t, w) => t + w + space, -space) / 2)
    all.forEach((b, i) => {
      const seed = Number(b.id.replace('-', '')) || i
      items.push({
        ...b, x, w: sizes[i], h: Math.max(4, Math.round((b.worth / max) ** 0.7 * top)), far, seed, lit: litFor(b), built: b.worth > 0 ? 1 - clamp(b.waiting / b.worth, 0, 1) : 1,
        style: Math.floor(luck(seed, 11) * 3), roof: Math.floor(luck(seed, 23) * 6),
      })
      x += sizes[i] + space
    })
  }
  if (back.length) {
    const space = back.length > 14 ? 0 : 1
    const w = clamp(Math.floor((span * 0.94) / back.length) - space, 2, 9)
    stand(back, back.map(() => w), space, sky - 5, true)
  }
  if (n) stand(front, widths, gap, Math.round(sky * (alone ? 0.66 : back.length ? 0.42 : 0.46 + Math.min(0.38, (n - 1) * 0.045))), false)
  return { items, pitch, alone }
}

// What a building is made of at one dot: 0 for nothing, 2 a dark window, 3 a lit
// one, 4 steel. `r` counts up from the ground.
function dotOf(b, c, r, flips) {
  const { w, h, seed, roof } = b
  const done = Math.round(h * b.built)
  if (r >= done) { // still being built
    const post = c === 0 || c === w - 1 || (w > 6 && c === Math.floor(w / 2))
    return post || (r - done) % 4 === 0 || r === h - 1 ? 4 : 0
  }
  const down = h - 1 - r // from the top, which steps in, slopes or stays flat
  if (b.built === 1 && h > 7 && w > 3 && down < 5) {
    const edge = Math.min(c, w - 1 - c)
    if ((roof === 1 && down < 2 && edge < 1) || (roof === 2 && down < (w - 1 - c) / 2) || (roof === 3 && down < c / 2) || (roof === 4 && w > 4 && down < 4 && edge < (down < 2 ? 2 : 1))) return 0
  }
  const pick = b.style === 1 ? luck(seed, r, 7) * 0.72 + luck(seed, r, c) * 0.28 // floor by floor
    : b.style === 2 ? luck(seed, c, 5) * 0.6 + luck(seed, r, c) * 0.4 // column by column
      : luck(seed, r, c)
  return pick < b.lit !== flips.has(`${b.id} ${c} ${r}`) ? 3 : 2
}

const TREES = [
  ['.o.', 'ooo', 'ooo', '.t.'],
  ['..o..', '.ooo.', '.ooo.', 'ooooo', '..t..'],
  ['.oo.', 'oooo', 'oooo', '.tt.', '.tt.'],
  ['oo', 'oo', 'tt'],
]
// a disc with a bite out of it
const MOON = Array.from({ length: 81 }, (_, i) => [(i % 9) - 4, Math.floor(i / 9) - 4]).filter(([x, y]) => x * x + y * y < 18 && (x - 2.2) ** 2 + (y + 1.2) ** 2 > 12)

function paintCity(ctx, { items, pitch, alone }, width, height, tones, { flips, swing, picked }) {
  const size = pitch * 0.34
  const ground = height * (alone ? 0.94 : GROUND)
  const water = Math.floor((height - ground) / pitch)
  const half = Math.floor(width / 2 / pitch)
  const paths = {}
  const at = (tone, x, y, radius) => {
    const p = (paths[tone] ||= new Path2D())
    p.moveTo(x + radius, y)
    p.arc(x, y, radius, 0, TAU)
  }
  const taken = new Set() // where something stands already
  const place = (c, r) => (c + 500) * 1000 + r
  const dot = (tone, c, r, k = 1) => { taken.add(place(c, r)); at(tone, width / 2 + (c + 0.5) * pitch, ground - (r + 0.5) * pitch, size * k) }
  // On the water a dot is a short dash, and further down there are fewer.
  const wet = (tone, c, r) => {
    if (alone || r >= water - 1 || luck(c, r, 77) < (r / water) * 0.75) return
    const x = width / 2 + (c + 0.5 + (luck(r, 9) - 0.5) * 0.9) * pitch
    const y = ground + (r + 1.6) * pitch
    const p = (paths[tone] ||= new Path2D())
    p.moveTo(x - size, y)
    p.lineTo(x + size, y)
  }

  // What's in front hides what's behind it, sky and all.
  for (const b of [...items].sort((a, z) => a.far - z.far)) {
    const h = Math.round(b.h)
    const x = Math.round(b.x)
    for (let c = 0; c < b.w; c++) for (let r = 0; r < h; r++) {
      if (taken.has(place(x + c, r))) continue
      taken.add(place(x + c, r))
      const what = dotOf({ ...b, h }, c, r, flips)
      if (!what) continue
      const tone = what === 4 ? 'steel' : b.far ? (what === 3 ? 'far-lit' : 'far-dark') : what === 3 ? (luck(b.seed, c, r, 4) > 0.86 ? 'glow' : 'lit') : 'dark'
      dot(tone, x + c, r, what === 4 ? 0.74 : 1)
      if (!b.far && r < water * 1.4) wet(what === 3 ? 'wet-lit' : 'wet-dark', x + c, Math.round(r * 0.8))
    }
    // a dark edge, so the ones in front stand clear of the towers
    if (!b.far) for (let c = -1; c <= b.w; c++) for (let r = 0; r <= h; r++) taken.add(place(x + c, r))
    // a mast on some roofs, and a crane over whatever isn't finished
    const mid = x + Math.floor(b.w / 2)
    if (b.built === 1 && b.roof === 5 && b.up) for (let r = 0; r < 3; r++) dot(b.far ? 'far-dark' : 'dark', mid, h + r, 0.7)
    if (b.built < 1 && b.up) {
      const top = h + (alone ? 2 : 5)
      const reach = alone ? Math.min(b.w, 6) : b.w + 3
      for (let r = h; r <= top + 1; r++) dot('crane', mid, r, 0.8)
      for (let c = -reach; c <= 3; c++) dot('crane', mid + c, top, 0.8)
      dot('crane', mid + 3, top - 1)
      const hook = mid - 2 - Math.round((reach - 3) * (0.5 + 0.5 * Math.sin(swing)))
      for (let r = 1; r < (alone ? 2 : 4); r++) dot('crane', hook, top - r, 0.5)
    }
  }

  // the sky, wherever nothing stands in front of it
  const clear = (x, y) => !taken.has(place(Math.floor((x - width / 2) / pitch), Math.floor((ground - y) / pitch)))
  const far = (tone, x, y, radius) => { if (clear(x, y)) at(tone, x, y, radius) }
  if (!alone) {
    for (let i = 0; i < width / 14; i++) far('star', Math.round((luck(i, 1) * width) / 8) * 8, Math.round((luck(i, 2) * ground * 0.62) / 8) * 8 + 4, 1 + luck(i, 3) * 1.1)
    for (const [x, y] of MOON) far('moon', width * 0.89 + x * 5, height * 0.15 + y * 5, 1.75)
  }

  // the ground, lit under the building being read, with trees where there's room
  const under = items.find((b) => b.id === picked)
  for (let c = -half; c < half; c++) {
    const here = under && c >= Math.round(under.x) && c < Math.round(under.x) + under.w
    dot(here ? 'glow' : 'ground', c, -1, here ? 0.95 : 0.62)
  }
  const busy = (c) => c >= half - 1 || items.some((b) => !b.far && c >= Math.round(b.x) - 1 && c <= Math.round(b.x) + b.w)
  for (let c = 1 - half; !alone && c < half - 2;) {
    const tree = TREES[Math.floor(luck(c, 31) * TREES.length)]
    const across = [...tree[0]].map((_, i) => c + i)
    if (luck(c, 17) > 0.62 || across.some(busy)) { c += 1; continue }
    tree.forEach((row, i) => {
      const r = tree.length - 1 - i
      for (const [x, o] of [...row].entries()) if (o !== '.') { dot(o === 't' ? 'ground' : 'tree', c + x, r, 0.86); if (r < 3) wet('wet-dark', c + x, r) }
    })
    c += across.length + 1 + Math.floor(luck(c, 41) * 4)
  }

  ctx.lineCap = 'round'
  ctx.lineWidth = size * 1.1
  for (const [tone, path] of Object.entries(paths)) {
    if (tone.startsWith('wet')) { ctx.strokeStyle = tones[tone]; ctx.stroke(path) } else { ctx.fillStyle = tones[tone]; ctx.fill(path) }
  }
}

// The colours come from the stylesheet (--us-…), so the picture follows Matrix,
// disco and the visitor's own colour like everything else.
const TONES = ['lit', 'glow', 'dark', 'far-lit', 'far-dark', 'steel', 'crane', 'ground', 'tree', 'star', 'moon', 'wet-lit', 'wet-dark']
function tonesOf(el) {
  const probe = document.createElement('i')
  probe.style.cssText = 'position:absolute;visibility:hidden'
  el.appendChild(probe)
  const tones = Object.fromEntries(TONES.map((name) => { probe.style.color = `var(--us-${name})`; return [name, getComputedStyle(probe).color] }))
  probe.remove()
  return tones
}

// What anyone could see of a plan. A price that moves a little changes nothing.
const looks = ({ pitch, items }) => JSON.stringify([pitch, items.map((b) => [b.id, b.x, b.w, b.h, b.built, Math.round(b.lit * 60)])])

const RISE = 1500 // from the ground to the last window
export function startSkyline(canvas, { alone = false, months: first = [] } = {}) {
  const ctx = canvas.getContext('2d')
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const flips = new Set() // windows that went on or off since they were last counted
  let months = first
  let width = 0
  let height = 0
  let to = planCity(months, 300, 200, alone)
  let from = null // what it's changing from, while it is
  let began = 0
  let onFloor = null
  let picked = null
  let tones = null
  let raf = 0
  let timer = 0
  let onScreen = false

  // The city as it is now: finished, or part of the way from the last one.
  function now(time) {
    const up = { ...to, items: to.items.map((b) => ({ ...b, up: true })) }
    if (!from) return up
    const t = (time - began) / RISE
    if (t >= 1) { from = null; return up }
    const move = part(t, 0, 0.4)
    const rise = part(t, 0.12, 0.72)
    const light = part(t, 0.55, 1)
    return {
      ...to, pitch: mix(from.pitch, to.pitch, move),
      items: to.items.map((b) => {
        const was = from.items.find((a) => a.id === b.id && a.far === b.far)
        const lit = was && was.built === 1 ? was.lit : 0
        return { ...b, x: mix(was ? was.x : b.x, b.x, move), h: mix(was ? was.h : 0, b.h, rise), built: was ? mix(was.built, b.built, rise) : b.built, lit: mix(lit, b.lit, light), up: !!was || rise > 0.9 }
      }),
    }
  }
  function draw(time = performance.now()) {
    if (!width) return
    tones ||= tonesOf(canvas.parentElement)
    ctx.clearRect(0, 0, width, height)
    paintCity(ctx, now(time), width, height, tones, { flips, picked, swing: still.matches ? 0.6 : time / 1600 })
  }
  function frame(time) {
    draw(time)
    if (from) { onFloor?.(clamp((time - began) / RISE / 0.72, 0, 1)); raf = requestAnimationFrame(frame) } else { raf = 0; rest() }
  }
  // Between changes, a window goes on or off now and then, and a crane swings.
  function rest() {
    clearTimeout(timer)
    if (raf || !onScreen || document.hidden || still.matches) return
    const building = to.items.some((b) => b.built < 1)
    timer = setTimeout(() => {
      const b = to.items[Math.floor(Math.random() * to.items.length)]
      if (b && Math.random() < (building ? 0.25 : 1)) {
        const key = `${b.id} ${Math.floor(Math.random() * b.w)} ${Math.floor(Math.random() * b.h)}`
        if (!flips.delete(key)) flips.add(key)
        if (flips.size > Math.min(30, to.items.length * 3)) flips.delete(flips.values().next().value)
      }
      draw()
      rest()
    }, building ? 180 : 700)
  }
  const go = () => { clearTimeout(timer); if (!raf) raf = requestAnimationFrame(frame) }

  function fit() {
    const scale = Math.min(window.devicePixelRatio || 1, 2.5)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    to = planCity(months, width, height, alone)
    from = null
    draw()
  }
  const sized = new ResizeObserver(fit)
  sized.observe(canvas)
  const seen = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) rest(); else clearTimeout(timer) })
  seen.observe(canvas)
  const themed = new MutationObserver(() => { tones = null; if (!raf) draw() })
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  const calm = () => { from = null; draw(); rest() }
  still.addEventListener('change', calm)
  document.addEventListener('visibilitychange', rest)
  fit()

  return {
    // Shows other months. New ones rise from the ground, and `floor` hears how
    // far up they are, from 0 to 1. Without it, only their prices changed.
    set(next, floor = null) {
      const was = now(performance.now())
      const seen = looks(to)
      months = next
      to = planCity(months, width, height, alone)
      if (!floor && seen === looks(to)) return
      if (floor) flips.clear()
      if (still.matches || !width || document.hidden) { from = null; floor?.(1); draw(); rest(); return }
      from = was
      began = performance.now()
      onFloor = floor
      go()
    },
    // The building at a point on the canvas, or the nearest one to its side.
    at(x, y) {
      const c = (x - width / 2) / to.pitch
      const r = (height * GROUND - y) / to.pitch
      const inside = (b) => c >= b.x - 0.5 && c < b.x + b.w + 0.5 && r < b.h + 2
      return to.items.find((b) => !b.far && inside(b)) || to.items.find((b) => b.far && inside(b)) || null
    },
    pick(id) { if (id !== picked) { picked = id; if (!raf) draw() } },
    // Where a building stands, in pixels from the left edge.
    middle(id) { const b = to.items.find((a) => a.id === id); return b ? width / 2 + (b.x + b.w / 2) * to.pitch : width / 2 },
    items: () => [...to.items].sort((a, b) => b.far - a.far),
    stop() {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      sized.disconnect()
      seen.disconnect()
      themed.disconnect()
      still.removeEventListener('change', calm)
      document.removeEventListener('visibilitychange', rest)
    },
  }
}
