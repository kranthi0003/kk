import React, { useState } from 'react'
import { pct } from '../../lib/btcLedger.mjs'
import Flower from './Flower'
import { Swatch, useWealth } from './kit'

// The flower, a line under it that reads whichever category is pointed at, and the
// categories by name. Those are buttons, so the keyboard gets everything too.
export default function Split() {
  const { sums, inr, go, fresh } = useWealth()
  const [lit, setLit] = useState(null)
  const { beads, owe, own } = sums
  const split = fresh ? [] : sums.split // one thing on its own isn't how anything is split
  const one = split.find((s) => s.id === lit)
  const rest = split.filter((s) => s.id !== 'safe')
  const safe = split.find((s) => s.id === 'safe')
  const told = split.length ? `A hundred seeds, one for every percent of what you own: ${split.map((s) => `${s.name} ${s.seeds}`).join(', ')}.${owe > 0 ? ` What you owe is ${own > 0 ? `${Math.round((owe / own) * 100)} percent of that` : 'more than that'}.` : ''}` : 'An empty flower, with nothing in it yet.'
  return (
    <div className="wl-split" style={{ '--many': split.length }}>
      <Flower split={split} beads={beads} lit={lit} onLit={setLit} onOpen={go} label={told} />
      <div className="wl-read">
        {one ? (
          <p aria-live="polite"><Swatch k={one.id} /><b>{one.name}</b><span>{inr(one.v)}</span><span>{pct(one.share)}</span></p>
        ) : (
          <p className="gc-quiet">
            {!split.length ? 'Every percent of what you own will be a seed here.' : 'A seed for every percent of what you own.'}
            {safe?.seeds > 0 && ' The rings in the middle are your emergency fund.'}
            {beads > 0 && ` The red beads are what you owe${own > 0 ? `: ${owe > own ? 'more than you own' : `${pct(owe / own, 0)} of it`}` : ''}.`}
          </p>
        )}
      </div>
      {split.length > 0 && (
        <ul className="wl-legend" onPointerLeave={() => setLit(null)}>
          {[...rest, ...(safe ? [safe] : [])].map((s) => (
            <li key={s.id}>
              <button type="button" className={lit === s.id ? 'is-lit' : ''} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setLit(s.id) }} onFocus={() => setLit(s.id)} onBlur={() => setLit(null)} onClick={() => go(s.id)}>
                <Swatch k={s.id} /><span>{s.name}</span><b>{s.share < 0.005 ? '<1%' : pct(s.share, 0)}</b>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
