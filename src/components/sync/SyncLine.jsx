import React from 'react'
import { LockIcon } from '../gold/kit'
import { syncWords } from './words'
import './sync.css'

export const SyncIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4.5 10a8 8 0 0 1 14.2-2.6l1.8 2.1M20.5 4.5v5h-5M19.5 14a8 8 0 0 1-14.2 2.6l-1.8-2.1M3.5 19.5v-5h5" />
  </svg>
)

// Where this page's records are: in this browser only, or synced and when.
// `trouble` is what the page itself has to say, and comes first. `off` and `act`
// are the words for a device that isn't linked.
export default function SyncLine({ state, trouble, off = 'Saved in this browser only.', act = 'Sync your devices', onOpen }) {
  const { text, warn } = state.on ? syncWords(state) : { text: off }
  const go = state.ask ? 'Choose' : state.on ? 'Devices' : act
  if (trouble) return <p className="gc-private"><LockIcon /><span>{trouble}</span></p>
  return (
    <p className={`gc-private sy-line ${warn ? 'is-warn' : ''}`}>
      {state.on ? <SyncIcon /> : <LockIcon />}
      <span>
        <span role="status">{text}</span>{' '}
        {go && <button type="button" className="kk-link" onClick={onOpen}>{go}</button>}
      </span>
    </p>
  )
}
