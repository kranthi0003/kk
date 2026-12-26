import React, { useEffect, useId, useRef, useState } from 'react'
import { tools } from '../lib/tools'
import { ToolIcon } from './ToolIcon'

// Navbar "Tools" button and panel, one row per entry in `tools`. Tools with a
// link open it; tools without one are listed with their status only.
export default function ToolsMenu({ compact = false, onOpen }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const triggerRef = useRef(null)
  const panelId = useId()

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
    document.addEventListener('pointerdown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [open])

  const toggle = () => {
    const next = !open
    if (next) {
      window.dispatchEvent(new CustomEvent('close-popovers'))
      onOpen?.()
    }
    setOpen(next)
  }

  return (
    <div ref={ref} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={compact ? `Tools (${tools.length})` : undefined}
        className="kk-top-btn"
      >
        <span className="tm-stack" aria-hidden="true">
          {tools.slice(0, 3).map((t, i) => (
            <span key={t.id} className="tm-mini" style={{ zIndex: 3 - i }}><ToolIcon tool={t} /></span>
          ))}
        </span>
        <span>Tools</span>
        {!compact && <span className="tm-count" aria-hidden="true">{tools.length}</span>}
        <svg className="kk-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div id={panelId} role="region" aria-label="Tools I'm building" className="kk-pop kk-sheet tm-panel">
          <p className="kk-label tm-head">Tools I'm building</p>
          <ul className="tm-list">
            {tools.map((t) => {
              const live = /^live$/i.test(t.status)
              const away = /^https?:/.test(t.href)
              const body = (
                <>
                  <span className="tm-icon"><ToolIcon tool={t} /></span>
                  <span className="tm-text">
                    <span className="tm-top">
                      <span className="tm-name">{t.name}</span>
                      <span className={`kk-chip tm-status ${live ? 'is-live' : ''}`}>{t.status}</span>
                    </span>
                    <span className="tm-line">{t.tagline}</span>
                  </span>
                  {t.href && (
                    <svg className="tm-go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={away ? 'M7 17L17 7M8 7h9v9' : 'M5 12h14M13 6l6 6-6 6'} />
                    </svg>
                  )}
                </>
              )
              return (
                <li key={t.id}>
                  {t.href
                    ? <a className="tm-row is-link" href={t.href} {...(away && { target: '_blank', rel: 'noopener noreferrer' })} onClick={() => setOpen(false)}>{body}</a>
                    : <div className="tm-row">{body}</div>}
                </li>
              )
            })}
          </ul>
          <p className="tm-foot">More on the bench. They'll show up here.</p>
        </div>
      )}
    </div>
  )
}
