import React, { useMemo, useRef, useState } from 'react'
import { fill, fmtDate, fmtYm, money, pct, plannedTo, qty, ymOf } from '../../lib/btcLedger.mjs'
import EntryRow from './EntryRow'
import { Head, Table, fmtWhen, plural, startMonth, useBook } from './kit'

const FEW = 4 // months shown before "show all"
const WRONG = {
  oversell: 'Sells more than was on the exchange that day.',
  overmove: 'Moves more than was held there that day.',
  reserve: 'Buys from the reserve add up to more than was set aside.',
}

function Tile({ label, value, children }) {
  return (
    <div className="kk-sheet kk-tile gc-tile">
      <p className="kk-label">{label}</p>
      <p className="gc-figure">{value}</p>
      <p className="gc-quiet">{children}</p>
    </div>
  )
}

// Everything logged, newest first, with the starting stack underneath, what it
// adds up to, and the backup that keeps it safe.
export default function Ledger({ onBackup, onRestore, onCsv, onSettings }) {
  const { st, p, bk, qt, k, today, base, B, L, log, edit, remove } = useBook()
  const [all, setAll] = useState(false)
  const file = useRef(null)
  const groups = useMemo(() => {
    const by = {}
    for (const e of st.entries) (by[ymOf(e.d)] ||= []).push(e)
    return Object.keys(by).sort().reverse().map((ym) => ({ ym, items: by[ym].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)) }))
  }, [st.entries])
  const shown = all ? groups : groups.slice(0, FEW)
  const value = bk.units * qt.price
  return (
    <section className="kk-section" id="bp-ledger" aria-labelledby="bp-ledger-h">
      <div className="kk-wrap">
        <Head id="bp-ledger-h" label="Ledger" title="What went in" />
        <div className="gc-figures">
          <Tile label="Put in" value={B(bk.putIn)}>{k < 0 ? `Before the plan starts in ${startMonth(p, today)}.` : `The plan has ${B(plannedTo(p, k, bk))} in by now.`}</Tile>
          <Tile label="Average cost" value={bk.units > 0 ? B(bk.basisB / bk.units) : '\u2014'}>{bk.units > 0 ? `${L(bk.basisL / bk.units)} for one Bitcoin.` : 'For one Bitcoin.'}</Tile>
          <Tile label="Of the target" value={pct(p.target > 0 ? value / p.target : 0, 2)}>Of {money(p.target, base, { compact: true })}.</Tile>
        </div>

        {bk.problems.length > 0 && (
          <div className="kk-sheet bp-wrong" role="status">
            <p className="kk-h3">{plural(bk.problems.length, 'entry', 'entries')} to fix</p>
            <ul>
              {bk.problems.map((pr, i) => {
                const e = pr.id && st.entries.find((x) => x.id === pr.id)
                return <li key={i}><span>{pr.d ? `${fmtDate(pr.d)}: ` : ''}{WRONG[pr.k]}</span>{e && <button type="button" className="kk-ctl" onClick={() => edit(e)}>Edit</button>}</li>
              })}
            </ul>
          </div>
        )}

        <div className="kk-sheet bp-entries">
          <div className="bp-entries-top">
            <p className="kk-h3">Entries</p>
            <button type="button" className="btn-secondary" onClick={() => log()}>Add an entry</button>
          </div>
          {!groups.length && <p className="bp-none">Nothing logged yet.</p>}
          {shown.map((g) => {
            const m = bk.months[g.ym] || {}
            return (
              <div key={g.ym}>
                <p className="bp-group"><b>{fmtYm(g.ym, 'long')}</b><span className="gc-mono">{B((m.core || 0) + (m.res || 0))} put in</span></p>
                <ul className="gc-buys">{g.items.map((e) => <EntryRow key={e.id} e={e} onEdit={edit} onRemove={remove} />)}</ul>
              </div>
            )
          })}
          {groups.length > FEW && <p className="bp-all"><button type="button" className="kk-link" onClick={() => setAll(!all)}>{all ? 'Show recent months only' : `Show all ${groups.length} months`}</button></p>}
          {bk.open && <Start onSettings={onSettings} />}
        </div>

        {bk.fys.length > 0 && (
          <div className="kk-sheet bp-card bp-tax">
            <p className="kk-h3">Tax years</p>
            <Table label="Tax years" head={['Year', 'Sold', 'Proceeds', 'Cost, first in first out', 'Taxable gains', 'Estimated tax', 'Tax deducted']}>
              {bk.fys.map((y) => (
                <tr key={y.fy}><th scope="row">FY {y.fy}{'\u2013'}{String((y.fy + 1) % 100).padStart(2, '0')}</th><td>{qty(y.units)}</td><td>{L(y.proceeds)}</td><td>{L(y.cost)}</td><td>{L(y.gains)}</td><td>{L(y.tax)}</td><td>{L(y.tds)}</td></tr>
              ))}
            </Table>
            <p className="gc-quiet">Estimated at {pct(p.tax)}. Losses aren't set off. Your surcharge band is in <button type="button" className="kk-link" onClick={onSettings}>Settings</button></p>
          </div>
        )}

        <div className="kk-sheet gc-keep" id="bp-backup">
          <div>
            <p className="kk-h3">Keep a copy</p>
            <p>What you log is only in this browser. A backup file brings it back here or on another device. {st.backupAt ? `Last one: ${fmtWhen(st.backupAt)}.` : 'None made yet.'}</p>
          </div>
          <div className="gc-keep-act">
            <button type="button" className="btn-secondary" onClick={onBackup}>Download a backup</button>
            <button type="button" className="btn-secondary" onClick={() => file.current.click()}>Restore</button>
            <button type="button" className="kk-link" onClick={onCsv} disabled={!bk.has}>Download a CSV</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onRestore(f) }} />
          </div>
        </div>
      </div>
    </section>
  )
}

// The transactions the plan started with, folded away.
function Start({ onSettings }) {
  const { data, p, bk, B, L } = useBook()
  const url = data.meta.wallet?.txUrl
  return (
    <details className="bp-start">
      <summary><b>Starting stack</b><span className="gc-mono">{plural(bk.open.lots.length, 'transaction')}, cost {B(bk.open.b)}</span></summary>
      <ul className="gc-buys">
        {[...bk.open.lots].reverse().map((x) => (
          <li key={x.tx || `${x.d}-${x.u}`}>
            <div className="gc-buy-what">
              <p><b>Received</b><span className="bp-units">+{qty(x.u)} BTC</span></p>
              <p>{x.d ? fmtDate(x.d) : 'Before the plan'}</p>
            </div>
            <div className="gc-buy-paid">
              <p><b>{B(x.b)}</b>, {L(x.l)}</p>
              <p>{B(p.costSet || !x.p ? x.b / x.u : x.p)} a Bitcoin</p>
            </div>
            <div className="gc-buy-act">
              {x.tx && url && <a className="kk-ctl" href={fill(url, { t: x.tx })} target="_blank" rel="noopener noreferrer" aria-label={`View the transaction of ${fmtDate(x.d)}`}>View</a>}
            </div>
          </li>
        ))}
      </ul>
      <p className="bp-start-foot gc-quiet">
        {p.costSet ? 'Costs are scaled to the total you entered in Settings.' : "Each is costed at Bitcoin's price when it arrived. If you know what you really paid, enter it in Settings."}
        <button type="button" className="kk-link" onClick={onSettings}>Settings</button>
      </p>
    </details>
  )
}
