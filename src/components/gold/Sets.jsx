import React from 'react'
import { NUMBERS, SETS } from '../../lib/goldArt'
import { GOAL, MILESTONES, SET, setsOf } from '../../lib/goldCoins.mjs'
import SetArt from './SetArt'
import { fmtDay } from './kit'

const STEPS = { 25: 'A quarter', 50: 'Halfway', 75: 'Three quarters', 100: 'The full album' }

// The ten engravings, each filling with gold as its coins come in, and the
// four milestones, which fill the same way.
export default function Sets({ entries, album, coins, onReplay }) {
  const sets = setsOf(entries, album)
  const have = Math.min(GOAL, Math.max(0, coins - album * GOAL))
  const next = sets.find((s) => !s.full)
  return (
    <section className="kk-section" aria-labelledby="gc-sets">
      <div className="kk-wrap">
        <div className="kk-head">
          <p className="kk-label">Sets</p>
          <h2 id="gc-sets" className="kk-h2">Ten coins finish a picture</h2>
        </div>
        <ul className="kk-sheet gc-sets">
          {sets.map((s) => (
            <li key={s.set} className={s.full ? 'is-full' : ''}>
              <SetArt rows={SETS[s.set].rows} part={s.have / SET} />
              <p className="kk-h3">{SETS[s.set].name}</p>
              <p className="gc-mono">
                {s.full ? (s.done ? fmtDay(s.done) : 'Complete') : s === next ? `${SET - s.have} to go` : `${s.set * SET + 1} to ${(s.set + 1) * SET}`}
              </p>
            </li>
          ))}
        </ul>
        <ul className="kk-sheet gc-steps">
          {MILESTONES.map((m) => (
            <li key={m}>
              <SetArt rows={NUMBERS[m]} part={have / m} />
              <div>
                <p className="kk-h3">{STEPS[m]}</p>
                {have < m ? <p className="gc-mono">{m - have} to go</p>
                  : m === GOAL && onReplay ? <button type="button" className="kk-link" onClick={onReplay}>Play it again</button>
                    : <p className="gc-mono">Reached</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
