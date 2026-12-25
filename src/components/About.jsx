import React, { useState, useEffect, useRef } from 'react'
import { prefersStill, useOnScreen } from '../lib/useOnScreen'
import Words from './Words'
import { DotArt } from './Dots'

// GitHub contributions as dots: the more there were that day, the bigger and
// greener the dot (live data)
function GitHubHeatmap() {
  const [weeks, setWeeks] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const cached = sessionStorage.getItem('gh_heatmap2')
    if (cached) {
      try {
        const d = JSON.parse(cached)
        if (Date.now() - d.ts < 600000) { setWeeks(d.weeks); setTotal(d.total); setLoading(false); return }
      } catch {}
    }
    fetch('https://github-contributions-api.jogruber.de/v4/kranthi0003?y=last')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => {
        const days = data.contributions || []
        const grouped = []
        let week = []
        const firstDay = new Date(days[0]?.date)
        const startPad = firstDay.getDay()
        for (let i = 0; i < startPad; i++) week.push(null)
        days.forEach(d => {
          week.push(d)
          if (week.length === 7) { grouped.push(week); week = [] }
        })
        if (week.length) { while (week.length < 7) week.push(null); grouped.push(week) }
        setWeeks(grouped)
        setTotal(data.total?.lastYear || 0)
        sessionStorage.setItem('gh_heatmap2', JSON.stringify({ ts: Date.now(), weeks: grouped, total: data.total?.lastYear || 0 }))
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center py-14">
      <div className="w-4 h-4 border-2 border-border border-t-green-500 rounded-full animate-spin" />
    </div>
  )

  return (
    <div>
      <div className="kk-year" style={{ '--weeks': weeks.length || 53 }} tabIndex={0} role="group" aria-label="GitHub Contributions">
        <div>
          {weeks.map((week, wi) => week.map((day, di) => (
            <i key={`${wi}-${di}`} data-level={day ? Math.min(day.level, 4) : undefined} title={day ? `${day.date}: ${day.count} contributions` : ''} />
          )))}
        </div>
      </div>
      <div className="kk-year-key">
        <p>{total} contributions in the last year</p>
        <div className="kk-year-scale">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map(n => <i key={n} data-level={n} />)}
          <span>More</span>
        </div>
      </div>
    </div>
  )
}

const MiniIcon = ({ children }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

const SUN = ['.....o.....', '..o.....o..', '...........', '....---....', '...-----...', 'o..-----..o', '...-----...', '....---....', '...........', '..o.....o..', '.....o.....']
const MOON = ['...--....', '..--.....', '.---.....', '.---.....', '.----....', '.-----..-', '..------.', '...----..']
const QUOTE = ['..oo...oo', '.o....o..', 'oo...oo..', 'ooo..ooo.', 'ooo..ooo.']

function BentoClockCard() {
  const [time, setTime] = useState(new Date())
  const ref = useRef(null)
  const seen = useOnScreen(ref)
  useEffect(() => {
    if (!seen) return undefined
    setTime(new Date())
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [seen])
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(time)
  const getPart = (type) => parts.find(p => p.type === type)?.value || '00'
  const hours = getPart('hour')
  const mins = getPart('minute')
  const secs = getPart('second')
  const hourNum = Number(hours)
  const isDay = hourNum >= 6 && hourNum < 19

  return (
    <div ref={ref} className="kk-sheet kk-tile reveal">
      <p className="kk-label">Vizag, India</p>
      <DotArt rows={isDay ? SUN : MOON} className="kk-sky" />
      <p className="kk-clock">
        <span>{hours}</span><span className="kk-colon">:</span><span>{mins}</span>
        <span className="kk-secs">{secs}</span>
      </p>
    </div>
  )
}

const REFLECTIONS = [
  { t: 'How we spend our days is, of course, how we spend our lives.', by: 'Annie Dillard' },
  { t: 'You could leave life right now. Let that determine what you do.', by: 'Marcus Aurelius' },
  { t: 'I wanted to live deep and suck out all the marrow of life.', by: 'Henry David Thoreau' },
]

function BentoReflectionCard() {
  const [i, setI] = useState(0)
  const [show, setShow] = useState(true)
  const ref = useRef(null)
  const seen = useOnScreen(ref)
  useEffect(() => {
    if (!seen || prefersStill()) return undefined
    let swapTimer = null
    const id = setInterval(() => {
      setShow(false)
      swapTimer = setTimeout(() => { setI(n => (n + 1) % REFLECTIONS.length); setShow(true) }, 500)
    }, 7500)
    return () => {
      clearInterval(id)
      if (swapTimer) clearTimeout(swapTimer)
      setShow(true)
    }
  }, [seen])
  const r = REFLECTIONS[i]
  return (
    <div ref={ref} className="kk-sheet kk-tile is-wide reveal">
      <p className="kk-label">Reflection</p>
      <DotArt rows={QUOTE} className="kk-quote-art" />
      <div className="kk-quote" style={{ opacity: show ? 1 : 0 }}>
        <p>{r.t}</p>
        <p>— {r.by}</p>
      </div>
    </div>
  )
}

const CURRENTLY = [
  { icon: <MiniIcon><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></MiniIcon>, text: <>Keeping systems reliable at <span className="kk-mark">GitHub</span></> },
  { icon: <MiniIcon><path d="M2.6 19.4 9.4 6.6l4.1 7.2 2.1-3.2 5.8 8.8z" /></MiniIcon>, text: <>Chasing weekend summits &amp; trails</> },
  { icon: <MiniIcon><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></MiniIcon>, text: <>The ambient radio on this site</> },
  { icon: <MiniIcon><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></MiniIcon>, text: <>Valorant — ranked grind</> },
]

export default function About() {
  return (
    <section id="about" className="kk-section">
      <div className="kk-wrap">
        <div className="kk-head reveal">
          <p className="kk-label">About</p>
          <h2 className="kk-h2"><Words>A bit about me</Words></h2>
          <p><Words>Where I am, what I'm into, and what I keep coming back to.</Words></p>
        </div>

        <div className="kk-bento">
          <div className="kk-sheet kk-tile reveal">
            <p className="kk-label">Currently</p>
            <ul className="kk-now">
              {CURRENTLY.map((c, i) => <li key={i}>{c.icon}<span>{c.text}</span></li>)}
            </ul>
          </div>
          <BentoClockCard />
          <BentoReflectionCard />
          <div className="kk-sheet kk-tile is-full reveal">
            <div className="kk-bar !mb-0">
              <p className="kk-label">GitHub Contributions</p>
              <a href="https://github.com/kranthi0003" target="_blank" rel="noopener noreferrer" className="kk-link">@kranthi0003</a>
            </div>
            <GitHubHeatmap />
          </div>
        </div>
      </div>
    </section>
  )
}
