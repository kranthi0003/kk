import React, { useCallback, useEffect, useRef, useState } from 'react'
import profile from '../../assets/profile.png'
import { askTwin, faceAvailable, loadBrain, suggestionsFrom } from '../lib/twin'
import { DotArt } from './Dots'
import { RealMe, TwinText } from './TwinText'

// The floating chat: my AI twin, answering in first person from src/brain
// (see src/lib/twin.js). Replies arrive as a few short texts with a typing
// pause between them, the way I'd actually reply.
const GREETING = [
  'Hi — this is my AI twin.',
  "It only knows what I've actually written and said, so ask me anything about my work, projects, or life.",
]
const START = ['What do you actually do at GitHub?', 'What certifications do you have?', 'What do you do outside work?', 'How does this AI twin work?']

const BUBBLE = [
  '.ooooooo.',
  'o.......o',
  'o.......o',
  'o.o.o.o.o',
  'o.......o',
  'o.......o',
  '.ooooooo.',
  '..oo.....',
  '..o......',
]

// Up to this width the first screen's three buttons fill the row.
const FULL_ROW = '(max-width: 620px)'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
let nextId = 1
const greeting = () => GREETING.map((text) => ({ id: nextId++, role: 'assistant', text, turn: 0 }))

// Earlier turns for the twin, with each reply's texts joined back together.
function historyOf(messages, typed) {
  const out = []
  for (const m of messages) {
    if (m.turn === 0 || m.note) continue
    const text = m.role === 'user' ? typed[m.turn] : m.text
    const prev = out[out.length - 1]
    if (prev && prev.role === m.role && prev.turn === m.turn) prev.text += `\n\n${text}`
    else out.push({ role: m.role, text, turn: m.turn })
  }
  return out
}

function Face({ size = 24 }) {
  return (
    <span className="block flex-shrink-0" style={{ width: size, height: size }}>
      <img src={profile} alt="" className="w-full h-full object-cover" style={{ borderRadius: size > 30 ? 10 : 'var(--r-s)', objectPosition: '32% 18%' }} />
    </span>
  )
}

