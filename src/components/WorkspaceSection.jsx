import React, { Suspense, lazy, useState, useCallback } from 'react'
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
        <div className="w-8 h-8 mx-auto mb-3 border-2 border-muted-foreground/20 border-t-accent rounded-full animate-spin" />
        <p className="text-xs text-muted-foreground font-mono">Loading 3D scene…</p>
      </div>
    </div>
  )

  return (
    <section id="workspace" className="relative py-16 md:py-20 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <div className="reveal text-center mb-8">
          <p className="font-mono text-xs text-accent uppercase tracking-[0.2em] mb-3">
            Interactive · 3D
          </p>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl tracking-tight" style={{ fontWeight: 500 }}>
            <Words>A peek into my <span className="text-gradient-violet">space</span></Words>
          </h2>
          <p className="text-muted-foreground text-sm mt-3 max-w-lg mx-auto">
            An interactive Three.js desk scene — loaded on demand to keep scrolling fast.
          </p>
        </div>

        <div
          data-flow-soft=""
          className="reveal relative rounded-2xl overflow-hidden bg-card border border-border"
          style={{
            height: active ? 'min(70vh, 620px)' : '280px',
            boxShadow: 'inset 0 0 0 1px color-mix(in oklab, var(--chart-1) 20%, var(--color-border))',
          }}
        >
          {!active ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-6 text-center"
              style={{ background: 'radial-gradient(ellipse 70% 80% at 50% 0%, color-mix(in oklab, var(--color-brand) 12%, transparent), transparent 70%)' }}>
              <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/25 flex items-center justify-center text-accent">
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                  <line x1="12" y1="22.08" x2="12" y2="12" />
                </svg>
              </div>
              <div>
                <p className="font-heading text-xl font-medium text-foreground">Interactive 3D Workspace</p>
                <p className="text-xs text-muted-foreground mt-1">WebGL scene · drag to orbit · click objects to explore</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button type="button" onClick={() => setActive(true)} className="btn-primary !min-h-[2.5rem] !px-5 !text-sm">
                  Load 3D scene
                  <span className="btn-arrow-circle">
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </span>
                </button>
                <a href="#/workspace" className="btn-outline !min-h-[2.5rem] !px-4 !text-sm">
                  Open full screen
                </a>
              </div>
            </div>
          ) : (
            <>
              <SceneBoundary
                key={reloadKey}
                fallback={
                  <div className="absolute inset-0 flex items-center justify-center bg-card">
                    <div className="text-center px-6">
                      <p className="text-sm text-muted-foreground mb-3">WebGL scene unavailable on this device or browser.</p>
                      <button
                        type="button"
                        onClick={reload}
                        className="text-xs font-semibold px-3.5 py-2 rounded-lg border border-border hover:bg-muted/40 transition-colors"
                      >
                        Try again
                      </button>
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
                className="absolute top-3 right-3 z-10 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-white/80 hover:text-white transition-colors disabled:opacity-50"
                style={{
                  background: 'rgba(10,12,20,0.65)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                }}
              >
                <RefreshIcon spinning={busy} />
                <span className="hidden sm:inline">Reload</span>
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
