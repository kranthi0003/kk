import React, { useId, useState } from 'react'
import { oldKeyFromPassword } from '../../lib/btcStore.mjs'
import { CloseIcon } from '../gold/kit'

// Records saved before 24 Nov 2026 are still sealed on this device with the
// password the page had then, which isn't the one it has now. This asks for the
// older one once and brings them over.
export default function OldRecords({ onOpen, onClose }) {
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const id = useId()
  const submit = async (e) => {
    e.preventDefault()
    if (busy || !pass) return
    setBusy(true)
    setErr('')
    try {
      await onOpen(await oldKeyFromPassword(pass))
    } catch (reason) {
      setErr(reason?.name === 'OperationError' ? "That password didn't open them. It's the one from before 24 Nov 2026, not the one that opens this page now." : "They couldn't be opened here. Try again in a current browser.")
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit}>
      <div className="gc-card-top">
        <p className="kk-label">Earlier records</p>
        <button type="button" className="kk-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
      </div>
      <div className="gc-part">
        <h2 className="kk-h3">Bring over what you logged before</h2>
        <p className="gc-hint">It's still on this device, sealed with the password this page had until 24 Nov 2026. That isn't the one that opens the page now. Enter the older one once to move everything here.</p>
        <div className="gc-field">
          <label htmlFor={id}>Password from before 24 Nov 2026</label>
          <input id={id} data-first="" type="password" className="kk-field" autoComplete="off" value={pass} readOnly={busy}
            onChange={(e) => { setPass(e.target.value); setErr('') }} aria-invalid={!!err} aria-describedby={`${id}-hint`} />
          <p id={`${id}-hint`} className="gc-hint is-warn" role="alert">{err}</p>
        </div>
        <div className="gc-form-end">
          <button type="submit" className="btn-primary" disabled={busy || !pass}>{busy ? 'Opening\u2026' : 'Bring them over'}</button>
          <button type="button" className="btn-secondary" onClick={onClose}>Not now</button>
        </div>
      </div>
    </form>
  )
}
