import React from 'react'
import ThemeToggle from './ThemeToggle'

const LINKS = [
  { id: 'blog', label: 'Blog', href: '#/blog' },
  { id: 'now', label: 'Now', href: '#/now' },
  { id: 'notes', label: 'Notes', href: '#/notes' },
  { id: 'uses', label: 'Uses', href: '#/uses' },
  { id: 'timeline', label: 'Timeline', href: '#/timeline' },
  { id: 'lab', label: 'Lab', href: '#/reliability' },
]

export default function SubpageNav({ active, onBack, backLabel = 'Home' }) {
  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 h-14 px-3 sm:px-6 flex items-center gap-2 sm:gap-4"
      style={{
        background: 'color-mix(in oklab, var(--color-background) 82%, transparent)',
        borderBottom: '1px solid color-mix(in oklab, var(--color-border) 60%, transparent)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
    >
      <button
        onClick={onBack}
        title={`Back to ${backLabel}`}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors flex-shrink-0"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        <span className="hidden sm:inline">{backLabel}</span>
      </button>

      <nav aria-label="Subpage navigation" className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0 flex-1">
        {LINKS.map((link) => {
          const isActive = active === link.id
          return (
            <a
              key={link.id}
              href={link.href}
              aria-current={isActive ? 'page' : undefined}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-accent/15 text-accent'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >
              {link.label}
            </a>
          )
        })}
      </nav>

      <div className="flex-shrink-0">
        <ThemeToggle />
      </div>
    </header>
  )
}
