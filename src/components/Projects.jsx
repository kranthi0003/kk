import React from 'react'
import Words from './Words'

import { REPO_URL } from '../lib/site'

/* Things that exist, run, and can be clicked. */
const shipped = [
  {
    name: 'sketchgate',
    title: 'Distributed Rate Limiter',
    desc: 'High-availability rate limiter in Go with penalty queues, sliding window counters, and adaptive throttling for cloud-native setups.',
    flow: ['Req', 'Window', 'Penalty', 'Limit'],
    tech: ['go', 'distributed-systems', 'cloud-native'],
    status: 'active',
    url: null,
    github: 'https://github.com/kranthi0003/SketchGate',
  },
  {
    name: 'streak',
    title: 'Focus & Habit Extension',
    desc: 'Open-source, privacy-first browser extension for digital wellbeing. Blocks distracting sites with no account, tracking, or server.',
    tech: ['browser-ext', 'privacy', 'mit'],
    status: 'active',
    url: null,
    github: 'https://github.com/kranthi0003/streak',
  },
  {
    name: 'kranthikiran.com',
    title: 'This Portfolio Site',
    desc: 'React + Tailwind + Vite deployed via GitHub Actions. Writing, lab tools, AI twin, 3D workspace, and personal trackers.',
    tech: ['react', 'tailwind', 'vite'],
    status: 'active',
    url: 'https://kranthikiran.com',
    github: REPO_URL,
  },
]

/* Proposals. Each one is a question with an unknown answer, an artifact that
   has to be built to answer it, and a way to measure whether it did. Ordered
   strongest first. None of these are written yet — the status says so. */
const research = [
  {
    name: 'git-prefetch',
    title: 'Prefetching for Partial Clone',
    question: 'Can a developer’s next object accesses be predicted well enough to turn lazy-fetch stalls into a warm cache?',
    desc: 'Ports hardware prefetching onto a distributed VCS. A trace-driven predictor scored on accuracy, coverage and timeliness against the bandwidth it wastes.',
    tech: ['git-internals', 'prefetching', 'trace-analysis'],
    status: 'research',
  },
  {
    name: 'gray-consensus',
    title: 'Consensus Under Gray Failure',
    question: 'Raft is proven under crash-stop. How does it actually degrade when links go slow but never die?',
    desc: 'Fault injection across a taxonomy of asymmetric partitions and lossy links, run against instrumented etcd. Measures leader churn, stale reads and tail latency per fault class.',
    tech: ['raft', 'fault-injection', 'netem'],
    status: 'research',
  },
  {
    name: 'telemetry-budget',
    title: 'Sampling Under a Diagnostic Constraint',
    question: 'At one percent retention, can you still reach the same conclusion you reached during a real incident?',
    desc: 'Adaptive sampler evaluated by replaying historical incident queries against sampled telemetry. Utility measured by conclusion preservation, not by row count.',
    tech: ['sampling', 'query-replay', 'observability'],
    status: 'research',
  },
  {
    name: 'dag-coz',
    title: 'Causal Profiling for Job Graphs',
    question: 'In a build DAG, which job is genuinely on the critical path — and does virtual speedup survive queueing?',
    desc: 'Extends Coz-style virtual speedup from threads to heterogeneous distributed jobs. Validated by optimising the node it names and checking the predicted end-to-end gain actually appears.',
    tech: ['causal-profiling', 'scheduling', 'dag'],
    status: 'research',
  },
  {
    name: 'flaky-sched',
    title: 'Test Order Under Flakiness',
    question: 'Can change-impact analysis and a flakiness model minimise time-to-first-true-failure?',
    desc: 'The hard part is corrupted ground truth: a failure is only real after re-runs, so the flakiness posterior has to be part of the model rather than a filter applied afterwards.',
    tech: ['static-analysis', 'bayesian', 'ci'],
    status: 'research',
  },
  {
    name: 'ci-replay',
    title: 'Deterministic Replay for CI',
    question: 'Is syscall-level record and replay cheap enough to make a failing pipeline reproducible on demand?',
    desc: 'A seccomp and ptrace recorder capturing time, RNG, scheduling and I/O nondeterminism. Evaluated as runtime overhead against reproduction rate on known-flaky suites.',
    tech: ['seccomp', 'ptrace', 'record-replay'],
    status: 'research',
  },
  {
    name: 'runner-leak',
    title: 'Side Channels Between CI Jobs',
    question: 'Can one job on shared runner infrastructure infer what another one is doing?',
    desc: 'Covert channel built over cache and resource contention, measured for bandwidth and error rate, then priced against the cost of each available mitigation.',
    tech: ['side-channels', 'microarchitecture', 'isolation'],
    status: 'research',
  },
  {
    name: 'cdc-packfile',
    title: 'Chunking vs. Packfile Deltas',
    question: 'Git’s delta window heuristics are two decades old. Does content-defined chunking beat them on a modern monorepo?',
    desc: 'Alternative object-store backend benchmarked on dedup ratio, clone and fetch tail latency, and peak RSS against Linux and Chromium. A negative result still settles the question.',
    tech: ['cdc', 'storage-engine', 'compression'],
    status: 'research',
  },
  {
    name: 'merge-tla',
    title: 'Model Checking the Merge Queue',
    question: 'Do branch protection and merge queues interleave into a state where unreviewed code lands?',
    desc: 'A TLA+ specification of the combined policy engine, model checked for the safety invariant. One counterexample is the entire result.',
    tech: ['tla-plus', 'model-checking', 'formal-methods'],
    status: 'research',
  },
]

