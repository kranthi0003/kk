import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { tools } from '../lib/tools'

// The hero's featured tools: a strip below the photo and intro that drifts
// slowly left to right, one item per entry in `tools`, so a new tool appears
// without touching this file. Hover or focus shows a small card; tools with a
// link open it, the rest pin the card on click or tap.

const SPEED = 34 // px per second
const TOUCH_HOLD = 3500 // ms the strip stays still after a tap

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function MeetingIcon() {
  const id = `ts-meet-${useId().replace(/:/g, '')}`
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="85%" cy="10%" r="100%">
          <stop offset="0" stopColor="#1e2748" />
          <stop offset="0.65" stopColor="#0b0e19" />
        </radialGradient>
      </defs>
      <rect width="52" height="52" rx="13" fill={`url(#${id})`} />
      {[[9, 8], [14, 16], [19, 22], [24, 12]].map(([x, h]) => (
        <rect key={x} x={x - 1.5} y={26 - h / 2} width="3" height={h} rx="1.5" fill="#6df0b2" />
      ))}
      <path d="M30 26.5 L35 31.5 L44 19.5" fill="none" stroke="#f6ee3d" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="8" y="38" width="36" height="3" rx="1.5" fill="#f6ee3d" opacity="0.28" />
    </svg>
  )
}

function RanksIcon() {
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true">
      <rect width="52" height="52" rx="13" fill="#f4efe4" />
      <path d="M8 16 L18 16 L28 24 L44 24" fill="none" stroke="#b3ab98" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M8 26 L18 34 L28 34 L44 36" fill="none" stroke="#b3ab98" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M8 38 L18 28 L28 16 L42 14" fill="none" stroke="#d2552b" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="42" cy="14" r="3.6" fill="#d2552b" />
    </svg>
  )
}

function PlainIcon({ tool }) {
  const hue = tool.hue ?? 250
  const id = `ts-plain-${useId().replace(/:/g, '')}`
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`oklch(52% 0.15 ${hue})`} />
          <stop offset="1" stopColor={`oklch(30% 0.09 ${hue})`} />
        </linearGradient>
      </defs>
      <rect width="52" height="52" rx="13" fill={`url(#${id})`} />
      <text x="26" y="36" textAnchor="middle" fontFamily="Newsreader, Georgia, serif" fontSize="28" fill="#fff">
        {tool.name.slice(0, 1)}
      </text>
    </svg>
  )
}

const ICONS = { meeting: MeetingIcon, ranks: RanksIcon }

export function ToolIcon({ tool }) {
  const Icon = ICONS[tool.cover]
  return Icon ? <Icon /> : <PlainIcon tool={tool} />
}

