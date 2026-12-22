import React from 'react'
import awsLogo from '../../assets/aws.png'
import couchbaseLogo from '../../assets/couchbase.png'
import githubLogo from '../../assets/github.png'
import Words from './Words'

const experiences = [
  {
    logo: githubLogo,
    title: 'SE – III',
    company: 'GitHub',
    location: 'Remote',
    period: '2026 – Present',
    companyUrl: 'https://github.com',
    color: '#0969da',
    description: 'Distributed systems, Git internals & platform reliability at scale.',
    highlights: [
      'GitHub Actions CI/CD, reusable workflows, runners & secrets for enterprise teams',
      'Root-cause analysis of queued runs, concurrency & token permissions at scale',
    ],
    current: true,
  },
  {
    logo: couchbaseLogo,
    title: 'SE – II',
    company: 'Couchbase',
    location: 'Remote',
    period: '2025 – 2026',
    companyUrl: 'https://www.couchbase.com',
    color: '#ef4444',
    description: 'Enterprise NoSQL support for Netflix, Apple & Salesforce.',
    highlights: [
      'Diagnosed distributed database failure modes, failover & rebalance events',
      'Supported buckets, XDCR replication & high-availability cluster ops',
    ],
  },
  {
    logo: awsLogo,
    title: 'Cloud Engineer',
    company: 'Amazon',
    location: 'Hyderabad',
    period: '2021 – 2025',
    companyUrl: 'https://aws.amazon.com',
    color: '#f59e0b',
    description: 'Distributed systems at scale serving millions of customers.',
    highlights: [
      'Four years operating production AWS workloads and distributed services',
      'Built reliability habits grounded in real incidents and fault recovery',
    ],
  },
]

const PinIcon = () => (
  <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
)

export default function Experience() {
  return (
    <section id="experience" className="py-16 md:py-20">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-10 reveal">
          <p className="font-mono text-xs text-accent uppercase tracking-[0.2em] mb-3">Where I've shipped</p>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl tracking-tight" style={{ fontWeight: 500 }}>
            <Words>Experience</Words>
          </h2>
          <p className="text-muted-foreground text-sm md:text-base mt-3 max-w-xl mx-auto">
            <Words>Five years of building infra at companies you've heard of.</Words>
          </p>
        </div>

        {/* Desktop: horizontal linked list */}
        <div className="hidden md:flex items-stretch justify-center gap-0">
          {experiences.map((exp, i) => (
            <React.Fragment key={exp.company}>
              {/* Node */}
              <a
                href={exp.companyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`reveal relative flex-1 max-w-[320px] bg-card hover:shadow-lg transition-all duration-300 p-6 flex flex-col group ${['pr-tint-violet','pr-tint-magenta','pr-tint-coral','pr-tint-violet'][i % 4]}`}
              >
                {/* Current badge */}
                {exp.current && (
                  <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-green-500/15 border border-green-500/30">
                    <span className="inline-flex rounded-full h-1.5 w-1.5 bg-green-500" />
                    <span className="text-[11px] font-mono text-green-600 dark:text-green-400 font-semibold">Current</span>
                  </div>
                )}

                {/* Logo */}
                <div className="w-12 h-12 rounded-md border border-border/60 bg-[#12161f] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <img src={exp.logo} alt={exp.company} className="w-7 h-7 object-contain" />
                </div>

                {/* Company + Title */}
                <p className="font-heading font-medium text-lg mb-0.5">{exp.company}</p>
                <p className="text-xs font-medium text-accent mb-2.5">{exp.title}</p>

                {/* Description */}
                <p className="text-[13px] text-muted-foreground leading-relaxed mb-3">{exp.description}</p>

                {/* Role highlights */}
                <ul className="space-y-1.5 mb-5 flex-1">
                  {exp.highlights.map(h => (
                    <li key={h} className="flex items-start gap-2 text-[12px] text-foreground/80 leading-snug">
                      <span className="mt-1.5 w-1 h-1 rounded-full bg-accent flex-shrink-0" aria-hidden="true" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                {/* Footer: period + location */}
                <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono pt-3 border-t border-border/40">
                  <span>{exp.period}</span>
                  <span className="inline-flex items-center gap-1"><PinIcon />{exp.location}</span>
                </div>

                {/* Color accent */}
                <div
                  className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[3px] w-0 group-hover:w-3/4 rounded-full transition-all duration-500"
                  style={{ backgroundColor: exp.color }}
                />
              </a>

              {/* Arrow connector */}
              {i < experiences.length - 1 && (
                <div className="reveal flex flex-col items-center justify-center px-2.5 flex-shrink-0 self-center">
                  <div className="flex items-center text-accent/40">
                    <div className="w-5 h-[2px] bg-accent/25 rounded-full" />
                    <div className="w-0 h-0 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent border-l-[7px] border-l-accent/35" />
                  </div>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Mobile: vertical linked list */}
        <div className="md:hidden flex flex-col items-center gap-0">
          {experiences.map((exp, i) => (
            <React.Fragment key={exp.company}>
              <a
                href={exp.companyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`reveal relative w-full max-w-sm bg-card p-5 flex items-start gap-4 transition-all ${['pr-tint-violet','pr-tint-magenta','pr-tint-coral','pr-tint-violet'][i % 4]}`}
              >
                {exp.current && (
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-500/15 border border-green-500/30">
                    <span className="inline-flex rounded-full h-1.5 w-1.5 bg-green-500" />
                    <span className="text-[11px] font-mono text-green-600 dark:text-green-400 font-semibold">Current</span>
                  </div>
                )}
                <div className="w-11 h-11 rounded-md border border-border/60 bg-[#12161f] flex items-center justify-center flex-shrink-0">
                  <img src={exp.logo} alt={exp.company} className="w-6 h-6 object-contain" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-heading font-medium text-base pr-16">{exp.company} <span className="font-body font-normal text-xs text-accent">· {exp.title}</span></p>
                  <p className="text-xs text-muted-foreground leading-relaxed mt-1">{exp.description}</p>
                  <ul className="space-y-1 mt-2">
                    {exp.highlights.map(h => (
                      <li key={h} className="flex items-start gap-1.5 text-[11.5px] text-foreground/80 leading-snug">
                        <span className="mt-1.5 w-1 h-1 rounded-full bg-accent flex-shrink-0" aria-hidden="true" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center gap-3 mt-2 text-[11px] text-muted-foreground font-mono">
                    <span>{exp.period}</span>
                    <span className="inline-flex items-center gap-1"><PinIcon />{exp.location}</span>
                  </div>
                </div>
              </a>

              {/* Vertical arrow */}
              {i < experiences.length - 1 && (
                <div className="reveal flex flex-col items-center py-1">
                  <div className="h-4 w-[2px] bg-accent/25 rounded-full" />
                  <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[7px] border-t-accent/35" />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  )
}
