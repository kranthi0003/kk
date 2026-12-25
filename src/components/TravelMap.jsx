import React, { useState, useMemo, useRef } from 'react'
import indiaGeo from '../lib/india-states.json'
import { INDIA_PLACES, ABROAD_PLACES, CATEGORY_STYLE } from '../lib/travelPlaces'
import Words from './Words'

// ── Mercator projection fitted to India's bounding box ───────────────────────
const VIEW_W = 460, VIEW_H = 520, PAD = 18
const B = { lngMin: 67.5, lngMax: 98.0, latMin: 6.5, latMax: 37.6 }
const mx = (lng) => (lng * Math.PI) / 180
const my = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI / 180) / 2))
const RX0 = mx(B.lngMin), RX1 = mx(B.lngMax), RY0 = my(B.latMin), RY1 = my(B.latMax)
const BW = RX1 - RX0, BH = RY1 - RY0
const SCALE = Math.min((VIEW_W - 2 * PAD) / BW, (VIEW_H - 2 * PAD) / BH)
const OFFX = (VIEW_W - SCALE * BW) / 2, OFFY = (VIEW_H - SCALE * BH) / 2
function project(lng, lat) {
  return [OFFX + (mx(lng) - RX0) * SCALE, OFFY + (RY1 - my(lat)) * SCALE]
}
function geomToPath(geom) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates
  let d = ''
  for (const poly of polys) {
    for (const ring of poly) {
      ring.forEach((c, i) => {
        const [x, y] = project(c[0], c[1])
        d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)
      })
      d += 'Z'
    }
  }
  return d
}

const GROUPS = [
  { key: 'home',        icon: '⌂', label: 'Home' },
  { key: 'destination', icon: '◎', label: 'Destinations' },
  { key: 'temple',      icon: '☖', label: 'Temples & Pilgrimage' },
]

export default function TravelMap() {
  const [active, setActive] = useState(null) // place id (hover)
  const [pinned, setPinned] = useState(null) // clicked place id
  const svgRef = useRef(null)

  const statePaths = useMemo(
    () => indiaGeo.features.map((f) => ({ name: f.properties.st_nm, d: geomToPath(f.geometry) })),
    []
  )
  const projected = useMemo(
    () => INDIA_PLACES.map((p) => ({ ...p, xy: project(p.lng, p.lat) })),
    []
  )
  const byGroup = useMemo(() => {
    const g = { home: [], destination: [], temple: [] }
    INDIA_PLACES.forEach((p) => { (g[p.category] || g.destination).push(p) })
    return g
  }, [])

  const current = active || pinned
  const currentPlace = projected.find((p) => p.id === current)

  const counts = {
    total: INDIA_PLACES.length,
    states: new Set(INDIA_PLACES.map((p) => p.region.split('·')[0].split(',').pop().trim())).size,
    abroad: ABROAD_PLACES.length,
  }

  const select = (id) => setPinned((prev) => (prev === id ? null : id))

  return (
    <section id="travel" className="kk-lab">
      <div className="kk-lab-head">
        <p className="kk-label">Travel</p>
        <h2 className="kk-lab-title"><Words>Places I've Been</Words></h2>
        <p><Words>A map of where I've wandered — cities, temples, and a few trips that needed a passport.</Words></p>
      </div>

      {/* ── India, in dots ── */}
      <div className="kk-lab-stage kk-map">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
                onMouseLeave={() => setActive(null)}
              >
                <defs>
                  <pattern id="tm-dots" width="6" height="6" patternUnits="userSpaceOnUse">
                    <circle cx="3" cy="3" r="1.25" className="kk-map-dot" />
                  </pattern>
                </defs>

                {/* States */}
                <g>
                  {statePaths.map((s) => (
                    <path
                      key={s.name}
                      d={s.d}
                      fill="url(#tm-dots)"
                      className="kk-map-state"
                    />
                  ))}
                </g>

                {/* Pins */}
                <g>
                  {projected.map((p) => {
                    const st = CATEGORY_STYLE[p.category] || CATEGORY_STYLE.destination
                    const [x, y] = p.xy
                    const isCur = current === p.id
                    const r = p.category === 'home' ? 4.4 : 3.1
                    return (
                      <g
                        key={p.id}
                        transform={`translate(${x} ${y})`}
                        style={{ cursor: 'pointer' }}
                        onMouseEnter={() => setActive(p.id)}
                        onClick={() => select(p.id)}
                      >
                        {p.category === 'home' && (
                          <circle r="8" fill="none" stroke={st.fill} strokeWidth="1.2" className="kk-map-home" />
                        )}
                        <circle
                          r={isCur ? r + 1.8 : r}
                          fill={isCur ? 'var(--k-hot)' : st.fill}
                          className="kk-map-pin"
                        />
                      </g>
                    )
                  })}

                  {/* Active label */}
                  {currentPlace && (() => {
                    const [x, y] = currentPlace.xy
                    const w = Math.max(currentPlace.name.length * 5.4 + 14, 40)
                    const left = x + w + 8 > VIEW_W
                    const bx = left ? x - w - 8 : x + 8
                    return (
                      <g pointerEvents="none" transform={`translate(${bx} ${y - 9})`}>
                        <rect width={w} height="18" rx="5"
                          fill="var(--color-foreground)" />
                        <text x={w / 2} y="12.5" textAnchor="middle" fontSize="9.5" fontWeight="500"
                          fill="var(--color-background)">{currentPlace.name}</text>
                      </g>
                    )
                  })()}
                </g>
              </svg>

              <div className="kk-map-key">
                {GROUPS.map((g) => (
                  <span key={g.key}>
                    <span className="kk-live" style={{ '--dot': CATEGORY_STYLE[g.key].fill }} />
                    {g.label}
                  </span>
                ))}
              </div>
      </div>

      <div className="kk-lab-more kk-places">
        <p className="kk-chip">{counts.total} places • {counts.states} states • {counts.abroad} abroad</p>
        <div className="kk-places-list" tabIndex={0} role="group" aria-label="Places I've Been">
          {GROUPS.map((g) => (
            <div key={g.key}>
              <p>
                <span aria-hidden="true">{g.icon}</span> {g.label} <span>· {byGroup[g.key].length}</span>
              </p>
              {byGroup[g.key].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => select(p.id)}
                  onMouseEnter={() => setActive(p.id)}
                  onMouseLeave={() => setActive(null)}
                  aria-pressed={pinned === p.id}
                  className={current === p.id ? 'is-on' : ''}
                >
                  <span className="kk-live" style={{ '--dot': CATEGORY_STYLE[g.key].fill }} />
                  <span className="min-w-0">
                    <span className="block truncate text-foreground">{p.name}</span>
                    <span className="block truncate">{p.region}</span>
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── Abroad ── */}
      <div className="kk-abroad">
        <p className="kk-label"><span>✈️</span> Abroad</p>
        <ul>
          {ABROAD_PLACES.map((p) => (
            <li key={p.id}>
              <p>{p.name}</p>
              <p>{p.region}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
