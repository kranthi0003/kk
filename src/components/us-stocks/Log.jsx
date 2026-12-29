import React, { useMemo, useRef, useState } from 'react'
import { fmtDate } from '../../lib/btcLedger.mjs'
import { inAll } from '../../lib/usStocks.mjs'
import { Head, fmtWhen } from '../bitcoin/kit'
import EntryRow from './EntryRow'
import { usd, useUs } from './kit'

const FEW = 12 // entries shown before "show all"

// Everything logged, newest first, and the backup that keeps it safe.
export default function Log({ onBackup, onRestore, synced }) {
  const { state, book, log } = useUs()
  const [all, setAll] = useState(false)
  const file = useRef(null)
  const years = useMemo(() => {
    const newest = state.entries.map((e, i) => ({ e, i })).sort((a, b) => (a.e.d === b.e.d ? b.i - a.i : a.e.d < b.e.d ? 1 : -1)).map((o) => o.e)
    const by = new Map()
    for (const e of all ? newest : newest.slice(0, FEW)) { const y = e.d.slice(0, 4); by.set(y, [...(by.get(y) || []), e]) }
    return [...by].map(([year, items]) => ({ year, items, put: state.entries.filter((e) => e.k !== 'sell' && e.d.startsWith(year)).reduce((t, e) => t + inAll(e), 0) }))
  }, [state.entries, all])
  return (
    <section className="kk-section" id="us-log" aria-labelledby="us-log-h">
      <div className="kk-wrap">
        <Head id="us-log-h" label="Log" title="Every buy so far" />
        {book.problems.length > 0 && (
          <div className="kk-sheet bp-wrong" role="status">
            <p className="kk-h3">{book.problems.length === 1 ? 'One sale' : `${book.problems.length} sales`} to check</p>
            <ul>{book.problems.map((p) => <li key={p.id}>{fmtDate(p.d)}: more {p.s} was sold than you had that day.</li>)}</ul>
          </div>
        )}
        <div className="kk-sheet bp-entries">
          <div className="bp-entries-top">
            <p className="kk-h3">Entries</p>
            <button type="button" className="btn-secondary" onClick={() => log()}>Add an entry</button>
          </div>
          {!years.length && <p className="bp-none">Nothing logged yet.</p>}
          {years.map(({ year, items, put }) => (
            <div key={year}>
              <p className="bp-group"><b>{year}</b><span className="gc-mono">{usd(put)} put in</span></p>
              <ul className="gc-buys">{items.map((e) => <EntryRow key={e.id} e={e} />)}</ul>
            </div>
          ))}
          {state.entries.length > FEW && <p className="bp-all"><button type="button" className="kk-link" onClick={() => setAll(!all)}>{all ? 'Show recent ones only' : `Show all ${state.entries.length}`}</button></p>}
        </div>

        <div className="kk-sheet gc-keep" id="us-backup">
          <div>
            <p className="kk-h3">Keep a copy</p>
            <p>{synced ? 'What you log is on all your linked devices. A backup file is one more way to get it back, and restoring one changes it everywhere.' : 'What you log is only in this browser. A backup file brings it back here or on another device.'} {state.backupAt ? `Last one: ${fmtWhen(state.backupAt)}.` : 'None made yet.'}</p>
          </div>
          <div className="gc-keep-act">
            <button type="button" className="btn-secondary" onClick={onBackup} disabled={!state.entries.length}>Download a backup</button>
            <button type="button" className="btn-secondary" onClick={() => file.current.click()}>Restore</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onRestore(f) }} />
          </div>
        </div>
      </div>
    </section>
  )
}
