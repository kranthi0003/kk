// Pictures for the Bitcoin page (#/bitcoin) and the painter for its blocks. The
// drawings are rows of characters, `o` for a dot, like the gold album's in
// goldArt.js, and the colours come from the same place (toneOf there reads
// them from the stylesheet, where this page makes its metal orange).
import { toneOf } from './goldArt'

// One picture for each year of the plan, from holding your own keys to the
// moon. Twelve monthly blocks finish it.
export const YEARS = [
  { name: 'Key', rows: [
    '.....ooooo.....',
    '...ooooooooo...',
    '..oooo...oooo..',
    '..ooo.....ooo..',
    '..ooo.....ooo..',
    '..oooo...oooo..',
    '...ooooooooo...',
    '.....ooooo.....',
    '......ooo......',
    '......ooo......',
    '......ooooooo..',
    '......ooooooo..',
    '......ooo......',
    '......ooooo....',
    '......ooooo....',
  ] },
  { name: 'Pickaxe', rows: [
    '...oooooooo....',
    '..oooooooooo.oo',
    '.ooo....oooooo.',
    'oo.......ooooo.',
    'o.......oooooo.',
    '.......ooo.oooo',
    '......ooo...ooo',
    '.....ooo....ooo',
    '....ooo......oo',
    '...ooo.......oo',
    '..ooo........oo',
    '.ooo........oo.',
    'ooo.........o..',
    'oo.............',
    '...............',
  ] },
  { name: 'Cube', rows: [
    '.......o.......',
    '.....ooooo.....',
    '...ooooooooo...',
    '.ooooooooooooo.',
    '...ooooooooo...',
    'oo...ooooo...oo',
    'oooo...o...oooo',
    'oooooo...oooooo',
    'ooooooo.ooooooo',
    'ooooooo.ooooooo',
    'ooooooo.ooooooo',
    '.oooooo.oooooo.',
    '...oooo.oooo...',
    '.....oo.oo.....',
    '...............',
  ] },
  { name: 'Chain', rows: [
    '...............',
    '..ooooo........',
    '.ooooooo.......',
    'oo.....oo......',
    'oo.....oo......',
    'oo.....oo.oooo.',
    'oo...o.oo.ooooo',
    'oo..oo.oo....oo',
    '.oo.oo.o.....oo',
    '..o.oo.......oo',
    '....oo.......oo',
    '....oo.......oo',
    '.....ooooooooo.',
    '......ooooooo..',
    '...............',
  ] },
  { name: 'Bolt', rows: [
    '........oooo...',
    '.......oooo....',
    '......oooo.....',
    '.....oooo......',
    '....oooo.......',
    '...oooo........',
    '..ooooooooooo..',
    '..oooooooooo...',
    '......oooo.....',
    '.....oooo......',
    '.....ooo.......',
    '....ooo........',
    '....oo.........',
    '...oo..........',
    '...o...........',
  ] },
  { name: 'Orange', rows: [
    '.......o..ooo..',
    '.......o.oooo..',
    '.......ooo.....',
    '...oooo.oooo...',
    '..ooooooooooo..',
    '.ooo..oooooooo.',
    '.oo..ooooooooo.',
    'ooo.ooooooooooo',
    'ooooooooooooooo',
    'ooooooooooooooo',
    '.ooooooooooooo.',
    '.ooooooooooooo.',
    '..ooooooooooo..',
    '...ooooooooo...',
    '.....ooooo.....',
  ] },
  { name: 'Sprout', rows: [
    '...............',
    '..........oooo.',
    '........oooooo.',
    '.ooo...ooooooo.',
    '.ooooo.oooooo..',
    '.ooooo.ooooo...',
    '..oooo.ooo.....',
    '...ooo.o.......',
    '.....o.o.......',
    '......oo.......',
    '......oo.......',
    '......oo.......',
    '...oooooooo....',
    '.oooooooooooo..',
    '...............',
  ] },
  { name: 'Tree', rows: [
    '.....ooooo.....',
    '...ooooooooo...',
    '..oooo.oooooo..',
    '.ooooooooo.ooo.',
    '.oo.oooooooooo.',
    'ooooooo.ooooooo',
    'oooooooooooo.oo',
    '.ooo.ooooooooo.',
    '..oooooo.oooo..',
    '....oo.oo.oo...',
    '......ooo......',
    '......ooo......',
    '......ooo......',
    '.....ooooo.....',
    '..ooooooooooo..',
  ] },
  { name: 'Pizza', rows: [
    '..ooooooooooo..',
    '.ooooooooooooo.',
    'ooooooooooooooo',
    'oo...........oo',
    '..ooooooooooo..',
    '..oo..ooooooo..',
    '..oo..oooo..o..',
    '...ooooooo..o..',
    '...ooooooooo...',
    '...oooo..ooo...',
    '....ooo..oo....',
    '....ooooooo....',
    '.....oo.oo.....',
    '......ooo......',
    '.......o.......',
  ] },
  { name: 'Compass', rows: [
    '.....ooooo.....',
    '...ooo...ooo...',
    '..oo.......oo..',
    '.oo.......o.oo.',
    '.o......ooo..o.',
    'oo.....oooo..oo',
    'o.....oooo....o',
    'o....oo.oo....o',
    'o....oooo.....o',
    'oo..oooo.....oo',
    '.o..ooo......o.',
    '.oo.o.......oo.',
    '..oo.......oo..',
    '...ooo...ooo...',
    '.....ooooo.....',
  ] },
  { name: 'Mountain', rows: [
    '.......oooo....',
    '.......ooooo...',
    '.......oooo....',
    '.......o.......',
    '......ooo......',
    '.....ooooo.....',
    '.....oo.oo.....',
    '....o..o..o....',
    '...ooo...ooo...',
    '...oooo.oooo...',
    '..ooooooooooo..',
    '.ooooooooooooo.',
    '.ooooooooooooo.',
    'ooooooooooooooo',
    '...............',
  ] },
  { name: 'Whale', rows: [
    '...oo.oo.......',
    '..o..o..o....o.',
    '.....o.....oo.o',
    '.....o.....oooo',
    '...........oooo',
    '..oooooo....oo.',
    '.oooooooo...oo.',
    'ooooooooooooooo',
    'oo.oooooooooooo',
    'oooooooooooooo.',
    '.....ooooooooo.',
    'oooo..ooooooo..',
    '.oooooooooooo..',
    '...ooooooooo...',
    '...............',
  ] },
  { name: 'Bull', rows: [
    'oo...........oo',
    'oo...........oo',
    'ooo.........ooo',
    '.oooo.ooo.oooo.',
    '..ooooooooooo..',
    '....ooooooo....',
    '.ooooooooooooo.',
    'ooo.o.ooo.o.ooo',
    '...oo.ooo.oo...',
    '...ooooooooo...',
    '....ooooooo....',
    '....oo.o.oo....',
    '....ooooooo....',
    '.....ooooo.....',
    '......ooo......',
  ] },
  { name: 'Hourglass', rows: [
    '.ooooooooooooo.',
    '.ooooooooooooo.',
    '..oo.......oo..',
    '..oo.......oo..',
    '..ooo.ooo.ooo..',
    '...ooooooooo...',
    '....ooooooo....',
    '.....ooooo.....',
    '....oo.o.oo....',
    '...oo..o..oo...',
    '..oo...o...oo..',
    '..oo..ooo..oo..',
    '..oo.ooooo.oo..',
    '.ooooooooooooo.',
    '.ooooooooooooo.',
  ] },
  { name: 'Diamond', rows: [
    '...............',
    '..ooooooooooo..',
    '.oo.ooooooo.oo.',
    'oooo.ooooo.oooo',
    'ooooo.ooo.ooooo',
    '...............',
    'ooooo.ooo.ooooo',
    '.oooo.ooo.oooo.',
    '..ooo.ooo.ooo..',
    '...ooo.o.ooo...',
    '....oo.o.oo....',
    '.....o.o.o.....',
    '......ooo......',
    '.......o.......',
    '...............',
  ] },
  { name: 'Crown', rows: [
    '...............',
    '.......o.......',
    '......ooo......',
    '.o.....o.....o.',
    'ooo...ooo...ooo',
    '.o....ooo....o.',
    '.oo..ooooo..oo.',
    '.ooo.ooooo.ooo.',
    '.ooooooooooooo.',
    '.ooooooooooooo.',
    '..ooooooooooo..',
    '...............',
    '..ooooooooooo..',
    '..ooooooooooo..',
    '...............',
  ] },
  { name: 'Vault', rows: [
    '.ooooooooooooo.',
    'ooooooooooooooo',
    'oo...........oo',
    'oo...ooooo...oo',
    'oo..oo...oo..oo',
    'oo.oo.o.o.oo.oo',
    'oo.o...o...o.oo',
    'oo.o..ooo..o.oo',
    'oo.o...o...o.oo',
    'oo.oo.o.o.oo.oo',
    'oo..oo...oo..oo',
    'oo...ooooo...oo',
    'oo...........oo',
    'ooooooooooooooo',
    '.ooo.......ooo.',
  ] },
  { name: 'Shield', rows: [
    '......ooo......',
    '.ooooooooooooo.',
    '.ooooooooooooo.',
    '.oooooooooo.oo.',
    '.ooooooooo..oo.',
    '.oooooooo..ooo.',
    '.oo.oooo..oooo.',
    '.oo..oo..ooooo.',
    '.ooo....oooooo.',
    '..ooo..oooooo..',
    '..ooooooooooo..',
    '...ooooooooo...',
    '....ooooooo....',
    '......ooo......',
    '.......o.......',
  ] },
  { name: 'Rocket', rows: [
    '.......o.......',
    '......ooo......',
    '.....ooooo.....',
    '.....ooooo.....',
    '....ooo.ooo....',
    '....oo...oo....',
    '....ooo.ooo....',
    '....ooooooo....',
    '..o.ooooooo.o..',
    '.oo.ooooooo.oo.',
    'ooo.ooooooo.ooo',
    'oo...ooooo...oo',
    '......o.o......',
    '.....o.o.o.....',
    '....o..o..o....',
  ] },
  { name: 'Moon', rows: [
    '.....oooo......',
    '...ooooo.....o.',
    '..ooooo.....ooo',
    '.ooooo.......o.',
    '.oooo..........',
    'ooooo...o......',
    'oooo...........',
    'oooo...........',
    'ooooo..........',
    'ooooo.......oo.',
    '.ooooo.....ooo.',
    '.oooooooooooo..',
    '..ooooooooooo..',
    '...ooooooooo...',
    '.....ooooo.....',
  ] },
]

