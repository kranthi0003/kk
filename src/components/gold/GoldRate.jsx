import React, { useState } from 'react'
import { SHOPS } from '../../lib/bullion.mjs'
import { FINENESS, ratesFor, readNumber } from '../../lib/goldCoins.mjs'
import RateForm, { tradeName } from './RateForm'
import { Purity, rupees } from './kit'

const read = (typed) => { const n = readNumber(typed); return n >= 1000 && n <= 1e6 ? n : null }

// The panel for gold's rate, which can be typed in for 22K or 24K.
export default function GoldRate({ album, price, today, onChange, onClose }) {
  const own = album.own?.on === today ? album.own : null
  const [karat, setKarat] = useState(own ? own.karat : 22)
  const page = ratesFor({ pure: price?.pure, today })
  return (
    <RateForm name="Gold rate" label={`${karat}K, one gram`} picker={<Purity value={karat} onChange={setKarat} label="Rate for" />}
      read={read} example="Use the price of one gram, like 11500." base={page?.[karat]} own={own} price={price} duty={album.duty} today={today}
      facts={page ? [[tradeName(price, '24K'), rupees(price.trade)], [`In shops, about ${SHOPS.gold}% more`, rupees(page[24])], [`22K, ${(FINENESS[22] * 100).toFixed(1)}% of that`, rupees(page[22])]] : []}
      onUse={(rate) => onChange({ own: { rate, karat, on: today } }, `Using ${rupees(rate)} for ${karat}K today.`)}
      onBack={() => onChange({ own: null }, "Back to the page's rate.")} onClose={onClose} />
  )
}
