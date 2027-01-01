import React, { useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import { BEAD, STRAND, unitFor, weigh, worthOf } from '../../lib/silver.mjs'
import { startStage } from '../../lib/silverStage'
import { SoundIcon, rupees } from '../gold/kit'
import { fineWords, pointed, weightWords } from './kit'

// The silver as one long anklet, and a line under it that reads whatever is pointed
// at. Every entry has a stretch of it, in the order they were added. `wish` is the
// weight that's being typed in answer to the first question.
export default function Anklet({ entries, rate, wish = 0, lit, sound, onSound, onLit, onOpen, onBead, onRub, stageRef }) {
  const canvas = useRef(null)
  const stage = useRef(null)
  const hooks = useRef(null)
  hooks.current = { onBead, onRub }
  const total = weigh(entries)
  const spans = useMemo(() => {
    let at = 0
    return entries.map((e) => { const from = at; at += e.g; return { e, from, to: at } })
  }, [entries])

  useEffect(() => {
    stage.current = startStage({ canvas: canvas.current, onBead: () => hooks.current.onBead(), onRub: (loud) => hooks.current.onRub(loud) })
    return () => { stage.current.stop(); stage.current = null }
  }, [])
  useImperativeHandle(stageRef, () => ({ get stage() { return stage.current }, get el() { return canvas.current } }), [])
  useEffect(() => { stage.current.show(total, wish) }, [total, wish])
  const one = spans.find((s) => s.e.id === lit)
  // With only one entry there's nothing to tell apart.
  useEffect(() => { stage.current.light(one && spans.length > 1 ? [one.from, one.to] : null) }, [one, spans])

  const point = (e) => { const box = canvas.current.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top] }
  const under = (e) => { const g = stage.current.find(...point(e)); return g === null ? null : spans.find((s) => g >= s.from && g < s.to)?.e.id || null }
  const by = unitFor(Math.max(total, wish))
  const strands = Math.floor(total / by / STRAND + 1e-9)
  const beads = Math.ceil((total / by - strands * STRAND) / BEAD - 1e-9)
  const told = !total ? 'An anklet with nothing on it yet.'
    : `An anklet laid open, with ${[strands && `${strands} full strand${strands === 1 ? '' : 's'}`, beads && `${beads} bead${beads === 1 ? '' : 's'}${strands ? ' on the next' : ''}`].filter(Boolean).join(' and ')}: ${weightWords(total)}.`
  return (
    <>
      <div className="gc-album-top">
        <p className="kk-label">Anklet</p>
        <div>
          <button type="button" className="kk-icon-btn" aria-pressed={sound} aria-label="Anklet sounds" title={sound ? 'Turn sounds off' : 'Turn sounds on'} onClick={onSound}><SoundIcon on={sound} /></button>
          <p className="gc-mono">1 bead = {weightWords(BEAD * by)}</p>
        </div>
      </div>
      <canvas ref={canvas} className="sv-anklet" role="img" aria-label={told} data-lit={lit ? '' : undefined}
        onPointerMove={(e) => { stage.current.rub(...point(e), e.timeStamp); if (pointed(e)) onLit(under(e)) }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') onLit(null) }}
        onClick={(e) => { const id = under(e); if (id && (lit === id || window.matchMedia('(hover: hover)').matches)) onOpen(id); else onLit(id) }} />
      <p className="sv-read">
        {one ? <><b>{one.e.what || 'Silver'}</b><span>{weightWords(one.e.g)}</span><span>{fineWords(one.e.fine)}</span>{rate && <span>{rupees(worthOf(one.e, rate))}</span>}</>
          : <span>1 strand = {weightWords(STRAND * by)}</span>}
      </p>
    </>
  )
}