// On the starting stack's blocks, and on the back of all the others.
export const SIGN = [
  '.....oo.oo.....',
  '.....oo.oo.....',
  '..oooooooooo...',
  '..ooooooooooo..',
  '....ooo...ooo..',
  '....ooo...ooo..',
  '....ooo...ooo..',
  '....oooooooo...',
  '....ooooooooo..',
  '....ooo....ooo.',
  '....ooo....ooo.',
  '....ooo....ooo.',
  '..oooooooooooo.',
  '..ooooooooooo..',
  '.....oo.oo.....',
]

// On the blocks that come in with a halving.
export const HALF = [
  '..oo........oo.',
  '.ooo.......ooo.',
  'oooo......ooo..',
  '..oo.....ooo...',
  '..oo....ooo....',
  '..oo...ooo.....',
  'oooooo.oo......',
  '......oo.oooo..',
  '.....oo.oo..oo.',
  '....ooo.....oo.',
  '...ooo.....oo..',
  '..ooo.....oo...',
  '.ooo.....oo....',
  'ooo.....oooooo.',
  'oo......oooooo.',
]

// Digits for the milestones' years, 0 to 9, five dots tall.
const DIGITS = [
  'ooo .o. ooo ooo o.o ooo ooo ooo ooo ooo',
  'o.o oo. ..o ..o o.o o.. o.. ..o o.o o.o',
  'o.o .o. ooo ooo ooo ooo ooo ..o ooo ooo',
  'o.o .o. o.. ..o ..o ..o o.o ..o o.o ..o',
  'ooo ooo ooo ooo ..o ooo ooo ..o ooo ooo',
].map((row) => row.split(' '))
export const digitsOf = (text) => DIGITS.map((row) => [...text].map((c) => row[c]).join('.'))

