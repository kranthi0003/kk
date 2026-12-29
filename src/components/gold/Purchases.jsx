import React, { useMemo, useRef, useState } from 'react'
import { GOAL, averagePaid, cheapestOf, countCoins, paceOf, restCost } from '../../lib/goldCoins.mjs'
import { coinsWord, fmtDay, fmtWhen, rupees, signed } from './kit'

const FEW = 6

function Tile({ label, value, children }) {
  return (
    <div className="kk-sheet kk-tile gc-tile">
      <p className="kk-label">{label}</p>
      <p className="gc-figure">{value}</p>
      <p className="gc-quiet">{children}</p>
    </div>
  )
}

// "3 a month", or "one every 7 weeks" when it's slower than that.
function paceWords(perMonth) {
  if (perMonth >= 0.95) return `${perMonth < 9.5 ? perMonth.toFixed(1).replace('.0', '') : Math.round(perMonth)} a month`
  const weeks = Math.round(30.44 / 7 / perMonth)
  return weeks <= 20 ? `one every ${weeks} weeks` : `one every ${Math.round(1 / perMonth)} months`
}
const fmtMonth = (key) => fmtDay(key, { day: undefined })

// What the purchases add up to. Each figure waits until there's enough to go on.
function Figures({ entries, rates, fresh, today, onOpen }) {
  const left = GOAL - countCoins(entries)
  const pace = paceOf(entries, today)
  const rest = rates ? restCost(left, rates[22]) : null
  const best = cheapestOf(entries)
  const average = best ? averagePaid(entries) : null
  if (!pace && rest === null && !best) return null
  return (
    <div className="gc-figures">
      {pace && <Tile label="100 coins by" value={fmtMonth(pace.on)}>At your pace, {paceWords(pace.perMonth)} since {fmtDay(pace.since)}.</Tile>}
      {rest !== null && <Tile label={left === 1 ? 'The last one' : `The other ${left}`} value={rupees(rest)}>What {left === 1 ? 'it' : 'they'} would cost at {fresh ? "today's" : 'the last'} 22K rate with 3% GST, before making.</Tile>}
      {best && (
        <Tile label="Cheapest" value={rupees(best.entry.paid)}>
          <button type="button" className="kk-link" onClick={() => onOpen(best.no)}>No. {best.no}</button>{best.entry.date && `, ${fmtDay(best.entry.date)}`}
        </Tile>
      )}
      {average !== null && <Tile label="Average" value={rupees(average)}>What you paid for a coin.</Tile>}
    </div>
  )
}

// Every purchase, newest first, and the backup that keeps them safe.
export default function Purchases({ entries, rates, fresh, today, backupAt, synced, onOpen, onEdit, onRemove, onBackup, onRestore, onEmpty }) {
  const [all, setAll] = useState(false)
  const file = useRef(null)
  const rows = useMemo(() => {
    let no = 1
    return entries.map((e) => { const from = no; no += e.n; return { e, from } }).reverse()
  }, [entries])
  const shown = all ? rows : rows.slice(0, FEW)
  return (
    <section className="kk-section" aria-labelledby="gc-buys">
      <div className="kk-wrap">
        <div className="kk-head">
          <p className="kk-label">Purchases</p>
          <h2 id="gc-buys" className="kk-h2">What you paid</h2>
        </div>
        <Figures entries={entries} rates={rates} fresh={fresh} today={today} onOpen={onOpen} />
        <ul className="kk-sheet gc-buys">
          {!rows.length && <li className="gc-none">Nothing yet.</li>}
          {shown.map(({ e, from }) => {
            const gain = rates && e.paid !== null ? (rates[e.karat] - e.paid) * e.n : null
            const which = e.n > 1 ? `Nos. ${from} to ${from + e.n - 1}` : `No. ${from}`
            return (
              <li key={e.id}>
                <div className="gc-buy-what">
                  <p><b>{coinsWord(e.n)}</b>{e.karat === 24 && <span className="kk-chip">24K</span>}</p>
                  <p>{[which, e.date ? fmtDay(e.date) : 'no date', e.note].filter(Boolean).join(', ')}</p>
                </div>
                <div className="gc-buy-paid">
                  <p>{e.paid === null ? <span className="gc-quiet">No price</span> : <><b>{rupees(e.paid)}</b>{e.n > 1 && ' each'}</>}</p>
                  {gain !== null && <p className={gain < 0 ? 'is-down' : 'is-up'}>{signed(gain)}</p>}
                </div>
                <div className="gc-buy-act">
                  <button type="button" className="kk-ctl" onClick={() => onEdit(e.id)} aria-label={`Edit ${which}`}>Edit</button>
                  <button type="button" className="kk-ctl" onClick={() => onRemove(e.id)} aria-label={`Remove ${which}`}>Remove</button>
                </div>
              </li>
            )
          })}
        </ul>
        {rows.length > FEW && <p className="gc-more"><button type="button" className="kk-link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</button></p>}

        <div className="kk-sheet gc-keep">
          <div>
            <p className="kk-h3">Keep a copy</p>
            <p>{synced ? 'Your coins are on all your linked devices. A backup file is one more way to get them back, and restoring one changes them everywhere.' : 'These coins are only in this browser. A backup file brings them back here or on another device.'} {backupAt ? `Last one: ${fmtWhen(backupAt)}.` : 'None made yet.'}</p>
          </div>
          <div className="gc-keep-act">
            <button type="button" className="btn-secondary" onClick={onBackup} disabled={!entries.length}>Download a backup</button>
            <button type="button" className="btn-secondary" onClick={() => file.current.click()}>Restore</button>
            {entries.length > 0 && <button type="button" className="kk-link" onClick={onEmpty}>Empty the album</button>}
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onRestore(f) }} />
          </div>
        </div>
      </div>
    </section>
  )
}
