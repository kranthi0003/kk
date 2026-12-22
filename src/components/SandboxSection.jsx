import React, { useState } from 'react'
import Terminal from './Terminal'
import PromptDemo from './PromptDemo'
import WorkspaceSection from './WorkspaceSection'
import TravelMap from './TravelMap'
import SaladsTeaser from './SaladsTeaser'
import AstroDitherSection from './AstroDitherSection'
import QuoteFlip from './QuoteFlip'
import Words from './Words'

const TABS = [
  { id: 'terminal', label: 'Shell Translator', render: () => <Terminal /> },
  { id: 'prompt', label: 'Smart Prompt', render: () => <PromptDemo /> },
  { id: 'workspace', label: '3D Space', render: () => <WorkspaceSection /> },
  { id: 'travel', label: 'Travel Map', render: () => <TravelMap /> },
  { id: 'kitchen', label: 'Kitchen', render: () => <SaladsTeaser /> },
  { id: 'fun', label: 'Fun Builds', render: () => <><AstroDitherSection /><QuoteFlip /></> },
]

export default function SandboxSection() {
  const [active, setActive] = useState('terminal')
  const current = TABS.find(t => t.id === active) || TABS[0]

  return (
    <section id="sandbox" className="py-16 md:py-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="reveal text-center mb-8">
          <p className="font-mono text-xs text-accent uppercase tracking-[0.2em] mb-3">Sandbox</p>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl tracking-tight" style={{ fontWeight: 500 }}>
            <Words>Interactive lab &amp; extras</Words>
          </h2>
          <p className="text-muted-foreground text-sm md:text-base mt-3 max-w-xl mx-auto">
            Tools, maps, and weekend experiments — pick a tab to explore without stretching the scroll.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Interactive sandbox tabs"
          className="reveal flex flex-wrap items-center justify-center gap-2 mb-6"
        >
          {TABS.map(tab => {
            const isActive = tab.id === active
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`sandbox-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`sandbox-panel-${tab.id}`}
                onClick={() => setActive(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                  isActive
                    ? 'bg-accent text-accent-foreground border-transparent'
                    : 'bg-card/60 text-muted-foreground border-border hover:text-foreground hover:border-accent/40'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div
          role="tabpanel"
          id={`sandbox-panel-${current.id}`}
          aria-labelledby={`sandbox-tab-${current.id}`}
          className="[&>section]:!py-6 [&>section]:!px-0"
        >
          {current.render()}
        </div>
      </div>
    </section>
  )
}
