import React, { useState, useEffect, useRef } from 'react'
import ToolsMenu from './ToolsMenu'
import { IS_LITE } from '../lib/lite'
import Heartbeat from './Heartbeat'
import TechNews from './TechNews'
import ThemeToggle from './ThemeToggle'
import MatrixToggle from './MatrixToggle'
import StockTicker from './StockTicker'
import TokenLink from './TokenLink'
import AmbientPlayer from './AmbientPlayer'
import { SystemStatusDot } from './SystemStatus'

// Matches the guard inside railGravity: with reduced motion the balls
// never enter the physics field at all.
const REDUCED = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
  : false

const go = (hash) => () => { window.location.hash = hash }
const emit = (evt) => () => window.dispatchEvent(new CustomEvent(evt))

// Primary navigation shown inline in the desktop bar and at the top of the mobile menu.
const primaryLinks = [
  { label: 'Experience', href: '#experience', section: 'experience' },
  { label: 'Projects', href: '#projects', section: 'projects' },
  { label: 'About', href: '#about', section: 'about' },
  { label: 'Writing', href: '#/blog' },
  { label: 'Connect', href: '#connect', section: 'connect' },
]

// Organized secondary directory shared by the desktop Explore menu and mobile drawer.
function buildExploreGroups() {
  return [
    {
      label: 'Writing',
      items: [
        { icon: <ReadIcon />, label: 'Blog', action: go('#/blog') },
        { icon: <NoteIcon />, label: 'Knowledge Base', action: go('#/notes') },
        { icon: <ClockIcon />, label: 'Now', action: go('#/now') },
        { icon: <ListIcon />, label: 'Timeline', action: go('#/timeline') },
        { icon: <BoxIcon />, label: 'Uses', action: go('#/uses') },
        { icon: <EyeIcon />, label: 'Reading Mode', action: () => document.body.classList.toggle('reading-mode') },
      ],
    },
    {
      label: 'Engineering',
      items: [
        { icon: <PulseIcon />, label: 'Reliability Lab', action: go('#/reliability') },
        { icon: <ServerIcon />, label: 'Service Status', action: emit('toggle-service-status'), full: true },
        { icon: <CodeIcon />, label: 'Dev Toolkit', action: emit('toggle-dev-calc'), full: true },
        { icon: <FolderIcon />, label: 'Source Code', action: emit('toggle-code-browser'), full: true },
        { icon: <NetIcon />, label: 'Network Tools', action: emit('toggle-dev-net'), full: true },
        { icon: <CronIcon />, label: 'Actions', action: emit('toggle-actions-tools'), full: true },
        { icon: <NewsIcon />, label: 'Tech News', action: emit('toggle-tech-news') },
        { icon: <ClockIcon />, label: 'Changelog', action: emit('toggle-changelog'), full: true },
        { icon: <TrendIcon />, label: 'Model tracker', action: go('#/models') },
      ],
    },
    {
      label: 'Life & Interests',
      items: [
        { icon: <TargetIcon />, label: 'Routine (Lock-In)', action: go('#/routine') },
        { icon: <PeakIcon />, label: 'EBC Training', action: go('#/ebc') },
        { icon: <PlateIcon />, label: 'Meal Plan', action: go('#/meals') },
        { icon: <DropIcon />, label: 'Skin & Hair', action: go('#/health') },
        { icon: <HomeIcon />, label: 'Royal Square', action: go('#/royalsquare') },
        { icon: <FlagIcon />, label: 'F1', action: go('#/f1') },
        { icon: <PlayCircleIcon />, label: 'Cricket', action: go('#/cricket') },
        { icon: <FilmIcon />, label: 'Movies', action: go('#/movies') },
        { icon: <MusicIcon />, label: 'Music', action: go('#/music') },
        { icon: <LeafIcon />, label: 'Salads', action: go('#/salads') },
        { icon: <CameraIcon />, label: 'Photos', action: go('#/photos') },
        { icon: <TagIcon />, label: 'Brands', action: go('#/brands') },
        { icon: <CapIcon />, label: 'OMSCS', action: go('#/omscs') },
      ],
    },
    {
      label: 'Interactive & More',
      items: [
        { icon: <ChatIcon />, label: 'AI Twin Chat', action: () => document.querySelector('[data-chatbot-btn]')?.click() },
        { icon: <MicIcon />, label: 'Ask the Site', action: go('#/ask') },
        { icon: <SwordsIcon />, label: 'Collab & Battle', action: go('#/collab') },
        { icon: <UsersIcon />, label: 'Stranger Chat', action: go('#/stranger') },
        { icon: <PanelIcon />, label: 'The Sidecar', action: emit('toggle-sidecar'), full: true },
        { icon: <TrendIcon />, label: 'Stocks', action: go('#/stocks') },
        { icon: <CoinIcon />, label: 'Bitcoin Plan', action: go('#/bitcoin') },
        { icon: <GoldIcon />, label: 'Gold Coins', action: go('#/gold') },
        { icon: <RocketIcon />, label: 'Space Explorer', action: go('#/space') },
        { icon: <QRIcon />, label: 'QR vCard', action: emit('toggle-qr-vcard'), full: true },
        { icon: <SparkIcon />, label: 'Meme Generator', action: emit('toggle-meme-gen'), full: true },
        { icon: <PodIcon />, label: 'Floating Orbs', action: emit('toggle-rail-toys'), full: true, motion: true },
        { icon: <MusicIcon />, label: 'Ambient Sound', action: emit('toggle-ambient'), full: true },
      ],
    },
  ].map(g => ({
    ...g,
    items: g.items.filter(i => (!i.motion || !REDUCED) && (!i.full || !IS_LITE)),
  })).filter(g => g.items.length > 0)
}

