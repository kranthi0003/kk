import React from 'react'
import Words from './Words'
import { DotArt } from './Dots'

const ART = {
  code: [
    '.........#.....',
    '...o.....#.o...',
    '..o.....#...o..',
    '.o......#....o.',
    'o......#......o',
    '.o....#......o.',
    '..o...#.....o..',
    '...o.#.....o...',
    '.....#.........',
  ],
  cloud: [
    '....oooo.....',
    '...o....oo...',
    '..o.......o..',
    '.o.........o.',
    'o...........o',
    'o...........o',
    '.ooooooooooo.',
    '.............',
    '..#########..',
  ],
  chart: [
    'o...........#',
    'o..........#.',
    'o.........#..',
    'o...#....#...',
    'o..#.#..#....',
    'o.#...##.....',
    'o............',
    'o............',
    'ooooooooooooo',
  ],
  shell: [
    'ooooooooooooo',
    'o...........o',
    'o.#.........o',
    'o..#........o',
    'o...#.......o',
    'o..#........o',
    'o.#...###...o',
    'o...........o',
    'ooooooooooooo',
  ],
}

const skillGroups = [
  { title: 'Languages', art: ART.code, items: ['Python', 'Java', 'Ruby', 'Bash', 'Go', 'JavaScript'] },
  { title: 'Cloud & Infra', art: ART.cloud, items: ['AWS', 'Azure', 'Terraform', 'Docker', 'Kubernetes', 'Linux'] },
  { title: 'Data & Monitoring', art: ART.chart, items: ['PostgreSQL', 'Couchbase', 'Redis', 'Prometheus', 'Grafana'] },
  { title: 'DevOps & Tools', art: ART.shell, items: ['GitHub Actions', 'GitOps', 'CI/CD', 'Copilot', 'VSCode'] },
]

// `date` is the real credential issue date (not the article publication date).
// The Credly ones were read from the issuer's Open Badges API; the Microsoft
// Learn ones came from Kranthi, since MS Learn does not expose them publicly.
// Listed newest-first, and sorted defensively so the order survives edits.
const certs = [
  { name: 'GitHub Copilot', tag: 'GH', slug: 'github-copilot', date: '2026-08-20', url: 'https://learn.microsoft.com/en-us/users/KranthiAkkumahanthi-6332/credentials/C753C701068CFDAA' },
  { name: 'Claude Certified Associate', tag: 'CCA', slug: 'claude-foundations', date: '2026-08-06', url: 'https://www.credly.com/badges/e24a663a-082c-41b8-b7bf-c35e9900044a/public_url' },
  { name: 'GitHub Actions', tag: 'GH', slug: 'github-actions', date: '2026-06-08', url: 'https://learn.microsoft.com/en-us/users/KranthiAkkumahanthi-6332/credentials/AF357DA2107EC50B' },
  { name: 'GitHub Administration', tag: 'GH', slug: 'github-administration', date: '2026-05-14', url: 'https://learn.microsoft.com/en-us/users/kranthiakkumahanthi-6332/credentials/34edb692ae79316e' },
  { name: 'GitHub Foundations', tag: 'GH', slug: 'github-foundations', date: '2026-04-22', url: 'https://learn.microsoft.com/en-us/users/KranthiAkkumahanthi-6332/credentials/D4C54954A4FE7D48' },
  { name: 'Couchbase Admin', tag: 'PRO', slug: 'couchbase-admin', date: '2026-02-18', url: 'https://www.credly.com/badges/21986ffd-3145-4312-8ed8-8f870454b7d5/public_url' },
  { name: 'Couchbase Python', tag: 'DEV', slug: 'couchbase-python', date: '2025-05-06', url: 'https://www.credly.com/badges/6351ce61-4f3f-460e-935c-5b0e89e39c65' },
  { name: 'Couchbase Architect', tag: 'ARCH', slug: 'couchbase-architect', date: '2025-04-16', url: 'https://www.credly.com/badges/e87a7035-55d0-4612-b5b4-8dc031560433' },
  { name: 'AWS Solutions Architect', tag: 'SAA', slug: 'aws-saa', date: '2021-06-02', url: 'https://www.credly.com/badges/4528a7ce-198b-4edd-94dd-54bea26bcafd' },
].sort((a, b) => b.date.localeCompare(a.date))

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// Parsed from the string rather than via new Date(), which shifts an ISO date
// backwards a day in negative-offset timezones and would show the wrong month.
const earnedLabel = (iso) => {
  const [y, m] = iso.split('-')
  return `${MONTHS[Number(m) - 1]} ${y}`
}

// The site's three chart colours, taken in turn.
const tint = (i) => ({ '--tint': `var(--chart-${(i % 3) + 1})` })

export default function TechStack() {
  return (
    <section id="techstack" className="kk-section">
      <div className="kk-wrap">
        <div className="kk-head reveal">
          <p className="kk-label">Stack</p>
          <h2 className="kk-h2"><Words>Tools I build with</Words></h2>
          <p><Words>The languages, platforms, and services I reach for daily.</Words></p>
        </div>

        <div className="kk-sheet kk-slips reveal">
          {skillGroups.map((group, i) => (
            <div key={group.title} style={tint(i)}>
              <DotArt rows={group.art} className="kk-slip-art" />
              <p className="kk-h3">{group.title}</p>
              <ul className="kk-tags">
                {group.items.map(s => <li key={s}>{s}</li>)}
              </ul>
            </div>
          ))}
        </div>

        <p className="kk-label kk-sub reveal">Certifications</p>
        <ul className="kk-sheet kk-certs reveal">
          {certs.map((c, i) => (
            <li key={c.name}>
              <span className="kk-cert-tag" style={tint(i)}>{c.tag}</span>
              <button
                type="button"
                onClick={() => { window.location.hash = `#/blog/${c.slug}` }}
                className="kk-cert"
                title={`Read the story: ${c.name}`}
              >
                <span className="kk-fill">{c.name}</span>
                <span>
                  <span className="tabular-nums">{earnedLabel(c.date)}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  Read story →
                </span>
              </button>
              <a href={c.url} target="_blank" rel="noopener noreferrer" className="kk-verify" title="Verify credential">Verify</a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
