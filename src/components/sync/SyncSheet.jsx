import React, { useEffect, useId, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { codeTaken, codeWaiting, sync } from '../../lib/sync'
import { inFours, linkFor, readCode } from '../../lib/syncCode.mjs'
import Sheet from '../gold/Sheet'
import { CloseIcon } from '../gold/kit'
import { countOf, failWords, pageNames, pageOf, syncWords, thingsOf, whenWords } from './words'

// The panel behind the line that says where the records are: turning syncing on,
// linking a device with a code, and everything about the devices that share one.
// `state` comes from useSync, and `has` is how many records are here.
export default function SyncSheet({ state, has, onClose, onDone, onBack }) {
  const [linking, setLinking] = useState(() => !!codeWaiting() || (!state.on && !has))
  const [starting, setStarting] = useState(false)
  const done = (text, undo) => { onClose(); onDone(text, undo) }
  return (
    <Sheet label="Devices" onClose={() => { codeTaken(); onClose() }}>
      {state.ask ? <Choose state={state} onClose={onClose} onDone={done} />
        : linking ? <Link state={state} has={has} onBack={has || state.on ? () => setLinking(false) : null} onClose={onClose} onDone={done} />
          : state.on && !starting ? <Linked state={state} onClose={onClose} onDone={done} onBack={onBack} />
            : <TurnOn busy={starting} onBusy={setStarting} onClose={onClose} onLink={() => setLinking(true)} />}
    </Sheet>
  )
}

function Top({ title, onClose }) {
  const words = useRef(null)
  // One step gave way to the next, and the button that was pressed went with it.
  useEffect(() => { if (document.activeElement === document.body) words.current.focus() }, [title])
  return (
    <div className="gc-form-top">
      <div>
        <p className="kk-label">Devices</p>
        <h2 ref={words} tabIndex={-1} className="gc-form-title">{title}</h2>
      </div>
      <button type="button" className="kk-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
    </div>
  )
}

function TurnOn({ busy, onBusy, onClose, onLink }) {
  const [error, setError] = useState('')
  const start = async () => {
    onBusy(true)
    setError('')
    try { await sync.start() } catch (e) { setError(failWords(e.why)) }
    onBusy(false)
  }
  return (
    <>
      <Top title="Sync your devices" onClose={onClose} />
      <p className="sy-text">Turn this on, then scan one code on each device. It covers {pageNames()}, and only your devices can read what's saved.</p>
      {error && <p className="gc-hint is-warn" role="alert">{error}</p>}
      <div className="gc-form-end">
        <button type="button" data-first className="btn-primary" onClick={start} disabled={busy}>{busy ? 'Turning on\u2026' : 'Turn on syncing'}</button>
        <button type="button" className="btn-secondary" onClick={onLink} disabled={busy}>I have a code</button>
      </div>
    </>
  )
}

// A code someone scanned is used right away. Otherwise it's pasted, or filled in
// by the browser's saved passwords.
function Link({ state, has, onBack, onClose, onDone }) {
  const [typed, setTyped] = useState(codeWaiting)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [other, setOther] = useState(false) // already linked, with another code
  const field = useRef(null)
  const errorId = useId()
  const link = async (code, sure = false) => {
    codeTaken()
    setError('')
    const mine = readCode(code)
    if (!mine) { setError(failWords('typo')); field.current?.focus(); return }
    if (state.on && mine === state.code) { sync.now(); onDone('This device is already linked.'); return }
    if (state.on && !sure) { setOther(true); return }
    setBusy(true)
    try {
      await sync.link(mine)
      const now = sync.look(state.id)
      if (now.trouble) throw Object.assign(new Error('Not linked'), { why: now.trouble })
      if (!now.ask) onDone('This device is linked.')
    } catch (e) {
      setBusy(false)
      setError(failWords(e.why))
    }
  }
  const once = useRef(false)
  useEffect(() => {
    if (once.current || !typed) return
    once.current = true
    link(typed)
  }, [])

  if (other) {
    return (
      <>
        <Top title="Use another code?" onClose={onClose} />
        <p className="sy-text">This device already syncs with a different code. With the new one, it leaves those devices and joins the others.</p>
        <div className="gc-form-end">
          <button type="button" className="btn-primary" onClick={() => { setOther(false); link(typed, true) }}>Use the new code</button>
          <button type="button" className="btn-secondary" onClick={onClose}>Keep this one</button>
        </div>
      </>
    )
  }
  const home = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone
  return (
    <>
      <Top title={busy ? 'Linking this device\u2026' : 'Link this device'} onClose={onClose} />
      <p className="sy-text">
        {home ? "On a device that's already synced, open this page, tap Devices and copy the code. Then paste it here. Scanning it would open the browser instead."
          : "On a device that's already synced, open this page and tap Devices. Scan the code there with this one's camera, or paste it here."}
      </p>
      <form className="sy-form" onSubmit={(e) => { e.preventDefault(); if (!busy) link(typed) }}>
        <input type="text" name="username" autoComplete="username" value="sync code" readOnly hidden />
        <CodeField autoComplete="current-password" value={typed} onChange={setTyped} inputRef={field} invalid={!!error} describedBy={errorId} />
        <p id={errorId} className="gc-hint is-warn" role="alert">{error}</p>
        <div className="gc-form-end">
          <button type="submit" className="btn-primary" aria-disabled={busy}>{busy ? 'Linking\u2026' : 'Link this device'}</button>
          {onBack && <button type="button" className="btn-secondary" onClick={onBack} disabled={busy}>Back</button>}
        </div>
      </form>
      {!has && !state.on && !busy && <p className="gc-hint">No other device has it? Close this and start here.</p>}
    </>
  )
}

// The code in a password field, which is what lets a password manager fill it in
// or save it. `whole` is shown in full below, to write down.
function CodeField({ value, onChange, inputRef, invalid, describedBy, whole, children, ...rest }) {
  const [show, setShow] = useState(false)
  const id = useId()
  return (
    <div className="gc-field">
      <label htmlFor={id}>Code</label>
      <div className="sy-field">
        <input ref={inputRef} id={id} name="password" className="kk-field" type={show && !whole ? 'text' : 'password'} value={value} onChange={(e) => onChange?.(e.target.value)}
          autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={invalid} aria-describedby={describedBy} {...rest} />
        <button type="button" className="kk-ctl" onClick={() => setShow(!show)} aria-pressed={show} aria-label="Show the code">{show ? 'Hide' : 'Show'}</button>
        {children}
      </div>
      {show && whole && <p className="sy-code">{whole}</p>}
    </div>
  )
}

// This device and the synced copy each have something the other doesn't.
function Choose({ state, onClose, onDone }) {
  const { here, there, both } = state.ask
  const count = (n, extra) => countOf(state.id, n, extra)
  const what = thingsOf(state.id)
  const [error, setError] = useState('')
  const pick = (way, text) => () => {
    try { onDone(text, sync.choose(state.id, way)) } catch (e) { setError(e.why === 'space' ? 'This browser has no room to put these aside, so nothing was changed.' : failWords(e.why)) }
  }
  return (
    <>
      <Top title={`Which ${what} are right?`} onClose={onClose} />
      <p className="sy-text">This device has {count(here)} and the synced copy has {count(there)}, and they aren't the same ones.</p>
      <div className="sy-picks">
        <button type="button" data-first onClick={pick('there', `Using the synced ${what}.`)}><b>Use the {count(there, 'synced ')}</b><span>What's on this device is put aside.</span></button>
        <button type="button" onClick={pick('here', `Using this device's ${what} everywhere.`)}><b>Use this device's {count(here)}</b><span>They replace the synced ones on every device.</span></button>
        <button type="button" onClick={pick('both', `Kept both: ${count(both)}.`)}><b>Keep both, {count(both)}</b><span>Not if you typed the same ones twice.</span></button>
      </div>
      {error && <p className="gc-hint is-warn" role="alert">{error}</p>}
    </>
  )
}

function Linked({ state, onClose, onDone, onBack }) {
  const { text, warn } = syncWords(state)
  const { trouble, code, at } = state
  if (trouble === 'gone') return <Gone state={state} onClose={onClose} onDone={onDone} />
  const link = linkFor(pageOf(state.id), code)
  return (
    <>
      <div className="gc-part">
        <Top title={at ? 'Scan it on another device' : 'Almost there'} onClose={onClose} />
        <p className={`sy-text ${warn ? 'is-warn' : ''}`} role="status">
          {text} {warn && <button type="button" className="kk-link" onClick={() => sync.now()}>Try again</button>}
        </p>
        {at > 0 && (
          <div className="sy-share">
            <div className="sy-qr"><QRCodeSVG value={link} title="QR code that links another device" size={168} level="M" bgColor="#ffffff" fgColor="#0b0b0b" /></div>
            <div>
              <p>The camera opens this page there. After the password, everything is in it.</p>
              <Copy text={link}>Copy the link</Copy>
            </div>
          </div>
        )}
      </div>
      {at > 0 && (
        <>
          <Keep code={code} />
          <Earlier state={state} onDone={onDone} onBack={onBack} />
        </>
      )}
      <Leave onDone={onDone} />
    </>
  )
}

function Copy({ text, children, className = 'kk-ctl' }) {
  const [said, setSaid] = useState('')
  useEffect(() => {
    if (!said) return undefined
    const timer = setTimeout(() => setSaid(''), 2000)
    return () => clearTimeout(timer)
  }, [said])
  const copy = () => navigator.clipboard.writeText(text).then(() => setSaid('Copied'), () => setSaid("Couldn't copy"))
  return <button type="button" className={className} onClick={copy}><span role="status">{said || children}</span></button>
}

// The code itself, for a password manager, a note on paper, or a page saved to a
// phone's Home Screen, which a scan can't reach.
function Keep({ code }) {
  const [asked, setAsked] = useState(false)
  // A browser offers to save a password once its form has gone and the address
  // is set again, as if the page had moved on. Chrome can also be asked directly.
  useEffect(() => { if (asked) window.history.replaceState(window.history.state, '') }, [asked])
  const save = (e) => {
    e.preventDefault()
    if (window.PasswordCredential) navigator.credentials.store(new window.PasswordCredential({ id: 'sync code', name: 'Sync code', password: inFours(code) })).catch(() => {})
    setAsked(true)
  }
  return (
    <div className="gc-part">
      <h3 className="kk-h3">Keep the code safe</h3>
      <p className="sy-text">If you lose all your devices, only this code or a backup file brings everything back.</p>
      {asked
        ? <p className="gc-hint" role="status">If your browser asked, it's with your saved passwords as "sync code". If it didn't, copy the code and keep it somewhere safe. <button type="button" className="kk-link" onClick={() => setAsked(false)}>Show it again</button></p>
        : (
          <form className="sy-form" onSubmit={save}>
            <input type="text" name="username" autoComplete="username" value="sync code" readOnly hidden />
            <CodeField autoComplete="new-password" value={inFours(code)} whole={inFours(code)}><Copy text={inFours(code)}>Copy</Copy></CodeField>
            <button type="submit" className="btn-secondary">Save it with my passwords</button>
          </form>
        )}
    </div>
  )
}

const FEW = 6
function Earlier({ state, onDone, onBack }) {
  const [list, setList] = useState(null)
  const [error, setError] = useState(false)
  const [all, setAll] = useState(false)
  const count = (n) => countOf(state.id, n)
  const open = async (e) => {
    if (!e.currentTarget.open || list) return
    setError(false)
    try {
      // the ten newest, and before that the last one of each hour
      const copies = await sync.earlier(state.id)
      setList(copies.filter((c, i) => c.here || i < 10 || Math.floor(copies[i - 1].at / 3600000) !== Math.floor(c.at / 3600000)))
    } catch { setError(true) }
  }
  const back = (copy) => {
    const { before, after } = sync.bringBack(state.id, copy.view)
    onDone(`Brought back ${count(copy.count)}.`, () => onBack(after, before))
  }
  return (
    <details className="gc-part sy-earlier" onToggle={open}>
      <summary className="kk-h3">Earlier copies</summary>
      {error && <p className="gc-hint is-warn" role="alert">They didn't load. Close this and open it again.</p>}
      {!list && !error && <p className="gc-hint">Loading…</p>}
      {list && !list.length && <p className="gc-hint">None yet. One is kept after every change.</p>}
      {list?.length > 0 && (
        <ul>
          {(all ? list : list.slice(0, FEW)).map((copy) => (
            <li key={copy.at + String(!!copy.here)}>
              <p><b>{count(copy.count)}</b><span>{copy.here ? `Here before it was linked, ${whenWords(copy.at)}` : `Saved ${whenWords(copy.at)}`}</span></p>
              <button type="button" className="kk-ctl" onClick={() => back(copy)}>Bring back</button>
            </li>
          ))}
        </ul>
      )}
      {list?.length > FEW && <button type="button" className="kk-link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>}
    </details>
  )
}

const LEAVE = {
  stop: { ask: 'Stop syncing on this device? Everything stays here, and your other devices go on.', act: 'Stop syncing here', done: 'This device no longer syncs.' },
  erase: { ask: 'Delete the synced copy, earlier ones too? Every device keeps what it has, and they stop syncing.', act: 'Delete it', done: 'The synced copy is deleted.' },
}
function Leave({ onDone }) {
  const [sure, setSure] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const go = async () => {
    setBusy(true)
    setError('')
    try {
      await sync[sure]()
      onDone(LEAVE[sure].done)
    } catch (e) {
      setBusy(false)
      setError(failWords(e.why))
    }
  }
  if (!sure) {
    return (
      <div className="gc-part sy-leave">
        <button type="button" className="kk-link" onClick={() => setSure('stop')}>Stop syncing here</button>
        <button type="button" className="kk-link" onClick={() => setSure('erase')}>Delete the synced copy</button>
      </div>
    )
  }
  return (
    <div className="gc-part">
      <p className="sy-text">{LEAVE[sure].ask}</p>
      {error && <p className="gc-hint is-warn" role="alert">{error}</p>}
      <div className="gc-form-end">
        <button type="button" className="btn-primary" onClick={go} disabled={busy}>{LEAVE[sure].act}</button>
        <button type="button" className="btn-secondary" onClick={() => setSure('')} disabled={busy}>Cancel</button>
      </div>
    </div>
  )
}

function Gone({ state, onClose, onDone }) {
  const [busy, setBusy] = useState(false)
  const again = async () => {
    setBusy(true)
    await sync.again()
    setBusy(false)
    if (!sync.look(state.id).trouble) onDone('Syncing again.')
  }
  return (
    <>
      <Top title="The synced copy was deleted" onClose={onClose} />
      <p className="sy-text">Someone chose that on one of your devices. Everything is still here. Do you want to sync again from this device, with the same code?</p>
      <div className="gc-form-end">
        <button type="button" className="btn-primary" onClick={again} disabled={busy}>Sync again</button>
        <button type="button" className="btn-secondary" onClick={() => { sync.stop(); onDone('This device no longer syncs.') }} disabled={busy}>Stop syncing here</button>
      </div>
    </>
  )
}