// The finale: a block for every month, and together they make the sign.
export const SPELL = [
  '.....ooo..ooo......',
  '.....ooo..ooo......',
  '.....ooo..ooo......',
  'ooooooooooooooo....',
  'ooooooooooooooooo..',
  'oooooooooooooooooo.',
  '...ooooo.....ooooo.',
  '...ooooo.....ooooo.',
  '...ooooo.....ooooo.',
  '...oooooooooooooo..',
  '...ooooooooooooo...',
  '...ooooooooooooooo.',
  '...ooooo.....oooooo',
  '...ooooo......ooooo',
  '...ooooo......ooooo',
  'oooooooooooooooooo.',
  'oooooooooooooooooo.',
  'ooooooooooooooo....',
  '.....ooo..ooo......',
  '.....ooo..ooo......',
  '.....ooo..ooo......',
].flatMap((row, y) => [...row].flatMap((c, x) => (c === 'o' ? [{ x, y }] : [])))

const TAU = Math.PI * 2
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)

// The dots of a drawing as points from its middle, 1 being half its width.
const dotsOf = (rows) => rows.flatMap((row, y) => [...row].flatMap((c, x) => (
  c === 'o' ? [[(x - (row.length - 1) / 2) / (row.length / 2), (y - (rows.length - 1) / 2) / (row.length / 2)]] : [])))
