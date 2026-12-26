// Pictures for the gold album (#/gold): ten engravings, one for each set of
// ten coins, drawn as rows of characters like the ones in Dots.jsx, and the
// painter that puts them on a coin at any size and angle.

// Things from home, from a lamp to the sun. `o` is a dot.
export const SETS = [
  { name: 'Diya', rows: [
    '.......o.......',
    '......ooo......',
    '......ooo......',
    '.....oo.oo.....',
    '.....o...o.....',
    '.....oo.oo.....',
    '......ooo......',
    '...............',
    'o.....ooo.....o',
    'ooooooooooooooo',
    '.ooooooooooooo.',
    '..ooooooooooo..',
    '....ooooooo....',
    '......ooo......',
    '....ooooooo....',
  ] },
  { name: 'Lotus', rows: [
    '.......o.......',
    '......ooo......',
    '..o..oo.oo..o..',
    '..oo.o...o.oo..',
    '..o.oo...oo.o..',
    'o.o..o...o..o.o',
    'oooo.o...o.oooo',
    'o..oo.o.o.oo..o',
    '.o..o.o.o.o..o.',
    '.oo..o.o.o..oo.',
    '..ooo.ooo.ooo..',
    '....ooooooo....',
    '...............',
    '.ooo..ooo..ooo.',
    'o...oo...oo...o',
  ] },
  { name: 'Mango', rows: [
    '.......ooooo...',
    '.....oo.....o..',
    '....o....oo.o..',
    '...o....o..oo..',
    '..o.....o......',
    '..o......o.....',
    '.o...oo...o....',
    '.o..oooo...o...',
    '.o..ooooo...o..',
    '.o..ooooo...o..',
    '.o...oooo...o..',
    '..o...oo....o..',
    '..o........o...',
    '...oo....oo....',
    '.....oooo......',
  ] },
  { name: 'Fish', rows: [
    '...............',
    '.....ooo.......',
    '....ooooo.....o',
    '..oooooooo...oo',
    '.ooooooo.oo.ooo',
    'oo.oooo.o.oooo.',
    'ooooooo.oo.ooo.',
    '.oooooo.o.oooo.',
    '..oooooo.oo.ooo',
    '...ooooooo...oo',
    '.....ooo......o',
    '...............',
    '.ooo..ooo..ooo.',
    'o...oo...oo...o',
    '...............',
  ] },
  { name: 'Boat', rows: [
    '.......o.......',
    '.......oo......',
    '.....o.ooo.....',
    '....oo.oooo....',
    '...ooo.oooo....',
    '..oooo.ooooo...',
    '.ooooo.oooooo..',
    '.......o.......',
    'oooooooooooooo.',
    '.oooooooooooo..',
    '..oooooooooo...',
    '...............',
    '.ooo..ooo..ooo.',
    'o...oo...oo...o',
    '...............',
  ] },
  { name: 'Palm', rows: [
    '...ooo...ooo...',
    '.oo...o.o...oo.',
    'o...oooooooo..o',
    '..oo..ooo...o..',
    '.o...ooooo...o.',
    'o...o.oo..o...o',
    '...o..oo...o...',
    '......oo.......',
    '.......oo......',
    '.......oo......',
    '.......oo......',
    '......oo.......',
    '......oo.......',
    '...oooooooo....',
    '.oooooooooooo..',
  ] },
  { name: 'Elephant', rows: [
    '...............',
    '....ooooo......',
    '..ooooooooooo..',
    '.oooooooo.oooo.',
    '.ooooooo.ooo.oo',
    'ooooooo.oooooo.',
    'ooooooo.ooooooo',
    'o.ooooo.oooo.oo',
    'o.oooooo.oo..oo',
    '..oooooooo...oo',
    '..oooooooo..oo.',
    '..ooo..ooo.....',
    '..ooo..ooo.....',
    '..ooo..ooo.....',
    '...............',
  ] },
  { name: 'Marigold', rows: [
    '.....ooooo.....',
    '...oo.....oo...',
    '..o..ooooo..o..',
    '.o..oo...oo..o.',
    '.o..o.ooo.o..o.',
    '.o..o.ooo.o..o.',
    '.o..oo.o.oo..o.',
    '..o..ooooo..o..',
    'o..oo.....oo..o',
    '.o...ooooo...o.',
    '..o....o....o..',
    'o..o...o...o..o',
    '.o..oo.o.oo..o.',
    '..oo..ooo..oo..',
    '....ooooooo....',
  ] },
  { name: 'Temple', rows: [
    '...o.o.o.o.o...',
    '...ooooooooo...',
    '....o.o.o.o....',
    '...ooooooooo...',
    '...o.o.o.o.o...',
    '..ooooooooooo..',
    '..o.o.o.o.o.o..',
    '.ooooooooooooo.',
    '.o.o.o.o.o.o.o.',
    '.ooooooooooooo.',
    '.oooo.....oooo.',
    '.ooo..ooo..ooo.',
    '.ooo.ooooo.ooo.',
    'ooooooooooooooo',
    '...............',
  ] },
  { name: 'Sun', rows: [
    '.......o.......',
    '....oo.o.oo....',
    '..o..o.o.o..o..',
    '...o.......o...',
    '.o....ooo....o.',
    '.oo..ooooo..oo.',
    '....ooooooo....',
    'ooo.ooooooo.ooo',
    '....ooooooo....',
    '.oo..ooooo..oo.',
    '.o....ooo....o.',
    '...o.......o...',
    '..o..o.o.o..o..',
    '....oo.o.oo....',
    '.......o.......',
  ] },
]