function NavBitcoin() {
  return (
    <a
      href="#/bitcoin"
      className="kk-icon-btn"
      aria-label="Bitcoin plan and wallet"
      title="Bitcoin plan and wallet"
    >
      <svg className="w-[18px] h-[18px]" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M5.5 13v1.25c0 .138.112.25.25.25h1a.25.25 0 0 0 .25-.25V13h.5v1.25c0 .138.112.25.25.25h1a.25.25 0 0 0 .25-.25V13h.084c1.992 0 3.416-1.033 3.416-2.82 0-1.502-1.007-2.323-2.186-2.44v-.088c.97-.242 1.683-.974 1.683-2.19C11.997 3.93 10.847 3 9.092 3H9V1.75a.25.25 0 0 0-.25-.25h-1a.25.25 0 0 0-.25.25V3h-.573V1.75a.25.25 0 0 0-.25-.25h-1a.25.25 0 0 0-.25.25V3l-1.998.011a.25.25 0 0 0-.25.25v.989c0 .137.11.25.248.25l.755.005a.75.75 0 0 1 .745.75v5.505a.75.75 0 0 1-.75.75l-.755.005a.25.25 0 0 0-.248.25v.977c0 .137.11.25.248.25L5.5 13zm1.427-8.513h1.719c.906 0 1.438.498 1.438 1.312 0 .871-.575 1.362-1.877 1.362h-1.3V4.487zm0 4.051h1.985c1.03 0 1.62.354 1.62 1.318 0 .922-.605 1.36-1.612 1.36H6.927V8.538z"/>
      </svg>
    </a>
  )
}

function NavGold() {
  return (
    <a href="#/gold" className="kk-icon-btn" aria-label="Gold coins" title="Gold coins">
      <GoldIcon size={18} />
    </a>
  )
}

