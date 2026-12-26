import React from 'react'
import { DIGITS, SIGN, YEARS } from '../../lib/btcArt'
import { fmtYm, list, ymIndex, ymOf } from '../../lib/btcLedger.mjs'
import SetArt from '../gold/SetArt'
import { Head, plural, useBook, yearName } from './kit'

// The plan's years as pictures, each filling with orange as its twelve blocks
// come in, and the four dates worth waiting for, which fill the same way.
export default function Years({ onReplay }) {
  const { data, p, months, years, early, phases, k } = useBook()
  const now = Math.floor(k / 12)
  const inUpTo = (n) => months.slice(0, n).filter((m) => m.done).length
  const halvings = list(data.plan.events).map((e) => ({ ...e, i: ymIndex(ymOf(e.d)) - ymIndex(p.start), name: e.label.split(/[,(]/)[0].trim(), digits: DIGITS[e.d.slice(2, 4)] }))
    .filter((e) => e.i >= 0 && e.i < months.length && e.digits)
  const last = months[months.length - 1]
  return (
    <section className="kk-section" id="bp-years" aria-labelledby="bp-years-h">
      <div className="kk-wrap">
        <Head id="bp-years-h" label="Years" title="Twelve blocks finish a picture" />
        <ul className="kk-sheet gc-sets bp-years">
          {early.length > 0 && (
            <li className="is-full">
              <SetArt rows={SIGN} />
              <p className="kk-h3">The start</p>
              <p className="gc-mono">{plural(early.length, 'block')}</p>
            </li>
          )}
          {years.map((y, i) => {
            const phase = phases.find((ph) => ph.from === y.y)
            const left = 12 - months.slice(i * 12, i * 12 + 12).filter((m) => m.done).length
            return (
              <li key={y.y} className={y.done ? 'is-full' : ''}>
                {phase && <span className="bp-phase-tag">{phase.name}</span>}
                <SetArt rows={YEARS[i]?.rows || SIGN} part={y.share} />
                <p className="kk-h3">{yearName(i)}</p>
                <p className="gc-mono">{y.done ? 'Complete' : i === now ? `${left} to go` : i < now ? `${12 - left} of 12` : `by ${fmtYm(y.to)}`}</p>
              </li>
            )
          })}
        </ul>
        <ul className="kk-sheet gc-steps">
          {halvings.map((e) => (
            <li key={e.d}>
              <SetArt rows={e.digits} part={inUpTo(e.i + 1) / (e.i + 1)} />
              <div>
                <p className="kk-h3">{e.name}</p>
                <p className="gc-mono">{months[e.i].done ? 'Its block is in' : <>{e.approx && <span className="bp-about">about </span>}{fmtYm(ymOf(e.d))}</>}</p>
              </div>
            </li>
          ))}
          <li>
            <SetArt rows={DIGITS[last.ym.slice(2, 4)] || DIGITS[39]} part={inUpTo(months.length) / months.length} />
            <div>
              <p className="kk-h3">The last block</p>
              {last.done ? <button type="button" className="kk-link" onClick={onReplay}>Play it again</button> : <p className="gc-mono">{fmtYm(last.ym)}</p>}
            </div>
          </li>
        </ul>
      </div>
    </section>
  )
}
