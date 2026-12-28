import React from 'react'
import { SystemStatusPill } from './SystemStatus'

const links = [
  { label: 'GitHub', href: 'https://github.com/kranthi0003' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/kkiran003/' },
  { label: 'X', href: 'https://x.com/kranthikiran03' },
  { label: 'Email', href: 'mailto:kranthikiranakkumahanthi@gmail.com' },
]

export default function Footer() {
  return (
    <footer className="kk-foot">
      <div className="kk-wrap">
        <div className="kk-foot-main">
          <div className="flex items-center gap-4">
            <span className="kk-monogram" aria-hidden="true">KK</span>
            <div>
              <p className="font-medium leading-snug text-foreground">Kranthi Kiran</p>
              <p>SE-III · GitHub</p>
            </div>
          </div>
          <ul>
            {links.map(l => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className="kk-fill" title={l.label}>{l.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <div className="kk-credit">
          <SystemStatusPill />
          <p>© {new Date().getFullYear()} · React + Tailwind + Vite</p>
          <p>AI by Groq · Globe by Three.js · GitHub Pages</p>
        </div>
      </div>
    </footer>
  )
}
