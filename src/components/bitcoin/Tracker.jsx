import React, { useEffect, useMemo, useRef, useState } from 'react'
import { fill, fmtDate, list, localIso, num, pct, qty } from '../../lib/btcLedger.mjs'
import { coinPrice, marketCoins, signPct, usdShort } from '../../lib/btcMarket.mjs'
import { Four, Head, Seg, Table, Tabs, fmtTime, fmtWhen, useBook } from './kit'
import { useMarket, useSince } from './useMarket'

const TABS = [
  { id: 'moves', label: 'Biggest moves' },
  { id: 'attention', label: 'Getting attention' },
  { id: 'busy', label: 'Busiest trading' },
  { id: 'holders', label: "Who's buying Bitcoin" },
]
const PERIODS = [{ id: 'h1', label: '1h' }, { id: 'd1', label: '24h' }, { id: 'w1', label: '7d' }]

// The rest of the market, for watching only. It loads when it comes on screen
// and stops when it leaves.
export default function Tracker({ onSettings }) {
  const { data, st, today } = useBook()
  const cfg = data.meta.market
  const on = !st.feedOff
  const box = useRef(null)
  const [near, setNear] = useState(false)
  const [tab, setTab] = useState('moves')
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '300px 0px' })
    seen.observe(box.current)
    return () => seen.disconnect()
  }, [])
  const [m, busy, load, need] = useMarket(cfg, on && near)
  const coins = useMemo(() => marketCoins(m?.data?.markets, cfg.minVolume), [m, cfg])
  const since = useSince(m, today)
  const g = m?.data?.global
  const btc = list(m?.data?.markets).find((c) => c.id === 'bitcoin')
  const others = coins.filter((c) => c.id !== 'bitcoin' && Number.isFinite(c.d1))
  const beat = btc && others.length ? others.filter((c) => c.d1 < btc.d1).length / others.length : NaN
  const at = num(m?.at?.markets)
  return (
    <section ref={box} className="kk-section" id="bp-coins" aria-labelledby="bp-coins-h">
      <div className="kk-wrap">
        <Head id="bp-coins-h" label="Coin tracker" title="The market today">For watching only. The plan stays Bitcoin only.</Head>
        {on ? (
          <>
            <Four items={[
              { label: 'Crypto market', value: usdShort(num(g?.mc)), note: Number.isFinite(g?.ch) ? `${signPct(g.ch)} in 24h` : list(m?.failed).includes('global') ? 'Trying again shortly' : '' },
              { label: "Bitcoin's share", value: Number.isFinite(g?.btc) ? pct(g.btc / 100) : '\u2014', note: 'of all crypto' },
              { label: 'Up in 24h', value: coins.length ? `${coins.filter((c) => c.d1 > 0).length} of ${coins.length}` : '\u2014', note: 'coins in the top 250' },
              { label: 'Bitcoin beat', value: Number.isFinite(beat) ? `${pct(beat, 0)} of coins` : '\u2014', note: btc ? `Bitcoin ${signPct(btc.d1)} in 24h` : '' },
            ]} />
            <Tabs label="Coin tracker" tabs={TABS} tab={tab} onTab={setTab}>
              {tab === 'moves' && <Moves m={m} busy={busy} coins={coins} />}
              {tab === 'attention' && <Attention m={m} busy={busy} />}
              {tab === 'busy' && <Busiest m={m} busy={busy} coins={coins} />}
              {tab === 'holders' && <Holders m={m} busy={busy} since={since} need={need} />}
            </Tabs>
            <p className="bp-under gc-quiet">
              {at > 0 && `Updated ${localIso(new Date(at)) === today ? fmtTime(at) : fmtWhen(at)}.`}
              <button type="button" className="kk-link" onClick={() => load(true)} disabled={busy}>{busy ? 'Refreshing\u2026' : 'Refresh'}</button>
            </p>
          </>
        ) : (
          <div className="kk-sheet bp-card bp-off">
            <p>Live prices are off in Settings, so the tracker is paused.</p>
            <button type="button" className="btn-secondary" onClick={onSettings}>Open Settings</button>
          </div>
        )}
      </div>
    </section>
  )
}

const Change = ({ v }) => <span className={`bp-coin-change ${v >= 0 ? 'is-up' : 'is-down'}`}>{signPct(v)}</span>
const Empty = ({ m, busy, part }) => (
  <p className="bp-none">{list(m?.failed).includes(part) ? 'CoinGecko is busy right now. Trying again shortly.' : busy || !m ? 'Loading\u2026' : "Couldn't load this right now. Try Refresh in a minute."}</p>
)

function Coin({ c, rank, change, spark, children }) {
  const { data } = useBook()
  const href = fill(data.meta.market.coinUrl, { id: encodeURIComponent(c.id) })
  return (
    <li className={c.id === 'bitcoin' ? 'is-btc' : undefined}>
      {rank !== undefined && <span className="gc-mono bp-coin-rank">{rank}</span>}
      {c.img ? <img src={c.img} alt="" width="26" height="26" loading="lazy" decoding="async" referrerPolicy="no-referrer" /> : <span className="bp-coin-blank" aria-hidden="true" />}
      <span className="bp-coin-name"><a className="kk-fill" href={href} target="_blank" rel="noopener noreferrer">{c.n}</a><span className="gc-mono">{c.s}{c.r ? ` #${c.r}` : ''}</span></span>
      {spark && <img className="bp-coin-spark" src={spark} alt="" width="72" height="26" loading="lazy" decoding="async" referrerPolicy="no-referrer" />}
      <span className="bp-coin-price">{coinPrice(c.p)}</span>
      {children ?? <Change v={change} />}
    </li>
  )
}

