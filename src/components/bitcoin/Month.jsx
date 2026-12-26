import React from 'react'
import { clamp, deployPlan, fmtDate, fmtYm, monthlyAt, num, pct, splitFor, ymAdd } from '../../lib/btcLedger.mjs'
import { Block, DotBar, Head, monthLook, sourceOf, useBook } from './kit'
import PriceChart from './PriceChart'

// What this month asks for, and the price it depends on.
export default function Month({ due, onDue }) {
  const { data, p, bk, qt, zone, k, months, halvings, phases, B, L, log } = useBook()
  const K = months.length
  const ladder = data.plan.ladder
  const rule = ladder[zone] || {}
  const m = months[clamp(k, 0, K - 1)]
  const split = splitFor(p, ladder, zone, bk.reserve, m.due)
  const name = fmtYm(m.ym, 'long')
  const y = Math.floor(m.k / 12) + 1
  const phase = phases.find((ph) => y >= ph.from && y <= ph.to)
  const stepAt = k < 0 ? p.every : (Math.floor(k / p.every) + 1) * p.every
  const step = stepAt < K && monthlyAt(p, stepAt) > m.due + 0.005 ? `${B(monthlyAt(p, stepAt))} a month from ${fmtYm(ymAdd(p.start, stepAt), 'long')}` : ''
  const title = k < 0 ? `It starts in ${fmtYm(p.start, 'long')}` : k >= K ? `It finished in ${fmtYm(ymAdd(p.start, K - 1), 'long')}` : `Month ${k + 1} of ${K}`
  const state = k < 0 ? 'The first month.' : m.done ? `${name.split(' ')[0]} is in.` : m.got > 0 ? `${B(m.got)} in, ${B(m.due - m.got)} to go.` : 'Nothing in yet.'
  const weekly = `${B((split.core * 12) / 52)} a week`

  return (
    <section className="kk-section" id="bp-month" aria-labelledby="bp-month-h">
      <div className="kk-wrap">
        <Head id="bp-month-h" label="This month" title={title}>{k >= 0 && k < K && `Year ${y} of ${p.years}${phase ? `, ${phase.name}` : ''}.`}</Head>
        <div className="bp-two">
          {k < K && (
            <div className="kk-sheet bp-card">
              <div className="bp-card-top">
                <p className="kk-label">{name.split(' ')[0]}</p>
                <span className="kk-chip">{rule.label}</span>
              </div>
              <div className="bp-month">
                <Block look={monthLook(m, halvings)} size={148} />
                <div>
                  <p className="bp-big">{B(m.due)}</p>
                  <p className="gc-quiet">{L(m.due * qt.fx)}{split.res > 0 ? '' : `, or ${weekly}`}</p>
                  <p className="bp-month-state">{state}</p>
                </div>
              </div>
              {split.res > 0 && (
                <dl className="gc-facts">
                  <div className="kk-leader"><dt>Buy, {weekly}</dt><dd>{B(split.core)}</dd></div>
                  <div className="kk-leader"><dt>Set aside</dt><dd>{B(split.res)}</dd></div>
                </dl>
              )}
              {rule.note && <p className="bp-rule-note">{rule.note}</p>}
              {due.length > 0 && (
                <ul className="bp-due">
                  {due.map((d) => <li key={d.id}><span>{d.text}</span><button type="button" className="kk-ctl" onClick={() => onDue(d)}>{d.go}</button></li>)}
                </ul>
              )}
              <div className="kk-btns">
                <button type="button" className="btn-primary" onClick={() => log()}>Log a buy</button>
                {split.res > 0 && <button type="button" className="btn-secondary" onClick={() => log({ k: 'res' })}>Set cash aside</button>}
              </div>
              {step && <p className="gc-quiet bp-step">Next step-up: {step}.</p>}
            </div>
          )}
          <Price />
        </div>
        <Reserve split={split} />
      </div>
    </section>
  )
}