export default function ToolStrip({ className = '', style }) {
  const [reduce, setReduce] = useState(reducedMotion)
  const [copies, setCopies] = useState(1) // groups per half of the loop
  const [dur, setDur] = useState(60)
  const [hovered, setHovered] = useState(null) // instance key, e.g. "0:model-tracker"
  const [pinned, setPinned] = useState(null)
  const [userPaused, setUserPaused] = useState(false)
  const [touchHold, setTouchHold] = useState(false)
  const [pop, setPop] = useState(null)
  const root = useRef(null)
  const view = useRef(null)
  const track = useRef(null)
  const first = useRef(null)
  const press = useRef('')
  const holdTimer = useRef(0)
  const popId = `ts-pop-${useId().replace(/:/g, '')}`
  const activeKey = pinned ?? hovered
  const shown = activeKey ? tools.find(t => t.id === activeKey.split(':')[1]) : null
  const paused = userPaused || touchHold || !!activeKey

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return undefined
    const on = () => setReduce(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  // Enough copies that each half of the track is at least as wide as the strip,
  // so translating by half the track loops with no gap or jump.
  useLayoutEffect(() => {
    if (reduce) return undefined
    const measure = () => {
      const setW = first.current?.getBoundingClientRect().width || 0
      const viewW = view.current?.getBoundingClientRect().width || 0
      if (!setW || !viewW) return
      const n = Math.max(1, Math.ceil(viewW / setW))
      setCopies(n)
      setDur(Math.round((n * setW) / SPEED))
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (view.current) ro.observe(view.current)
    if (first.current) ro.observe(first.current)
    return () => ro.disconnect()
  }, [reduce])

  // Place the card above the active item. It lives outside the clipped strip.
  useLayoutEffect(() => {
    if (!activeKey || !root.current) { setPop(null); return }
    const icon = root.current.querySelector(`[data-key="${activeKey}"] .ts-icon`)
    if (!icon) return
    const a = icon.getBoundingClientRect()
    const r = root.current.getBoundingClientRect()
    const edge = (view.current?.getBoundingClientRect().right ?? r.right) - r.left
    const cardW = Math.min(280, window.innerWidth - 32)
    const centre = a.left - r.left + a.width / 2
    const left = Math.min(Math.max(centre, cardW / 2 + 8), edge - cardW / 2 - 8)
    setPop({ left: Math.round(left), top: Math.round(a.top - r.top - 10), width: cardW })
  }, [activeKey, copies])

  const close = useCallback(() => { setPinned(null); setHovered(null) }, [])

  useEffect(() => {
    if (!activeKey) return undefined
    const onKey = e => { if (e.key === 'Escape') close() }
    const onDown = e => { if (root.current && !root.current.contains(e.target)) close() }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown) }
  }, [activeKey, close])

  useEffect(() => () => clearTimeout(holdTimer.current), [])

  const holdForTouch = () => {
    clearTimeout(holdTimer.current)
    setTouchHold(true)
    holdTimer.current = setTimeout(() => setTouchHold(false), TOUCH_HOLD)
  }

  // Keyboard focus can land on an item that has drifted out of view: move the
  // (paused) loop so the focused item sits inside the strip.
  const bringIntoView = el => {
    const anim = track.current?.getAnimations?.()[0]
    if (!anim || !view.current) return
    const v = view.current.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    if (b.left >= v.left + 48 && b.right <= v.right - 48) return
    const half = track.current.scrollWidth / 2
    const current = track.current.getBoundingClientRect().left - v.left
    const wanted = current + (v.left + v.width / 2) - (b.left + b.width / 2)
    const x = Math.min(0, Math.max(-half, wanted))
    // The reversed marquee runs from -half (start) to 0 (end).
    const total = anim.effect.getComputedTiming().duration
    anim.currentTime = ((x + half) / half) * total
  }

  const leave = key => setHovered(h => (h === key ? null : h))

  const renderGroup = (copy, real) => (
    <ul
      key={copy}
      ref={copy === 0 ? first : undefined}
      className="ts-group"
      aria-label={real ? 'Featured tools' : undefined}
      aria-hidden={real ? undefined : true}
    >
      {tools.map(tool => {
        const key = `${copy}:${tool.id}`
        const isShown = activeKey === key
        const common = {
          className: 'ts-tag',
          tabIndex: real ? undefined : -1,
          'aria-describedby': real && isShown ? popId : undefined,
          onFocus: real ? e => { setHovered(key); bringIntoView(e.currentTarget) } : undefined,
          onBlur: real ? () => leave(key) : undefined,
          // Copies are for looks: clicking them works, but they never take focus.
          onMouseDown: real ? undefined : e => e.preventDefault(),
        }
        const inner = (
          <>
            <span className="ts-icon"><ToolIcon tool={tool} /></span>
            <span className="ts-text">
              <span className="ts-name">{tool.name}</span>
              <span className="ts-line">
                <span className={tool.href ? 'ts-status is-live' : 'ts-status'}>{tool.status}</span>
                {tool.tagline && <span className="ts-tagline"> · {tool.tagline}</span>}
              </span>
            </span>
          </>
        )
        return (
          <li
            key={tool.id}
            data-key={key}
            className={`ts-item${isShown ? ' is-active' : ''}`}
            onPointerEnter={e => { if (e.pointerType === 'mouse') setHovered(key) }}
            onPointerLeave={e => { if (e.pointerType === 'mouse') leave(key) }}
          >
            {tool.href
              ? (
                <a
                  href={tool.href}
                  {...common}
                  aria-expanded={real ? pinned === key : undefined}
                  onPointerDown={e => { press.current = e.pointerType; if (e.pointerType !== 'mouse') holdForTouch() }}
                  onClick={e => {
                    // Touch has no hover: the first tap shows the card, a second tap opens the page.
                    const touch = press.current && press.current !== 'mouse'
                    press.current = ''
                    if (touch && pinned !== key) {
                      e.preventDefault()
                      setPinned(key)
                    }
                  }}
                >
                  {inner}
                </a>
              )
              : (
                <button
                  type="button"
                  {...common}
                  aria-expanded={real ? pinned === key : undefined}
                  aria-controls={real ? popId : undefined}
                  onPointerDown={e => { if (e.pointerType !== 'mouse') holdForTouch() }}
                  onClick={() => {
                    // Closing must also drop the focus-driven preview, or the card stays up.
                    if (pinned === key) close(); else setPinned(key)
                  }}
                >
                  {inner}
                </button>
              )}
          </li>
        )
      })}
    </ul>
  )

  const groups = reduce
    ? [renderGroup(0, true)]
    : Array.from({ length: copies * 2 }, (_, i) => renderGroup(i, i === 0))

  return (
    <section ref={root} aria-label="Things I’m building" className={`ts${reduce ? ' is-static' : ''} ${className}`} style={style}>
      <div ref={view} className="ts-view">
        <div
          ref={track}
          className={`ts-track${paused ? ' is-paused' : ''}`}
          style={reduce ? undefined : { '--ts-dur': `${dur}s` }}
        >
          {groups}
        </div>
      </div>
      {!reduce && (
        <button
          type="button"
          className="ts-pause"
          aria-pressed={userPaused}
          aria-label={userPaused ? 'Play moving tools' : 'Pause moving tools'}
          onClick={() => setUserPaused(p => !p)}
        >
          {userPaused
            ? <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="currentColor" /></svg>
            : <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="3.5" width="2.6" height="9" rx="1" fill="currentColor" /><rect x="9.4" y="3.5" width="2.6" height="9" rx="1" fill="currentColor" /></svg>}
        </button>
      )}
      {shown && pop && (
        <div id={popId} className="ts-pop" style={{ left: pop.left, top: pop.top, width: pop.width }}>
          <div className="ts-pop-top">
            <p className="ts-pop-name">{shown.name}</p>
            <span className={shown.href ? 'ts-pop-status is-live' : 'ts-pop-status'}>{shown.status}</span>
          </div>
          <p className="ts-pop-line">{shown.line}</p>
          {shown.href && (pinned === activeKey
            ? <a className="ts-pop-cta" href={shown.href}>Open {shown.name} <span aria-hidden="true">→</span></a>
            : <p className="ts-pop-cta" aria-hidden="true">Click to open →</p>)}
        </div>
      )}
    </section>
  )
}