const statusStyles = {
  active: { label: 'Active', dot: 'bg-green-500', text: 'text-green-500', ring: 'border-green-500/25 bg-green-500/10' },
  wip: { label: 'WIP', dot: 'bg-orange-500', text: 'text-orange-500', ring: 'border-orange-500/25 bg-orange-500/10' },
  research: { label: 'Proposed', dot: 'bg-accent', text: 'text-accent', ring: 'border-accent/25 bg-accent/10' },
  archived: { label: 'Archived', dot: 'bg-muted-foreground', text: 'text-muted-foreground', ring: 'border-border bg-muted/40' },
}

const tints = ['pr-tint-violet', 'pr-tint-magenta', 'pr-tint-coral']

function Card({ p, i, reserveTitle = false }) {
  const s = statusStyles[p.status] ?? statusStyles.archived
  const hasLinks = Boolean(p.github || p.url)
  return (
    <div
      className={`reveal hover-lift group relative flex h-full flex-col bg-card hover:border-accent/40 transition-colors overflow-hidden ${tints[i % 3]}`}
    >
      <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-accent/0 to-transparent group-hover:via-accent/70 transition-colors" />

      {/* Meta row: slug identifies the card, the pill says how real it is. */}
      <div className="flex items-center gap-3 px-5 pt-4 pb-3">
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] tracking-wide text-muted-foreground">{p.name}</span>
        <span className={`inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${s.ring} ${s.text}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
          {s.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5">
        <h3 className={`font-heading text-lg font-medium leading-snug text-foreground ${reserveTitle ? 'min-h-[2.8rem]' : ''}`}>
          {p.title}
        </h3>

        {p.question && (
          <p className="mt-1.5 border-l-2 border-accent/40 pl-3 text-[12.5px] italic leading-relaxed text-foreground/85">
            {p.question}
          </p>
        )}

        <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{p.desc}</p>

        {p.flow && (
          <div className="mt-3 flex items-center justify-between gap-1 rounded-lg bg-muted/40 border border-border/50 px-2.5 py-2 whitespace-nowrap overflow-x-auto" aria-label="Architecture flow">
            {p.flow.map((step, idx) => (
              <React.Fragment key={step}>
                <span className="text-[11px] font-mono text-foreground/85">{step}</span>
                {idx < p.flow.length - 1 && <span className="text-[11px] text-accent" aria-hidden="true">→</span>}
              </React.Fragment>
            ))}
          </div>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3 border-t border-border/40 pt-3">
            <div className="flex flex-wrap gap-1.5">
              {p.tech.slice(0, 3).map(t => (
                <span key={t} className="px-2 py-0.5 rounded text-[11px] font-mono bg-muted/60 text-muted-foreground">{t}</span>
              ))}
            </div>
            {hasLinks && (
              <div className="flex items-center gap-2.5 flex-shrink-0 pb-0.5">
                {p.github && (
                  <a href={p.github} target="_blank" rel="noopener noreferrer" aria-label={`${p.title} on GitHub`} className="text-muted-foreground hover:text-accent transition-colors">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                  </a>
                )}
                {p.url && (
                  <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${p.title}`} className="text-muted-foreground hover:text-accent transition-colors">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Projects() {
  const [showAllResearch, setShowAllResearch] = React.useState(false)
  const visibleResearch = showAllResearch ? research : research.slice(0, 3)

  return (
    <section id="projects" className="py-16 md:py-20 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10 reveal">
          <p className="font-mono text-xs text-accent uppercase tracking-[0.2em] mb-3">Engineering</p>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl tracking-tight" style={{ fontWeight: 500 }}>
            <Words>What I've built</Words>
          </h2>
          <p className="text-muted-foreground text-sm md:text-base mt-3 max-w-xl mx-auto">
            <Words>Systems I ship and run — plus the open research questions I want to explore next.</Words>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {shipped.map((p, i) => <Card key={p.name} p={p} i={i} />)}
        </div>

        {/* Research directions — featured 3 by default so shipped work leads */}
        <div className="mt-16 mb-8 text-center reveal">
          <p className="font-mono text-xs text-accent uppercase tracking-[0.2em] mb-2">Research directions</p>
          <h3 className="font-heading text-2xl sm:text-3xl tracking-tight" style={{ fontWeight: 500 }}>
            <Words>Questions I want to answer</Words>
          </h3>
          <p className="text-muted-foreground text-sm mt-2 max-w-xl mx-auto">
            Proposals drawn from distributed storage, consensus under gray failure, and CI reliability.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleResearch.map((p, i) => <Card key={p.name} p={p} i={i} reserveTitle />)}
        </div>

        {research.length > 3 && (
          <div className="reveal text-center mt-6">
            <button
              type="button"
              onClick={() => setShowAllResearch(v => !v)}
              className="btn-outline !min-h-[2.35rem] !px-4 !text-xs"
            >
              {showAllResearch ? 'Show fewer proposals' : `Show ${research.length - 3} more proposals`}
            </button>
          </div>
        )}

        {/* View all */}
        <div className="reveal text-center mt-8">
          <a
            href="https://github.com/kranthi0003"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-mono text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>~/github</span>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  )
}
