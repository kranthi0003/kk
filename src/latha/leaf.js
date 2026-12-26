// A leaf of the vine is a heart: its notch, where the stalk joins, is at 0,0
// and its tip at 1,0. `outside` says how far a point is outside it (negative
// inside), read from a table made the first time it's asked.

const TAU = Math.PI * 2
export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v)

const HEART = Array.from({ length: 40 }, (_, i) => {
  const t = (i / 40) * TAU
  return [(5 - 13 * Math.cos(t) + 5 * Math.cos(2 * t) + 2 * Math.cos(3 * t) + Math.cos(4 * t)) / 22, (16 * Math.sin(t) ** 3) / 22]
})
const FINE = 60 // steps to one leaf's length
const [U0, V0, UN, VN] = [-0.5, -0.95, 1.7 * FINE, 1.9 * FINE]
let edge

export function outside(u, v) {
  if (!edge) {
    edge = new Float32Array(UN * VN)
    for (let i = 0; i < edge.length; i++) {
      const [x, y] = [U0 + (i % UN) / FINE, V0 + Math.floor(i / UN) / FINE]
      let near = Infinity
      let side = 1
      for (let a = HEART.length - 1, b = 0; b < HEART.length; a = b++) {
        const [[ax, ay], [bx, by]] = [HEART[b], HEART[a]]
        const [ex, ey, wx, wy] = [bx - ax, by - ay, x - ax, y - ay]
        const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey))
        near = Math.min(near, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        if (y >= ay !== y >= by && x < (ex * wy) / ey + ax) side = -side
      }
      edge[i] = side * Math.sqrt(near)
    }
  }
  const [c, r] = [Math.round((u - U0) * FINE), Math.round((v - V0) * FINE)]
  return c < 0 || r < 0 || c >= UN || r >= VN ? 1 : edge[r * UN + c]
}

// How big the dot at u,v on a leaf is, 0 to 1. One half catches the light, and
// a line down the middle folds it.
export function shade(u, v, size, pitch, lit, rose) {
  const cover = clamp(0.55 - (outside(u, v) * size) / pitch)
  if (!cover) return 0
  const fold = u > 0.02 && u < 0.86 ? 0.3 + 0.7 * clamp((Math.abs(v) * size) / (pitch * 0.62)) : 1
  return cover * fold * (v * lit > 0 ? 1 : rose ? 0.72 : 0.6)
}
