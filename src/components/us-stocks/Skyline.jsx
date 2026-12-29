import React, { useEffect, useRef, useState } from 'react'
import { startSkyline } from '../../lib/usSkyline'
import { change, fmtSpan, tone, usd } from './kit'

// The city (usSkyline.js), and one line under it that reads whichever building
// is pointed at. The arrow keys go from one to the next, and Enter opens it.
export default function Skyline({ months, stageRef, onFloor, onOpen }) {
  const canvas = useRef(null)
  const stage = useRef(null)
  const [id, setId] = useState(null)
  const [items, setItems] = useState([])
  const byTouch = useRef(false)
  const floor = useRef(onFloor)
  floor.current = onFloor
  const look = JSON.stringify(months.map((m) => [m.ym, m.put, m.worth, m.waiting]))
  const logged = JSON.stringify(months.map((m) => [m.ym, m.put, m.waiting]))

  useEffect(() => {
    stage.current = startSkyline(canvas.current, { months })
    stageRef.current = stage.current
    setItems(stage.current.items())
    return () => stage.current.stop()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useRef({ look, logged })
  useEffect(() => {
    if (shown.current.look === look) return
    const built = shown.current.logged !== logged // or only the prices changed, and nothing goes up
    shown.current = { look, logged }
    stage.current.set(months, built ? (part) => floor.current?.(part) : null)
    setItems(stage.current.items())
  }, [look]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stage.current.pick(id), [id])

  const b = items.find((x) => x.id === id)
  const gain = b ? b.worth - b.put : 0
  const under = (e) => {
    const box = canvas.current.getBoundingClientRect()
    return stage.current.at(e.clientX - box.left, e.clientY - box.top)?.id ?? null
  }
  const onKeyDown = (e) => {
    if (!items.length || e.target !== e.currentTarget) return
    const i = items.findIndex((x) => x.id === id)
    const to = { ArrowLeft: i < 0 ? items.length - 1 : i - 1, ArrowRight: i + 1, Home: 0, End: items.length - 1 }[e.key]
    if (e.key === 'Escape') setId(null)
    else if ((e.key === 'Enter' || e.key === ' ') && b) { e.preventDefault(); onOpen(b.id) } else if (to !== undefined) { e.preventDefault(); setId(items[Math.min(items.length - 1, Math.max(0, to))].id) }
  }
  return (
    <div className="us-city" tabIndex={items.length ? 0 : -1} role="group" onKeyDown={onKeyDown}
      aria-label={items.length ? `A skyline of ${items.length} ${items.length === 1 ? 'building' : 'buildings'}. Use the arrow keys to read them, and Enter to open one.` : 'An empty field, with nothing built yet.'}>
      <canvas ref={canvas} aria-hidden="true"
        onPointerDown={(e) => { byTouch.current = e.pointerType !== 'mouse' }}
        onPointerMove={(e) => { if (e.pointerType === 'mouse') setId(under(e)) }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') setId(null) }}
        onClick={(e) => { const at = under(e); if (byTouch.current) setId(at); else if (at) onOpen(at) }} />
      <div className="us-read">
        {b ? (
          <>
            <p aria-live="polite">
              <b>{fmtSpan(b.name)}</b>
              <span>{usd(b.put)} in</span>
              {b.waiting >= b.worth ? <span className="us-wait">waiting for its units</span> : <><span>worth {usd(b.worth)}</span><span className={tone(gain, b.put)}>{change(gain, b.put)}</span></>}
            </p>
            <button type="button" className="kk-ctl us-read-open" onClick={() => onOpen(b.id)}>Open</button>
          </>
        ) : (
          <p className="gc-quiet">{items.length ? "A building a month, as big as it's worth now. Profit lights more windows." : 'Every month you put money in, a building goes up here.'}</p>
        )}
      </div>
    </div>
  )
}
