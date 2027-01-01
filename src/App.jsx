import React, { useEffect, useState, useCallback, useRef, lazy, Suspense } from 'react'
import { IS_LITE, IS_NARROW, FULL_KEY } from './lib/lite'
import Navbar from './components/Navbar'
import ScrollProgress from './components/ScrollProgress'
import Hero from './components/Hero'
import About from './components/About'
import TechStack from './components/TechStack'
import Experience from './components/Experience'
import Projects from './components/Projects'
import DopamineTeaser from './components/DopamineTeaser'
import Connect from './components/Contact'
import Footer from './components/Footer'
import ResumeViewer from './components/ResumeViewer'
import AIChatbot from './components/AIChatbot'
import AgentIntro, { wantsAgentIntro } from './components/AgentIntro'
import AlwaysDark from './components/AlwaysDark'
import { BitcoinCoin, GiveCoin, GoldCoin, StocksCoin, WealthCoin } from './components/CoinIcons'
import { NAME as TRUST, NOTE as TRUST_NOTE } from './latha/name'
import { startFlow } from './lib/flow'
import { codeWaiting } from './lib/syncLink'


const BattlePage = lazy(() => import('./components/battle/BattlePage'))
const CollabEditor = lazy(() => import('./components/battle/CollabEditor'))
const StrangerChat = lazy(() => import('./components/StrangerChat'))
const Workspace = lazy(() => import('./components/Workspace'))
const SpaceExplorer = lazy(() => import('./components/SpaceExplorer'))
const AstroDither = lazy(() => import('./components/AstroDither'))
const TruthOrDare = lazy(() => import('./components/TruthOrDare'))
const Vegas = lazy(() => import('./components/Vegas'))
const Europe = lazy(() => import('./components/Europe'))
const GoalSingapore = lazy(() => import('./components/GoalSingapore'))
const ReliabilityLab = lazy(() => import('./components/ReliabilityLab'))
const Blog = lazy(() => import('./components/Blog'))
const LongGame = lazy(() => import('./components/LongGame'))
const BlogPost = lazy(() => import('./components/BlogPost'))
const NowPage = lazy(() => import('./components/NowPage'))
const Timeline = lazy(() => import('./components/Timeline'))
const UsesPage = lazy(() => import('./components/UsesPage'))
const KnowledgeBase = lazy(() => import('./components/KnowledgeBase'))
const MusicPage = lazy(() => import('./components/MusicPage'))
const MoviesPage = lazy(() => import('./components/MoviesPage'))
const PhotographyPage = lazy(() => import('./components/PhotographyPage'))
const BrandsPage = lazy(() => import('./components/BrandsPage'))
const OmscsPage = lazy(() => import('./components/OmscsPage'))
const StocksPage = lazy(() => import('./components/StocksPage'))
const ModelTracker = lazy(() => import('./components/ModelTracker'))
const JobsPage = lazy(() => import('./components/JobsPage'))
const AskPage = lazy(() => import('./components/AskPage'))
const EbcPage = lazy(() => import('./components/EbcPage'))
const CongratsPage = lazy(() => import('./components/CongratsPage'))
const SaladsPage = lazy(() => import('./components/SaladsPage'))
const MealPlan = lazy(() => import('./components/MealPlan'))
const AllTheBest = lazy(() => import('./components/AllTheBest'))
const ExamPage = lazy(() => import('./components/ExamPage'))
const OneMonth = lazy(() => import('./components/OneMonth'))
const Her = lazy(() => import('./components/Her'))
const ItsAlwaysHer = lazy(() => import('./components/ItsAlwaysHer'))
const SevenAM = lazy(() => import('./components/SevenAM'))
const SparkPrep = lazy(() => import('./components/SparkPrep'))
const TamPrep = lazy(() => import('./components/TamPrep'))
const PlanTracker = lazy(() => import('./components/PlanTracker'))
const Lock = lazy(() => import('./components/Lock'))
const Onward = lazy(() => import('./components/Onward'))
const TwinFace = lazy(() => import('./components/TwinFace'))
const TransformationPlan = lazy(() => import('./components/TransformationPlan'))
const HealthJournal = lazy(() => import('./components/HealthJournal'))
const WallE = lazy(() => import('./components/WallE'))
const ElevenEleven = lazy(() => import('./components/ElevenEleven'))
const OrangeBadge = lazy(() => import('./components/OrangeBadge'))
const Confession = lazy(() => import('./components/Confession'))
const RoyalSquare = lazy(() => import('./components/RoyalSquare'))
const F1 = lazy(() => import('./components/F1'))
const Cricket = lazy(() => import('./components/Cricket'))
const Splat = lazy(() => import('./components/Splat'))