// The back: one gram, and the hallmark for its purity.
const BACKS = {
  22: [
    '...............',
    '....oo...oooo..',
    '...ooo..oo.oo..',
    '....oo..oo.oo..',
    '....oo..oo.oo..',
    '....oo...oooo..',
    '...oooo....oo..',
    '........oooo...',
    '...............',
    '..ooo.oo..ooo..',
    '..o.o..o..o....',
    '..ooo..o..ooo..',
    '....o..o..o.o..',
    '..ooo.ooo.ooo..',
    '...............',
  ],
  24: [
    '...............',
    '....oo...oooo..',
    '...ooo..oo.oo..',
    '....oo..oo.oo..',
    '....oo..oo.oo..',
    '....oo...oooo..',
    '...oooo....oo..',
    '........oooo...',
    '...............',
    '..ooo.ooo.ooo..',
    '..o.o.o.o.o.o..',
    '..ooo.ooo.ooo..',
    '....o...o...o..',
    '..ooo.ooo.ooo..',
    '...............',
  ],
}

// Numbers for the milestone badges, five dots tall.
export const NUMBERS = {
  25: ['ooo.ooo', '..o.o..', 'ooo.ooo', 'o.....o', 'ooo.ooo'],
  50: ['ooo.ooo', 'o...o.o', 'ooo.o.o', '..o.o.o', 'ooo.ooo'],
  75: ['ooo.ooo', '..o.o..', '..o.ooo', '.o....o', '.o..ooo'],
  100: ['oo..ooo.ooo', '.o..o.o.o.o', '.o..o.o.o.o', '.o..o.o.o.o', 'ooo.ooo.ooo'],
}

// The dots of a drawing, as points around its middle, 1 being half its width.
function dotsOf(rows) {
  const w = Math.max(...rows.map((r) => r.length))
  const out = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === 'o') out.push([(x - (w - 1) / 2) / (w / 2), (y - (rows.length - 1) / 2) / (w / 2), x, y])
  })
  return out
}

const TAU = Math.PI * 2
const REST = -0.5 // where the light sits on a coin lying still
const engraved = SETS.map((s) => dotsOf(s.rows))
const hallmarked = { 22: dotsOf(BACKS[22]), 24: dotsOf(BACKS[24]) }

// ── The painter ────────────────────────────────────────────────────────────
// `tone` holds the gold colours read from the stylesheet (see toneOf), so a
// coin follows light, dark, Matrix and disco like everything else.
export function toneOf(el) {
  const probe = document.createElement('i')
  probe.style.cssText = 'position:absolute;visibility:hidden'
  el.appendChild(probe)
  const read = (name) => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color }
  const tone = {
    face: read('--k-gold'), lit: read('--k-gold-lit'), deep: read('--k-gold-deep'), edge: read('--k-gold-edge'),
  }
  probe.remove()
  tone.id = Object.values(tone).join()
  return tone
}

function dots(ctx, list, R, size, shift) {
  ctx.beginPath()
  for (const [x, y] of list) {
    ctx.moveTo(x * R + shift + size, y * R + shift)
    ctx.arc(x * R + shift, y * R + shift, size, 0, TAU)
  }
  ctx.fill()
}

// One side of a coin, flat, centred on 0,0.
function paintFace(ctx, R, tone, { set, karat, back }) {
  // rim: lit from the top left
  const rim = ctx.createLinearGradient(-R * 0.7, -R * 0.7, R * 0.7, R * 0.7)
  rim.addColorStop(0, tone.lit)
  rim.addColorStop(0.45, tone.face)
  rim.addColorStop(1, tone.edge)
  ctx.fillStyle = rim
  ctx.beginPath()
  ctx.arc(0, 0, R, 0, TAU)
  ctx.fill()
  // field: sunk a little, so its light falls the other way
  const field = ctx.createLinearGradient(-R * 0.6, -R * 0.7, R * 0.6, R * 0.7)
  field.addColorStop(0, tone.edge)
  field.addColorStop(0.16, tone.face)
  field.addColorStop(1, tone.face)
  ctx.fillStyle = field
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.9, 0, TAU)
  ctx.fill()

  // beads around the edge, fewer on a small coin so they stay round
  const beads = R > 60 ? 48 : R > 34 ? 36 : 28
  ctx.fillStyle = tone.deep
  ctx.globalAlpha = 0.55
  ctx.beginPath()
  for (let i = 0; i < beads; i++) {
    const a = (i / beads) * TAU
    const x = Math.cos(a) * R * 0.81
    const y = Math.sin(a) * R * 0.81
    const s = (R * 0.81 * TAU) / beads / 4.6
    ctx.moveTo(x + s, y)
    ctx.arc(x, y, s, 0, TAU)
  }
  ctx.fill()
  ctx.globalAlpha = 1

  // each dot is a dimple: a lit lower edge, then the dark of the hole
  const list = back ? hallmarked[karat] : engraved[set]
  const size = ((0.62 * R * 2) / 15) * 0.4
  const lip = Math.max(0.5, size * 0.32)
  ctx.fillStyle = tone.lit
  dots(ctx, list, 0.62 * R, size, lip)
  ctx.fillStyle = tone.deep
  dots(ctx, list, 0.62 * R, size, 0)
}

