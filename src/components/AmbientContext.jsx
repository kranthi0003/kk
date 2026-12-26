import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { IS_LITE } from '../lib/lite'
import { HOME as TRUST } from '../latha/name'

// The ambient-audio ENGINE, provided ABOVE the router so it survives route
// changes and keeps playing in the background no matter which page the visitor
// is on. The visible control (AmbientPlayer) is a thin consumer of this context
// and lives in the navbar. Tracks are embedded via the official YouTube IFrame
// API (licensing/ads handled by YouTube). Auto-advances through the list, loops.

export const TRACKS = [
  { id: 'nYEoxne_20Y', title: 'Neela Nilave',      by: 'Kapil Kapilan · RDX' },
  { id: 'R8egmh5dWzo', title: 'Feel So Close',     by: 'Calvin Harris' },
  { id: '47dtFZ8CFo8', title: 'Safe and Sound',    by: 'Capital Cities' },
  { id: 'DOT1LmQbFFA', title: 'Weightless',       by: 'Martin Garrix & Arijit Singh' },
  { id: 'JgDNFQ2RaLQ', title: 'Sapphire',         by: 'Ed Sheeran' },
  { id: 'fnlJw9H0xAM', title: 'The Search',       by: 'NF' },
  { id: 'WWEs82u37Mw', title: 'Lose My Mind',     by: 'Don Toliver, Doja Cat' },
  { id: 'GCdwKhTtNNw', title: 'Sweater Weather',   by: 'The Neighbourhood' },
  { id: 'nyuo9-OjNNg', title: 'I Wanna Be Yours',  by: 'Arctic Monkeys' },
  { id: 'o_1aF54DO60', title: 'Young and Beautiful', by: 'Lana Del Rey' },
  { id: 'K3Qzzggn--s', title: 'Slow Dancing in the Dark', by: 'Joji' },
  { id: 'pQsF3pzOc54', title: 'Chamber of Reflection', by: 'Mac DeMarco' },
  { id: 'sElE_BfQ67s', title: 'Apocalypse',        by: 'Cigarettes After Sex' },
  { id: 'Ip6cw8gfHHI', title: 'Here With Me',      by: 'd4vd' },
  { id: 'cW8VLC9nnTo', title: 'What Was I Made For?', by: 'Billie Eilish' },
  { id: '6BYIKEH0RCQ', title: 'Liggi',             by: 'Ritviz' },
  { id: 'VF-FGf_ZZiI', title: 'Bad Habit',         by: 'Steve Lacy' },
  { id: '6JHu3b-pbh8', title: 'Thinkin Bout You',  by: 'Frank Ocean' },
  { id: 'myh5xtfUG-I', title: 'double take',       by: 'dhruv' },
  { id: 'LDY_XyxBu8A', title: 'Snooze',            by: 'SZA' },
  { id: 'uPD0QOGTmMI', title: 'Die For You',       by: 'The Weeknd' },
  { id: 'lSD_L-xic9o', title: 'From the Start',    by: 'Laufey' },
  { id: 'uzS3WG6__G4', title: 'Pink + White',      by: 'Frank Ocean' },
  { id: 'sBzrzS1Ag_g', title: 'The Less I Know the Better', by: 'Tame Impala' },
  { id: 'MiAoetOXKcY', title: 'Say Yes to Heaven', by: 'Lana Del Rey' },
  { id: 'vx4kLgnFexo', title: 'My Love Mine All Mine', by: 'Mitski' },
  { id: 'vA86QFrXoho', title: 'Alag Aasmaan',      by: 'Anuv Jain' },
  { id: 'NgsWGfUlwJI', title: 'Glimpse of Us',     by: 'Joji' },
  { id: '5-rbSNzU_b8', title: 'Sunsetz',           by: 'Cigarettes After Sex' },
  { id: 'Qn8F_u0vBNI', title: 'No One Noticed',    by: 'The Marías' },
  { id: 'L9HYJbe9Y18', title: 'Bags',              by: 'Clairo' },
  { id: 'Il7Nv270zNk', title: 'cold/mess',         by: 'Prateek Kuhad' },
  { id: 'aMX2JOzKoDY', title: 'seasons',           by: 'wave to earth' },
  { id: 'wmLGG5DYDWQ', title: 'Late Night Drive', by: 'Cigarettes After Sex mix' },
  { id: 'gJLVTKhTnog', title: 'Husn',              by: 'Anuv Jain' },
]

