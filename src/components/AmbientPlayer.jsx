import React, { useState } from 'react'
import { useAmbient } from './AmbientContext'

// The visible ambient control — a calm, loose play/pause that lives in the
// navbar next to the name. All the audio logic lives in AmbientProvider
// (AmbientContext), which sits above the router so playback persists across
// every page; this component only reflects that state and sends commands.

export default function AmbientPlayer() {
  const amb = useAmbient()
  const [hover, setHover] = useState(false)
  const prefersReduced = typeof window !== 'undefined' &&
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!amb) return null
  const { built, playing, everPlayed, track, vol, loop, toggle, next, prev, setVol, toggleLoop } = amb

  return (
    <>
      <style>{`
        @keyframes amb-eq1 { 0%,100%{height:4px} 50%{height:16px} }
        @keyframes amb-eq2 { 0%,100%{height:16px} 50%{height:8px} }
        @keyframes amb-eq3 { 0%,100%{height:8px} 50%{height:16px} }
        @keyframes amb-eq4 { 0%,100%{height:12px} 50%{height:4px} }
        .amb-eq { width: 4px; background: radial-gradient(circle, currentColor 1.45px, transparent 1.75px) 0 100% / 4px 4px; }
      `}</style>

      <div
        className="relative flex items-center flex-shrink-0"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={(e) => { if (e.target.matches(':focus-visible')) setHover(true) }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHover(false) }}
      >
        {/* Compact play/pause equalizer chip */}
        <button
          onClick={toggle}
          disabled={!built}
          title={built ? (playing ? `Pause: ${track.title}` : 'Play ambient radio') : 'Loading…'}
          aria-label={playing ? 'Pause music' : 'Play music'}
          className="kk-icon-btn"
          style={{ background: playing ? 'var(--k-raised-hover)' : undefined, color: 'var(--color-brand)' }}
        >
          {hover ? (
            playing ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 1 }}><path d="M8 5v14l11-7z" /></svg>
            )
          ) : (
            <span className="flex items-end gap-px" style={{ height: 16 }} aria-hidden="true">
              {[8, 16, 12, 4].map((h, n) => (
                <span key={n} className="amb-eq" style={{
                  height: h,
                  animation: (playing && !prefersReduced) ? `amb-eq${n + 1} ${0.9 + n * 0.12}s steps(3) infinite` : 'none',
                }} />
              ))}
            </span>
          )}
        </button>

        {/* Compact track indicator when playing (desktop only) */}
        {playing && (
          <div onClick={toggle} className="hidden xl:flex flex-col justify-center cursor-pointer select-none min-w-0 ml-2.5">
            <span className="text-[11.5px] font-medium leading-tight truncate text-foreground" style={{ maxWidth: 120 }}>{track.title}</span>
          </div>
        )}

        {/* Hover-reveal (desktop): prev / next / volume — open, no box */}
        <div
          className="hidden md:flex items-center transition-all duration-300 ease-out overflow-hidden"
          style={{ maxWidth: hover ? 180 : 0, opacity: hover ? 1 : 0 }}
        >
          <button onClick={prev} title="Previous track" aria-label="Previous track"
            className="flex-shrink-0 flex items-center justify-center hover:text-foreground text-muted-foreground/70 transition-colors ml-1.5" style={{ width: 22, height: 30 }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
          </button>
          <button onClick={next} title="Next track" aria-label="Next track"
            className="flex-shrink-0 flex items-center justify-center hover:text-foreground text-muted-foreground/70 transition-colors" style={{ width: 22, height: 30 }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M16 6h2v12h-2zm-2.5 6L5 6v12z"/></svg>
          </button>
          <button onClick={toggleLoop} title={loop ? 'Loop: on (repeat this song)' : 'Loop: off'} aria-label="Toggle loop" aria-pressed={loop}
            className="relative flex-shrink-0 flex items-center justify-center transition-colors ml-0.5"
            style={{ width: 22, height: 30, color: loop ? 'var(--color-accent)' : undefined }}>
            <span className={loop ? '' : 'text-muted-foreground/70 hover:text-foreground'} style={{ display: 'inline-flex' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 2l4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                <path d="M7 22l-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" />
              </svg>
            </span>
            {loop && <span aria-hidden="true" className="absolute rounded-full" style={{ width: 3, height: 3, background: 'var(--color-accent)', bottom: 3, left: '50%', transform: 'translateX(-50%)' }} />}
          </button>
          <input
            type="range" min="0" max="100" value={vol}
            onChange={(e) => setVol(parseInt(e.target.value, 10))}
            aria-label="Ambient volume"
            className="ambient-vol flex-shrink-0 ml-1.5"
            style={{ width: 46, accentColor: 'var(--color-accent)' }}
          />
        </div>
      </div>
    </>
  )
}
