import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { startDotField } from '../lib/dotField'
import { useAmbient } from './AmbientContext'
import ThemeToggle from './ThemeToggle'
import './onward.css'

// #/onward: one video, played from its maker's own post on YouTube.
//
// It isn't ours, so no copy of it and no frame from it goes in this repository:
// the still and the player both come from YouTube. The player must not be
// cropped or have anything over it, so the page is laid out around it, and what
// sits on the still is gone by the time the player takes its place.

const ID = '8krqzCpA6zY'
const POST = `https://www.youtube.com/shorts/${ID}`
const PLAYER = `https://www.youtube-nocookie.com/embed/${ID}?${new URLSearchParams({
  enablejsapi: 1, loop: 1, playlist: ID, playsinline: 1, rel: 0, origin: window.location.origin,
})}`
// The first is upright, at an address YouTube doesn't document. The others are
// wide, with the same upright picture in the middle.
const STILLS = ['oardefault', 'maxresdefault', 'hqdefault'].map((name) => `https://i.ytimg.com/vi/${ID}/${name}.jpg`)

// Seconds into the video at which each innings fades in.
const WINS = [0.72, 3.48, 6.16, 9, 11.12, 12.12, 13.4, 14.72, 16.16]

export default function Onward() {
  const [on, setOn] = useState(false)
  const [still, setStill] = useState(0)
  const music = useRef(null)
  const page = useRef(null)
  const canvas = useRef(null)
  const dots = useRef(null)
  const screen = useRef(null)
  const frame = useRef(null)
  const player = useRef(null) // once it can be told what to do
  const pressed = useRef(false)
  music.current = useAmbient()

  useEffect(() => {
    const was = document.title
    document.title = 'Onward | Kranthi Kiran'
    window.scrollTo({ top: 0, behavior: 'instant' })
    return () => { document.title = was }
  }, [])

  // The player loads with the page, out of sight, and the press only starts it.
  // Safari lets a video play with sound only if it was there to be told inside
  // the tap: one that the tap itself has to load would need a second tap.
  useEffect(() => {
    if (!document.getElementById('yt-iframe-api')) { // the site's music may have loaded it
      const script = document.createElement('script')
      script.id = 'yt-iframe-api'
      script.src = 'https://www.youtube.com/iframe_api'
      document.head.append(script)
    }
    const timer = setInterval(() => {
      if (!window.YT?.Player) return
      clearInterval(timer)
      new window.YT.Player(frame.current, {
        events: {
          onReady: (e) => {
            player.current = e.target
            if (pressed.current) e.target.playVideo()
          },
        },
      })
    }, 100)
    return () => clearInterval(timer)
  }, [])

  const play = () => {
    pressed.current = true
    player.current?.playVideo()
    setOn(true)
  }

  // The site's music stops for the video. On the way out the video stops, since
  // this page can stay a moment, unseen, while the next one loads, and the music
  // is started again if it was on: letting it play isn't enough to bring it back.
  useLayoutEffect(() => {
    if (!on) return undefined
    const { playing, setSuppressed } = music.current
    setSuppressed(true)
    frame.current.focus()
    return () => {
      player.current?.pauseVideo()
      setSuppressed(false)
      if (playing) music.current.play()
    }
  }, [on])

  // Drawn afresh when the lights go down, in the colours for the dark.
  useEffect(() => {
    dots.current = startDotField(canvas.current, {
      scene: 'rest',
      calm: () => [...page.current.querySelectorAll('.ow-name > span, .ow-words > *, .kk-top-row > *')],
      solid: () => [screen.current],
      margin: 5, // the panel can't be seen in the dark, so no dot may be cut off by it
    })
    return () => dots.current.stop()
  }, [on])

  // Each innings that fades in sends a ripple out through the dots.
  useEffect(() => {
    if (!on) return undefined
    let was = 0
    const timer = setInterval(() => {
      const now = player.current?.getCurrentTime() ?? 0
      if (WINS.some((at) => was < at && at <= now)) dots.current.pulse(screen.current, { from: screen.current?.offsetWidth / 2, full: 1 })
      was = now
    }, 100)
    return () => clearInterval(timer)
  }, [on])

  return (
    <>
      <div className="pr-backdrop-base" aria-hidden="true" />
      <div ref={page} className={`kk-home ow-page text-foreground ${on ? 'is-on' : ''}`}>
        <nav className="kk-top" aria-label="Site">
          <div className="kk-wrap kk-top-row">
            <a href="#home" className="kk-brand" aria-label="KK, Kranthi Kiran home"><span className="kk-monogram">KK</span></a>
            {/* the colour picker would open over the player on a small screen */}
            <div className="kk-top-end">{on ? <span className="ow-small" aria-hidden="true">Onward</span> : <ThemeToggle />}</div>
          </div>
        </nav>
        <main className="ow">
          <span className="kk-dots" aria-hidden="true"><canvas ref={canvas} /></span>
          <h1 className="sr-only">Onward</h1>
          <p className="ow-name font-heading" aria-hidden="true"><span>On</span><span>ward</span></p>
          <div ref={screen} className="ow-screen">
            <iframe ref={frame} src={PLAYER} title="Remember your wins, a video by Se7en Editzz" allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin" />
            {!on && (
              <button type="button" onClick={play}>
                <span className="sr-only">Play the video</span>
                {STILLS[still] && (
                  <img src={STILLS[still]} fetchpriority="high" alt="Virat Kohli with his head down, and one of his great innings fading in over him"
                    onError={() => setStill(still + 1)}
                    // for a still it doesn't have, YouTube sends a small grey picture
                    onLoad={(e) => { if (e.currentTarget.naturalWidth <= 120) setStill(still + 1) }} />
                )}
                <span className="ow-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 1.5v21L22 12z" /></svg></span>
              </button>
            )}
          </div>
          <div className="ow-words">
            <p className="ow-line"><span className="kk-mark">Remember your wins</span> <span>when your mind only shows your losses</span></p>
            <p className="ow-by">Video by <a className="kk-link" href={POST} target="_blank" rel="noopener noreferrer">Se7en Editzz</a></p>
          </div>
        </main>
      </div>
    </>
  )
}
