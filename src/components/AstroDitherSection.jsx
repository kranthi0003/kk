import React from 'react'
import Words from './Words'
import { DotArt } from './Dots'

// a disc of light around a dark circle
const HOLE = ['....ooooo....', '..oo.....oo..', '.o.........o.', '.o.........o.', '#############', '.o.........o.', '.o.........o.', '..oo.....oo..', '....ooooo....']
// a sun and two planets on an orbit
const ORBIT = ['....ooooo....', '..oo.....oo..', '.o.........#.', 'o.....-.....o', 'o....---....o', 'o.....-.....o', '.#.........o.', '..oo.....oo..', '....ooooo....']

const BUILDS = [
  {
    href: '#/astro',
    art: HOLE,
    title: 'Event Horizon',
    text: 'Approach a supermassive black hole. Watch the accretion disk swirl, feel time dilate, and hear the audio bend as gravity warps reality.',
    tags: ['WebGL', 'GLSL', 'Physics'],
  },
  {
    href: '#/space',
    art: ORBIT,
    title: 'Space Explorer',
    text: 'Interactive 3D solar system with real textures, elliptical orbits, dwarf planets, comets, and deep sky objects.',
    tags: ['Three.js', 'R3F', '3D'],
  },
]

export default function AstroDitherSection() {
  return (
    <section id="astro-experiment" className="kk-builds">
      <div className="kk-lab-head">
        <p className="kk-label">Experiment · interactive</p>
        <h2 className="kk-lab-title"><Words>Fun <span className="kk-mark">things</span> I built</Words></h2>
      </div>
      {BUILDS.map((b) => (
        <a key={b.href} href={b.href} className="kk-build">
          <DotArt rows={b.art} style={{ width: 88 }} />
          <h3 className="kk-h3"><span className="kk-fill">{b.title}</span></h3>
          <p>{b.text}</p>
          <div className="flex flex-wrap gap-1.5">
            {b.tags.map((t) => <span key={t} className="kk-chip">{t}</span>)}
          </div>
        </a>
      ))}
    </section>
  )
}
