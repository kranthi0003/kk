import React, { useState } from 'react'
import { GROUPS, KINDS, kindNamed, kindOf } from '../../lib/wealth.mjs'
import { Seg } from '../bitcoin/kit'
import { PlusIcon, Swatch, useWealth } from './kit'

// Every category there is, to pick one from. Someone's own ones are in it too, and
// so is a place to name another.
export default function Pick({ onPick, owed: first = false, picked }) {
  const { state, silver } = useWealth()
  const [owed, setOwed] = useState(first)
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const mine = [...new Set(state.entries.map((e) => e.k))].map(kindOf).filter((k) => k.mine)
  const all = [...KINDS.filter((k) => !k.auto), ...mine]
  const groups = owed ? ['owed'] : GROUPS
  const make = (e) => { e.preventDefault(); if (name.trim()) onPick(kindNamed(name, owed, state.entries)) }
  const chip = (k) => (
    <button key={k.id} type="button" className="kk-ctl wl-kind" aria-pressed={picked === undefined ? undefined : picked === k.id} onClick={() => onPick(k.id)}><Swatch k={k.id} />{k.name}</button>
  )
  return (
    <div className="wl-pick">
      <Seg className="wl-side" label="Which side it's on" value={owed ? 'owe' : 'own'} onChange={(v) => { setOwed(v === 'owe'); setNaming(false) }} options={[{ id: 'own', label: 'I own it' }, { id: 'owe', label: 'I owe it' }]} />
      <div className="wl-kinds">
        {groups.map((id) => {
          const here = all.filter((k) => k.group === id)
          return here.length > 0 && <React.Fragment key={id}>{here.map(chip)}</React.Fragment>
        })}
        {!naming && <button type="button" className="kk-ctl wl-kind is-new" onClick={() => setNaming(true)}><PlusIcon />Your own category</button>}
      </div>
      {naming && (
        <form className="wl-naming" onSubmit={make}>
          <input className="kk-field" autoFocus maxLength={40} autoComplete="off" aria-label="Name of your category" placeholder={owed ? 'Like "Chit fund"' : 'Like "Art" or "Royalties"'} value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="btn-secondary" disabled={!name.trim()}>Use it</button>
        </form>
      )}
      <p className="gc-hint">{owed ? "What's left to pay, not what you borrowed at the start." : `Your gold coins, ${silver ? 'silver, ' : ''}Bitcoin and US stocks are already in, from their own pages. Leave those out here.`}</p>
    </div>
  )
}
