import React from 'react'
import awsLogo from '../../assets/aws.png'
import couchbaseLogo from '../../assets/couchbase.png'
import githubLogo from '../../assets/github.png'
import Words from './Words'
import { DotLink } from './Dots'

const experiences = [
  {
    logo: githubLogo,
    title: 'SE – III',
    company: 'GitHub',
    location: 'Remote',
    period: '2026 – Present',
    companyUrl: 'https://github.com',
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
    description: 'Distributed systems at scale serving millions of customers.',
    highlights: [
      'Four years operating production AWS workloads and distributed services',
      'Built reliability habits grounded in real incidents and fault recovery',
    ],
  },
]

const PinIcon = () => (
  <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
)

export default function Experience() {
  return (
    <section id="experience" className="kk-section">
      <div className="kk-wrap">
        <div className="kk-head reveal">
          <p className="kk-label">Where I've shipped</p>
          <h2 className="kk-h2"><Words>Experience</Words></h2>
          <p><Words>Five years of building infra at companies you've heard of.</Words></p>
        </div>

        {/* A linked list, newest first: across on a wide screen, down on a phone. */}
        <ol className="kk-jobs">
          {experiences.map((exp, i) => (
            <li key={exp.company}>
              <a href={exp.companyUrl} target="_blank" rel="noopener noreferrer" className="kk-sheet kk-job reveal">
                <div className="kk-job-top">
                  <span className="kk-logo"><img src={exp.logo} alt={exp.company} /></span>
                  {exp.current && (
                    <span className="kk-chip is-tint" style={{ '--tint': '#1fa36b' }}>
                      <span className="kk-live" aria-hidden="true" />Current
                    </span>
                  )}
                </div>
                <h3 className="kk-h3"><span className="kk-fill">{exp.company}</span></h3>
                <p className="kk-job-role">{exp.title}</p>
                <p className="kk-job-what">{exp.description}</p>
                <ul className="kk-ticks">
                  {exp.highlights.map(h => <li key={h}>{h}</li>)}
                </ul>
                <div className="kk-job-foot kk-leader">
                  <span>{exp.period}</span>
                  <span><PinIcon />{exp.location}</span>
                </div>
              </a>
              {i < experiences.length - 1 && <DotLink className="reveal" />}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