function Moves({ m, busy, coins }) {
  const [per, setPer] = useState('d1')
  const sorted = coins.filter((c) => Number.isFinite(c[per])).sort((a, b) => b[per] - a[per])
  const up = sorted.filter((c) => c[per] > 0).slice(0, 5)
  const down = sorted.filter((c) => c[per] < 0).slice(-5).reverse()
  return (
    <>
      <div className="bp-pad-top">
        <p className="gc-quiet">Top 250 coins with real trading. Stablecoins and tokenized assets are left out.</p>
        <Seg className="bp-small" label="Period" value={per} onChange={setPer} options={PERIODS} />
      </div>
      {sorted.length ? (
        <div className="bp-two is-plain">
          {[['Up', up, 'Nothing is up over this period.'], ['Down', down, 'Nothing is down over this period.']].map(([name, rows, none]) => (
            <div key={name}>
              <p className="kk-label">{name}</p>
              {rows.length ? <ul className="bp-coins">{rows.map((c) => <Coin key={c.id} c={c} change={c[per]} />)}</ul> : <p className="bp-none">{none}</p>}
            </div>
          ))}
        </div>
      ) : <Empty m={m} busy={busy} part="markets" />}
    </>
  )
}

function Attention({ m, busy }) {
  const rows = list(m?.data?.trending).slice(0, 10)
  return (
    <>
      <div className="bp-pad-top"><p className="gc-quiet">Most searched on CoinGecko in the last 24 hours.</p></div>
      {rows.length ? <ol className="bp-coins is-split">{rows.map((c, i) => <Coin key={c.id} c={c} rank={i + 1} change={c.d1} spark={c.spark} />)}</ol> : <Empty m={m} busy={busy} part="trending" />}
    </>
  )
}

function Busiest({ m, busy, coins }) {
  const rows = coins.map((c) => ({ ...c, turn: c.v / c.mc })).sort((a, b) => b.turn - a.turn).slice(0, 6)
  return (
    <>
      <div className="bp-pad-top"><p className="gc-quiet">Traded the most in 24 hours for their size.</p></div>
      {rows.length ? (
        <ul className="bp-coins is-split">
          {rows.map((c) => <Coin key={c.id} c={c}><span className="bp-coin-turn"><b>{pct(c.turn, 0)}</b><span className="gc-mono">{usdShort(c.v)}</span></span></Coin>)}
        </ul>
      ) : <Empty m={m} busy={busy} part="markets" />}
    </>
  )
}

function Holders({ m, busy, since, need }) {
  const { bk, B } = useBook()
  const [kind, setKind] = useState('companies')
  useEffect(() => { need(kind) }, [kind, need])
  const part = m?.data?.[kind]
  const all = list(part?.list)
  const base = since[kind]
  const added = (r) => (base && Number.isFinite(base.h?.[r.n]) ? r.h - base.h[r.n] : NaN)
  const buyers = base ? all.map((r) => ({ ...r, d: added(r) })).filter((r) => r.d >= 0.5).sort((a, b) => b.d - a.d).slice(0, 3) : []
  const lead = kind === 'companies' ? all.find((r) => r.e > 0) : null
  const cost = kind === 'companies'
  return (
    <>
      <div className="bp-pad-top">
        <p className="gc-quiet">
          {!base ? "The biggest holders today. Check back in a day or two to see who's adding."
            : buyers.length ? <>Added the most since {fmtDate(base.d)}: {buyers.map((r, i) => <React.Fragment key={r.n}>{i > 0 && ', '}<b>{r.n}</b> <span className="is-up">+{qty(r.d, 0)}</span></React.Fragment>)}.</>
              : `No one in the top 30 has added any since ${fmtDate(base.d)}.`}
        </p>
        <Seg className="bp-small" label="Holders" value={kind} onChange={setKind} options={[{ id: 'companies', label: 'Companies' }, { id: 'governments', label: 'Governments' }]} />
      </div>
      {all.length ? (
        <>
          <Table label="Who's buying Bitcoin" head={['Holder', 'Bitcoin', 'Of all Bitcoin', cost && 'Average cost', base && `Since ${fmtDate(base.d, { year: undefined })}`].filter(Boolean)}>
            {all.slice(0, 10).map((r) => {
              const d = added(r)
              return (
                <tr key={r.n}>
                  <th scope="row">{r.n}{r.c && <span className="gc-mono"> {r.c}</span>}</th>
                  <td>{qty(r.h, 0)}</td>
                  <td>{Number.isFinite(r.pct) ? pct(r.pct / 100, 2) : '\u2014'}</td>
                  {cost && <td>{r.e > 0 ? B(r.e / r.h) : '\u2014'}</td>}
                  {base && <td>{Number.isFinite(d) ? (Math.abs(d) >= 0.5 ? <span className={d > 0 ? 'is-up' : 'is-down'}>{d > 0 ? '+' : '\u2212'}{qty(Math.abs(d), 0)}</span> : '0') : 'New'}</td>}
                </tr>
              )
            })}
          </Table>
          <p className="gc-quiet bp-pad-end">
            {cost ? 'Companies' : 'Governments'} hold {qty(part.total, 0)} BTC, {Number.isFinite(part.dom) ? pct(part.dom / 100) : '\u2014'} of all Bitcoin.
            {lead && bk.units > 0 && ` Your average cost is ${B(bk.basisB / bk.units)}. ${lead.n}'s is ${B(lead.e / lead.h)}.`}
          </p>
        </>
      ) : <Empty m={m} busy={busy} part={kind} />}
    </>
  )
}
