import React, { useMemo, useState } from 'react'
import { fmtYm, list, pct, ymOf } from '../../lib/btcLedger.mjs'
import { ahead, history, paceOf } from '../../lib/usStocks.mjs'
import LineChart from '../bitcoin/LineChart'
import { Head, NumField, Seg, Table } from '../bitcoin/kit'
import TimeChart from './TimeChart'
import { inr, rate, signed, usd, useUs } from './kit'

const YEARS = 10

// The line so far, and where it could go from here at the pace it has kept. What
// is changed here changes only this section.
export default function Heading() {
  const { state, book, prices, fx, today, update } = useUs()
  const [cur, setCur] = useState('usd')
  const rupees = cur === 'inr'
  const fmt = rupees ? inr : usd

  const past = useMemo(() => history(state.entries, prices), [state.entries, prices])
  const line = useMemo(() => past.map((p) => ({ d: p.d, put: rupees ? p.putR : p.put, worth: rupees ? p.worthR : p.worth })), [past, rupees])

  const { pace } = state
  const own = useMemo(() => paceOf(state.entries, today), [state.entries, today])
  const kept = own ? Math.round((rupees ? own.monthlyR : own.monthly) * 100) / 100 : 0
  // an amount typed in the other currency is worth what it is today
  const typed = pace.monthly === undefined ? null : pace.monthly * (pace.unit === cur ? 1 : rupees ? fx : 1 / fx)
  const monthly = typed ?? kept
  const raise = pace.raise ?? 0
  const years = pace.years ?? YEARS
  const worth = rupees ? book.worthR : book.worth
  const put = rupees ? book.putR : book.put
  const { paid, runs } = useMemo(() => ahead({ worth, put, monthly, raise, years }), [worth, put, monthly, raise, years])
  const labels = Array.from({ length: years + 1 }, (_, y) => (y ? Number(ymOf(today).slice(0, 4)) + y : 'Now'))
  const last = runs.map((r) => r.values[years])
  const short = (n) => fmt(n, { compact: true })
  const change = (patch) => update((s) => {
    const next = { ...s.pace, ...patch }
    for (const k of Object.keys(next)) if (next[k] === null) delete next[k]
    if (next.monthly === undefined) delete next.unit
    return { ...s, pace: next }
  })
  const changed = Object.keys(pace).length > 0
  return (
    <section className="kk-section" id="us-heading" aria-labelledby="us-heading-h">
      <div className="kk-wrap">
        <Head id="us-heading-h" label="Where it's heading" title={`${short(last[0])} to ${short(last[2])} in ${years} ${years === 1 ? 'year' : 'years'}`}>
          If {monthly > 0 ? `${fmt(monthly)} a month keeps going in${raise ? `, ${raise > 0 ? 'up' : 'down'} ${pct(Math.abs(raise))} each year,` : ''} and grows` : 'nothing more goes in and it grows'} {pct(runs[0].rate)} to {pct(runs[2].rate)} a year. These are scenarios, not forecasts.
        </Head>
        <Seg className="bp-small us-cur" label="Currency" value={cur} onChange={setCur} options={[{ id: 'usd', label: 'Dollars' }, { id: 'inr', label: 'Rupees' }]} />

        {line.length > 1 && (
          <div className="kk-sheet bp-card">
            <p className="kk-h3">So far</p>
            <TimeChart points={line} fmt={fmt} />
          </div>
        )}

        <div className="kk-sheet bp-card us-ahead">
          <p className="kk-h3">From here</p>
          <LineChart labels={labels} title="What it could be worth, by year" fmt={(v, axis) => fmt(v, { compact: !!axis })}
            series={[...runs.map((r) => ({ id: r.id, label: r.label, fill: r.main, values: r.values })), { id: 'paid', label: 'Put in', values: paid }]} />
          <div className="bp-fields us-fields">
            <NumField label="A month" value={Math.round(monthly * 100) / 100} onCommit={(v) => change({ monthly: v, unit: v === null ? null : cur })} prefix={rupees ? '₹' : '$'} min={0} max={1e7}
              hint={typed === null ? (own.months > 1 ? `Your pace over ${own.months} months.` : `Your pace in ${fmtYm(own.end, 'long').split(' ')[0]}.`) : ''} />
            <NumField label="Goes up each year by" value={raise} onCommit={(v) => change({ raise: v || null })} suffix="%" scale={100} min={-50} max={100} />
            <NumField label="Years" value={years} onCommit={(v) => change({ years: v === null || Math.round(v) === YEARS ? null : Math.round(v) })} min={1} max={40} />
          </div>
          {changed && <button type="button" className="kk-link us-back" onClick={() => update((s) => ({ ...s, pace: {} }))}>Back to your own pace</button>}
          <Table label={`In ${labels[years]}`} head={['Scenario', 'Growth a year', `In ${labels[years]}`, 'Profit by then']}>
            {runs.map((r, i) => (
              <tr key={r.id}>
                <th scope="row"><i className={`bp-swatch is-${r.id}`} aria-hidden="true" />{r.label}</th>
                <td>{pct(r.rate)}</td>
                <td>{fmt(last[i])}</td>
                <td>{signed(fmt, last[i] - paid[years])}</td>
              </tr>
            ))}
          </Table>
          <p className="gc-quiet">
            {prices && line.length < 2 && 'In a few days there will be a chart here of what went in and what it was worth. '}
            {rupees && list(prices?.inr).length > 0 && `Growth is in dollars, with a dollar staying at ${rate(fx)}.`}
          </p>
        </div>
      </div>
    </section>
  )
}
