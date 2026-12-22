import React from 'react'
import Words from './Words'

const skillGroups = [
  { title: 'Languages', items: ['Python', 'Java', 'Ruby', 'Bash', 'Go', 'JavaScript'] },
  { title: 'Cloud & Infra', items: ['AWS', 'Azure', 'Terraform', 'Docker', 'Kubernetes', 'Linux'] },
  { title: 'Data & Monitoring', items: ['PostgreSQL', 'Couchbase', 'Redis', 'Prometheus', 'Grafana'] },
  { title: 'DevOps & Tools', items: ['GitHub Actions', 'GitOps', 'CI/CD', 'Copilot', 'VSCode'] },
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

const chartText = (token) => `color-mix(in oklab, ${token} 76%, var(--color-foreground))`

export default function TechStack() {
  return (
    <section id="techstack" className="py-16 md:py-20 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10 reveal">
          <p className="font-mono text-xs text-accent uppercase tracking-[0.2em] mb-3">Stack</p>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl tracking-tight" style={{ fontWeight: 500 }}>
            <Words>Tools I build with</Words>
          </h2>
          <p className="text-muted-foreground text-sm md:text-base mt-3 max-w-xl mx-auto">
            <Words>The languages, platforms, and services I reach for daily.</Words>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-12">
          {skillGroups.map((group, i) => {
            const tints = ['pr-tint-violet', 'pr-tint-magenta', 'pr-tint-coral', 'pr-tint-violet']
            const tokens = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-1)']
            return (
              <div
                key={group.title}
                className={`reveal hover-lift group relative rounded-lg bg-card p-5 flex flex-col hover:border-accent/40 transition-colors ${tints[i % 4]}`}
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] mb-4" style={{ color: chartText(tokens[i % 4]) }}>{group.title}</p>
                <div className="flex-1 flex flex-wrap content-start gap-2">
                  {group.items.map(s => (
                    <span key={s} className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-background/70 text-foreground/90 border border-border/80 hover:border-accent/50 hover:text-accent transition-colors">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <div className="text-center mb-5 reveal">
          <p className="font-mono text-xs text-accent uppercase tracking-[0.2em]">Certifications</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {certs.map((c, i) => {
            const tints = ['pr-tint-violet', 'pr-tint-magenta', 'pr-tint-coral']
            const tokens = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)']
            const tint = tints[i % 3]
            const token = tokens[i % 3]
            const tagColor = chartText(token)
            const goArticle = () => { window.location.hash = `#/blog/${c.slug}` }
            return (
              <div
                key={c.name}
                className={`reveal hover-lift group flex items-center gap-3 px-3.5 py-3 rounded-md bg-card hover:border-accent/50 transition-colors ${tint}`}
              >
                <span className="w-10 h-10 rounded-md flex items-center justify-center text-[11px] font-mono font-semibold flex-shrink-0"
                  style={{ background: `color-mix(in oklab, ${token} 12%, transparent)`, border: `1px solid color-mix(in oklab, ${token} 35%, transparent)`, color: tagColor }}>
                  {c.tag}
                </span>
                <button type="button" onClick={goArticle} className="flex flex-col min-w-0 flex-1 text-left" title={`Read the story: ${c.name}`}>
                  <span className="text-[13px] font-semibold text-foreground leading-tight truncate group-hover:text-accent transition-colors">{c.name}</span>
                  <span className="text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
                    <span className="tabular-nums">{earnedLabel(c.date)}</span>
                    <span className="opacity-50 mx-1">·</span>
                    Read story →
                  </span>
                </button>
                <a href={c.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
                  className="text-[11px] font-medium text-muted-foreground hover:text-accent transition-colors flex-shrink-0 inline-flex items-center gap-0.5"
                  title="Verify credential">
                  Verify
                </a>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
