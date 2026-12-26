import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ThemeToggle from '../components/ThemeToggle'
import { startDotField } from '../lib/dotField'
import { startFlow } from '../lib/flow'
import { prefersStill } from '../lib/useOnScreen'
import Mark from './Mark'
import Wordmark from './Wordmark'
import { HOME, NAME } from './name'
import { to } from './parts'
import { Contact, Give, Money, Plan, Promises, Questions, Road, Story, Today, Why } from './sections'
import { startVine } from './vine'
import { Words, fill } from './words'
import './latha.css'

// #/latha, behind the lock in src/components/Lock.jsx, which hands over what the
// page says as `content`. This folder is meant to move to a site of its own one
// day; what it borrows from this one is the lock, the kk-* styles, DotArt,
// ThemeToggle, dotField, flow and useOnScreen.

const go = (part, smooth) => {
  const behavior = smooth && !prefersStill() ? 'smooth' : 'instant'
  const el = part && document.getElementById(`lt-${part.toLowerCase()}`)
  if (!el) { window.scrollTo({ top: 0, behavior }); return }
  el.scrollIntoView({ behavior })
  document.getElementById(`${el.id}-title`)?.focus({ preventScroll: true })
}

export default function LathaPage({ content, part }) {
  const all = useMemo(() => fill(content), [content])
  const { bar, first, foot, title } = all
  const [play] = useState(() => !part && !prefersStill())
  const [together, setTogether] = useState(!play)
  const [stuck, setStuck] = useState(false)
  const main = useRef(null)
  const word = useRef(null)
  const words = useRef(null)
  const dots = useRef(null)
  const opened = useRef(false)
  const onDone = useCallback(() => setTogether(true), [])

  useEffect(() => {
    const was = document.title
    document.title = title
    return () => { document.title = was }
  }, [])

  // #/latha/<part> opens the page at that part.
  useEffect(() => {
    let gone = false
    if (opened.current) go(part, true)
    else document.fonts.ready.then(() => { if (!gone) { opened.current = true; go(part) } })
    return () => { gone = true }
  }, [part])
  const onClick = (e) => {
    const a = e.target.closest?.('a')
    if (a && a.hash === window.location.hash && a.hash.startsWith(HOME)) { e.preventDefault(); go(part, true) }
  }

  useEffect(() => {
    const field = startDotField(dots.current, { scene: 'rest', calm: () => [...(words.current?.children ?? []), ...document.querySelectorAll('.kk-top-row > *')] })
    const stopFlow = startFlow(main.current)
    return () => { field.stop(); stopFlow() }
  }, [])
  useEffect(() => {
    if (!together) return undefined
    let vine
    let gone = false
    document.fonts.ready.then(() => { if (!gone) vine = startVine({ page: main.current, word: word.current }) })
    return () => { gone = true; vine?.stop() }
  }, [together])

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <Words.Provider value={all}>
      <div className="pr-backdrop-base" aria-hidden="true" />
      <div className="kk-home lt-page min-h-screen text-foreground" onClick={onClick}>
        <a href="#lt-main" className="btn-primary kk-skip" onClick={(e) => { e.preventDefault(); main.current.focus() }}>{bar.skip}</a>
        <nav className={`kk-top ${stuck ? 'is-stuck' : ''}`} aria-label={NAME}>
          <div className="kk-wrap kk-top-row lt-bar">
            <a href={HOME} className="lt-brand"><Mark />{NAME}</a>
            <div className="lt-links">
              {bar.parts.map(([id, label]) => <a key={id} href={to(id)} className="kk-fill">{label}</a>)}
            </div>
            <div className="kk-top-end">
              <a href={to('give')} className="kk-top-btn">{bar.donate}</a>
              <a href="#home" className="lt-kk" aria-label="KK, Kranthi Kiran's site" title="Kranthi Kiran's site"><span className="kk-monogram">KK</span></a>
              <ThemeToggle />
            </div>
          </div>
        </nav>

        <main ref={main} id="lt-main" tabIndex={-1}>
          <div className="lt-vine" aria-hidden="true" />
          <canvas className="lt-front" aria-hidden="true" />
          <section className="lt-first">
            <span className="kk-dots" aria-hidden="true"><canvas ref={dots} /></span>
            <div className="kk-wrap" ref={words}>
              <Wordmark wordRef={word} play={play} onDone={onDone} />
              <p className="kk-label lt-status">{first.status}</p>
              <p className="lt-line"><b>{first.line[0]}</b> {first.line[1]}</p>
              <div className="kk-btns lt-go">
                <a className="btn-primary" href={to('plan')}>{first.plan}</a>
                <a className="btn-secondary" href={to('give')}>{first.give}</a>
                <a className="kk-link" href={to('today')}>{first.today}</a>
              </div>
            </div>
          </section>
          <Story />
          <Plan />
          <Today />
          <Why />
          <Give />
          <Money />
          <Road />
          <Questions />
          <Promises />
          <Contact />
        </main>
        <footer className="kk-foot">
          <div className="kk-wrap kk-credit lt-credit">
            <p>{foot.left}</p>
            <p>{foot.checked}</p>
            <p>© {new Date().getFullYear()} <a className="kk-fill" href="#home">{foot.by}</a></p>
          </div>
        </footer>
      </div>
    </Words.Provider>
  )
}
