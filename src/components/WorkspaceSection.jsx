import React, { Suspense, lazy, useState, useCallback } from 'react'
import IsoDesk from './IsoDesk'
import Words from './Words'

const Workspace = lazy(() => import('./Workspace'))

// The 3D scene can fail in ways Suspense won't catch — a lost WebGL context, a
// model that won't parse. Without a boundary those throw straight through and
// take the page with them, so catch here and offer the reload instead.
class SceneBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function RefreshIcon({ spinning }) {
  return (
    <svg
      className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`}
      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <polyline points="21 3 21 9 15 9" />
    </svg>
  )
}

export default function WorkspaceSection() {
  const [active, setActive] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    if (busy) return
    setBusy(true)
    try {
      const mod = await import('./Workspace')
      mod.clearWorkspaceAssets?.()
    } catch {}
    setReloadKey(k => k + 1)
    setTimeout(() => setBusy(false), 700)
  }, [busy])

  const loader = (
    <div className="absolute inset-0 flex items-center justify-center bg-card">
      <div className="text-center">
        <div className="w-8 h-8 mx-auto mb-3 border-2 border-border border-t-accent rounded-full animate-spin" />
        <p className="text-sm font-mono" style={{ color: 'var(--k-text)' }}>Loading 3D scene…</p>
      </div>
    </div>
  )

  return (
    <section id="workspace" className="kk-lab">
      <div className="kk-lab-head">
        <p className="kk-label">Interactive · 3D</p>
        <h2 className="kk-lab-title"><Words>A peek into my <span className="kk-mark">space</span></Words></h2>
        <p>An interactive Three.js desk scene — loaded on demand to keep scrolling fast.</p>
      </div>

      <div className="kk-lab-stage kk-scene">
        {!active ? <IsoDesk /> : (
          <>
            <SceneBoundary
              key={reloadKey}
              fallback={
                <div className="absolute inset-0 grid place-items-center text-center px-6">
                  <div>
                    <p className="mb-4" style={{ color: 'var(--k-text)' }}>WebGL scene unavailable on this device or browser.</p>
                    <button type="button" onClick={reload} className="btn-secondary">Try again</button>
                  </div>
                </div>
              }
            >
              <Suspense fallback={loader}>
                <Workspace embedded />
              </Suspense>
            </SceneBoundary>

            <button
              type="button"
              onClick={reload}
              onPointerDown={e => e.stopPropagation()}
              disabled={busy}
              aria-label="Reload the 3D scene"
              title="Reload the scene"
              className="kk-ctl absolute top-3 right-3 z-10"
            >
              <RefreshIcon spinning={busy} />
              <span className="hidden sm:inline">Reload</span>
            </button>
          </>
        )}
      </div>

      {!active && (
        <div className="kk-lab-more">
          <p className="kk-h3">Interactive 3D Workspace</p>
          <p className="mt-1.5" style={{ color: 'var(--k-text)' }}>WebGL scene · drag to orbit · click objects to explore</p>
          <div className="kk-btns !mt-5">
            <button type="button" onClick={() => setActive(true)} className="btn-primary">Load 3D scene</button>
            <a href="#/workspace" className="btn-outline">Open full screen</a>
          </div>
        </div>
      )}
    </section>
  )
}