function NavStatus() {
  const [open, setOpen] = useState(false)
  const [metrics, setMetrics] = useState(null)
  const ref = useRef()

  useEffect(() => {
    let alive = true
    const check = async () => {
      const start = performance.now()
      const isLocal = typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1|\:\:1)$/.test(window.location.hostname)
      const probeUrl = isLocal ? `${window.location.origin}/favicon.svg` : 'https://kranthikiran.com'
      try {
        await fetch(probeUrl, { method: 'HEAD', mode: isLocal ? 'same-origin' : 'no-cors', cache: 'no-store' })
        if (!alive) return
        const latency = Math.round(performance.now() - start)
        const perf = performance.getEntriesByType('navigation')[0] || {}
        const resources = performance.getEntriesByType('resource')
        const totalSize = resources.reduce((sum, r) => sum + (r.transferSize || 0), 0)
        const jsCount = resources.filter(r => r.initiatorType === 'script').length
        const cssCount = resources.filter(r => r.initiatorType === 'link' || r.name?.endsWith('.css')).length
        const imgCount = resources.filter(r => r.initiatorType === 'img').length
        const mem = performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(0) : null
        const paintEntries = performance.getEntriesByType('paint')
        const fcp = paintEntries.find(e => e.name === 'first-contentful-paint')

        setMetrics({
          status: 'up',
          latency,
          domLoad: Math.round(perf.domContentLoadedEventEnd - perf.startTime) || null,
          fullLoad: Math.round(perf.loadEventEnd - perf.startTime) || null,
          resources: resources.length,
          totalSize: totalSize > 0 ? (totalSize / 1024).toFixed(0) : Math.round(resources.reduce((s, r) => s + (r.encodedBodySize || 0), 0) / 1024),
          ttfb: Math.round(perf.responseStart - perf.startTime) || null,
          fcp: fcp ? Math.round(fcp.startTime) : null,
          jsCount,
          cssCount,
          imgCount,
          memMB: mem,
          checkedAt: new Date(),
        })
      } catch {
        if (alive) setMetrics({ status: 'down', latency: null, checkedAt: new Date() })
      }
    }
    const initTimer = setTimeout(check, open ? 0 : 1200)
    const poll = open
      ? setInterval(() => {
          if (document.visibilityState === 'visible') check()
        }, 15000)
      : null
    return () => {
      alive = false
      clearTimeout(initTimer)
      if (poll) clearInterval(poll)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  const isUp = metrics?.status === 'up'

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="kk-icon-btn"
        aria-label="Site telemetry"
        title="Site telemetry"
        data-status-btn
      >
        <span className={`block w-3.5 h-3.5 rounded-full border-2 ${
          !metrics ? 'border-amber-400 bg-amber-400/20 animate-pulse' :
          isUp ? 'border-emerald-400 bg-emerald-400/20' : 'border-red-400 bg-red-400/20'
        }`} />
      </button>
      {open && (
        <div className="kk-tele kk-sheet">
          <div>
            <div className="kk-tele-row">
              <span className="kk-live is-on" style={{ '--dot': isUp ? '#1fa36b' : '#ef4444' }} aria-hidden="true" />
              <span className="text-foreground">kranthikiran.com</span>
              <span className="ml-auto" style={{ color: isUp ? 'color-mix(in oklab, #1fa36b 78%, var(--color-foreground))' : '#ef4444' }}>
                {isUp ? 'ONLINE' : 'OFFLINE'}
              </span>
            </div>

            {metrics && isUp && (
              <div className="px-3 kk-tele-beat">
                <Heartbeat />
              </div>
            )}

            {metrics && isUp && (
              <div className="p-3 grid grid-cols-3 gap-2">
                {[
                  ['Response', metrics.latency, 'ms'],
                  ['TTFB', metrics.ttfb || '—', 'ms'],
                  ['FCP', metrics.fcp || '—', 'ms'],
                  ['DOM', metrics.domLoad || '—', 'ms'],
                  ['Load', metrics.fullLoad || '—', 'ms'],
                  ['Transfer', metrics.totalSize, 'KB'],
                ].map(([label, val, unit]) => (
                  <div key={label} className="kk-tele-cell">
                    <p>{label}</p>
                    <p>{val}<span>{unit}</span></p>
                  </div>
                ))}
                <div className="col-span-3 px-1 pt-1 flex items-center justify-between font-mono text-[11px]">
                  <span>{metrics.resources} req ({metrics.jsCount} js · {metrics.cssCount} css · {metrics.imgCount} img)</span>
                  {metrics.memMB && <span>{metrics.memMB}MB</span>}
                </div>
              </div>
            )}

            <p className="kk-tele-row justify-center !border-b-0 border-t" style={{ borderColor: 'var(--k-line)' }}>
              checked {metrics?.checkedAt ? metrics.checkedAt.toLocaleTimeString() : '…'} · 15s
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

function ExploreDropdown() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const triggerRef = useRef(null)
  const groups = buildExploreGroups()

  useEffect(() => {
    const onClose = () => setOpen(false)
    window.addEventListener('close-popovers', onClose)
    return () => window.removeEventListener('close-popovers', onClose)
  }, [])

  useEffect(() => {
    if (!open) return
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <div ref={ref}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          const next = !open
          if (next) window.dispatchEvent(new CustomEvent('close-popovers'))
          setOpen(next)
        }}
        aria-expanded={open}
        aria-haspopup="true"
        className="kk-top-btn"
      >
        <span>Explore</span>
        <Chevron />
      </button>

      {open && (
        <div className="kk-pop kk-sheet kk-explore">
          <div className="kk-explore-cols">
            {groups.map(g => (
              <div key={g.label} className="min-w-0">
                <p className="kk-label">{g.label}</p>
                {g.items.map(it => (
                  <button key={it.label} type="button" onClick={() => { setOpen(false); it.action() }} className="kk-dir">
                    {it.icon}
                    <span className="truncate">{it.label}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>

          <div className="kk-explore-foot">
            <div className="flex items-center gap-2">
              <StockTicker />
              <TokenLink />
            </div>
            <div className="flex items-center gap-1">
              <NavBitcoin />
              <NavGold />
              <NavStatus />
              <MatrixToggle />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function Navbar({ onResumeClick }) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const navRef = useRef()
  const exploreGroups = buildExploreGroups()

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20)
      const sections = ['home', ...primaryLinks.filter(l => l.section).map(l => l.section)]
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i])
        if (el && el.getBoundingClientRect().top <= 160) {
          setActiveSection(sections[i])
          break
        }
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [mobileOpen])

  const toggleMobile = () => {
    const next = !mobileOpen
    if (next) window.dispatchEvent(new CustomEvent('close-popovers'))
    setMobileOpen(next)
  }

  return (
    <>
      <nav
        className={`kk-top ${scrolled || mobileOpen ? 'is-stuck' : ''}`}
        role="navigation"
        aria-label="Main navigation"
        ref={navRef}
      >
        <div className="kk-wrap kk-top-row">
          <a href="#home" onClick={() => setMobileOpen(false)} className="kk-brand" aria-label="Kranthi Kiran home">
            <span className="kk-monogram">KK</span>
          </a>
          <AmbientPlayer />

          <div className="kk-top-links">
            {primaryLinks.map(link => (
              <a
                key={link.label}
                href={link.href}
                data-active={link.section && activeSection === link.section ? 'true' : undefined}
                className="kk-fill"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="kk-top-end is-wide">
            <ToolsMenu />
            <ExploreDropdown />
            <SystemStatusDot />
            <ThemeToggle />
            <button type="button" onClick={onResumeClick} className="kk-top-btn">Resume</button>
          </div>

          <div className="kk-top-end is-narrow">
            <ToolsMenu compact onOpen={() => setMobileOpen(false)} />
            <ThemeToggle />
            <button
              type="button"
              onClick={toggleMobile}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="kk-icon-btn"
              style={{ background: 'var(--k-raised)', color: 'var(--color-foreground)' }}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                {mobileOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Phone menu: opaque, so nothing on the page shows through it. */}
        {mobileOpen && (
          <div className="kk-drawer lg:hidden">
            <div className="kk-drawer-links">
              {primaryLinks.map(link => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  data-active={link.section && activeSection === link.section ? 'true' : undefined}
                >
                  {link.label}
                </a>
              ))}
            </div>
            <button
              type="button"
              onClick={() => { setMobileOpen(false); onResumeClick?.() }}
              className="btn-primary w-full mt-5"
            >
              View Resume
            </button>

            {exploreGroups.map(g => (
              <div key={g.label} className="kk-drawer-group">
                <p className="kk-label">{g.label}</p>
                <div className="kk-drawer-grid">
                  {g.items.map(it => (
                    <button key={it.label} type="button" onClick={() => { setMobileOpen(false); it.action() }} className="kk-dir">
                      {it.icon}
                      <span className="truncate">{it.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="mt-7 pt-5 border-t border-border flex items-center justify-between gap-2 flex-wrap">
              <TokenLink />
              <div className="flex items-center gap-1">
                <NavBitcoin />
                <NavGold />
                <NavStatus />
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Headless modal sheet triggered via Explore -> Tech News */}
      <TechNews headless />
    </>
  )
}

const Chevron = () => (
  <svg className="kk-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
)

/* Uniform 1.8px stroke icons */
const Icon = ({ children, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

const ReadIcon = () => <Icon><path d="M12 6.04A8.97 8.97 0 0 0 6 3.75c-1.05 0-2.06.18-3 .51v14.25A8.99 8.99 0 0 1 6 18c2.3 0 4.41.87 6 2.29m0-14.25a8.97 8.97 0 0 1 6-2.29c1.05 0 2.06.18 3 .51v14.25A8.99 8.99 0 0 0 18 18a8.97 8.97 0 0 0-6 2.29m0-14.25v14.25" /></Icon>
const NoteIcon = () => <Icon><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></Icon>
const ClockIcon = () => <Icon><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icon>
const ListIcon = () => <Icon><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></Icon>
const BoxIcon = () => <Icon><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /></Icon>
const EyeIcon = () => <Icon><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></Icon>
const PulseIcon = () => <Icon><path d="M3 12h4l3-9 4 18 3-9h4" /></Icon>
const ServerIcon = () => <Icon><rect x="2" y="3" width="20" height="7" rx="2" /><rect x="2" y="14" width="20" height="7" rx="2" /><path d="M6 6.5h.01M6 17.5h.01" /></Icon>
const CodeIcon = () => <Icon><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></Icon>
const FolderIcon = () => <Icon><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></Icon>
const NetIcon = () => <Icon><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></Icon>
const CronIcon = () => <Icon><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></Icon>
const NewsIcon = () => <Icon><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9h4" /></Icon>
const TargetIcon = () => <Icon><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></Icon>
const PeakIcon = () => <Icon><path d="M2.6 19.4 9.4 6.6l4.1 7.2 2.1-3.2 5.8 8.8z" /></Icon>
const PlateIcon = () => <Icon><path d="M4 11h16a8 8 0 0 1-16 0z" /><path d="M9 21h6" /></Icon>
const DropIcon = () => <Icon><path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z" /></Icon>
const HomeIcon = () => <Icon><path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z" /></Icon>
const FlagIcon = () => <Icon><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></Icon>
const PlayCircleIcon = () => <Icon><circle cx="12" cy="12" r="9" /><polygon points="10 8 16 12 10 16 10 8" /></Icon>
const FilmIcon = () => <Icon><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M7 4v16M17 4v16M2 12h20" /></Icon>
const MusicIcon = () => <Icon><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></Icon>
const LeafIcon = () => <Icon><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" /></Icon>
const CameraIcon = () => <Icon><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></Icon>
const TagIcon = () => <Icon><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><circle cx="7" cy="7" r="1" /></Icon>
const CapIcon = () => <Icon><path d="M22 10l-10-5-10 5 10 5 10-5z" /><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" /></Icon>
const ChatIcon = () => <Icon><path d="M8 10h.01M12 10h.01M16 10h.01M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z" /></Icon>
const MicIcon = () => <Icon><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></Icon>
const SwordsIcon = () => <Icon><path d="M14.5 17.5 21 11l-1-4-4-1-6.5 6.5" /><path d="M9.5 17.5 3 11l1-4 4-1 6.5 6.5" /></Icon>
const UsersIcon = () => <Icon><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></Icon>
const PanelIcon = () => <Icon><rect x="3" y="4" width="18" height="16" rx="2" /><line x1="15" y1="4" x2="15" y2="20" /></Icon>
const TrendIcon = () => <Icon><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></Icon>
const CoinIcon = () => <Icon><circle cx="12" cy="12" r="9" /><path d="M14.5 9.5a2.5 2.5 0 0 0-5 0c0 2 5 1 5 4a2.5 2.5 0 0 1-5 0M12 6v12" /></Icon>
const GoldIcon = ({ size }) => <Icon size={size}><circle cx="9" cy="14.5" r="6.5" /><path d="M10.6 4.6a6.5 6.5 0 1 1 8.1 9.9M8 12.6l1.4-.9v5.6" /></Icon>
const RocketIcon = () => <Icon><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" /><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" /></Icon>
const QRIcon = () => <Icon><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><path d="M14 14h3v3h-3zM20 14h1M14 20h7" /></Icon>
const SparkIcon = () => <Icon><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z" /></Icon>
const PodIcon = () => <Icon><rect x="4" y="8" width="16" height="11" rx="3" /><path d="M12 5.2V8" /><circle cx="12" cy="4" r="1.2" /><circle cx="9" cy="13" r="1" /><circle cx="15" cy="13" r="1" /></Icon>
