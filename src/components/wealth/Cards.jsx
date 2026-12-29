import React from 'react'
import { pct } from '../../lib/btcLedger.mjs'
import { kindOf } from '../../lib/wealth.mjs'
import { DotBar, Head } from '../bitcoin/kit'
import Pick from './Pick'
import Row from './Row'
import { Swatch, toneOf, useWealth } from './kit'

// Everything by kind, each with what it adds up to. What's for emergencies has a
// card of its own, and so does what's owed.
function Card({ id, name, v, lines, share, tone, minus, children }) {
  const { inr } = useWealth()
  const known = lines.some((l) => l.v !== null)
  const kinds = new Set(lines.map((l) => l.k))
  return (
    <li id={`wl-card-${id}`} className="kk-sheet wl-card" tabIndex={-1} style={{ '--tone': tone }}>
      <div className="wl-card-top">
        <h3 className="kk-h3">{id === 'safe' && <Swatch k="safe" />}{name}</h3>
        <p className="wl-sum">{!known && lines.length ? '\u2014' : inr(minus && v ? -v : v)}</p>
        {share > 0 && <><DotBar value={share} max={1} label={`${name}: share of what you own`} /><p className="gc-mono">{pct(share)}</p></>}
      </div>
      {lines.length > 0 && <ul>{lines.map((l) => <Row key={l.id} line={l} within={kinds.size === 1 ? name : ''} />)}</ul>}
      {children}
    </li>
  )
}

export default function Cards() {
  const { sums, add, state, fresh } = useWealth()
  const { groups, safe, owed, own } = sums
  const share = (v) => (own > 0 && !fresh ? v / own : 0)
  const strongest = (lines) => toneOf(lines.reduce((m, l) => ((l.v ?? 0) > (m.v ?? -1) ? l : m)).k)
  return (
    <section className="kk-section" id="wl-all" aria-labelledby="wl-all-h">
      <div className="kk-wrap">
        <Head id="wl-all-h" label="Line by line" title="What it's made of">Gold, Bitcoin and US stocks come in from their own pages. Tap anything else to update it.</Head>
        <ul className="wl-cards">
          {groups.map((g) => <Card key={g.id} {...g} share={share(g.v)} tone={strongest(g.lines)} />)}
          <Card id="safe" name="Emergency fund" v={safe.v} lines={safe.lines} share={share(safe.v)} tone={toneOf('safe')}>
            {!safe.lines.length && <p className="wl-none">Tick "emergency fund" on anything you add, and it's kept here, apart from your investments. It still counts in the total.</p>}
          </Card>
          <Card id="owed" name="What you owe" v={owed.v} lines={owed.lines} minus tone={toneOf('homeloan')}>
            {!owed.lines.length && <p className="wl-none">Nothing. <button type="button" className="kk-link" onClick={() => add({ owed: true })}>Add a loan or a card</button></p>}
          </Card>
        </ul>
        <div className="kk-sheet wl-board" id="wl-more">
          <p className="kk-h3">{state.entries.length ? 'Add something else' : 'Add the rest'}</p>
          <Pick onPick={(k) => add({ k })} />
        </div>
      </div>
    </section>
  )
}
export const cardOf = (k) => (k === 'safe' ? 'safe' : kindOf(k).group)
