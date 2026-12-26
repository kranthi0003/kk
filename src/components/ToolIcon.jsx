import React, { useId } from 'react'

// App-icon artwork for entries in src/lib/tools.js. `cover` picks built-in
// artwork; tools without one get their initial on a `hue` gradient.

// The logo from meeteor.dev, in its own colours.
function MeeteorIcon() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect x=".5" y=".5" width="99" height="99" rx="24" fill="#131728" stroke="#2a3250" />
      <g transform="translate(11.85 17.54) scale(1.14)">
        <path fill="#f4f6fd" d="M14.5 16H31.17A13.5 13.5 0 0 0 32.19 28.87L22.56 39.95L17.75 35.47A3.7 3.7 0 0 0 12.7 40.89L20.31 47.98A3.7 3.7 0 0 0 25.63 47.7L37.77 33.73A13.5 13.5 0 0 0 53.69 30.36L54.5 29.42V41.5A13 13 0 0 1 41.5 54.5H19.52L3.35 62.13A1.3 1.3 0 0 1 1.5 60.95V29A13 13 0 0 1 14.5 16Z" />
        <path fill="#f6ee3d" stroke="#f6ee3d" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" d="M35.95 14.94C42.38 7.54 47.85 1.26 52.78 -2.89C51.89 0.87 51.24 4.21 52.19 6.33C55.6 1.18 59.04 -1.56 64.93 -5.59C61.76 0.8 58.44 6.14 57.29 11.43C59.53 10.99 61.77 10.55 64.9 10.29C61.97 15.49 56.95 21.27 51.05 28.06A10 10 0 0 1 35.95 14.94Z" />
      </g>
    </svg>
  )
}

// Say No More's own mark, on the tile its Mac app icon uses.
function SayNoMoreIcon() {
  const id = `tool-snm-${useId().replace(/:/g, '')}`
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#544070" />
          <stop offset="1" stopColor="#1c172b" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" rx="10" fill={`url(#${id})`} />
      <g transform="translate(6 6)">
        <path fill="#f1efe9" d="M2 9a6 6 0 0 1 6-6h16a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H14l-8 6v-6.35A6 6 0 0 1 2 19Z" />
        <path stroke="#10100f" strokeWidth="3.5" strokeLinecap="round" d="M9 14h14" />
      </g>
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
      <text x="26" y="36" textAnchor="middle" fontWeight="500" fontSize="28" fill="#fff">
        {tool.name.slice(0, 1)}
      </text>
    </svg>
  )
}

const ICONS = { meeteor: MeeteorIcon, saynomore: SayNoMoreIcon, ranks: RanksIcon }

export function ToolIcon({ tool }) {
  const Icon = ICONS[tool.cover]
  return Icon ? <Icon /> : <PlainIcon tool={tool} />
}
