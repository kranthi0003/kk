import React, { memo, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { SETS } from '../../lib/goldArt'
import { GOAL, SET } from '../../lib/goldCoins.mjs'
import { startStage } from '../../lib/goldStage'
import SetArt from './SetArt'
import { fmtDay, rupees } from './kit'

const ROWS = Array.from({ length: GOAL / SET }, (_, i) => i)
const COLS = Array.from({ length: SET }, (_, i) => i)

const told = (c) => [
  `Coin ${c.no}, ${SETS[Math.floor(((c.no - 1) % GOAL) / SET)].name}`,
  c.entry.paid !== null && `paid ${rupees(c.entry.paid)}`,
  c.entry.date && fmtDay(c.entry.date),
].filter(Boolean).join(', ')

const Slot = memo(function Slot({ i, no, coin, next, wanted, tab }) {
  return (
    <button
      type="button"
      data-i={i}
      tabIndex={tab ? 0 : -1}
      className={`gc-slot ${coin ? 'is-in' : ''} ${next ? 'is-next' : ''} ${wanted ? 'is-wanted' : ''}`}
      aria-label={coin ? told(coin) : `Slot ${no}, empty. Add coins up to here.`}
    >
      {!coin && (
        <>
          <svg viewBox="0 0 40 40" fill="none" strokeLinecap="round" aria-hidden="true">
            <circle cx="20" cy="20" r="18" pathLength="26" strokeDasharray="0 1" strokeWidth="1.9" />
          </svg>
          <span aria-hidden="true">{next && !wanted ? '+' : no}</span>
        </>
      )}
    </button>
  )
})

// The album: ten rows of ten, each row a set. It works like a grid of cells:
// one tab stop, then the arrow keys. `coins` are the ones already in, `next` is
// where the next will go, and `wish` lights up that many empty slots, for the
// first question.
export default function Board({ album, coins, next, wish = 0, onOpen, onFill, onWish, stageRef }) {
  const grid = useRef(null)
  const board = useRef(null)
  const sky = useRef(null)
  const stage = useRef(null)
  const [at, setAt] = useState(0)
  const first = album * GOAL
  const mine = coins.slice(first, first + GOAL)

  useEffect(() => {
    stage.current = startStage({
      board: board.current,
      sky: sky.current,
      slots: () => [...grid.current.querySelectorAll('.gc-slot')],
    })
    return () => { stage.current.stop(); stage.current = null }
  }, [])
  useImperativeHandle(stageRef, () => ({
    get stage() { return stage.current },
    get el() { return grid.current },
    slot: (i) => grid.current?.querySelector(`[data-i="${i}"]`),
  }), [])

  // The stage draws what's in the album; coins in the air come from `fly`.
  const drawn = mine.map((c) => c.karat).join('')
  useEffect(() => {
    if (stage.current.busy) return
    stage.current.show(mine.map((c, i) => ({ set: Math.floor(i / SET), karat: c.karat })))
  }, [drawn, album]) // eslint-disable-line react-hooks/exhaustive-deps

  const slotOf = (e) => { const b = e.target.closest?.('.gc-slot'); return b ? Number(b.dataset.i) : -1 }
  const onKeyDown = (e) => {
    const i = slotOf(e)
    if (i < 0) return
    const row = Math.floor(i / SET) * SET
    const to = {
      ArrowRight: Math.min(GOAL - 1, i + 1),
      ArrowLeft: Math.max(0, i - 1),
      ArrowDown: i + SET < GOAL ? i + SET : i,
      ArrowUp: i - SET >= 0 ? i - SET : i,
      Home: e.ctrlKey ? 0 : row,
      End: e.ctrlKey ? GOAL - 1 : row + SET - 1,
    }[e.key]
    if (to === undefined) return
    e.preventDefault()
    setAt(to)
    grid.current.querySelector(`[data-i="${to}"]`).focus()
  }
  const onClick = (e) => {
    const i = slotOf(e)
    if (i < 0) return
    setAt(i)
    if (mine[i]) onOpen(first + i + 1)
    else onFill(first + i + 1)
  }
  const onPoint = (e) => {
    const i = e.type === 'pointerleave' ? -1 : slotOf(e)
    stage.current?.point(mine[i] ? i : -1)
    if (e.pointerType !== 'touch') onWish?.(i + 1)
  }

  return (
    <div
      ref={grid}
      className="gc-grid"
      role="grid"
      aria-label={`Album: ${mine.length} of ${GOAL} coins`}
      onKeyDown={onKeyDown}
      onClick={onClick}
      onPointerOver={onPoint}
      onPointerLeave={onPoint}
      onFocus={(e) => { const i = slotOf(e); if (i >= 0) { setAt(i); stage.current?.point(mine[i] ? i : -1) } }}
      onBlur={() => stage.current?.point(-1)}
    >
      {ROWS.map((s) => {
        const have = Math.max(0, Math.min(SET, mine.length - s * SET))
        return (
          <div key={s} role="row" className="gc-row">
            <span role="rowheader" className={`gc-row-art ${have === SET ? 'is-full' : ''}`} title={`${SETS[s].name}, ${have} of ${SET}`}>
              <SetArt rows={SETS[s].rows} part={have / SET} />
              <span className="sr-only">{SETS[s].name}, {have} of {SET}</span>
            </span>
            {COLS.map((c) => {
              const i = s * SET + c
              return (
                <span key={c} role="gridcell">
                  <Slot i={i} no={first + i + 1} coin={mine[i]} next={first + i === next} wanted={!mine[i] && first + i < wish} tab={i === at} />
                </span>
              )
            })}
          </div>
        )
      })}
      <canvas ref={board} className="gc-coins" aria-hidden="true" />
      <canvas ref={sky} className="gc-sky" aria-hidden="true" />
    </div>
  )
}