function Price() {
  const { qt, live, refresh, feedOn, year, today, B, L } = useBook()
  const busy = live.status === 'loading' || live.status === 'refreshing'
  const down = Number.isFinite(qt.change) && qt.change < 0
  return (
    <div className="kk-sheet bp-card">
      <div className="bp-card-top">
        <p className="kk-label">Price</p>
        {Number.isFinite(qt.change) && <p className="gc-mono"><b className={down ? 'is-down' : 'is-up'}>{down ? '\u2212' : '+'}{pct(Math.abs(qt.change) / 100)}</b> in 24h</p>}
      </div>
      <p className="bp-big">{B(qt.price)} <span className="bp-local">{L(qt.local)}</span></p>
      <PriceChart />
      <p className="bp-from-high"><b>{pct(qt.dd)}</b> below the high of {B(qt.high)}{qt.highAt && <> on <span className="whitespace-nowrap">{fmtDate(qt.highAt)}</span></>}.</p>
      <p className="gc-quiet bp-price-end">
        <span>{sourceOf(qt, today)}{qt.failed && " The live price didn't load."}</span>
        {feedOn && <button type="button" className="kk-link" onClick={refresh} disabled={busy}>{busy ? 'Refreshing\u2026' : 'Refresh'}</button>}
        {year.length > 0 && <span className="bp-key"><i aria-hidden="true" />what you bought</span>}
      </p>
    </div>
  )
}

// Cash kept back near the high, and the levels that put it to work. Only
// there once the plan asks for it or there's something in it.
function Reserve({ split }) {
  const { data, p, bk, qt, zone, st, update, today, k, B } = useBook()
  const ladder = data.plan.ladder
  const used = st.cycle?.used || {}
  const dep = deployPlan(ladder, zone, bk.reserve, used)
  if (bk.reserve <= 0.5 && dep.total < 1 && split.res <= 0) return null
  const full = p.capMonths * monthlyAt(p, clamp(k, 0, p.years * 12 - 1))
  const mark = (i, on) => update((s) => {
    const cycle = s.cycle || { high: qt.high, at: qt.highAt, used: {} }
    const next = { ...(cycle.used || {}) }
    if (on) next[i] = today
    else delete next[i]
    return { ...s, cycle: { ...cycle, used: next } }
  })
  return (
    <div className="kk-sheet bp-reserve">
      <div className="bp-reserve-top">
        <div>
          <p className="kk-label">Reserve</p>
          <p className="bp-big">{B(bk.reserve)}</p>
          <p className="gc-quiet">Full at {B(full)}. After that, all of it goes in.</p>
        </div>
        <div>
          <DotBar value={bk.reserve} max={full} label="Reserve" tone="cash" />
          <p className="gc-quiet bp-reserve-now">{dep.total >= 1 ? `About ${B(dep.total)} of it is due to be spent now.` : bk.reserve > 0.5 ? 'It waits for one of these.' : 'Nothing set aside yet.'}</p>
        </div>
      </div>
      <ul className="gc-steps bp-triggers">
        {ladder.slice(1).map((r, n) => {
          const i = n + 1
          const hit = zone >= i
          return (
            <li key={i} className={used[i] ? 'is-used' : hit ? 'is-hit' : ''}>
              <p className="bp-trigger">{'\u2212'}{pct(num(r.from), 0)}</p>
              <div>
                <p className="kk-h3">{B(qt.high * (1 - num(r.from)))}</p>
                <p className="gc-mono">deploys {pct(num(r.deploy), 0)} of what's left</p>
                <p className="gc-quiet">
                  {used[i] ? `Done ${fmtDate(used[i])}.` : hit ? 'Reached.' : 'Waiting.'}
                  {hit && <button type="button" className="kk-link" onClick={() => mark(i, !used[i])}>{used[i] ? 'Undo' : 'Mark as done'}</button>}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
