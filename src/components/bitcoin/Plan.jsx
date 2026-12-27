import React, { useId } from 'react'
import { before, fmtYm, isYm, limitAt, list, localIso, monthlyAt, num, pct, planArgs, plannedThrough, qty, rateNeeded, reviewNow, tickKey, ymAdd } from '../../lib/btcLedger.mjs'
import { Check, Four, Head, NumField, Seg, Table, Tabs, spanOf, useBook } from './kit'

const TABS = [
  { id: 'years', label: 'Year by year' },
  { id: 'buying', label: 'Buying rules' },
  { id: 'rules', label: 'Rules and tax' },
  { id: 'checks', label: 'Checklists' },
  { id: 'settings', label: 'Settings' },
]

// The whole plan: what goes in and when, the rules for buying, holding and
// selling, two checklists, and every number that can be changed.
export default function Plan({ tab, onTab }) {
  const { data, p, bk, B } = useBook()
  const K = p.years * 12
  const start = before(bk)
  const all = plannedThrough(p, K - 1)
  const need = rateNeeded(planArgs(p), p.target)
  const block = (type, id) => list(data.sections?.plan).find((b) => b.type === type && (!id || b.id === id))
  // what a month asks for, how that moves, and where it stops
  const [first, last] = [monthlyAt(p, 0), monthlyAt(p, K - 1)]
  const moves = Math.abs(last - first) > 0.005
  const limit = limitAt(p)
  const by = `${pct(Math.abs(p.step))} every ${p.every === 1 ? 'month' : `${p.every} months`}`
  return (
    <section className="kk-section" id="bp-plan" aria-labelledby="bp-plan-h">
      <div className="kk-wrap">
        <Head id="bp-plan-h" label="The plan" title={`${B(first)} a month${moves ? `, ${last > first ? 'up' : 'down'} ${by}` : ''}${limit ? ` until it's ${B(p.cap)}` : ''}`} />
        <Four items={[
          {
            label: 'A month', value: moves ? `${B(first)} to ${B(last)}` : B(first),
            note: moves ? `${last > first ? '+' : '\u2212'}${by}${limit ? `, until ${fmtYm(ymAdd(p.start, limit))}` : ''}` : 'every month',
          },
          { label: `In by ${fmtYm(ymAdd(p.start, K - 1))}`, value: B(start + all), note: `${start > 0.5 ? `${B(all)} of it ` : ''}over ${p.years} years` },
          { label: `To reach ${B(p.target, { compact: true })}`, value: Number.isNaN(need) ? 'Out of reach' : need === 0 ? 'No growth' : pct(need), note: need > 0 ? 'growth needed a year' : need === 0 ? 'needed' : '' },
          { label: 'To start with', value: bk.open ? `${qty(bk.open.u, 4)} BTC` : '\u2014', note: bk.open ? `cost ${B(bk.open.b)}` : '' },
        ]} />
        <Tabs id="bp-plan-tabs" label="The plan" tabs={TABS} tab={tab} onTab={onTab}>
          {tab === 'years' && <Schedule />}
          {tab === 'buying' && <Buying />}
          {tab === 'rules' && <Rules rules={block('list')} tax={block('text')} />}
          {tab === 'checks' && <div className="bp-two is-plain"><Checklist b={block('checklist', 'custody')} /><Checklist b={block('checklist', 'yearly')} /></div>}
          {tab === 'settings' && <Settings />}
        </Tabs>
      </div>
    </section>
  )
}

function Schedule() {
  const { p, bk, k, B } = useBook()
  const now = k >= 0 && k < p.years * 12 ? Math.floor(k / 12) + 1 : 0
  let sum = before(bk)
  const rows = Array.from({ length: p.years }, (_, i) => {
    const due = Array.from({ length: 12 }, (__, n) => monthlyAt(p, i * 12 + n))
    const total = due.reduce((s, v) => s + v, 0)
    sum += total
    return { y: i + 1, from: ymAdd(p.start, i * 12), to: ymAdd(p.start, i * 12 + 11), lo: due[0], hi: due[11], total, sum }
  })
  return (
    <Table label="Year by year" head={['Year', 'When', 'Monthly', 'In that year', 'Put in so far']}>
      {rows.map((r) => (
        <tr key={r.y} className={r.y === now ? 'is-now' : undefined} aria-current={r.y === now ? 'true' : undefined}>
          <th scope="row">{r.y}</th>
          <td>{spanOf(r.from, r.to)}</td>
          <td>{Math.abs(r.hi - r.lo) < 0.5 ? B(r.lo) : `${B(r.lo)} to ${B(r.hi)}`}</td>
          <td>{B(r.total)}</td>
          <td>{B(r.sum)}</td>
        </tr>
      ))}
    </Table>
  )
}

function Buying() {
  const { data, qt, zone, B } = useBook()
  const ladder = list(data.plan.ladder)
  return (
    <Table label="Buying rules" className="is-words" head={['Price', 'Below the high', 'Level now', 'Buy and set aside', 'Reserve']}>
      {ladder.map((r, i) => {
        const from = num(r.from)
        const to = ladder[i + 1] ? num(ladder[i + 1].from) : null
        return (
          <tr key={i} className={i === zone ? 'is-now' : undefined} aria-current={i === zone ? 'true' : undefined}>
            <th scope="row">{r.label}</th>
            <td>{to === null ? `${pct(from, 0)} or more` : `${pct(from, 0)} to ${pct(to, 0)}`}</td>
            <td>{to === null ? `Under ${B(qt.high * (1 - from))}` : `${B(qt.high * (1 - to))} to ${B(qt.high * (1 - from))}`}</td>
            <td>{num(r.reserve) > 0 ? `${pct(num(r.core), 0)} and ${pct(num(r.reserve), 0)}` : 'All in'}</td>
            <td>{r.action || (num(r.deploy) > 0 ? `Deploys ${pct(num(r.deploy), 0)} of what's left` : '\u2014')}</td>
          </tr>
        )
      })}
    </Table>
  )
}

function Rules({ rules, tax }) {
  return (
    <div className="bp-rules">
      <ul>
        {list(rules?.items).map((it, i) => <li key={i} data-tone={it.tone}><span className="kk-chip">{it.tag}</span><span>{it.text}</span></li>)}
      </ul>
      <div>
        <p className="kk-h3">{tax?.title}</p>
        <ul className="bp-points">{list(tax?.points).map((t, i) => <li key={i}>{t}</li>)}</ul>
      </div>
    </div>
  )
}

function Checklist({ b }) {
  const { st, update, p, today } = useBook()
  if (!b) return null
  const year = b.per === 'year' ? reviewNow(b, p, today).year : 0
  const key = (id) => tickKey(b, id, year)
  const done = b.items.filter((it) => st.ticks[key(it.id)]).length
  const toggle = (id, on) => update((s) => {
    const ticks = { ...s.ticks }
    if (on) ticks[key(id)] = localIso()
    else delete ticks[key(id)]
    return { ...s, ticks }
  })
  return (
    <div className="bp-checks">
      <div className="bp-card-top">
        <p className="kk-h3">{b.title}{year > 0 && <span className="gc-quiet"> {year}</span>}</p>
        <p className="gc-mono">{done}/{b.items.length}</p>
      </div>
      <ul>{b.items.map((it) => <li key={it.id}><Check on={!!st.ticks[key(it.id)]} onChange={(on) => toggle(it.id, on)}>{it.text}</Check></li>)}</ul>
    </div>
  )
}

function Settings() {
  const { data, st, update, p, qt, base, local } = useBook()
  const startId = useId()
  const setPlan = (key) => (v) => update((s) => {
    const plan = { ...(s.plan || {}) }
    if (v === null || v === undefined || v === '') delete plan[key]
    else plan[key] = v
    return { ...s, plan }
  })
  return (
    <div className="bp-settings">
      <div className="bp-card-top">
        <p className="kk-h3">Plan numbers</p>
        {Object.keys(st.plan || {}).length > 0 && <button type="button" className="kk-link" onClick={() => update((s) => ({ ...s, plan: {} }))}>Back to the plan's defaults</button>}
      </div>
      <div className="bp-fields">
        <div className="gc-field">
          <label htmlFor={startId}>First month</label>
          <input id={startId} type="month" className="kk-field" value={p.start} onChange={(e) => setPlan('start')(isYm(e.target.value) && e.target.value !== data.plan.start ? e.target.value : null)} />
        </div>
        <NumField label="Monthly amount" value={p.monthly} onCommit={setPlan('monthly')} prefix={base.sym} min={0} />
        <NumField label="Step-up" value={p.step} onCommit={setPlan('step')} suffix="%" scale={100} min={-50} max={200} />
        <NumField label="Every (months)" value={p.every} onCommit={setPlan('every')} min={1} max={120} />
        <NumField label="Monthly limit" value={p.cap || ''} onCommit={setPlan('cap')} prefix={base.sym} min={0} placeholder="None" hint="Step-ups stop here. Type 0 for no limit." />
        <NumField label="Target" value={p.target} onCommit={setPlan('target')} prefix={base.sym} min={0} />
        <NumField label="Move to own wallet above" value={p.threshold} onCommit={setPlan('threshold')} prefix={base.sym} min={0} />
        <NumField label="Reserve full at (months)" value={p.capMonths} onCommit={setPlan('capMonths')} min={0} max={60} />
        <NumField label="Starting amount" value={p.openBase} onCommit={setPlan('openBase')} prefix={base.sym} min={0} hint="The stack's value when the plan began. Projections grow from here." />
        <NumField label="Starting stack cost" value={Math.round(p.openLocal)} prefix={local.sym} min={0} hint="Estimated from the price each day. Enter what you really paid to use that."
          onCommit={(v) => setPlan('openLocal')(v === null || Math.abs(v - p.openLocalEst) < 0.5 ? null : v)} />
      </div>
      <Check on={!p.openOff} onChange={(on) => update((s) => {
        const plan = { ...(s.plan || {}) }
        delete plan.openUnits
        if (on) delete plan.openOff
        else plan.openOff = true
        return { ...s, plan }
      })}>Count the starting stack: {qty(p.openUnits)} BTC from {p.openCount} transactions</Check>

      <div className="bp-part">
        <p className="kk-h3">Surcharge band <span className="gc-quiet">tax on gains {pct(p.tax)}</span></p>
        <Seg className="bp-wrap" label="Surcharge band" value={p.surcharge} onChange={(v) => setPlan('surcharge')(v === num(data.plan.surcharge) ? null : v)}
          options={list(data.plan.tax?.bands).map((b) => ({ id: num(b.v), label: b.label }))} />
      </div>

      <div className="bp-part">
        <p className="kk-h3">Live price</p>
        <Check on={!st.feedOff} onChange={(on) => update((s) => ({ ...s, feedOff: !on }))}>Fetch the live price</Check>
        <div className="bp-fields">
          <NumField label="Your price" value={st.manual?.price ?? ''} prefix={base.sym} min={0} hint="Used when the live price is off or won't load."
            onCommit={(v) => update((s) => ({ ...s, manual: v > 0 ? { price: v, fx: num(s.manual?.fx) || qt.fx, at: Date.now() } : null }))} />
          {st.manual && (
            <NumField label={`Your rate, ${local.sym} for ${base.sym}1`} value={st.manual.fx} min={0}
              onCommit={(v) => update((s) => (s.manual ? { ...s, manual: { ...s.manual, fx: v > 0 ? v : qt.fx, at: Date.now() } } : s))} />
          )}
        </div>
      </div>
    </div>
  )
}
