import React, { useState, useEffect, useRef } from 'react'

// Matches the guard inside railGravity: with reduced motion the balls
// never enter the physics field at all.
const REDUCED = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
  : false
import { IS_LITE } from '../lib/lite'
import Heartbeat from './Heartbeat'
import TechNews from './TechNews'
import ThemeToggle from './ThemeToggle'
import MatrixToggle from './MatrixToggle'
import StockTicker from './StockTicker'
import LockInLink from './LockInLink'
import TokenLink from './TokenLink'
import AmbientPlayer from './AmbientPlayer'
import { SystemStatusDot } from './SystemStatus'

// The Bitcoin icon opens the Bitcoin plan, which also shows the wallet.
function NavBitcoin() {
  return (
    <a
      href="#/bitcoin"
      className="inline-flex items-center justify-center p-2 rounded-full transition-colors duration-200 bg-muted hover:bg-border text-muted-foreground hover:text-accent"
      aria-label="Bitcoin plan and wallet"
      title="Bitcoin plan and wallet"
    >
      <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M5.5 13v1.25c0 .138.112.25.25.25h1a.25.25 0 0 0 .25-.25V13h.5v1.25c0 .138.112.25.25.25h1a.25.25 0 0 0 .25-.25V13h.084c1.992 0 3.416-1.033 3.416-2.82 0-1.502-1.007-2.323-2.186-2.44v-.088c.97-.242 1.683-.974 1.683-2.19C11.997 3.93 10.847 3 9.092 3H9V1.75a.25.25 0 0 0-.25-.25h-1a.25.25 0 0 0-.25.25V3h-.573V1.75a.25.25 0 0 0-.25-.25h-1a.25.25 0 0 0-.25.25V3l-1.998.011a.25.25 0 0 0-.25.25v.989c0 .137.11.25.248.25l.755.005a.75.75 0 0 1 .745.75v5.505a.75.75 0 0 1-.75.75l-.755.005a.25.25 0 0 0-.248.25v.977c0 .137.11.25.248.25L5.5 13zm1.427-8.513h1.719c.906 0 1.438.498 1.438 1.312 0 .871-.575 1.362-1.877 1.362h-1.3V4.487zm0 4.051h1.985c1.03 0 1.62.354 1.62 1.318 0 .922-.605 1.36-1.612 1.36H6.927V8.538z"/>
      </svg>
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
        
        // Gather real page metrics
        const perf = performance.getEntriesByType('navigation')[0] || {}
        const resources = performance.getEntriesByType('resource')
        const totalSize = resources.reduce((sum, r) => sum + (r.transferSize || 0), 0)
        const jsCount = resources.filter(r => r.initiatorType === 'script').length
        const cssCount = resources.filter(r => r.initiatorType === 'link' || r.name?.endsWith('.css')).length
        const imgCount = resources.filter(r => r.initiatorType === 'img').length
        
        // Memory (Chrome only)
        const mem = performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(0) : null
        
        // FCP
        const paintEntries = performance.getEntriesByType('paint')
        const fcp = paintEntries.find(e => e.name === 'first-contentful-paint')
        
        setMetrics({
          status: 'up',
          latency,
          domLoad: Math.round(perf.domContentLoadedEventEnd - perf.startTime) || null,
          fullLoad: Math.round(perf.loadEventEnd - perf.startTime) || null,
          resources: resources.length,
          totalSize: totalSize > 0 ? (totalSize / 1024).toFixed(0) : Math.round(performance.getEntriesByType('resource').reduce((s, r) => s + (r.encodedBodySize || 0), 0) / 1024),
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
        onClick={() => setOpen(o => !o)}
        className="p-2 rounded-full bg-muted hover:bg-border transition-colors duration-200 relative"
        aria-label="Site status"
        data-status-btn
      >
        <span className={`block w-4 h-4 rounded-full border-2 ${
          !metrics ? 'border-yellow-400 bg-yellow-400/20 animate-pulse' :
          isUp ? 'border-green-400 bg-green-400/20' : 'border-red-400 bg-red-400/20'
        }`} />
      </button>
      {open && (
        <div className="fixed right-4 left-4 sm:left-auto sm:absolute sm:right-0 top-16 sm:top-12 animate-fade-in-up z-50">
          <div className="w-full sm:w-[320px] rounded-2xl border border-border/30 bg-card shadow-2xl shadow-black/20 overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 border-b border-border/20 flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isUp ? 'bg-green-400' : 'bg-red-400'}`} />
                <span className={`relative inline-flex rounded-full h-2 w-2 ${isUp ? 'bg-green-500' : 'bg-red-500'}`} />
              </span>
              <span className="text-[10px] font-mono font-semibold text-foreground">kranthikiran.com</span>
              <span className={`ml-auto text-[9px] font-mono font-bold ${isUp ? 'text-green-500' : 'text-red-500'}`}>
                {isUp ? 'ONLINE' : 'OFFLINE'}
              </span>
            </div>

            {/* ECG Heartbeat */}
            {metrics && isUp && (
              <div className="px-3 border-b border-border/10">
                <Heartbeat />
              </div>
            )}

            {/* Metrics grid */}
            {metrics && isUp && (
              <div className="p-3 grid grid-cols-3 gap-2">
                <div className="p-2 rounded-lg bg-muted/30">
                  <p className="text-[7px] text-muted-foreground font-mono uppercase">Response</p>
                  <p className="text-sm font-mono font-bold text-foreground">{metrics.latency}<span className="text-[8px] text-muted-foreground">ms</span></p>
                </div>
                <div className="p-2 rounded-lg bg-muted/30">
                  <p className="text-[7px] text-muted-foreground font-mono uppercase">TTFB</p>
                  <p className="text-sm font-mono font-bold text-foreground">{metrics.ttfb || '—'}<span className="text-[8px] text-muted-foreground">ms</span></p>
                </div>
                <div className="p-2 rounded-lg bg-muted/30">
                  <p className="text-[7px] text-muted-foreground font-mono uppercase">FCP</p>
                  <p className="text-sm font-mono font-bold text-foreground">{metrics.fcp || '—'}<span className="text-[8px] text-muted-foreground">ms</span></p>
                </div>
                <div className="p-2 rounded-lg bg-muted/30">
                  <p className="text-[7px] text-muted-foreground font-mono uppercase">DOM Ready</p>
                  <p className="text-sm font-mono font-bold text-foreground">{metrics.domLoad || '—'}<span className="text-[8px] text-muted-foreground">ms</span></p>
                </div>
                <div className="p-2 rounded-lg bg-muted/30">
                  <p className="text-[7px] text-muted-foreground font-mono uppercase">Full Load</p>
                  <p className="text-sm font-mono font-bold text-foreground">{metrics.fullLoad || '—'}<span className="text-[8px] text-muted-foreground">ms</span></p>
                </div>
                <div className="p-2 rounded-lg bg-muted/30">
                  <p className="text-[7px] text-muted-foreground font-mono uppercase">Transfer</p>
                  <p className="text-sm font-mono font-bold text-foreground">{metrics.totalSize}<span className="text-[8px] text-muted-foreground">KB</span></p>
                </div>
                <div className="col-span-3 pt-1 flex items-center justify-between text-[8px] font-mono text-muted-foreground/60">
                  <span>{metrics.resources} resources ({metrics.jsCount} js · {metrics.cssCount} css · {metrics.imgCount} img)</span>
                  {metrics.memMB && <span>{metrics.memMB}MB heap</span>}
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="px-4 py-2 bg-muted/10 border-t border-border/10 text-center">
              <span className="text-[9px] font-mono text-muted-foreground">
                checked {metrics?.checkedAt ? metrics.checkedAt.toLocaleTimeString() : '...'} • {open ? 'refreshing · 15s' : 'paused when closed'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// `full` marks a link whose section only exists on the full site, so the
// lite menu doesn't offer an anchor that scrolls nowhere.
const navLinks = [
  { label: 'Home', href: '#home' },
  { label: 'Experience', href: '#experience' },
  { label: 'About', href: '#about' },
  { label: 'Engineering', href: '#projects' },
  { label: 'Travel', href: '#travel', full: true },
  { label: 'Connect', href: '#connect' },
].filter(l => !l.full || !IS_LITE)

export default function Navbar({ onSecretTrigger, onResumeClick }) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const navRef = useRef()

  // Track scroll and active section
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20)

      // Find which section is currently in view
      const sections = navLinks.map(l => l.href.slice(1))
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i])
        if (el && el.getBoundingClientRect().top <= 150) {
          setActiveSection(sections[i])
          break
        }
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav
      className={`fixed left-0 right-0 z-[60] transition-all duration-300 ${
        scrolled
          ? 'thq-nav-surface backdrop-blur-xl shadow-lg border-b border-black/5 dark:border-white/10'
          : 'bg-transparent'
      }`}
      style={{ top: 'var(--status-banner-h, 0px)' }}
      role="navigation"
      aria-label="Main navigation"
      ref={navRef}
    >
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center">
        {/* Left — Logo + ambient music */}
        <div className="flex items-center gap-2 sm:gap-3 mr-auto min-w-0">
        <a href="#home" className="flex items-center group flex-shrink-0">
          <span className="font-heading font-semibold text-lg text-foreground group-hover:text-accent transition-colors">
            KK
          </span>
        </a>
          {!IS_LITE && <AmbientPlayer />}
        </div>

        {/* Center — Nav links removed for a cleaner, minimal bar */}

        {/* Right side — responsive clusters */}
        <div className="flex items-center gap-2">
          {/* $ALMOST sits in the bar except where the bar is full: on a phone
              showing the full site (it's in the menu there), and from 1024 to
              1279px, where the desktop icons take all the room. */}
          <div className={`${IS_LITE ? 'flex' : 'hidden md:flex'} lg:hidden xl:flex`}><TokenLink /></div>

          {/* Desktop icons */}
          <div className="hidden lg:flex items-center gap-2">
            <StockTicker />
            <SystemStatusDot />
            <LockInLink />
            <ToolsDropdown />
            <TechNews side="right" />
            <NavBitcoin />
            <NavStatus />
            <MatrixToggle />
            <ThemeToggle />
          </div>

          {/* Mobile — icons + hamburger */}
          <div className="flex md:hidden items-center gap-2">
            {!IS_LITE && <>
              <SystemStatusDot />
              <NavBitcoin />
              <NavStatus />
              <MatrixToggle />
            </>}
            <ThemeToggle />
            <button
              onClick={() => setMobileOpen(o => !o)}
              className="p-2 rounded-lg hover:bg-muted transition-colors"
              aria-label="Toggle menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {mobileOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden thq-nav-surface-2 backdrop-blur-xl border-b border-border">
          <div className="px-6 py-3 flex flex-col gap-0.5">
            {!IS_LITE && <div className="flex justify-center gap-2 mb-1"><LockInLink /><TokenLink /></div>}
            {navLinks.map(link => {
              const isActive = activeSection === link.href.slice(1)
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 rounded-lg font-body text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-accent bg-accent/10'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
                >
                  {link.label}
                </a>
              )
            })}
          </div>
          {/* Action grid */}
          <div className="px-6 pt-2 pb-4 border-t border-border/20">
            <p className="text-[10px] text-muted-foreground/40 uppercase tracking-wider mb-2 font-semibold">Quick Actions</p>
            <div className="grid grid-cols-4 gap-2">
              {[
                { icon: '🤝', label: 'Collab', action: () => { window.location.hash = '#/collab' } },
                { icon: '🎭', label: 'Stranger', action: () => { window.location.hash = '#/stranger' } },
                { icon: '🧮', label: 'Dev Tools', action: () => window.dispatchEvent(new CustomEvent('toggle-dev-calc')), full: true },
                { icon: '📂', label: 'Source', action: () => window.dispatchEvent(new CustomEvent('toggle-code-browser')), full: true },
                { icon: '📋', label: 'Changelog', action: () => window.dispatchEvent(new CustomEvent('toggle-changelog')), full: true },
                { icon: '🤖', label: 'AI Chat', action: () => document.querySelector('[data-chatbot-btn]')?.click() },
                { icon: '🎙️', label: 'Ask', action: () => { window.location.hash = '#/ask' } },
                { icon: '📱', label: 'QR Card', action: () => window.dispatchEvent(new CustomEvent('toggle-qr-vcard')), full: true },
                { icon: '😂', label: 'Meme Gen', action: () => window.dispatchEvent(new CustomEvent('toggle-meme-gen')), full: true },
                { icon: '📖', label: 'Read Mode', action: () => document.body.classList.toggle('reading-mode') },
                { icon: '⚡', label: 'Speed', action: () => window.dispatchEvent(new CustomEvent('toggle-speed-test')), full: true },
                { icon: '📸', label: 'Share Card', action: () => window.dispatchEvent(new CustomEvent('toggle-share-card')), full: true },
                { icon: '🌍', label: 'Carbon', action: () => window.dispatchEvent(new CustomEvent('toggle-carbon-calc')), full: true },
                { icon: '💬', label: 'Live Chat', action: () => window.dispatchEvent(new CustomEvent('toggle-live-chat')), full: true },
                { icon: '⚔️', label: 'Battle', action: () => { window.location.hash = '#/battle' } },
                { icon: '🏔️', label: 'EBC', action: () => { window.location.hash = '#/ebc' } },
                { icon: '📝', label: 'Blog', action: () => { window.location.hash = '#/blog' } },
                { icon: '📚', label: 'Notes', action: () => { window.location.hash = '#/notes' } },
                { icon: '🗓️', label: 'Timeline', action: () => { window.location.hash = '#/timeline' } },
                { icon: '📍', label: 'Now', action: () => { window.location.hash = '#/now' } },
                { icon: '🧰', label: 'Uses', action: () => { window.location.hash = '#/uses' } },
                { icon: '📈', label: 'Lab', action: () => { window.location.hash = '#/reliability' } },
                { icon: '🔒', label: 'Lock-In', action: () => { window.location.hash = '#/routine' } },
                { icon: '₿', label: 'Bitcoin', action: () => { window.location.hash = '#/bitcoin' } },
                { icon: '🩺', label: 'Status', action: () => window.dispatchEvent(new CustomEvent('system-status-open')) },
                { icon: '🍱', label: 'Meals', action: () => { window.location.hash = '#/meals' } },
                { icon: '🧴', label: 'Skin & Hair', action: () => { window.location.hash = '#/health' } },
                { icon: '🏠', label: 'Home Base', action: () => { window.location.hash = '#/royalsquare' } },
                { icon: '🏎️', label: 'F1', action: () => { window.location.hash = '#/f1' } },
                { icon: '🎵', label: 'Ambient', action: () => window.dispatchEvent(new CustomEvent('toggle-ambient')), full: true },
              // A lite build doesn't mount the tools, so offering them here
              // would be a grid of buttons that do nothing when pressed.
              ].filter(a => !a.full || !IS_LITE).map(a => (
                <button key={a.label} onClick={() => { a.action(); setMobileOpen(false) }}
                  className="flex flex-col items-center gap-1 py-2.5 rounded-xl bg-muted/30 hover:bg-muted/60 transition-colors">
                  <span className="text-lg">{a.icon}</span>
                  <span className="text-[9px] text-muted-foreground/60 font-medium">{a.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </nav>
  )
}

function PeakIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.6 19.4 9.4 6.6l4.1 7.2 2.1-3.2 5.8 8.8z" />
      <path d="M7.6 11.6 9.4 8.4l1.8 3.2" />
    </svg>
  )
}

function MicIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </svg>
  )
}

// A pod: the head-and-antenna shape the swarm mode turns the balls into.
function PodIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="8" width="16" height="11" rx="3" />
      <path d="M12 5.2V8" />
      <circle cx="12" cy="4" r="1.4" />
      <circle cx="9" cy="13" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="13" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  )
}

// Tools dropdown — consolidates all action-bar features into a single grid menu
function ToolsDropdown() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [open])

  const groups = [
    {
      label: 'Writing',
      items: [
        { icon: <ReadIcon />,   label: 'Blog',               onClick: () => { window.location.hash = '#/blog' } },
        { icon: <ReadIcon />,   label: 'Knowledge Base',     onClick: () => { window.location.hash = '#/notes' } },
        { icon: <ReadIcon />,   label: 'Now',                onClick: () => { window.location.hash = '#/now' } },
        { icon: <ReadIcon />,   label: 'Learning Timeline',  onClick: () => { window.location.hash = '#/timeline' } },
        { icon: <ReadIcon />,   label: 'Uses',               onClick: () => { window.location.hash = '#/uses' } },
        { icon: <ReadIcon />,   label: 'Reading Mode',       onClick: () => document.body.classList.toggle('reading-mode') },
      ],
    },
    {
      label: 'Engineering',
      items: [
        { icon: <PulseIcon />,  label: 'Reliability Lab',    onClick: () => { window.location.hash = '#/reliability' } },
        { icon: <PulseIcon />,  label: 'Service Status',     evt: 'toggle-service-status' },
        { icon: <CalcIcon />,   label: 'Dev Toolkit',        evt: 'toggle-dev-calc' },
        { icon: <CodeIcon />,   label: 'Source Code',        evt: 'toggle-code-browser' },
        { icon: <NetIcon />,    label: 'Network DevTools',   evt: 'toggle-dev-net' },
        { icon: <CronIcon />,   label: 'Actions',            evt: 'toggle-actions-tools' },
        { icon: <ClockIcon />,  label: 'Changelog',          evt: 'toggle-changelog' },
      ],
    },
    {
      label: 'Interactive',
      items: [
        { icon: <ChatIcon />,   label: 'AI Chat',            onClick: () => document.querySelector('[data-chatbot-btn]')?.click() },
        { icon: <MicIcon />,    label: 'Ask the site',       onClick: () => { window.location.hash = '#/ask' } },
        { icon: <SwordsIcon />, label: 'Collab & Battle',    onClick: () => { window.location.hash = '#/collab' } },
        { icon: <ChatIcon />,   label: 'Stranger Chat',      onClick: () => { window.location.hash = '#/stranger' } },
        { icon: <QRIcon />,     label: 'QR vCard',           evt: 'toggle-qr-vcard' },
        { icon: <MemeIcon />,   label: 'Meme Generator',     evt: 'toggle-meme-gen' },
        { icon: <PodIcon />,    label: 'Robot mode',         evt: 'rail-swarm-toggle', motion: true },
        { icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>, label: 'Ambient Sound', onClick: () => window.dispatchEvent(new CustomEvent('toggle-ambient')), full: true },
      ],
    },
    {
      label: 'Personal',
      items: [
        { icon: <PeakIcon />,   label: 'EBC training',       onClick: () => { window.location.hash = '#/ebc' } },
        { icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M9 21h6"/><path d="M9 7c0-1.2 1-1.5 1-3M14 7c0-1.2 1-1.5 1-3"/></svg>, label: 'Meal Plan', onClick: () => { window.location.hash = '#/meals' } },
        { icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11Z"/><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5"/></svg>, label: 'Skin & Hair', onClick: () => { window.location.hash = '#/health' } },
        { icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>, label: 'Royal Square', onClick: () => { window.location.hash = '#/royalsquare' } },
      ],
    },
  ].map(g => ({
    ...g,
    items: g.items.filter(i => (!i.motion || !REDUCED) && (!i.full || !IS_LITE)),
  })).filter(g => g.items.length > 0)

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        title="Tools"
        className="group flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-all"
        style={{
          background: open
            ? 'color-mix(in oklab, var(--chart-1) 12%, transparent)'
            : 'color-mix(in oklab, var(--chart-1) 4%, transparent)',
          borderColor: open
            ? 'color-mix(in oklab, var(--chart-1) 60%, transparent)'
            : 'color-mix(in oklab, var(--chart-1) 22%, transparent)',
          color: open ? 'var(--color-foreground)' : 'var(--color-muted-foreground)',
        }}
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        <span>Tools</span>
        <svg className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && (
        <div
          className="absolute top-full right-0 mt-2 w-[360px] max-h-[calc(100vh-5.5rem-var(--status-banner-h,0px))] overflow-y-auto rounded-2xl z-[70] animate-fade-in-up"
          style={{
            background: 'var(--color-card)',
            backgroundImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, color-mix(in oklab, var(--chart-1) 14%, transparent) 0%, transparent 60%)',
            boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.06), inset 0 0 0 1px var(--color-border), 0 24px 60px -10px rgba(0,0,0,0.6), 0 8px 24px -4px color-mix(in oklab, var(--chart-1) 30%, transparent)',
          }}
        >
          <div className="sticky top-0 z-10 px-4 py-2.5 border-b border-border/40 backdrop-blur-md"
               style={{ background: 'color-mix(in oklab, var(--color-card) 92%, transparent)' }}>
            <p className="text-[10px] uppercase tracking-[0.12em] font-semibold"
               style={{ color: 'color-mix(in oklab, var(--chart-1) 70%, var(--color-muted-foreground))' }}>
              Tools &amp; Features
            </p>
          </div>
          <div className="p-2.5 space-y-3">
            {groups.map((g, gi) => (
              <div key={g.label}>
                <p className="px-2 mb-1 text-[9.5px] font-mono uppercase tracking-[0.14em] text-muted-foreground/70">
                  {g.label}
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {g.items.map((it, i) => {
                    const tints = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)']
                    const tint = tints[(gi + i) % 3]
                    return (
                      <button
                        key={it.label}
                        onClick={() => {
                          setOpen(false)
                          if (it.onClick) it.onClick()
                          else if (it.evt) window.dispatchEvent(new CustomEvent(it.evt))
                        }}
                        className="group flex flex-col items-center gap-1.5 px-2 py-2.5 rounded-xl transition-all [&_svg]:w-4 [&_svg]:h-4"
                        style={{ color: 'var(--color-muted-foreground)' }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = `color-mix(in oklab, ${tint} 12%, transparent)`
                          e.currentTarget.style.color = 'var(--color-foreground)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent'
                          e.currentTarget.style.color = 'var(--color-muted-foreground)'
                        }}
                        title={it.label}
                      >
                        <span style={{ color: tint }}>{it.icon}</span>
                        <span className="text-[10px] font-medium text-center leading-tight">{it.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

const ClockIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)
const ChatIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
  </svg>
)
const QRIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM17 14h1m-1 3h1m-4-3h1m3 3h1" />
  </svg>
)
const ReadIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
  </svg>
)
const MemeIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z" />
  </svg>
)
const CalcIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
  </svg>
)
const CodeIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9.776c.112-.017.227-.026.344-.026h15.812c.117 0 .232.009.344.026m-16.5 0a2.25 2.25 0 00-1.883 2.542l.857 6a2.25 2.25 0 002.227 1.932H19.05a2.25 2.25 0 002.227-1.932l.857-6a2.25 2.25 0 00-1.883-2.542m-16.5 0V6A2.25 2.25 0 016 3.75h3.879a1.5 1.5 0 011.06.44l2.122 2.12a1.5 1.5 0 001.06.44H18A2.25 2.25 0 0120.25 9v.776" />
  </svg>
)
const SwordsIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 17.5 21 11l-1-4-4-1-6.5 6.5M14.5 17.5 12 15m2.5 2.5L17 20l3-3-2.5-2.5" />
    <path d="M9.5 17.5 3 11l1-4 4-1 6.5 6.5M9.5 17.5 12 15m-2.5 2.5L7 20l-3-3 2.5-2.5" />
  </svg>
)
const NetIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
  </svg>
)
const PulseIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h4l3-9 4 18 3-9h4" />
  </svg>
)
const CronIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <circle cx="12" cy="12" r="9" strokeLinecap="round" strokeLinejoin="round" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
  </svg>
)
