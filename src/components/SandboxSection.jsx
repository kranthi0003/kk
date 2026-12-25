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
    <section id="sandbox" className="kk-section">
      <div className="kk-wrap">
        <div className="kk-head reveal">
          <p className="kk-label">Sandbox</p>
          <h2 className="kk-h2"><Words>Interactive lab &amp; extras</Words></h2>
          <p>Tools, maps, and weekend experiments — pick a tab to explore without stretching the scroll.</p>
        </div>

        {/* Fades in without moving: the 3D scene measures itself on screen. */}
        <div className="reveal" data-flow-soft="">
          <div role="tablist" aria-label="Interactive sandbox tabs" className="kk-tabs">
            {TABS.map(tab => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`sandbox-tab-${tab.id}`}
                aria-selected={tab.id === active}
                aria-controls={`sandbox-panel-${tab.id}`}
                onClick={() => setActive(tab.id)}
                className="kk-tab"
              >
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div
            role="tabpanel"
            id={`sandbox-panel-${current.id}`}
            aria-labelledby={`sandbox-tab-${current.id}`}
            className="kk-sheet kk-pad"
          >
            {current.render()}
          </div>
        </div>
      </div>
    </section>
  )
}