export default function AIChatbot() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState(greeting)
  // What the visitor typed, by turn. It's kept apart from the twin's replies,
  // because those are the only texts that get turned into links.
  const [typed, setTyped] = useState({})
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [typing, setTyping] = useState(false)
  const [face, setFace] = useState(false)
  const [nudge, setNudge] = useState(false)
  const [aside, setAside] = useState(() => window.matchMedia(FULL_ROW).matches)
  const [suggestions, setSuggestions] = useState(START.slice(0, 3))
  const pool = useRef({ list: START, pos: 3, asked: new Set() })
  const run = useRef(0)
  const ctl = useRef(null)
  const turn = useRef(0)
  const scrollRef = useRef(null)
  const inputRef = useRef(null)

  const nextSuggestions = useCallback(() => {
    const p = pool.current
    const fresh = p.list.filter((q) => !p.asked.has(q))
    if (fresh.length < 3) { p.asked.clear(); p.list = shuffle(p.list); p.pos = 0 }
    const out = []
    for (let n = 0; out.length < 3 && n < p.list.length * 2; n++) {
      const q = p.list[p.pos % p.list.length]
      p.pos++
      if (!p.asked.has(q) && !out.includes(q)) out.push(q)
    }
    setSuggestions(out)
  }, [])

  // The brain and the face check load the first time the chat opens.
  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    loadBrain().then((b) => {
      const list = suggestionsFrom(b)
      if (list.length >= 3 && pool.current.list === START) { pool.current = { list: shuffle(list), pos: 0, asked: pool.current.asked }; nextSuggestions() }
    }).catch(() => {})
    faceAvailable().then(setFace)
  }, [open, nextSuggestions])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, typing, open])

  useEffect(() => () => { run.current++; ctl.current?.abort() }, [])

  // The greeting shows once a visit, for six seconds. A phone's first screen has
  // no free spot for it, so there it waits until that has scrolled out of its
  // way, and leaves if the visitor scrolls back up.
  useEffect(() => {
    if (sessionStorage.getItem('chat_nudged')) return undefined
    let hide
    let watch
    const show = () => {
      if (sessionStorage.getItem('chat_nudged')) return
      sessionStorage.setItem('chat_nudged', '1')
      setNudge(true)
      hide = setTimeout(() => setNudge(false), 6000)
    }
    const t = setTimeout(() => {
      const first = window.matchMedia('(max-width: 860px)').matches && document.querySelector('.kk-hero')
      if (!first) { show(); return }
      watch = new IntersectionObserver((seen) => { if (seen[seen.length - 1].isIntersecting) setNudge(false); else show() }, { rootMargin: `${186 - window.innerHeight}px 0px 0px` })
      watch.observe(first)
    }, 5000)
    return () => { clearTimeout(t); clearTimeout(hide); watch?.disconnect() }
  }, [])

  // On a phone the chat button steps aside while the first screen's buttons
  // pass under it.
  useEffect(() => {
    let watch
    const start = () => {
      watch?.disconnect()
      const row = window.matchMedia(FULL_ROW).matches && document.querySelector('.kk-hero .kk-btns')
      if (!row) { setAside(false); return }
      watch = new IntersectionObserver((seen) => setAside(seen[seen.length - 1].isIntersecting), { rootMargin: `${104 - window.innerHeight}px 0px -50px` })
      watch.observe(row)
    }
    start()
    window.addEventListener('resize', start)
    return () => { window.removeEventListener('resize', start); watch?.disconnect() }
  }, [])

  const say = (text, extra = {}) => setMessages((m) => [...m, { id: nextId++, role: 'assistant', text, turn: turn.current, ...extra }])

  const send = async (raw) => {
    const text = String(raw || '').trim()
    if (!text || busy) return
    const mine = run.current
    turn.current += 1
    pool.current.asked.add(text)
    const asking = turn.current
    const history = historyOf(messages, typed)
    setTyped((all) => ({ ...all, [asking]: text }))
    setMessages((m) => [...m, { id: nextId++, role: 'user', turn: asking }])
    setInput('')
    setBusy(true)
    setTyping(true)
    ctl.current?.abort()
    ctl.current = new AbortController()
    try {
      const brain = await loadBrain()
      const res = await askTwin({ brain, history, message: text, signal: ctl.current.signal })
      if (run.current !== mine) return
      if (!res.ok) {
        setTyping(false)
        say(res.wait ? `whoa, lots of questions at once 😅 give me ${res.wait}s and try again` : 'my brain glitched for a sec 😅 try that again?', { note: true })
      } else {
        // The network wait already covered the first text; later ones get a
        // typing pause that scales with their length.
        for (const [i, b] of res.bubbles.entries()) {
          if (i) { setTyping(true); await sleep(Math.min(1500, 450 + b.length * 14)) } else await sleep(Math.min(600, 120 + b.length * 5))
          if (run.current !== mine) return
          setTyping(false)
          say(b, { real: res.real && i === res.bubbles.length - 1 })
          if (i < res.bubbles.length - 1) await sleep(220)
        }
      }
      nextSuggestions()
    } catch (e) {
      if (run.current === mine && e?.name !== 'AbortError') { setTyping(false); say('my brain glitched for a sec 😅 try that again?', { note: true }) }
    } finally {
      if (run.current === mine) { setBusy(false); setTyping(false) }
    }
  }

  const reset = () => {
    run.current++
    ctl.current?.abort()
    turn.current = 0
    setBusy(false)
    setTyping(false)
    setMessages(greeting())
    setTyped({})
    pool.current.asked.clear()
    nextSuggestions()
  }

  const toFace = () => { setOpen(false); window.location.hash = '#/me' }

  return (
    <>
      {nudge && !open && (
        <div className="kk-nudge animate-fade-in-up">
          <p>Hi — I'm Kranthi's AI twin. Ask me anything.</p>
          <button type="button" onClick={() => setNudge(false)} aria-label="Dismiss">✕</button>
        </div>
      )}

      <button
        type="button"
        onClick={() => { setOpen((o) => !o); setNudge(false); sessionStorage.setItem('chat_nudged', '1') }}
        data-chatbot-btn
        aria-label={open ? 'Close chat' : 'Chat with my AI twin'}
        aria-expanded={open}
        className={`kk-chat-btn ${aside && !open ? 'is-aside' : ''}`}
      >
        {!open && !nudge && <span className="kk-chat-on" aria-hidden="true" />}
        {open ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        ) : (
          <DotArt rows={BUBBLE} style={{ width: 27, height: 27 }} />
        )}
      </button>

      {open && (
        <div role="dialog" aria-label="Chat with my AI twin"
          className="kk-chat kk-sheet animate-fade-in-up">
          <div className="pl-4 pr-3 py-3 flex items-center justify-between gap-2 flex-shrink-0 border-b border-border">
            <div className="flex items-center gap-3 min-w-0">
              <span className="relative flex-shrink-0">
                <Face size={40} />
                <span className="kk-chat-ai">AI</span>
              </span>
              <div className="min-w-0">
                <div className="font-medium leading-tight text-foreground">Kranthi</div>
                <div className="mt-0.5 text-[0.8125rem] leading-snug" style={{ color: 'var(--k-text)' }}>AI twin · built from my own words</div>
              </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button type="button" onClick={toFace} className="kk-ctl" title={face ? 'Talk face to face' : 'Talk out loud'}>
                {face ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M15.5 10.5l4.6-2.6a.6.6 0 01.9.5v7.2a.6.6 0 01-.9.5l-4.6-2.6M4.5 18h9a2 2 0 002-2V8a2 2 0 00-2-2h-9a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" /></svg>
                )}
                {face ? 'Face to face' : 'Talk'}
              </button>
              <button type="button" onClick={reset} className="kk-icon-btn !w-9 !h-9" title="New chat" aria-label="New chat">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
              </button>
            </div>
          </div>

          <div ref={scrollRef} role="log" aria-live="polite" aria-label="Conversation" className="flex-1 overflow-y-auto px-4 py-4 space-y-2 scrollbar-hide">
            {messages.map((msg, i) => {
              const mine = msg.role === 'user'
              const next = messages[i + 1]
              const lastOfGroup = !next || next.role !== msg.role || next.turn !== msg.turn
              return (
                <div key={msg.id} className={lastOfGroup ? 'pb-1.5' : ''}>
                  <div className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                    {!mine && (lastOfGroup ? <Face /> : <span className="w-6 flex-shrink-0" />)}
                    <div className={`kk-say ${mine ? 'is-mine' : ''}`}>
                      {mine ? typed[msg.turn] : <TwinText text={msg.text} />}
                    </div>
                  </div>
                  {msg.real && <RealMe className="pl-8 pt-2" />}
                </div>
              )
            })}
            {typing && (
              <div className="flex items-end gap-2 justify-start">
                <Face />
                <div className="kk-say !py-4 flex items-center gap-1.5">
                  <span className="sr-only">typing</span>
                  {[0, 150, 300].map((d) => <span key={d} aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-muted-foreground motion-safe:animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
                </div>
              </div>
            )}
          </div>

          {!busy && (
            <div className="px-4 pb-3 flex flex-wrap gap-1.5">
              {suggestions.map((q) => (
                <button key={q} type="button" onClick={() => send(q)} className="kk-ask">{q}</button>
              ))}
            </div>
          )}

          <form onSubmit={(e) => { e.preventDefault(); send(input) }} className="px-3 pb-3 flex-shrink-0">
            <div className="kk-type">
              <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Message me…" aria-label="Message" maxLength={500} />
              <button type="submit" disabled={busy || !input.trim()} aria-label="Send">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" /></svg>
              </button>
            </div>
            <div className="mt-2 text-center text-xs" style={{ color: 'var(--k-quiet)' }}>AI twin, not me typing live · it can get things wrong</div>
          </form>
        </div>
      )}
    </>
  )
}
