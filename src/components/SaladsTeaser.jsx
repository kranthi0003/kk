import React, { useEffect, useState } from 'react'
import { RowArrow } from './Dots'

// Homepage "In the kitchen" section — a teaser for #/salads.
//
// The salad data is a small payload that nothing above the fold needs, so the
// fetch is deferred to browser idle time rather than competing with the hero.
// If it fails the section renders nothing rather than putting a broken box on
// the homepage.
//
// The featured salad rotates by the day so the section isn't static, but it is
// derived from the date rather than random — the same salad all day, not a
// different one on every re-render.

const dayIndex = () => {
  const now = new Date()
  const start = Date.UTC(now.getUTCFullYear(), 0, 0)
  return Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - start) / 86400000)
}

const DIET_LABEL = { vegan: 'Vegan', vegetarian: 'Vegetarian', seafood: 'Seafood', meat: 'Meat' }

export default function SaladsTeaser() {
  const [data, setData] = useState(undefined) // undefined=loading, null=failed

  useEffect(() => {
    let alive = true
    const load = () => {
      fetch(`${import.meta.env.BASE_URL}salads.json`)
        .then(r => { if (!r.ok) throw new Error('bad'); return r.json() })
        .then(d => {
          if (!alive) return
          if (!d?.salads?.length) throw new Error('empty')
          setData(d)
        })
        .catch(() => { if (alive) setData(null) })
    }
    const idle = typeof window.requestIdleCallback === 'function'
    const id = idle ? window.requestIdleCallback(load, { timeout: 2000 }) : window.setTimeout(load, 250)
    return () => {
      alive = false
      if (idle) window.cancelIdleCallback(id)
      else window.clearTimeout(id)
    }
  }, [])

  const go = () => { window.location.hash = '#/salads' }

  // A failed fetch removes the section entirely — it is a nice-to-have, and an
  // error card on the homepage would cost more than the section is worth.
  if (data === null) return null

  const all = data?.salads || []
  const start = all.length ? dayIndex() % all.length : 0
  const rotated = all.length ? [...all.slice(start), ...all.slice(0, start)] : []
  const featured = rotated[0]
  const more = rotated.slice(1, 5)

  const facts = (s) => [s.cuisine, DIET_LABEL[s.diet]].filter(Boolean).join(' \u00b7 ')

  return (
    <section className="kk-lab kk-kitchen">
      <div className="kk-lab-head">
        <div className="kk-bar">
          <p className="kk-label">In the kitchen</p>
          {all.length > 0 && <button type="button" onClick={go} className="kk-link">All {all.length} salads →</button>}
        </div>
        {!data ? (
          <div aria-hidden="true" className="kk-pick motion-safe:animate-pulse"><span /></div>
        ) : (
          <button type="button" onClick={go} className="kk-pick">
            <img src={featured.photo || featured.thumb} alt="" loading="lazy" width="480" height="320" />
            <span className="kk-chip">Today's pick</span>
            <h3 className="kk-lab-title">{featured.name}</h3>
            <p>{facts(featured)}{' · '}{featured.ingredients.length} ingredients</p>
            <span className="kk-link">See what's in it</span>
          </button>
        )}
      </div>

      <div className="kk-lab-stage kk-rows">
        {more.map(s => (
          <button key={s.id} type="button" onClick={go} className="kk-row">
            <img src={s.thumb} alt="" loading="lazy" width="64" height="64" />
            <span className="min-w-0 flex-1">
              <span className="kk-row-title">{s.name}</span>
              <span className="kk-row-sub">{facts(s)} {'\u00b7'} {s.ingredients.length} ingredients</span>
            </span>
            <RowArrow />
          </button>
        ))}
      </div>
    </section>
  )
}