// One lazy chunk for the whole of the full-site experience. A narrow
// screen never requests it, so none of it is downloaded.
const SiteExtras = lazy(() => import('./components/SiteExtras'))
const ExtraSandbox = lazy(() => import('./components/SiteExtras').then(m => ({ default: m.ExtraSandbox })))
const ExtraGuestbook = lazy(() => import('./components/SiteExtras').then(m => ({ default: m.ExtraGuestbook })))
const ExtraBackdrop = lazy(() => import('./components/SiteExtras').then(m => ({ default: m.ExtraBackdrop })))

// The switch between the two versions.
//
// This used to be a banner telling anyone on a phone that the site was
// "best experienced on a desktop browser", which is an odd thing to say
// to someone who is already here and cannot do anything about it. Now
// that a phone gets a version built for it, it says which one is being
// shown and offers the other.
//
// It sits at the bottom, out of the way of the content, and closing it
// is remembered for the session.
function MobileBanner() {
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    try { if (sessionStorage.getItem('mobile_banner_off')) setDismissed(true) } catch {}
  }, [])

  // Only worth showing on a screen small enough for the choice to matter.
  if (!IS_NARROW || dismissed) return null

  const swap = () => {
    try {
      if (IS_LITE) localStorage.setItem(FULL_KEY, '1')
      else localStorage.removeItem(FULL_KEY)
    } catch {}
    window.location.reload()
  }

  return (
    <div className="kk-lite">
      <span>
        {IS_LITE ? 'Lite version' : 'Full version'}
      </span>
      <button type="button" onClick={swap}>
        <span className="kk-link">{IS_LITE ? 'Show everything' : 'Switch to lite'}</span>
      </button>
      <button
        onClick={() => { setDismissed(true); try { sessionStorage.setItem('mobile_banner_off', '1') } catch {} }}
        aria-label="Dismiss"
      >
        ✕
      </button>
    </div>
  )
}

