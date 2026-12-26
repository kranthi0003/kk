import React from 'react'
import { SETS } from '../../lib/goldArt'
import { GOAL, SET } from '../../lib/goldCoins.mjs'
import Coin from './Coin'
import { BackIcon, CloseIcon, HALLMARK, NextIcon, fmtDay, percent, rupees, signed } from './kit'

// One coin's card: where it sits in the album, what it cost and what it's
// worth. The arrows go through the album, and so do the arrow keys.
export default function CoinCard({ coin, total, rates, worthWord, onGo, onEdit, onRemove, onClose }) {
  const { no, entry, karat } = coin
  const set = Math.floor(((no - 1) % GOAL) / SET)
  const now = rates ? rates[karat] : null
  const size = Math.round(Math.min(216, Math.max(132, window.innerHeight * 0.24)))
  const gain = now !== null && entry.paid !== null ? now - entry.paid : null
  return (
    <div className="gc-card">
      <div className="gc-card-top">
        <p className="kk-label">{SETS[set].name}, {((no - 1) % SET) + 1} of {SET}</p>
        <button type="button" className="kk-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
      </div>
      <div className="gc-card-coin">
        <button type="button" className="kk-icon-btn" onClick={() => onGo(no - 1)} disabled={no <= 1} aria-label="Previous coin"><BackIcon /></button>
        <Coin set={set} karat={karat} size={size} />
        <button type="button" className="kk-icon-btn" onClick={() => onGo(no + 1)} disabled={no >= total} aria-label="Next coin"><NextIcon /></button>
      </div>
      <h2 className="gc-card-no" aria-live="polite">No. {no}</h2>
      <dl className="gc-facts">
        <div className="kk-leader"><dt>Purity</dt><dd>{karat}K, {HALLMARK[karat]}</dd></div>
        <div className="kk-leader"><dt>Bought</dt><dd>{entry.date ? fmtDay(entry.date) : 'No date'}</dd></div>
        <div className="kk-leader"><dt>Paid</dt><dd>{entry.paid === null ? 'No price' : rupees(entry.paid)}</dd></div>
        <div className="kk-leader"><dt>{worthWord}</dt><dd>{now === null ? 'No rate yet' : rupees(now)}</dd></div>
        {gain !== null && (
          <div className="kk-leader">
            <dt>{gain < 0 ? 'Loss' : 'Profit'}</dt>
            <dd className={gain < 0 ? 'is-down' : 'is-up'}>{signed(gain)}{entry.paid > 0 && ` (${percent((gain / entry.paid) * 100)})`}</dd>
          </div>
        )}
      </dl>
      {entry.note && <p className="gc-card-note">{entry.note}</p>}
      {gain !== null && gain < 0 && <p className="gc-quiet">New coins start lower: the price you paid has 3% GST and a making charge in it.</p>}
      <div className="gc-form-end">
        <button type="button" className="btn-primary" onClick={onEdit}>{entry.paid === null ? 'Add the price' : 'Edit'}</button>
        <button type="button" className="btn-secondary" onClick={onRemove}>Remove</button>
      </div>
    </div>
  )
}
