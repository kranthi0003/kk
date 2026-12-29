import React from 'react'
import { fmtDate, pct, qty } from '../../lib/btcLedger.mjs'
import { FUNDS } from '../../lib/usStocks.mjs'
import { DotBar, Head } from '../bitcoin/kit'
import { fmtTime } from '../gold/kit'
import { change, inr, signed, tone, unitsOf, usd, usdPrice, useUs } from './kit'

const Fact = ({ name, children }) => <div className="kk-leader"><dt>{name}</dt><dd>{children}</dd></div>

function Fund({ f, share, how }) { // `share` is of the total, when there's more than one
  const { name = f.id, full = 'Not followed any more' } = FUNDS[f.id] || {}
  const gain = f.worth - f.put
  const all = f.waiting >= f.worth // nothing but buys that are waiting for their units
  return (
    <li className="kk-sheet bp-card us-fund">
      <div>
        <div className="bp-card-top"><p className="kk-h3">{name}</p><span className="kk-chip">{f.id}</span></div>
        <p className="gc-quiet">{full}</p>
        <p className="bp-big">{usd(f.worth)}</p>
        <p className="gc-quiet">{inr(f.worthR)}</p>
        {!all && f.price && <p className={`us-fund-gain ${tone(gain, f.put)}`}>{signed(usd, gain)} ({change(gain, f.put)})</p>}
      </div>
      <div>
        {share !== null && <DotBar value={share} max={1} label={`${name}'s share of the total`} />}
        <dl className="gc-facts">
          {share !== null && <Fact name="Share of the total">{pct(share)}</Fact>}
          <Fact name={f.id === 'MSFT' ? 'Shares' : 'Units'}>{all ? 'Waiting' : qty(f.units, 6)}</Fact>
          <Fact name="Average cost">{f.average === null ? '\u2014' : usdPrice(f.average)}</Fact>
          <Fact name={!f.price ? 'Price' : how.at ? `${how.live ? 'Live price' : 'Last trade'}, ${fmtTime(how.at)}` : `Last close, ${fmtDate(how.day, { year: undefined })}`}>{f.price ? usdPrice(f.price[1]) : 'None'}</Fact>
          <Fact name="Put in">{usd(f.put)}</Fact>
        </dl>
        {!all && !f.price && <p className="gc-hint">It counts at what it cost.</p>}
        {!all && f.price && f.waiting > 0 && <p className="gc-hint">{usd(f.waiting)} of it is waiting for its {unitsOf(f.id)}, and counts at what it cost.</p>}
      </div>
    </li>
  )
}

export default function Holdings() {
  const { book, fresh } = useUs()
  if (!book.funds.length) return null
  return (
    <section className="kk-section" aria-labelledby="us-holds-h">
      <div className="kk-wrap">
        <Head id="us-holds-h" label="Holdings" title="What you own" />
        <ul className="us-holds">{book.funds.map((f) => <Fund key={f.id} f={f} how={fresh[f.id]} share={book.funds.length > 1 && book.worth > 0 ? f.worth / book.worth : null} />)}</ul>
      </div>
    </section>
  )
}
