import React, { memo, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { SIGN } from '../../lib/btcArt'
import { fmtDate, fmtYm, money, qty } from '../../lib/btcLedger.mjs'
import { startStage } from '../../lib/goldStage'
import SetArt from '../gold/SetArt'
import { BLOCK, isFull, monthLook, spanOf, startLook, yearArt, yearName } from './kit'

export const STRIP = 14 // blocks across a row from before the plan
const YEAR = 12

// `year` is for the first slot of a row, which says it on a phone.
const Slot = memo(function Slot({ i, state, mark, label, tab, year }) {
  return (
    <button type="button" data-i={i} data-year={year} tabIndex={tab ? 0 : -1} className={`bp-slot ${state}`} aria-label={label}>
      {!state.includes('is-in') && (
        <>
          <svg viewBox="0 0 40 40" fill="none" strokeLinecap="round" aria-hidden="true">
            <rect x="2" y="2" width="36" height="36" rx="5" pathLength={state.includes('is-missed') ? undefined : 28} />
          </svg>
          {mark && <span aria-hidden="true">{mark}</span>}
        </>
      )}
    </button>
  )
})

// The calendar year a row belongs to.
const YearNo = ({ no, now }) => <span className={`bp-year-no ${now ? 'is-now' : ''}`} aria-hidden="true">{no}</span>

// What a slot looks like and what it says. `first` is the plan's first month,
// while it hasn't come yet.
function slotOf(m, halvings, base, first) {
  const day = fmtYm(m.ym, 'long')
  const any = m.fill.btc + m.fill.cash + m.fill.dep > 0
  const half = halvings.has(m.ym) ? ' Halving expected.' : ''
  if (any) {
    const full = isFull(m.fill)
    return { state: full ? 'is-in' : `is-part ${m.when === 'now' ? 'is-next' : ''}`, mark: '', label: `${day}, ${money(m.got, base)} of ${money(m.due, base)} in.${half}` }
  }
  if (m.when === 'now') return { state: 'is-next', mark: '+', label: `${day}, nothing in yet. ${money(m.due, base)} due.${half} Log a buy.` }
  if (m.when === 'past') return { state: 'is-missed', mark: '', label: `${day}, nothing went in.${half}` }
  if (first) return { state: 'is-first', mark: 1, label: `${day}, month 1. ${money(m.due, base)} planned. The plan starts here.` }
  return { state: halvings.has(m.ym) ? 'is-ahead is-half' : 'is-ahead', mark: halvings.has(m.ym) ? '\u00bd' : m.k + 1, label: `${day}, month ${m.k + 1}. ${money(m.due, base)} planned.${half}` }
}

// The chain: what came before the plan, then a row of twelve blocks for every
// year. It works like the gold album: one tab stop, then the arrow keys.
// `early` are the blocks before the plan, and one still in the air is
// `pending`. The stage draws what's here; blocks in the air come from `fly`.
export default function Board({ early, months, years, phases, halvings, base, onOpen, stageRef }) {
  const grid = useRef(null)
  const board = useRef(null)
  const sky = useRef(null)
  const stage = useRef(null)
  const first = useRef(0)
  first.current = early.length
  const now = months.findIndex((m) => m.when === 'now')
  const [at, setAt] = useState(() => early.length + Math.max(0, now))
  const total = early.length + months.length

  const looks = useMemo(() => [
    ...early.map((b, i) => (b.pending ? null : startLook(i, b.part))),
    ...months.map((m) => (m.fill.btc + m.fill.cash + m.fill.dep > 0 ? monthLook(m, halvings) : null)),
  ], [early, months, halvings])

  useEffect(() => {
    stage.current = startStage({
      board: board.current,
      sky: sky.current,
      slots: () => [...grid.current.querySelectorAll('.bp-slot')],
      piece: { ...BLOCK, get first() { return first.current } },
    })
    return () => { stage.current.stop(); stage.current = null }
  }, [])
  useImperativeHandle(stageRef, () => ({
    get stage() { return stage.current },
    slot: (i) => grid.current?.querySelector(`[data-i="${i}"]`),
  }), [])

  useEffect(() => { stage.current.layout() }, [early.length])
  const drawn = JSON.stringify(looks)
  useEffect(() => { if (!stage.current.busy) stage.current.show(looks) }, [drawn]) // eslint-disable-line react-hooks/exhaustive-deps

  const slotAt = (e) => { const b = e.target.closest?.('.bp-slot'); return b ? Number(b.dataset.i) : -1 }
  const n = early.length
  const step = (i, key, ctrl) => {
    if (key === 'ArrowRight') return Math.min(total - 1, i + 1)
    if (key === 'ArrowLeft') return Math.max(0, i - 1)
    if (i < n) {
      const row = Math.floor(i / STRIP)
      if (key === 'ArrowDown') return i + STRIP < n ? i + STRIP : n + Math.min(YEAR - 1, Math.round(((i % STRIP) * (YEAR - 1)) / (STRIP - 1)))
      if (key === 'ArrowUp') return i - STRIP >= 0 ? i - STRIP : i
      if (key === 'Home') return ctrl ? 0 : row * STRIP
      if (key === 'End') return ctrl ? total - 1 : Math.min(n, (row + 1) * STRIP) - 1
      return undefined
    }
    const k = i - n
    const row = Math.floor(k / YEAR) * YEAR
    if (key === 'ArrowDown') return k + YEAR < months.length ? i + YEAR : i
    if (key === 'ArrowUp') {
      if (k >= YEAR) return i - YEAR
      return n ? Math.min(n - 1, Math.floor((n - 1) / STRIP) * STRIP + Math.round(((k % YEAR) * (STRIP - 1)) / (YEAR - 1))) : i
    }
    if (key === 'Home') return ctrl ? 0 : n + row
    if (key === 'End') return ctrl ? total - 1 : n + row + YEAR - 1
    return undefined
  }
  const onKeyDown = (e) => {
    const i = slotAt(e)
    const to = i < 0 ? undefined : step(i, e.key, e.ctrlKey)
    if (to === undefined) return
    e.preventDefault()
    setAt(to)
    grid.current.querySelector(`[data-i="${to}"]`).focus()
  }
  const onClick = (e) => {
    const i = slotAt(e)
    if (i < 0) return
    setAt(i)
    onOpen(i)
  }
  const onPoint = (e) => {
    const i = e.type === 'pointerleave' ? -1 : slotAt(e)
    stage.current?.point(looks[i] ? i : -1)
  }
  const tab = Math.min(at, total - 1)
  const done = months.filter((m) => m.done).length
  const before = new Set(early.map((b) => b.d.slice(0, 4))) // the years those are from

  return (
    <div
      ref={grid} className="gc-grid bp-chain" role="grid" aria-label={`Chain: ${done} of ${months.length} months are in`}
      onKeyDown={onKeyDown} onClick={onClick} onPointerOver={onPoint} onPointerLeave={onPoint}
      onFocus={(e) => { const i = slotAt(e); if (i >= 0) { setAt(i); stage.current?.point(looks[i] ? i : -1) } }}
      onBlur={() => stage.current?.point(-1)}
    >
      {n > 0 && (
        <div role="row" className="gc-row bp-early">
          <span role="rowheader" className="gc-row-art" title={`Before the plan, ${n} in`}>
            <SetArt rows={SIGN} />
            {before.size === 1 && <YearNo no={[...before][0]} />}
            <span className="sr-only">Before the plan, {n} in</span>
          </span>
          {early.map((b, i) => (
            <span key={b.id} role="gridcell">
              <Slot i={i} state={b.pending ? 'is-ahead' : 'is-in'} mark="" tab={i === tab} label={`${fmtDate(b.d)}, ${b.part === 'cash' ? `${money(b.b, base)} set aside` : `${qty(b.u)} BTC`}, before the plan`} />
            </span>
          ))}
        </div>
      )}
      {phases.map((ph) => (
        <div key={ph.id} role="rowgroup" className="bp-phase" aria-label={ph.name}>
          {years.slice(ph.from - 1, ph.to).map((y) => (
            <div key={y.y} role="row" className="gc-row">
              <span role="rowheader" className="gc-row-art" title={`${yearName(y.y - 1)}, year ${y.y}: ${spanOf(y.from, y.to)}`}>
                <SetArt rows={yearArt(y.y - 1)} part={y.share} />
                <YearNo no={y.from.slice(0, 4)} now={now >= 0 && Math.floor(now / YEAR) === y.y - 1} />
                <span className="sr-only">{yearName(y.y - 1)}, year {y.y}, {spanOf(y.from, y.to)}</span>
              </span>
              {months.slice((y.y - 1) * YEAR, y.y * YEAR).map((m) => (
                <span key={m.k} role="gridcell"><Slot i={n + m.k} tab={n + m.k === tab} year={m.k % YEAR ? undefined : `\u2019${m.ym.slice(2, 4)}`} {...slotOf(m, halvings, base, now < 0 && m.k === 0)} /></span>
              ))}
            </div>
          ))}
          <span className="bp-phase-name" aria-hidden="true">{ph.name}</span>
        </div>
      ))}
      <canvas ref={board} className="gc-coins" aria-hidden="true" />
      <canvas ref={sky} className="gc-sky" aria-hidden="true" />
    </div>
  )
}
