import React, { useState, useEffect } from 'react'
import { onPresenceSync, getPresenceState } from './VisitorTracker'

export default function VisitorCount() {
  const [count, setCount] = useState(null)
  const [ghosts, setGhosts] = useState(() => localStorage.getItem('ghosts_off') !== '1')

  useEffect(() => {
    const syncCount = () => {
      const state = getPresenceState()
      setCount(Object.keys(state).length)
    }

    const unsub = onPresenceSync(syncCount)
    syncCount()

    return () => { unsub() }
  }, [])

  if (count === null || count < 2) return null

  const toggle = () => {
    window.dispatchEvent(new Event('toggle-ghosts'))
    setGhosts(g => !g)
  }

  return (
    <button
      onClick={toggle}
      title={ghosts ? 'Hide other visitors’ cursors' : 'Show other visitors’ cursors'}
      className="kk-sheet kk-viewers animate-fade-in-up"
    >
      <span className="kk-live" style={{ '--dot': '#1fa36b' }} aria-hidden="true" />
      <span><b>{count}</b> viewing now</span>
      <span>
        {ghosts ? 'cursors on' : 'cursors off'}
      </span>
    </button>
  )
}