const FACES = { sign: dotsOf(SIGN), half: dotsOf(HALF) }
YEARS.forEach((y, i) => { FACES[i] = dotsOf(y.rows) })

// The side of a block: five by five dots, the same left and right, different
// for every block, the way GitHub draws a picture for an account without one.
function printOf(no) {
  if (FACES[`p${no}`]) return FACES[`p${no}`]
  let n = (no + 11) * 2654435761 % 4294967296
  const out = []
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 3; x++) {
      n = (n * 1664525 + 1013904223) % 4294967296
      if (n / 4294967296 < 0.44) continue
      for (const at of x === 2 ? [2] : [x, 4 - x]) for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) out.push([(at * 3 + dx - 6) / 7.5, (y * 3 + dy - 6) / 7.5])
    }
  }
  FACES[`p${no}`] = out
  return out
}

// ── The painter ────────────────────────────────────────────────────────────
// Three materials: Bitcoin, cash set aside, and Bitcoin bought from it.
export function blockTone(el) {
  const metal = toneOf(el)
  const probe = document.createElement('i')
  probe.style.cssText = 'position:absolute;visibility:hidden'
  el.appendChild(probe)
  const read = (name) => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color }
  const cash = { face: read('--k-cash'), lit: read('--k-cash-lit'), edge: read('--k-cash-edge'), deep: read('--k-cash-deep') }
  probe.remove()
  const { face, lit, edge, deep } = metal
  return { ...metal, btc: { face, lit, edge, deep }, cash, dep: { face: edge, lit: face, edge: deep, deep }, id: `${metal.id}|${Object.values(cash).join()}` }
}

function dots(ctx, list, R, size, shift) {
  ctx.beginPath()
  for (const [x, y] of list) {
    ctx.moveTo(x * R + size, y * R + shift)
    ctx.arc(x * R, y * R + shift, size, 0, TAU)
  }
  ctx.fill()
}

// One face, square on, w across.
function paintFace(ctx, w, m, list, small) {
  const rim = ctx.createLinearGradient(0, 0, w, w)
  rim.addColorStop(0, m.lit)
  rim.addColorStop(0.42, m.face)
  rim.addColorStop(1, m.edge)
  ctx.fillStyle = rim
  ctx.fillRect(0, 0, w, w)
  // the field is sunk a little, so its light falls the other way
  const inset = Math.max(1, w * 0.05)
  const field = ctx.createLinearGradient(0, 0, w * 0.86, w)
  field.addColorStop(0, m.edge)
  field.addColorStop(0.14, m.face)
  field.addColorStop(1, m.face)
  ctx.fillStyle = field
  ctx.beginPath()
  ctx.roundRect(inset, inset, w - inset * 2, w - inset * 2, w * 0.05)
  ctx.fill()
  if (!small) {
    // beads around the edge
    const n = 17
    const at = w * 0.105
    const step = (w - at * 2) / (n - 1)
    ctx.fillStyle = m.deep
    ctx.globalAlpha = 0.5
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      for (const [bx, by] of i === 0 || i === n - 1 ? [[i, 0], [i, n - 1]] : [[i, 0], [i, n - 1], [0, i], [n - 1, i]]) {
        ctx.moveTo(at + bx * step + step * 0.2, at + by * step)
        ctx.arc(at + bx * step, at + by * step, step * 0.2, 0, TAU)
      }
    }
    ctx.fill()
    ctx.globalAlpha = 1
  }
  if (!list) return
  // each dot is a dimple: a lit lower edge, then the dark of the hole
  const R = w * (small ? 0.385 : 0.32)
  const size = (R * 2 / 15) * (small ? 0.43 : 0.4)
  ctx.save()
  ctx.translate(w / 2, w / 2)
  ctx.fillStyle = m.lit
  dots(ctx, list, R, size, Math.max(0.5, size * 0.34))
  ctx.fillStyle = m.deep
  dots(ctx, list, R, size, 0)
  ctx.restore()
}

