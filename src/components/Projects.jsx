import React from 'react'
import Words from './Words'
import { DotArt } from './Dots'

import { REPO_URL } from '../lib/site'

const ART = {
  // a run of days on a calendar
  streak: [
    'o.o.o.o.o.o.o',
    '.............',
    'o.o.o.#-#-#-#',
    '.............',
    '#-#-#-#-#-#-#',
    '.............',
    '#-#-#.o.o.o.o',
    '.............',
    'o.o.o.o.o.o.o',
  ],
  page: [
    'ooooooooooooo',
    'o.o.o.......o',
    'ooooooooooooo',
    'o...........o',
    'o.#####.ooo.o',
    'o.......ooo.o',
    'o.###...ooo.o',
    'o...........o',
    'ooooooooooooo',
  ],
  // rocks on their way down, the nearest one first
  meteors: [
    [
      '.....................o.....',
      '.........................o.',
      '...........................',
      '..................o....#...',
      '......................-....',
      '................o....#....o',
      '....................-......',
      '..............#....#.......',
      '.............-....-....o...',
      '........o...#....#.........',
      '...........-....-....o.....',
      '..........#....#...........',
      '.....o...-....-....#.......',
      '........#....#....-........',
      '...o...-....-....#.........',
      '......#....#....-..........',
      '..........-....#...........',
      '.........#....-............',
      '..ooooo......#...o.........',
      '.o.....o....-..............',
      'o..###..o..#...............',
      'o.#####.o.....o............',
      'o.#####.o..................',
      'o.#####.o...o..............',
      'o..###..o..................',
      '.o.....o...................',
      '..ooooo....................',
    ],
    [
      '....................o',
      '.....................',
      '.....................',
      '.................o...',
      '.....................',
      '...............o.....',
      '.....................',
      '.............#.......',
      '........o...-........',
      '...........#.........',
      '..........-..........',
      '.....o...#...........',
      '........-...o........',
      '...o...#.............',
      '......-..............',
      '.....#...o...........',
      '.ooo.................',
      'o...o..o.............',
      'o.#.o................',
      'o...o................',
      '.ooo.................',
    ],
    [
      '.............o',
      '..............',
      '...........o..',
      '..............',
      '.....o...#....',
      '........-.....',
      '...o...#......',
      '......-.......',
      '.....#...o....',
      '.ooo..........',
      'o...o..o......',
      'o.#.o.........',
      'o...o.........',
      '.ooo..........',
    ],
  ],
  // statements, each with one line struck out
  statements: [
    [
      '....ooooooooooooooooooo....',
      '...o...................o...',
      '...o...................o...',
      '...o...................o...',
      '...o..ooooooo..........o...',
      '...o...................o...',
      '...o...................o...',
      '...o...................o...',
      '...o..o.o.o.o.o...o.o..o...',
      '...o...................o...',
      '...o...................o...',
      '...o...................o...',
      '#-#-#-#-#-#-#-#-#-#-#-#-#-#',
      '...o...................o...',
      '...o...................o...',
      '...o...................o...',
      '...o..o.o.o.......o.o..o...',
      '...o...................o...',
      '...o...................o...',
      '...o...................o...',
      '...o..o.o.o.o.....o.o..o...',
      '...o...................o...',
      '...o...................o...',
      '...o...................o...',
      '...o...o...o...o...o...o...',
      '....o.o.o.o.o.o.o.o.o.o....',
      '.....o...o...o...o...o.....',
    ],
    [
      '...ooooooooooooooo...',
      '..o...............o..',
      '..o...............o..',
      '..o..ooooo........o..',
      '..o...............o..',
      '..o...............o..',
      '..o...............o..',
      '..o..o.o.o...o.o..o..',
      '..o...............o..',
      '..o...............o..',
      '..o...............o..',
      '#-#-#-#-#-#-#-#-#-#-#',
      '..o...............o..',
      '..o...............o..',
      '..o...............o..',
      '..o..o.o.o.o...o..o..',
      '..o...............o..',
      '..o...............o..',
      '..o...o...o...o...o..',
      '...o.o.o.o.o.o.o.o...',
      '....o...o...o...o....',
    ],
    [
      '...ooooooooooo...',
      '..o...........o..',
      '..o...........o..',
      '..o...........o..',
      '..o..o.o.o....o..',
      '..o...........o..',
      '..o...........o..',
      '..o...........o..',
      '#-#-#-#-#-#-#-#-#',
      '..o...........o..',
      '..o...........o..',
      '..o...........o..',
      '..o..o.o...o..o..',
      '..o...........o..',
      '..o...o...o...o..',
      '...o.o.o.o.o.o...',
      '....o...o...o....',
    ],
  ],
}

/* Things that exist and can be clicked. The status says how far along each is,
   and `size` how much of the row it takes and whether it leads. */