// Two slanted bands of light. `at` runs from -1 to 1 across the coin.
function paintGlint(ctx, R, tone, at, strength) {
  if (strength <= 0) return
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.985, 0, TAU)
  ctx.clip()
  ctx.rotate(0.5)
  ctx.fillStyle = tone.lit
  ctx.globalAlpha *= strength
  const x = at * R * 1.5
  ctx.fillRect(x - R * 0.17, -R * 1.5, R * 0.34, R * 3)
  ctx.fillRect(x + R * 0.27, -R * 1.5, R * 0.09, R * 3)
  ctx.restore()
}

// Faces are painted once per size and colour, then copied.
const sprites = new Map()
function sprite(px, tone, set, karat, back, glint) {
  const id = `${px}|${set}|${karat}|${back ? 1 : 0}|${glint ? 1 : 0}|${tone.id}`
  let c = sprites.get(id)
  if (c) return c
  if (sprites.size > 160) sprites.clear()
  c = document.createElement('canvas')
  c.width = c.height = px
  const ctx = c.getContext('2d')
  ctx.translate(px / 2, px / 2)
  const R = px / 2 - 1
  paintFace(ctx, R, tone, { set, karat, back })
  if (glint) paintGlint(ctx, R, tone, REST, 0.36)
  sprites.set(id, c)
  return c
}

// Draws a coin of radius r at x,y (CSS pixels; `scale` is the canvas's pixel
// ratio). `turn` is how far it has spun about its upright axis, 0 facing us;
// `light` slides the shine along; `grow` scales a coin that is otherwise at
// rest. `loose` is for coins whose size keeps changing: they're copied from
// one of a few paintings instead of getting a new one every frame.
export function drawCoin(ctx, tone, { x, y, r, turn = 0, set = 0, karat = 22, scale = 1, light = 0, grow = 1, loose = false }) {
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const facing = Math.abs(c)
  const lying = Math.abs(s) < 0.001
  const back = c < 0
  const want = r * 2 * scale
  const px = !loose && lying ? Math.round(want) + 2 : want > 260 ? 640 : want > 120 ? 256 : 128
  const face = sprite(px, tone, set, karat, back, lying && !light)
  const w = Math.max(facing, 0.015)
  ctx.save()
  ctx.translate(x, y)
  if (grow !== 1) ctx.scale(grow, grow)
  if (!lying) {
    const half = r * 0.085 * s // half the coin's thickness, seen from here
    const rx = r * w
    const near = back ? -half : half
    // the edge: everything between the far rim and the near one
    ctx.fillStyle = tone.edge
    ctx.beginPath()
    ctx.ellipse(-near, 0, rx, r, 0, 0, TAU)
    ctx.ellipse(near, 0, rx, r, 0, 0, TAU)
    ctx.rect(-Math.abs(near), -r, Math.abs(near) * 2, r * 2)
    ctx.fill()
    if (r > 20) {
      // reeds across it
      const side = near > 0 ? -1 : 1
      const n = r > 70 ? 34 : 18
      const alpha = ctx.globalAlpha
      ctx.strokeStyle = tone.deep
      ctx.globalAlpha = alpha * 0.5
      ctx.lineWidth = Math.max(0.6, r * 0.012)
      ctx.beginPath()
      for (let i = 1; i < n; i++) {
        const a = (i / n - 0.5) * Math.PI
        const ex = side * rx * Math.cos(a)
        const ey = r * Math.sin(a)
        ctx.moveTo(near + ex, ey)
        ctx.lineTo(-near + ex, ey)
      }
      ctx.stroke()
      ctx.globalAlpha = alpha
    }
    ctx.translate(near, 0)
  }
  ctx.scale(w, 1)
  const pad = r / (px / 2 - 1) // a sprite has a pixel of air around it
  ctx.drawImage(face, -r - pad, -r - pad, (r + pad) * 2, (r + pad) * 2)
  if (!lying || light) {
    // the light slides across as it turns, and flashes as it faces us
    const at = REST + Math.atan2(s, facing) * (back ? -1 : 1) * 1.15 + light
    paintGlint(ctx, r, tone, at, 0.36 * facing + (facing > 0.9 ? (facing - 0.9) * 2.4 : 0))
    if (facing < 1) {
      ctx.globalAlpha *= (1 - facing) * 0.4
      ctx.fillStyle = tone.edge
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, TAU)
      ctx.fill()
    }
  }
  ctx.restore()
}