// Faces are painted once per size and colour, then copied.
const sprites = new Map()
function sprite(px, tone, material, face, small) {
  const id = `${px}|${material}|${face}|${small ? 1 : 0}|${tone.id}`
  let c = sprites.get(id)
  if (c) return c
  if (sprites.size > 220) sprites.clear()
  c = document.createElement('canvas')
  c.width = c.height = px
  const list = typeof face === 'string' && face.startsWith('p') ? printOf(Number(face.slice(1))) : FACES[face]
  paintFace(c.getContext('2d'), px, tone[material], list, small)
  sprites.set(id, c)
  return c
}

// How high a month's money reaches in its block, 1 being the top of the slot.
// Anything over that is squeezed, so a doubled month stands a little taller.
const reach = (t) => (t <= 1 ? t : 1 + 0.2 * (1 - Math.exp((1 - t) * 1.4)))

// The layers in a block from the bottom up: [material, from, to]. A little is
// always enough to see.
function layersOf({ btc = 1, cash = 0, dep = 0 }) {
  const out = []
  let sum = 0
  let at = 0
  for (const [material, share] of [['btc', btc], ['cash', cash], ['dep', dep]]) {
    if (!(share > 0)) continue
    sum += share
    const to = Math.max(at + 0.075, reach(sum > 0.985 && sum < 1 ? 1 : sum))
    out.push([material, at, to])
    at = to
  }
  return out
}

// In its slot a block sits nearly square on; the bigger it's drawn, the more
// it turns to show itself.
function poseOf(r) {
  const k = ease(clamp((r - 24) / 56, 0, 1))
  return { yaw: mix(-0.15, -0.6, k), pitch: mix(0.17, 0.4, k) }
}