const DEFAULT_VOL = 28

const onTrust = () => window.location.hash.toLowerCase().startsWith(TRUST)

const AmbientContext = createContext(null)
export const useAmbient = () => useContext(AmbientContext)

// Load the YouTube IFrame API once, shared across the app.
//
// `armed` exists for the lite build. This provider sits above the router
// so playback survives navigation, which also meant it fetched the
// YouTube API and stood up a hidden player iframe on every visit, even a
// phone that only ever sees a CV with no music controls on it. Now the
// full site arms it immediately, exactly as before, and a lite one waits
// until something actually asks for audio.
function useYouTubeAPI(armed) {
  const [ready, setReady] = useState(() => !!(window.YT && window.YT.Player))
  useEffect(() => {
    if (!armed) return
    if (window.YT && window.YT.Player) { setReady(true); return }
    if (!document.getElementById('yt-iframe-api')) {
      const prev = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => { try { prev && prev() } catch {} }
      const s = document.createElement('script')
      s.id = 'yt-iframe-api'
      s.src = 'https://www.youtube.com/iframe_api'
      document.head.appendChild(s)
    }
    const t = setInterval(() => {
      if (window.YT && window.YT.Player) { setReady(true); clearInterval(t) }
    }, 300)
    return () => clearInterval(t)
  }, [armed])
  return ready
}

