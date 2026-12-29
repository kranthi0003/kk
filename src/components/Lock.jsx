import React, { useEffect, useRef, useState } from 'react'
import { startDotField } from '../lib/dotField'
import { open, unlocked } from '../lib/lock'
import { prefersStill } from '../lib/useOnScreen'
import ThemeToggle from './ThemeToggle'
import './lock.css'

// The lock in front of a private page. One password opens every page behind it:
// once it has opened one, the others open without asking, for as long as the tab
// isn't reloaded.
//
//   <Lock name="Gold coins" icon={<GoldCoin />}
//     payload={() => import('./lib/goldPayload')}
//     page={() => import('./components/GoldCoins')} />
//
// `payload` loads a file written by scripts/private-payload.mjs. `page` loads the
// page itself, and isn't called until the password is right. The page gets what
// was in the payload as `content`, along with any other props given here. `note`
// is what the lock says about the page, "private" unless told otherwise, and
// `hint` is one more sentence, if there's something to say.

const opened = new Map() // name → the page and its content, once unlocked

async function enter({ name, payload, page }, typed, meanwhile = () => {}) {
  const [box] = Object.values(await payload())
  const content = await open(box, typed)
  const [{ default: Page }] = await Promise.all([page(), meanwhile()])
  opened.set(name, { Page, content })
}

// Keyed, so that going from one locked page to another starts afresh.
export default function Lock(props) {
  return <Door key={props.name} {...props} />
}

function Door({ name, icon, note = 'private', hint, payload, page, ...rest }) {
  const [state, setState] = useState(() => (opened.has(name) ? 'open' : unlocked() ? 'trying' : 'asking'))
  const asked = useRef(false)

  useEffect(() => {
    if (state === 'trying') enter({ name, payload, page }).then(() => setState('open'), () => setState('asking'))
    if (state !== 'open' || !asked.current) return
    // The form has gone. This is how a browser can tell that the password was
    // right, and offer to save it.
    window.history.replaceState(window.history.state, '')
    document.querySelector('main')?.focus({ preventScroll: true })
  }, [state])

  if (state === 'open') {
    const { Page, content } = opened.get(name)
    return <Page {...rest} content={content} />
  }
  if (state === 'trying') return <div className="pr-backdrop-base" aria-hidden="true" />
  return (
    <Ask name={name} icon={icon} note={note} hint={hint} payload={payload}
      onTry={(typed, meanwhile) => enter({ name, payload, page }, typed, meanwhile)}
      onOpen={() => { asked.current = true; setState('open') }} />
  )
}

const TURN = [
  { transform: 'perspective(420px) rotateY(0)', easing: 'ease-in' },
  { transform: 'perspective(420px) rotateY(90deg)', offset: 0.5 },
  { transform: 'perspective(420px) rotateY(-90deg)', offset: 0.5, easing: 'ease-out' },
  { transform: 'perspective(420px) rotateY(0)' },
]
const NO = [0, -9, 8, -6, 4, 0].map((x) => ({ transform: `translateX(${x}px)` }))

function Ask({ name, icon, note, hint, payload, onTry, onOpen }) {
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const field = useRef(null)
  const coin = useRef(null)
  const words = useRef(null)
  const canvas = useRef(null)
  const dots = useRef(null)

  useEffect(() => {
    const was = document.title
    document.title = `${name}, ${note}`
    window.scrollTo({ top: 0, behavior: 'instant' })
    payload().catch(() => {}) // so it's here by the time the password is
    // a phone's keyboard would cover half the screen before anyone asked for it
    if (window.matchMedia('(pointer: fine)').matches) field.current.focus()
    dots.current = startDotField(canvas.current, {
      scene: 'rest',
      calm: () => [...(words.current?.children ?? []), ...document.querySelectorAll('.kk-top-row > *')],
    })
    return () => { document.title = was; dots.current.stop() }
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await onTry(field.current.value, () => {
        if (prefersStill()) return undefined
        dots.current.pulse(coin.current)
        return coin.current.animate(TURN, { duration: 560 }).finished
      })
      onOpen()
    } catch (err) {
      setBusy(false)
      setError(err.name === 'OperationError' ? "That's not the password. Try again." : "The page didn't open. Check your connection and try again.")
      field.current.focus()
      field.current.select()
      if (!prefersStill()) coin.current.animate(NO, { duration: 380 })
    }
  }

  return (
    <>
      <div className="pr-backdrop-base" aria-hidden="true" />
      <div className="kk-home min-h-screen text-foreground">
        <nav className="kk-top" aria-label="Site">
          <div className="kk-wrap kk-top-row">
            <a href="#home" className="kk-brand" aria-label="KK, Kranthi Kiran home"><span className="kk-monogram">KK</span></a>
            <div className="kk-top-end"><ThemeToggle /></div>
          </div>
        </nav>
        <main className="kk-lock">
          <span className="kk-dots" aria-hidden="true"><canvas ref={canvas} /></span>
          <div ref={words} className="kk-lock-words">
            <span ref={coin} className="kk-lock-coin">{icon}</span>
            <h1 className="font-heading">{name}</h1>
            <p>This page is {note}.{hint && ` ${hint}`}</p>
            <form onSubmit={submit}>
              {/* the name a password manager saves it under */}
              <input type="text" name="username" autoComplete="username" value="private pages" readOnly hidden />
              <label htmlFor="kk-lock-password" className="sr-only">Password</label>
              <div className="kk-lock-field">
                <input ref={field} id="kk-lock-password" name="password" className="kk-field" type={show ? 'text' : 'password'} placeholder="Password" required
                  autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                  aria-invalid={!!error} aria-describedby="kk-lock-error" onChange={() => setError('')} />
                <button type="button" className="kk-icon-btn" aria-label="Show the password" aria-pressed={show} title={show ? 'Hide the password' : 'Show the password'}
                  onClick={() => { setShow(!show); field.current.focus() }}><EyeIcon off={show} /></button>
              </div>
              <button type="submit" className="btn-primary" aria-disabled={busy}>Open</button>
              <p id="kk-lock-error" role="alert">{error}</p>
            </form>
          </div>
        </main>
      </div>
    </>
  )
}

const EyeIcon = ({ off }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M4 20 20 4" />}
  </svg>
)