// Draws a block in a square of half-width r around x,y (CSS pixels; `scale` is
// the canvas's pixel ratio). `turn` is how far it has spun about its upright
// axis, `light` slides the shine along, and `grow` scales one that's otherwise
// at rest. `btc`, `cash` and `dep` say how full it is (see monthsOf), `face` is
// its picture and `no` its number. `loose` is for blocks whose size keeps
// changing: they're copied from one of a few paintings.
export function drawBlock(ctx, tone, { x, y, r, turn = 0, light = 0, grow = 1, scale = 1, loose = false, face = 0, no = 1, btc = 1, cash = 0, dep = 0 }) {
  const { yaw, pitch } = poseOf(r)
  const wide = Math.cos(yaw) + Math.abs(Math.sin(yaw))
  const s = r / Math.max(wide, Math.cos(pitch) + Math.sin(pitch) * wide)
  const small = r < 30
  const lean = Math.sin(pitch)
  const up = Math.cos(pitch)
  const a = yaw + turn
  const want = s * 2 * scale
  const px = loose ? (want > 230 ? 480 : want > 100 ? 220 : 96) : Math.max(8, Math.round(want))
  const layers = layersOf({ btc, cash, dep })
  const top = layers.length ? layers[layers.length - 1][2] : 0
  const base = ctx.globalAlpha
  // a point of the block, each way from -1 to 1 (height from 0 to 1), on the canvas
  const at = (bx, h, bz) => {
    const px3 = bx * Math.cos(a) + bz * Math.sin(a)
    const pz = -bx * Math.sin(a) + bz * Math.cos(a)
    return [px3 * s, (pz * lean - (h * 2 - 1) * up) * s, pz * up + (h * 2 - 1) * lean]
  }

  ctx.save()
  ctx.translate(x, y)
  if (grow !== 1) ctx.scale(grow, grow)

  // the empty part of a big one, as a frame of dots: what's behind goes first
  const frame = !small && top < 0.97 ? frameOf(at, top) : null
  if (frame) paintFrame(ctx, tone, frame.filter((d) => d[2] < 0), r, base * 0.4)

  for (let k = 0; k < 4; k++) {
    const n = a + (k * Math.PI) / 2
    const facing = Math.cos(n)
    if (facing < 0.012) continue
    const side = Math.sin(n)
    const pic = k === 0 ? face : k === 2 ? 'sign' : small ? 'plain' : `p${no}`
    // lit from the upper left
    const shade = clamp((0.68 - (0.62 * facing - 0.52 * side)) / 1.05, 0, 1)
    ctx.save()
    ctx.transform(facing, -side * lean, 0, up, (side - facing) * s, (facing + side) * lean * s + up * s)
    // from here one face is a flat square: 2s wide, its bottom edge at 0
    const w = s * 2
    for (const [material, from, to] of layers) {
      const cut = Math.min(to, 1)
      if (cut > from) {
        const img = sprite(px, tone, material, material === 'dep' ? 'plain' : pic, small)
        ctx.drawImage(img, 0, (1 - cut) * px, px, (cut - from) * px, 0, -cut * w, w, (cut - from) * w)
      }
      if (to > 1) {
        ctx.fillStyle = tone[material].face
        ctx.fillRect(0, -to * w, w, (to - Math.max(1, from)) * w)
        ctx.fillStyle = tone[material].deep
        ctx.fillRect(0, -Math.max(1, from) * w, w, Math.max(0.5, w * 0.018))
      }
      if (shade > 0.02) {
        ctx.globalAlpha = base * shade * 0.7
        ctx.fillStyle = tone[material].edge
        ctx.fillRect(0, -to * w, w, (to - from) * w)
        ctx.globalAlpha = base
      }
    }
    // two slanted bands of light, brightest as a face comes square to us
    const glow = 0.3 * facing + (facing > 0.93 && turn ? (facing - 0.93) * 3.4 : 0)
    if (top > 0 && glow > 0.03 && k !== 1) {
      ctx.beginPath()
      ctx.rect(0, -top * w, w, top * w)
      ctx.clip()
      ctx.transform(1, 0, -0.55, 1, 0, 0)
      ctx.globalAlpha = base * glow
      ctx.fillStyle = tone.btc.lit
      const lx = w * (-0.16 + light * 0.9 + side * 0.8)
      ctx.fillRect(lx, -w * 1.3, w * 0.2, w * 1.4)
      ctx.fillRect(lx + w * 0.27, -w * 1.3, w * 0.055, w * 1.4)
    }
    ctx.restore()
  }

  // the top
  if (layers.length) {
    const m = tone[layers[layers.length - 1][0]]
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([bx, bz]) => at(bx, top, bz))
    ctx.beginPath()
    corners.forEach(([cx, cy], i) => (i ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy)))
    ctx.closePath()
    ctx.fillStyle = m.face
    ctx.fill()
    ctx.globalAlpha = base * 0.72
    ctx.fillStyle = m.lit
    ctx.fill()
    ctx.globalAlpha = base
    if (!small) {
      ctx.fillStyle = m.edge
      ctx.beginPath()
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 5; j++) {
          const [cx, cy] = at(-0.64 + i * 0.32, top, -0.64 + j * 0.32)
          const d = r * 0.024
          ctx.moveTo(cx + d, cy)
          ctx.ellipse(cx, cy, d, d * Math.max(0.4, lean * 1.5), 0, 0, TAU)
        }
      }
      ctx.fill()
    }
  }
  if (frame) paintFrame(ctx, tone, frame.filter((d) => d[2] >= 0), r, base)
  ctx.restore()
}

// Dots along the edges a block doesn't reach yet.
function frameOf(at, top) {
  const out = []
  const n = 7
  for (const [bx, bz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    for (let i = 0; i <= n; i++) if (i / n > top + 0.03) out.push(at(bx, i / n, bz))
  }
  for (const h of top ? [1] : [0, 1]) {
    for (let i = 1; i < n; i++) {
      const t = (i / n) * 2 - 1
      out.push(at(t, h, -1), at(t, h, 1), at(-1, h, t), at(1, h, t))
    }
  }
  return out
}
function paintFrame(ctx, tone, list, r, alpha) {
  const d = Math.max(0.9, r * 0.017)
  const was = ctx.globalAlpha
  ctx.globalAlpha = alpha
  ctx.fillStyle = tone.btc.face
  ctx.beginPath()
  for (const [x, y] of list) {
    ctx.moveTo(x + d, y)
    ctx.arc(x, y, d, 0, TAU)
  }
  ctx.fill()
  ctx.globalAlpha = was
}
