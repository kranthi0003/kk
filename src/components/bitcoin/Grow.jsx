import React from 'react'
import { clamp, crossYear, endYear, money, num, pct, rateNeeded, simulate } from '../../lib/btcLedger.mjs'
import LineChart from './LineChart'
import { Head, NumField, Seg, Table, useBook } from './kit'

const NUMBERS = ['open', 'monthly', 'step', 'every', 'cap', 'years']

// Where the plan could end up at three rates of growth, with numbers to try.
// What's typed here changes only this section.
export default function Grow() {
  const { data, st, update, p, B, base } = useBook()
  const pr = st.proj || {}
  const val = (k, d) => (pr[k] !== undefined && pr[k] !== null && Number.isFinite(Number(pr[k])) ? Number(pr[k]) : d)
  const a = {
    open: Math.max(0, val('open', p.openBase)), monthly: Math.max(0, val('monthly', p.monthly)), step: val('step', p.step),
    every: clamp(Math.round(val('every', p.every)), 1, 120), cap: Math.max(0, val('cap', p.cap)), years: clamp(Math.round(val('years', p.years)), 1, 40), extra: 0,
  }
  const set = (k) => (v) => update((s) => {
    const proj = { ...(s.proj || {}) }
    if (v === null || v === undefined || !Number.isFinite(v)) delete proj[k]
    else proj[k] = v
    return { ...s, proj }
  })
  const runs = data.plan.scenarios.map((s) => ({ id: s.id, label: s.label, main: !!s.main, rate: num(s.rate), pts: simulate({ ...a, rate: num(s.rate) }) }))
  const labels = Array.from({ length: a.years + 1 }, (_, y) => (y === 0 ? 'Now' : endYear(p, y)))
  const fmt = (v, axis) => money(v, base, { compact: !!axis, always: !!axis })
  const series = [
    ...runs.map((r) => ({ id: r.id, label: r.label, fill: r.main, values: r.pts.map((q) => q.v) })),
    { id: 'paid', label: 'Put in', values: simulate({ ...a, rate: 0 }).map((q) => q.paid) },
  ]
  const need = rateNeeded(a, p.target)
  const goal = B(p.target, { compact: true })
  const last = endYear(p, a.years)
  const changed = NUMBERS.some((k) => pr[k] !== undefined && pr[k] !== null)
  return (
    <section className="kk-section" id="bp-grow" aria-labelledby="bp-grow-h">
      <div className="kk-wrap">
        <Head id="bp-grow-h" label="Projections" title="What it could be worth" />
        <div className="kk-sheet bp-card bp-grow">
          <div className="bp-card-top">
            <p className="kk-h3">Projected value by year</p>
            <Seg className="bp-small" label="Scale" value={pr.log ? 'log' : 'lin'} onChange={(v) => set('log')(v === 'log' ? 1 : null)} options={[{ id: 'lin', label: 'Linear' }, { id: 'log', label: 'Log' }]} />
          </div>
          <LineChart series={series} labels={labels} target={p.target} targetLabel={`Target ${goal}`} fmt={fmt} title="Projected value by year" log={!!pr.log} />
          <div className="bp-fields">
            <NumField label="Starting amount" value={a.open} onCommit={set('open')} prefix={base.sym} min={0} />
            <NumField label="Monthly amount" value={a.monthly} onCommit={set('monthly')} prefix={base.sym} min={0} />
            <NumField label="Step-up" value={a.step} onCommit={set('step')} suffix="%" scale={100} min={-50} max={200} />
            <NumField label="Every (months)" value={a.every} onCommit={set('every')} min={1} max={120} />
            <NumField label="Monthly limit" value={a.cap || ''} onCommit={set('cap')} prefix={base.sym} min={0} placeholder="None" />
            <NumField label="Years" value={a.years} onCommit={set('years')} min={1} max={40} />
          </div>
          <div className="bp-grow-end">
            <details className="bp-more">
              <summary><span className="kk-link">Show the numbers</span></summary>
              <Table label="Projected value by year" head={['Year', ...series.map((s) => s.label)]}>
                {labels.map((l, y) => <tr key={y}><th scope="row">{l}</th>{series.map((s) => <td key={s.id}>{B(s.values[y])}</td>)}</tr>)}
              </Table>
            </details>
            {changed && <button type="button" className="kk-link" onClick={() => update((s) => ({ ...s, proj: { log: s.proj?.log } }))}>Back to the plan's numbers</button>}
          </div>
        </div>

        <div className="kk-sheet bp-card bp-end">
          <div>
            <p className="kk-label">In {last}</p>
            <p className="bp-big">{Number.isNaN(need) ? 'Out of reach' : need > 0 ? pct(need) : 'On its own'}</p>
            <p className="gc-quiet">{Number.isNaN(need) ? `No growth rate gets to ${goal} by ${last}.` : need > 0 ? `a year gets you to ${goal} by ${last}.` : `What you put in reaches ${goal} without growing.`}</p>
          </div>
          <Table label={`In ${last}`} head={['Scenario', 'Growth', 'Value at the end', 'After tax', `Reaches ${goal}`]}>
            {runs.map((r) => {
              const end = r.pts[a.years]
              const cross = p.target > 0 ? crossYear({ ...a, rate: r.rate }, p.target, 40) : null
              return (
                <tr key={r.id}>
                  <th scope="row"><i className={`bp-swatch is-${r.id}`} aria-hidden="true" />{r.label}</th>
                  <td>{pct(r.rate)}</td>
                  <td>{B(end.v)}</td>
                  <td>{B(end.v - Math.max(0, end.v - end.paid) * p.tax)}</td>
                  <td>{cross === null ? 'Not within 40 years' : endYear(p, cross)}</td>
                </tr>
              )
            })}
          </Table>
          <p className="gc-quiet">Scenarios, not forecasts. After tax takes {pct(p.tax)} of the gain. Reaching {goal} assumes nothing new goes in after {last}.</p>
        </div>
      </div>
    </section>
  )
}
