import React, { useState, useEffect } from 'react'
import Words from './Words'

// GitHub-style contribution heatmap (live data)
function GitHubHeatmap() {
  const [weeks, setWeeks] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  )

  useEffect(() => {
    const syncTheme = () => setIsDark(document.documentElement.classList.contains('dark'))
    syncTheme()
    const obs = new MutationObserver(syncTheme)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])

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
    <div className="flex items-center justify-center py-6">
      <div className="w-4 h-4 border-2 border-muted-foreground/20 border-t-green-500 rounded-full animate-spin" />
    </div>
  )

  const levelColors = ['bg-[#161b22]', 'bg-[#0e4429]', 'bg-[#006d32]', 'bg-[#26a641]', 'bg-[#39d353]']
  const levelColorsLight = ['bg-[#ebedf0]', 'bg-[#9be9a8]', 'bg-[#40c463]', 'bg-[#30a14e]', 'bg-[#216e39]']
  const colors = isDark ? levelColors : levelColorsLight

  return (
    <div>
      <div className="flex gap-[3px] overflow-x-auto pb-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-[3px] flex-shrink-0">
            {week.map((day, di) => (
              <div
                key={di}
                className={`w-[13px] h-[13px] rounded-sm ${day ? colors[day.level] || colors[0] : 'bg-transparent'}`}
                title={day ? `${day.date}: ${day.count} contributions` : ''}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between mt-2">
        <p className="text-[11px] text-muted-foreground font-mono">{total} contributions in the last year</p>
        <div className="flex items-center gap-1">
          <span className="text-[11px] text-muted-foreground mr-0.5">Less</span>
          {colors.map((c, i) => <div key={i} className={`w-[10px] h-[10px] rounded-sm ${c}`} />)}
          <span className="text-[11px] text-muted-foreground ml-0.5">More</span>
        </div>
      </div>
    </div>
  )
}

const CARD = 'hover-lift'
const tintStyle = (pct = 6) => ({
  border: '1px solid color-mix(in oklab, var(--color-border) 50%, transparent)',
  background: `linear-gradient(150deg, color-mix(in oklab, var(--color-brand) ${pct}%, var(--color-card)), var(--color-card) 70%)`,
})

const MiniIcon = ({ children }) => (
  <svg className="w-4 h-4 flex-shrink-0 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

function BentoClockCard() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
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
    <div className={`reveal col-span-2 sm:col-span-1 rounded-2xl p-5 flex flex-col justify-between ${CARD}`} style={tintStyle(7)}>
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest">Vizag, India</p>
        <MiniIcon>
          {isDay
            ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></>
            : <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />}
        </MiniIcon>
      </div>
      <div className="flex-1 flex items-center justify-center py-3">
        <p className="font-mono text-4xl font-semibold tracking-tight tabular-nums">
          <span className="text-foreground">{hours}</span>
          <span className="animate-pulse" style={{ color: 'var(--color-brand)' }}>:</span>
          <span className="text-foreground">{mins}</span>
          <span className="text-muted-foreground text-lg ml-1">{secs}</span>
        </p>
      </div>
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
  useEffect(() => {
    let swapTimer = null
    const id = setInterval(() => {
      setShow(false)
      swapTimer = setTimeout(() => { setI(n => (n + 1) % REFLECTIONS.length); setShow(true) }, 500)
    }, 7500)
    return () => {
      clearInterval(id)
      if (swapTimer) clearTimeout(swapTimer)
    }
  }, [])
  const r = REFLECTIONS[i]
  return (
    <div className={`reveal col-span-2 rounded-2xl overflow-hidden flex flex-col justify-center px-6 py-5 relative ${CARD}`} style={tintStyle(10)}>
      <span aria-hidden="true" className="absolute top-2 left-4 font-serif text-5xl leading-none select-none" style={{ color: 'color-mix(in oklab, var(--color-brand) 22%, transparent)' }}>“</span>
      <p className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest mb-3">Reflection</p>
      <div style={{ opacity: show ? 1 : 0, transform: show ? 'none' : 'translateY(6px)', transition: 'opacity .5s ease, transform .5s ease' }}>
        <p className="font-serif italic text-foreground/90 leading-snug" style={{ fontSize: 'clamp(1.1rem, 2.1vw, 1.45rem)' }}>{r.t}</p>
        <p className="font-serif text-[12px] tracking-[0.12em] text-muted-foreground mt-4">— {r.by}</p>
      </div>
    </div>
  )
}

const CURRENTLY = [
  { icon: <MiniIcon><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></MiniIcon>, text: <>Keeping systems reliable at <span className="font-semibold" style={{ color: 'var(--color-brand)' }}>GitHub</span></> },
  { icon: <MiniIcon><path d="M2.6 19.4 9.4 6.6l4.1 7.2 2.1-3.2 5.8 8.8z" /></MiniIcon>, text: <>Chasing weekend summits &amp; trails</> },
  { icon: <MiniIcon><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></MiniIcon>, text: <>The ambient radio on this site</> },
  { icon: <MiniIcon><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></MiniIcon>, text: <>Valorant — ranked grind</> },
]

export default function About() {
  return (
    <section id="about" className="py-16 md:py-20">
      <div className="max-w-5xl mx-auto px-6">
        <div className="reveal text-center mb-10">
          <p className="font-mono text-xs text-accent uppercase tracking-[0.2em] mb-3">About</p>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl" style={{ fontWeight: 500 }}><Words>A bit about me</Words></h2>
          <p className="text-muted-foreground text-sm md:text-base mt-3 max-w-xl mx-auto">
            <Words>Where I am, what I'm into, and what I keep coming back to.</Words>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 auto-rows-[minmax(150px,auto)]">

          {/* ── Currently ── */}
          <div className={`reveal col-span-2 sm:col-span-1 rounded-2xl p-5 flex flex-col ${CARD}`} style={tintStyle(6)}>
            <p className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest mb-3">Currently</p>
            <div className="space-y-2.5 flex-1 flex flex-col justify-center">
              {CURRENTLY.map((c, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  {c.icon}
                  <p className="text-[12.5px] text-foreground/90 leading-tight">{c.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── Vizag clock ── */}
          <BentoClockCard />

          {/* ── Reflection ── */}
          <BentoReflectionCard />

          {/* ── GitHub contributions — full width ── */}
          <div className={`reveal col-span-2 sm:col-span-4 rounded-2xl p-5 flex flex-col justify-center overflow-hidden ${CARD}`} style={tintStyle(5)}>
            <div className="flex items-center justify-between mb-3">
              <p className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest">GitHub Contributions</p>
              <a href="https://github.com/kranthi0003" target="_blank" rel="noopener noreferrer" className="text-[11px] font-medium hover:underline" style={{ color: 'var(--color-brand)' }}>@kranthi0003</a>
            </div>
            <GitHubHeatmap />
          </div>

        </div>
      </div>
    </section>
  )
}