export function AmbientProvider({ children }) {
  // The full site arms on mount; a lite one arms the first time anything
  // asks to play, so a phone that never touches music never touches
  // YouTube either. A visit that starts on the LATHA Trust page waits too, until
  // another page opens: that page says so.
  const [armed, setArmed] = useState(() => !IS_LITE && !onTrust())
  const arm = useCallback(() => setArmed(true), [])
  useEffect(() => {
    if (IS_LITE || armed) return undefined
    const onHash = () => { if (!onTrust()) arm() }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [armed, arm])
  const apiReady = useYouTubeAPI(armed)
  const playerRef = useRef(null)
  const hostRef = useRef(null)
  const [built, setBuilt] = useState(false)

  // Always begin at track 0 (Weightless) on a fresh page load, so the site
  // consistently opens with that song. Navigation is reload-free, so the live
  // position is kept in memory across pages anyway.
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [everPlayed, setEverPlayed] = useState(false)
  const [loop, setLoopState] = useState(() => localStorage.getItem('ambient_loop') === '1')
  const [suppressed, setSuppressedState] = useState(false)
  const suppressedRef = useRef(false)
  const [vol, setVolState] = useState(() => {
    const v = parseInt(localStorage.getItem('ambient_vol') || String(DEFAULT_VOL), 10)
    return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : DEFAULT_VOL
  })

  const idxRef = useRef(idx)
  idxRef.current = idx
  const loopRef = useRef(loop)
  loopRef.current = loop
  // The active queue. Defaults to the curated radio, but a user can start
  // any library track or a custom playlist, and next/prev/auto-advance then
  // walk whatever queue is playing. `current` is the loaded track object.
  const queueRef = useRef(TRACKS)
  const [current, setCurrent] = useState(TRACKS[0])

  // Load the track at position i of the active queue (wrapping), and play it.
  const loadAt = useCallback((i, playNow = true) => {
    const q = queueRef.current
    if (!q || !q.length) return
    const at = ((i % q.length) + q.length) % q.length
    idxRef.current = at
    setIdx(at)
    const t = q[at]
    setCurrent(t)
    const p = playerRef.current
    try { p && (playNow ? p.loadVideoById(t.id) : p.cueVideoById(t.id)) } catch {}
  }, [])

  // Build the player once the API is ready.
  useEffect(() => {
    if (!apiReady || !hostRef.current || playerRef.current) return
    playerRef.current = new window.YT.Player(hostRef.current, {
      videoId: TRACKS[idxRef.current].id,
      playerVars: {
        autoplay: 0, controls: 0, disablekb: 1, fs: 0,
        modestbranding: 1, playsinline: 1, rel: 0, iv_load_policy: 3,
      },
      events: {
        onReady: (e) => {
          try { e.target.setVolume(vol) } catch {}
          // Hidden, so it mustn't take keyboard focus either: it was the
          // first thing Tab reached on every page.
          try { e.target.getIframe().setAttribute('tabindex', '-1') } catch {}
          setBuilt(true)
        },
        onStateChange: (e) => {
          const YT = window.YT
          if (e.data === YT.PlayerState.ENDED) {
            // Loop mode: replay the same track. Otherwise advance within the
            // active queue (radio or a user playlist).
            if (loopRef.current) {
              try { e.target.seekTo(0, true); e.target.playVideo() } catch {}
            } else {
              loadAt(idxRef.current + 1)
            }
          } else if (e.data === YT.PlayerState.PLAYING) {
            setPlaying(true); setEverPlayed(true)
          } else if (e.data === YT.PlayerState.PAUSED) {
            setPlaying(false)
          }
        },
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiReady])

  const setVol = useCallback((v) => {
    const nv = Math.min(100, Math.max(0, v | 0))
    setVolState(nv)
    localStorage.setItem('ambient_vol', String(nv))
    try { playerRef.current && playerRef.current.setVolume(nv) } catch {}
  }, [])

  const play = useCallback(() => {
    if (suppressedRef.current) return
    const p = playerRef.current; if (!p) return
    try { p.playVideo() } catch {}
  }, [])

  // Read live playback position (for a progress bar). Returns seconds.
  const getProgress = useCallback(() => {
    const p = playerRef.current
    try {
      if (p && p.getDuration) {
        const duration = p.getDuration() || 0
        const elapsed = p.getCurrentTime() || 0
        return { elapsed, duration }
      }
    } catch {}
    return { elapsed: 0, duration: 0 }
  }, [])

  // Pages with their own sound (videos, music, a voice) call this to silence
  // the ambient radio while they're open, then release it when they unmount.
  const setSuppressed = useCallback((v) => {
    suppressedRef.current = !!v
    setSuppressedState(!!v)
    if (v) { const p = playerRef.current; try { p && p.pauseVideo() } catch {} }
  }, [])

  const toggle = useCallback(() => {
    const p = playerRef.current; if (!p) return
    if (playing) { try { p.pauseVideo() } catch {} }
    else { play() }
  }, [playing, play])

  const step = useCallback((dir) => {
    loadAt(idxRef.current + dir)
  }, [loadAt])

  const next = useCallback(() => step(1), [step])
  const prev = useCallback(() => step(-1), [step])

  // Start playing an arbitrary queue of tracks (a library selection or a user
  // playlist), from `start`. Explicit user action, so we lift suppression.
  const playQueue = useCallback((tracks, start = 0) => {
    if (!tracks || !tracks.length) return
    queueRef.current = tracks
    if (suppressedRef.current) { suppressedRef.current = false; setSuppressedState(false) }
    loadAt(start, true)
  }, [loadAt])

  const toggleLoop = useCallback(() => {
    setLoopState(v => {
      const nv = !v
      loopRef.current = nv
      localStorage.setItem('ambient_loop', nv ? '1' : '0')
      return nv
    })
  }, [])

  // External toggle (e.g. from the Tools menu). This one has to arm the
  // player itself: it calls the raw callback rather than the wrapped one
  // handed to consumers, so on a lite build it would otherwise ask a
  // player that was never built to start playing.
  useEffect(() => {
    const h = () => { arm(); toggle() }
    window.addEventListener('toggle-ambient', h)
    return () => window.removeEventListener('toggle-ambient', h)
  }, [toggle, arm])

  // Music is opt-in: the ambient radio starts ONLY when the visitor uses the
  // player controls (the navbar music button, the Tools "Ambient" item, or the
  // Music page). It never autoplays on load and never starts from a stray click
  // elsewhere on the page.

  // Every entry point into playback arms the player first. Wrapping here
  // rather than inside each callback keeps the arming in one place and
  // means a new action can't quietly forget to do it.
  const armed_ = (fn) => (...args) => { arm(); return fn(...args) }
  const value = {
    built, playing, everPlayed, idx, vol, suppressed, loop,
    track: current, currentId: current?.id,
    toggle: armed_(toggle), next: armed_(next), prev: armed_(prev),
    play: armed_(play), playQueue: armed_(playQueue),
    setVol, setSuppressed, toggleLoop, getProgress,
  }

  return (
    <AmbientContext.Provider value={value}>
      {/* Hidden audio-only player — lives above the router, so it persists
          across every route and keeps playing in the background. */}
      <div aria-hidden="true" style={{ position: 'fixed', left: -9999, bottom: -9999, width: 1, height: 1, opacity: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <div ref={hostRef} />
      </div>
      {children}
    </AmbientContext.Provider>
  )
}
