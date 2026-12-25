import React from 'react'

// An isometric drawing of the desk in the 3D scene, shown until the real one
// is loaded. Everything is a box, painted back to front.
const at = (x, y, z) => `${((x - y) * 0.866).toFixed(1)} ${((x + y) / 2 - z).toFixed(1)}`
const face = (...points) => `M${points.map((p) => at(...p)).join('L')}Z`

function Box({ p: [x, y, z], s: [w, d, h], tone }) {
  return (
    <g className={tone}>
      <path className="is-top" d={face([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h])} />
      <path className="is-left" d={face([x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z])} />
      <path className="is-right" d={face([x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z])} />
    </g>
  )
}

const FLOOR = Array.from({ length: 10 * 8 }, (_, i) => `M${at(20 + (i % 10) * 20, 20 + Math.floor(i / 10) * 20, 0)}h0`).join('')
const KEYS = Array.from({ length: 9 * 2 }, (_, i) => `M${at(79 + (i % 9) * 5.5, 60 + Math.floor(i / 9) * 5, 65)}h0`).join('')
// lines of code on the screen, which faces the front
const CODE = [[74, 118, 26], [82, 110, 34], [82, 102, 20], [74, 94, 40], [74, 86, 16]]
  .map(([x, z, w]) => `M${at(x, 35, z)}L${at(x + w, 35, z)}`).join('')

export default function IsoDesk() {
  return (
    <svg className="kk-iso" viewBox="-170 -96 374 312" aria-hidden="true">
      <Box p={[0, 0, -9]} s={[220, 180, 9]} />
      <path className="is-dots" d={FLOOR} />
      {[[34, 24], [181, 24], [34, 67], [181, 67]].map(([x, y]) => <Box key={`${x}${y}`} p={[x, y, 0]} s={[5, 5, 56]} />)}
      <Box p={[28, 20, 56]} s={[164, 56, 6]} tone="is-lit" />
      <Box p={[92, 27, 62]} s={[28, 14, 2]} />
      <Box p={[102, 30, 64]} s={[8, 6, 12]} />
      <Box p={[64, 30, 76]} s={[84, 5, 50]} tone="is-pen" />
      <path className="is-code" d={CODE} />
      <Box p={[162, 28, 62]} s={[18, 36, 34]} tone="is-lit" />
      <path className="is-dots is-on" d={`M${at(180, 58, 88)}h0`} />
      <Box p={[75, 56, 62]} s={[52, 13, 3]} tone="is-lit" />
      <path className="is-dots" d={KEYS} />
      <Box p={[136, 57, 62]} s={[7, 10, 3]} tone="is-lit" />
      <Box p={[88, 112, 0]} s={[28, 28, 4]} />
      <Box p={[99, 123, 4]} s={[6, 6, 24]} />
      <Box p={[80, 104, 28]} s={[44, 40, 7]} tone="is-lit" />
      <Box p={[80, 140, 35]} s={[44, 6, 44]} tone="is-lit" />
    </svg>
  )
}
