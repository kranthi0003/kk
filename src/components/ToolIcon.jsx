import React, { useId } from 'react'

// App-icon artwork for entries in src/lib/tools.js. `cover` picks built-in
// artwork; tools without one get their initial on a `hue` gradient.

function MeetingIcon() {
  const id = `tool-meet-${useId().replace(/:/g, '')}`
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="85%" cy="10%" r="100%">
          <stop offset="0" stopColor="#1e2748" />
          <stop offset="0.65" stopColor="#0b0e19" />
        </radialGradient>
      </defs>
      <rect width="52" height="52" rx="13" fill={`url(#${id})`} />
      {[[9, 8], [14, 16], [19, 22], [24, 12]].map(([x, h]) => (
        <rect key={x} x={x - 1.5} y={26 - h / 2} width="3" height={h} rx="1.5" fill="#6df0b2" />
      ))}
      <path d="M30 26.5 L35 31.5 L44 19.5" fill="none" stroke="#f6ee3d" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="8" y="38" width="36" height="3" rx="1.5" fill="#f6ee3d" opacity="0.28" />
    </svg>
  )
}

function RanksIcon() {
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true">
      <rect width="52" height="52" rx="13" fill="#f4efe4" />
      <path d="M8 16 L18 16 L28 24 L44 24" fill="none" stroke="#b3ab98" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M8 26 L18 34 L28 34 L44 36" fill="none" stroke="#b3ab98" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M8 38 L18 28 L28 16 L42 14" fill="none" stroke="#d2552b" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="42" cy="14" r="3.6" fill="#d2552b" />
    </svg>
  )
}

function PlainIcon({ tool }) {
  const hue = tool.hue ?? 250
  const id = `tool-plain-${useId().replace(/:/g, '')}`
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`oklch(52% 0.15 ${hue})`} />
          <stop offset="1" stopColor={`oklch(30% 0.09 ${hue})`} />
        </linearGradient>
      </defs>
      <rect width="52" height="52" rx="13" fill={`url(#${id})`} />
      <text x="26" y="36" textAnchor="middle" fontFamily="Newsreader, Georgia, serif" fontSize="28" fill="#fff">
        {tool.name.slice(0, 1)}
      </text>
    </svg>
  )
}

const ICONS = { meeting: MeetingIcon, ranks: RanksIcon }

export function ToolIcon({ tool }) {
  const Icon = ICONS[tool.cover]
  return Icon ? <Icon /> : <PlainIcon tool={tool} />
}
