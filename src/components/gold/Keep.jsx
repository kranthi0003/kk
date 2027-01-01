import React, { useRef } from 'react'
import { fmtWhen } from './kit'

// The backup that keeps everything on this page safe, the silver too.
export default function Keep({ synced, backupAt, any, onBackup, onRestore, onEmpty }) {
  const file = useRef(null)
  return (
    <div className="kk-sheet gc-keep">
      <div>
        <p className="kk-h3">Keep a copy</p>
        <p>{synced ? 'All of this is on your linked devices. A backup file is one more way to get it back, and restoring one changes it everywhere.' : 'All of this is only in this browser. A backup file brings it back here or on another device.'} {backupAt ? `Last one: ${fmtWhen(backupAt)}.` : 'None made yet.'}</p>
      </div>
      <div className="gc-keep-act">
        <button type="button" className="btn-secondary" onClick={onBackup} disabled={!any}>Download a backup</button>
        <button type="button" className="btn-secondary" onClick={() => file.current.click()}>Restore</button>
        {onEmpty && <button type="button" className="kk-link" onClick={onEmpty}>Empty the album</button>}
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onRestore(f) }} />
      </div>
    </div>
  )
}