const shipped = [
  {
    name: 'meeteor.dev',
    size: 'is-wide is-lead',
    art: ART.meteors,
    title: 'Meeteor',
    desc: 'Private meeting notes that turn into tasks. It listens on your own computer and drafts the tickets, updates and messages. Nothing is sent until you approve it.',
    tech: ['local-first', 'privacy', 'mcp'],
    status: 'soon',
    url: 'https://meeteor.dev',
    github: null,
  },
  {
    name: 'saynomore.app',
    size: 'is-wide is-lead',
    art: ART.statements,
    title: 'Say No More',
    desc: 'Finds the subscriptions you forgot. It reads your bank statements, spots price hikes and double charges, and gives you the steps to cancel. It runs on your own Mac or server, with no bank login.',
    tech: ['self-hosted', 'personal-finance', 'mit'],
    status: 'active',
    url: 'https://saynomore.app',
    github: 'https://github.com/kranthi0003/saynomore',
  },
  {
    name: 'sketchgate',
    size: 'is-wide',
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
    art: [ART.streak],
    title: 'Focus & Habit Extension',
    desc: 'Open-source, privacy-first browser extension for digital wellbeing. Blocks distracting sites with no account, tracking, or server.',
    tech: ['browser-ext', 'privacy', 'mit'],
    status: 'active',
    url: null,
    github: 'https://github.com/kranthi0003/streak',
  },
  {
    name: 'kranthikiran.com',
    art: [ART.page],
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

const STATUS = {
  active: { label: 'Active', dot: '#1fa36b' },
  soon: { label: 'Coming soon', dot: '#e0a43a' },
  wip: { label: 'WIP', dot: '#e0862f' },
  research: { label: 'Proposed', dot: 'var(--color-brand)' },
  archived: { label: 'Archived', dot: 'var(--color-muted-foreground)' },
}

// The same size of dot in every drawing, however many it has across.
const dotWidth = (rows) => Math.round((rows[0].length * 4 + 3) * 1.745)

function Card({ p }) {
  const s = STATUS[p.status] ?? STATUS.archived
  return (
    <article className={`kk-sheet kk-card reveal ${p.size ?? ''}`}>
      {/* Meta row: the name identifies the card, the chip says how real it is. */}
      <div className="kk-card-meta">
        <span>{p.name}</span>
        <span className="kk-chip"><span className="kk-live" style={{ '--dot': s.dot }} aria-hidden="true" />{s.label}</span>
      </div>

      {p.flow && (
        <div className="kk-card-art">
          <ol className="kk-flow" aria-label="Architecture flow">
            {p.flow.map(step => <li key={step}>{step}</li>)}
          </ol>
        </div>
      )}
      {p.art && (
        <div className="kk-card-art">
          {p.art.map((rows, i) => <DotArt key={i} rows={rows} style={{ width: dotWidth(rows) }} />)}
        </div>
      )}

      <h3 className="kk-h3">{p.title}</h3>
      {p.question && <p className="kk-question">{p.question}</p>}
      <p className="kk-card-text">{p.desc}</p>

      <div className="kk-card-foot">
        <div className="flex flex-wrap gap-1.5">
          {p.tech.slice(0, 3).map(t => <span key={t} className="kk-chip">{t}</span>)}
        </div>
        {(p.github || p.url) && (
          <div className="flex flex-shrink-0 -mr-2.5 -my-2">
            {p.github && (
              <a href={p.github} target="_blank" rel="noopener noreferrer" aria-label={`${p.title} on GitHub`} className="kk-icon-btn">
                <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
              </a>
            )}
            {p.url && (
              <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${p.title}`} className="kk-icon-btn">
                <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

export default function Projects() {
  const [showAllResearch, setShowAllResearch] = React.useState(false)
  const visibleResearch = showAllResearch ? research : research.slice(0, 3)

  return (
    <section id="projects" className="kk-section">
      <div className="kk-wrap">
        <div className="kk-head reveal">
          <p className="kk-label">Engineering</p>
          <h2 className="kk-h2"><Words>What I've built</Words></h2>
          <p><Words>Systems I ship and run — plus the open research questions I want to explore next.</Words></p>
        </div>

        <div className="kk-shipped">
          {shipped.map(p => <Card key={p.name} p={p} />)}
        </div>

        {/* Research directions — featured 3 by default so shipped work leads */}
        <div className="kk-head kk-head-sub reveal">
          <p className="kk-label">Research directions</p>
          <h3 className="kk-h2"><Words>Questions I want to answer</Words></h3>
          <p>Proposals drawn from distributed storage, consensus under gray failure, and CI reliability.</p>
        </div>

        <div className="kk-research">
          {visibleResearch.map(p => <Card key={p.name} p={p} />)}
        </div>

        <div className="kk-btns justify-center reveal">
          {research.length > 3 && (
            <button type="button" onClick={() => setShowAllResearch(v => !v)} className="btn-outline">
              {showAllResearch ? 'Show fewer proposals' : `Show ${research.length - 3} more proposals`}
            </button>
          )}
          <a href="https://github.com/kranthi0003" target="_blank" rel="noopener noreferrer" className="kk-link font-mono !font-normal !text-sm">~/github</a>
        </div>
      </div>
    </section>
  )
}