export default function App() {
  const [route, setRoute] = useState(() => window.location.hash || (window.location.pathname === '/battle' ? '#/battle' : ''))
  // Let visitors land straight on the hero; replay the cursor-swarm intro via ?intro=1.
  const [intro, setIntro] = useState(() => {
    try {
      const wantsQuery = new URLSearchParams(window.location.search).get('intro') === '1'
      return wantsQuery && wantsAgentIntro()
    } catch {
      return false
    }
  })
  const [revealing, setRevealing] = useState(false)
  const revealPage = useCallback(() => setRevealing(true), [])
  const finishIntro = useCallback(() => setIntro(false), [])

  useEffect(() => {
    const onHash = () => {
      setRoute(window.location.hash)
      setIntro(false)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // Let deep-linked pages start their own animations as the curtain opens.
  const holdPage = intro && !revealing && route.startsWith('#/') && route !== '#/'

  return (
    <>
      <div style={{ display: 'contents' }} inert={intro ? '' : undefined}>
        {!holdPage && <AppPages route={route} intro={intro} />}
      </div>
      {intro && <AgentIntro onReveal={revealPage} onDone={finishIntro} />}
    </>
  )
}

// Someone scanned the code that links this device to their others.
const linking = () => (codeWaiting() ? 'Once it opens, this device gets linked to your others.' : '')

function AppPages({ route, intro }) {
  const [matrixActive, setMatrixActive] = useState(false)
  const [resumeOpen, setResumeOpen] = useState(false)
  const homeRef = useRef(null)
  // The extras are heavy to mount (a 3D scene, physics, sockets), and
  // mounting them while the intro animated made it stutter. Download them
  // now so they are ready, and mount them once it is over.
  const extras = !IS_LITE && !intro
  useEffect(() => {
    if (intro && !IS_LITE && homeRef.current) import('./components/SiteExtras').catch(() => {})
  }, [intro, route])

  // One-time cleanup: remove any leftover alternate-theme classes from
  // prior versions of the site that supported Fight Club / F1 / etc.
  useEffect(() => {
    const stale = ['theme-fightclub', 'theme-f1', 'theme-cyberpunk', 'theme-vintage', 'theme-ocean', 'theme-dracula']
    stale.forEach(c => document.documentElement.classList.remove(c))
    try { localStorage.removeItem('site_theme_mode') } catch {}
  }, [])

  // Handle deferred scroll target (e.g. from 3D Workspace back-to-section nav)
  useEffect(() => {
    const target = sessionStorage.getItem('scrollTo')
    if (target && !route) {
      sessionStorage.removeItem('scrollTo')
      setTimeout(() => {
        document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' })
      }, 300)
    }
  }, [route])

  // IMPORTANT: every hook must run before the route early-returns below.
  // Navigation is reload-free (SPA), so a route change re-renders this same
  // component — if a hook lived after an early return, the hook count would
  // change between renders and React would throw (error #300).
  const handleSecretTrigger = useCallback(() => {
    if (!matrixActive) setMatrixActive(true)
  }, [matrixActive])

  const handleMatrixComplete = useCallback(() => {
    setMatrixActive(false)
  }, [])

  // Listen for matrix trigger from command palette
  useEffect(() => {
    const handler = () => { if (!matrixActive) setMatrixActive(true) }
    window.addEventListener('trigger-matrix', handler)
    return () => window.removeEventListener('trigger-matrix', handler)
  }, [matrixActive])

  // Scroll flow for the home page (lib/flow.js): it moves with the scroll,
  // Apple-style. Re-runs on route change, so it starts again whenever the
  // home page comes back, and does nothing on any other page. It also picks
  // up sections that mount later, like the desktop extras.
  useEffect(() => {
    const root = homeRef.current
    if (!root) return undefined
    return startFlow(root)
  }, [route])

  // Battle page route
  if (route === '#/battle') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><div className="w-6 h-6 border-2 border-muted-foreground/20 border-t-accent rounded-full animate-spin" /></div>}>
        <BattlePage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Collab editor route
  if (route.startsWith('#/collab')) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><div className="w-6 h-6 border-2 border-muted-foreground/20 border-t-accent rounded-full animate-spin" /></div>}>
        <CollabEditor onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // The routine page (workout, diet and weekly shopping), from the
  // navbar's Lock-In button. Old #/transformation links land here too.
  if (/^#\/(routine|transformation)\b/i.test(route)) {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <TransformationPlan onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Stranger chat page route
  if (route.startsWith('#/stranger')) {
    return (
      <>
        <div className="pr-backdrop-glow" aria-hidden="true" />
        <div className="pr-backdrop-noise" aria-hidden="true" />
        <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><div className="w-6 h-6 border-2 border-muted-foreground/20 border-t-accent rounded-full animate-spin" /></div>}>
          <StrangerChat onBack={() => { window.location.hash = '' }} />
        </Suspense>
      </>
    )
  }

  // 3D Workspace page route
  if (route.startsWith('#/workspace')) {
    return (
      <>
        <div className="pr-backdrop-glow" aria-hidden="true" />
        <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><div className="w-6 h-6 border-2 border-muted-foreground/20 border-t-accent rounded-full animate-spin" /></div>}>
          <Workspace onBack={() => { window.location.hash = '' }} />
        </Suspense>
      </>
    )
  }

  // Space Explorer — accessible via #/space route
  if (route === '#/space') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-black flex items-center justify-center"><div className="text-[10px] font-mono tracking-[0.5em] text-white/30 animate-pulse">INITIALIZING WARP DRIVE</div></div>}>
        <SpaceExplorer />
      </Suspense>
    )
  }

  // AstroDither — accessible via #/astro route
  if (route === '#/astro') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-[#050508] flex items-center justify-center"><div className="text-[10px] font-mono tracking-[0.3em] text-white/20 animate-pulse">LOADING PARTICLES</div></div>}>
        <AstroDither onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Truth or Dare — accessible via #/tod route
  if (route === '#/tod') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading game...</div></div>}>
        <TruthOrDare onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Vegas — private, password-protected page via #/vegas route
  if (route === '#/vegas') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <Vegas onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Europe — private, password-protected winter-trip plan via #/europe route
  if (route === '#/europe') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <Europe onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Goal · Singapore — private, password-protected goal page via #/singapore
  // (#/goal-singapore too). Matched loosely, because it gets typed by hand.
  if (['#/singapore', '#/goal-singapore'].includes(route.toLowerCase().replace(/\/+$/, ''))) {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <GoalSingapore onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Private, password-protected planner and tracker; all content is encrypted.
  if (route.toLowerCase().replace(/\/+$/, '') === '#/meta') {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#0b1015' }}><div className="text-xs font-mono" style={{ color: '#5aa7ff' }}>loading…</div></div>}>
        <PlanTracker onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Bitcoin, private: a plan and its ledger. #/stack is its older address.
  if (['#/bitcoin', '#/stack'].includes(route.toLowerCase().replace(/\/+$/, ''))) {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <Lock name="Bitcoin" icon={<BitcoinCoin />} hint={linking()} payload={() => import('./lib/bitcoinPayload')} page={() => import('./components/BitcoinPlan')} />
      </Suspense>
    )
  }

  // Gold coins, private: an album of a hundred 1 gram coins and what they're
  // worth at today's rate, with silver by weight under it (#/gold/silver opens
  // there). Kept in this browser, or synced (lib/sync.js).
  const gold = route.toLowerCase().match(/^#\/gold(?:\/(silver))?\/*$/)
  if (gold) {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <Lock name="Gold coins" part={gold[1]} icon={<GoldCoin />} hint={linking()} payload={() => import('./lib/goldPayload')} page={() => import('./components/GoldCoins')} />
      </Suspense>
    )
  }

  // Wealth, private and always dark: everything owned minus everything owed. Gold,
  // Bitcoin and US stocks come in from their own pages. The lock opens the Bitcoin
  // page's payload, because that page's functions need it.
  if (route.toLowerCase().replace(/\/+$/, '') === '#/wealth') {
    return (
      <AlwaysDark>
        <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
          <Lock name="Wealth" icon={<WealthCoin />} hint={linking()} payload={() => import('./lib/bitcoinPayload')} page={() => import('./components/Wealth')} />
        </Suspense>
      </AlwaysDark>
    )
  }

  // US stocks, private and always dark: what went in, what it's worth and where
  // it's heading. Kept in this browser, or synced. #/us-stocks/add?… opens its
  // form already filled in. The public markets page is #/stocks.
  if (route.toLowerCase().replace(/\/+$/, '') === '#/us-stocks') {
    return (
      <AlwaysDark>
        <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
          <Lock name="US stocks" icon={<StocksCoin />} hint={linking()} payload={() => import('./lib/usStocksPayload')} page={() => import('./components/UsStocks')} />
        </Suspense>
      </AlwaysDark>
    )
  }

  // LATHA Trust, private for now. #/latha/<part> opens the page at that part.
  // Everything about it is in src/latha.
  if (/^#\/latha(\/[\w-]*)?\/?$/i.test(route)) {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <Lock name={TRUST} note={TRUST_NOTE} icon={<GiveCoin />} payload={() => import('./latha/payload')} page={() => import('./latha/LathaPage')} part={route.split('/')[2]} />
      </Suspense>
    )
  }

  // Talk to my AI twin out loud: a 3D me in a chair once public/twin/me.glb
  // exists, a voice call until then. #/me?preview tries an avatar file.
  if (/^#\/me\/?(\?.*)?$/i.test(route)) {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#101217' }}><div className="text-xs font-mono" style={{ color: '#b8b2a8' }}>loading…</div></div>}>
        <TwinFace onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Music — Spotify-like library + user playlists via #/music route
  if (route === '#/music') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading music…</div></div>}>
        <MusicPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Salads — ingredient-first recipe shelf via #/salads route
  if (route === '#/salads') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">tossing…</div></div>}>
        <SaladsPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Skin and hair journal: check-ins, treatments, doctor visits, results and
  // photos, kept only in the visitor's browser. #/health/<tab> opens a tab.
  if (/^#\/health(\/[\w-]*)?\/?$/i.test(route)) {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <HealthJournal onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Meal plan — a seven-day Indian plan that opens on today, via #/meals
  if (route.toLowerCase().replace(/\/+$/, '') === '#/meals') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">plating…</div></div>}>
        <MealPlan onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Films — upcoming releases, from the same movies.json the Sidecar reads
  if (route === '#/movies') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <MoviesPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Onward — one video, played from its maker's own post on YouTube
  if (route.toLowerCase().replace(/\/+$/, '') === '#/onward') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <Onward />
      </Suspense>
    )
  }

  // Pictures — placeholder until there are photographs to put in it
  if (route === '#/photos') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <PhotographyPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Brands — placeholder; this one gets written by hand, not generated
  if (route === '#/brands') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <BrandsPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // OMSCS — the plan, honestly labelled as a plan
  if (route === '#/omscs') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <OmscsPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Ask how it went, then celebrate either answer.
  //
  // Lives at #/claude. #/congrats is kept as an alias rather than
  // removed, because the whole point of a page like this is that the
  // link gets sent to someone — and a link that has already gone out
  // should not stop working because the address was tidied up.
  if (route === '#/claude' || route === '#/congrats') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <CongratsPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // EBC — the training plan for Everest Base Camp, Sept/Oct 2027
  if (route === '#/ebc') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <EbcPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Jobs — engineering openings read from public ATS boards at build time
  if (route === '#/jobs') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <JobsPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Ask — a voice agent over the site's F1 and cricket data
  if (route === '#/ask') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">waking the agent…</div></div>}>
        <AskPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Stocks — live quotes for the companies he works on or for
  if (route === '#/stocks') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <StocksPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  if (route === '#/models') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading model tracker…</div></div>}>
        <ModelTracker onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Royal Square — the apartment page (location, notices, bills, services, events)
  if (route === '#/royalsquare') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">opening the gate…</div></div>}>
        <RoyalSquare onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // F1 — a cinematic hero over the live championship (standings, calendar, countdown)
  if (route === '#/f1') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">forming up on the grid…</div></div>}>
        <F1 onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Cricket — India's standing, the tours on now and how the week finished
  if (route === '#/cricket') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">taking guard…</div></div>}>
        <Cricket onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // All the best — a private, unlisted note (shared directly by link). Not in nav.
  if (route === '#/allthebest') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <AllTheBest onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Mid-sem exams — a good-luck note shaped like a question paper.
  // Private and unlisted, shared directly by link. Not in nav.
  if (route === '#/exams') {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#FBF7EE' }}><div className="text-xs font-mono animate-pulse" style={{ color: '#6A625B' }}>loading…</div></div>}>
        <ExamPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // One month — a private, unlisted note (shared directly by link). Not in nav.
  if (route === '#/onemonth') {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#0b1024' }}><div className="text-xs font-mono animate-pulse" style={{ color: 'rgba(174,196,255,0.5)' }}>loading…</div></div>}>
        <OneMonth onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Her — a private, unlisted long-form note (shared directly by link). Not in nav.
  if (route === '#/her') {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#fbf7f4' }}><div className="text-xs font-mono animate-pulse" style={{ color: 'rgba(162,102,110,0.5)' }}>loading…</div></div>}>
        <Her onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // WALL·E — a good-luck note for her talk at the Tech Summit, delivered
  // by one small robot. Private and unlisted, shared directly by link.
  // Not in nav.
  if (route === '#/walle') {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#211a30' }}><div className="text-xs font-mono animate-pulse" style={{ color: 'rgba(242,207,156,0.6)' }}>charging…</div></div>}>
        <WallE onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // 11:11 — a playful wish note, private and shared directly by link.
  if (route === '#/1111') {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#171329' }}><div className="text-xs font-mono animate-pulse" style={{ color: 'rgba(255,215,138,0.7)' }}>making a wish…</div></div>}>
        <ElevenEleven onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Orange badge — her five-year Amaversary at Amazon. Private and unlisted,
  // shared directly by link. Not in nav. Matched loosely, like #/itsalwaysher.
  if (route.toLowerCase().replace(/\/+$/, '') === '#/orangebadge') {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#0d1319' }}><div className="text-xs font-mono animate-pulse" style={{ color: 'rgba(255,199,115,0.75)' }}>badging in…</div></div>}>
        <OrangeBadge onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // It's always her — a private, unlisted long-form letter (shared
  // directly by link). Not in nav. Matched loosely, because this link
  // gets typed and pasted by hand.
  if (route.toLowerCase().replace(/\/+$/, '') === '#/itsalwaysher') {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#15100d' }}><div className="text-xs font-mono animate-pulse" style={{ color: 'rgba(233,184,102,0.6)' }}>loading…</div></div>}>
        <ItsAlwaysHer onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Confession — his message to her, word for word. Private and unlisted,
  // shared directly by link. Not in nav. Matched loosely, like #/itsalwaysher.
  if (route.toLowerCase().replace(/\/+$/, '') === '#/confession') {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#070a12' }}><div className="text-xs font-mono animate-pulse" style={{ color: 'rgba(201,193,204,0.6)' }}>loading…</div></div>}>
        <Confession onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // A private, unlisted note that opens only from its link: the key to
  // its encrypted words rides in the hash after #/7am/, never a server.
  if (/^#\/7am(\/|$)/i.test(route)) {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#0b1022' }}><div className="text-xs font-mono animate-pulse" style={{ color: 'rgba(255,211,107,0.6)' }}>loading…</div></div>}>
        <SevenAM onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Password-protected study guide. Legacy keyed links open the same gate.
  if (/^#\/databricks(\/|$)/i.test(route)) {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#fff8f4' }}><div className="text-xs font-mono" style={{ color: '#7050a6' }}>loading…</div></div>}>
        <SparkPrep onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Password-protected study guide; every word is in its encrypted payload.
  // #/tam/<module-id> opens one module directly once unlocked.
  if (/^#\/tam(\/[\w-]+)?\/*$/i.test(route)) {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#001e2b' }}><div className="text-xs font-mono" style={{ color: '#00ed64' }}>loading…</div></div>}>
        <TamPrep onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // A private, unlisted little story + mini-game. Not in nav.
  if (route === '#/skota') {
    return (
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center" style={{ background: '#121a2e' }}><div className="text-xs font-mono text-white/50 animate-pulse">loading…</div></div>}>
        <Splat onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Reliability Lab — live observability dashboard via #/reliability route
  if (route === '#/reliability') {    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">booting telemetry…</div></div>}>
        <ReliabilityLab onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Blog — index, individual posts, and a backward-compatible #/dopamine link
  if (route === '#/blog') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <Blog onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }
  // The Long Game — essays. Its own front door, same post engine: a post
  // opened from here returns here, and one opened from /blog returns there.
  if (route === '#/longgame') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <LongGame onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }
  if (route.startsWith('#/longgame/')) {
    const slug = route.slice('#/longgame/'.length)
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <BlogPost slug={slug} onBack={() => { window.location.hash = '#/longgame' }} />
      </Suspense>
    )
  }
  if (route.startsWith('#/blog/') || route === '#/dopamine') {
    const slug = route === '#/dopamine' ? 'cheap-dopamine' : route.slice('#/blog/'.length)
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <BlogPost slug={slug} onBack={() => { window.location.hash = '#/blog' }} />
      </Suspense>
    )
  }

  // Now page — what I'm doing at the moment
  if (route === '#/now') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <NowPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Learning Timeline — certifications & learning journey
  if (route === '#/timeline') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <Timeline onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Knowledge Base — topic-first view of notes & TILs
  if (route === '#/notes') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <KnowledgeBase onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  // Uses — the tools & gear behind the work
  if (route === '#/uses') {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-background flex items-center justify-center"><div className="text-xs font-mono text-muted-foreground animate-pulse">loading…</div></div>}>
        <UsesPage onBack={() => { window.location.hash = '' }} />
      </Suspense>
    )
  }

  return (
    <>
      <div className="pr-backdrop-base" aria-hidden="true" />
      {extras && <Suspense fallback={null}><ExtraBackdrop /></Suspense>}
      <div ref={homeRef} className="kk-home min-h-screen text-foreground">
      <a href="#main-content" className="btn-primary kk-skip">
        Skip to main content
      </a>
      <MobileBanner />
      <ScrollProgress />
      <Navbar onSecretTrigger={handleSecretTrigger} onResumeClick={() => setResumeOpen(true)} />
      <main id="main-content">
        <Hero onResumeClick={() => setResumeOpen(true)} />
        <div className="section-animate"><Experience /></div>
        <div className="section-animate"><TechStack /></div>
        <div className="section-animate"><Projects /></div>
        <div className="section-animate"><DopamineTeaser /></div>
        <div className="section-animate"><About /></div>
        {extras && <Suspense fallback={null}><ExtraSandbox /></Suspense>}
        <div className="section-animate"><Connect /></div>
        {extras && <Suspense fallback={null}><ExtraGuestbook /></Suspense>}
      </main>
      <Footer />
      <ResumeViewer open={resumeOpen} onClose={() => setResumeOpen(false)} />
      <AIChatbot />
      {extras && (
        <Suspense fallback={null}>
          <SiteExtras matrixActive={matrixActive} onMatrixComplete={handleMatrixComplete} />
        </Suspense>
      )}
    </div>
    </>
  )
}
