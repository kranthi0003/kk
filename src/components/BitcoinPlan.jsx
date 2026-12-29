import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { HALF, SPELL } from '../lib/btcArt'
import {
  EPS, book, dueItems, earlierOf, fmtDate, fmtYm, list, localIso, money, monthIndex, monthlyAt, monthsLeft, monthsOf, num, pct, planOf, qty, quoteOf, signed,
  toCsv, yearsOf, ymIndex, ymOf, zoneOf,
} from '../lib/btcLedger.mjs'
import {
  backupFile, forPlan, hasOld, keepPrevious, loadState, mergeStates, newest, oldKeyRemembered, onStateChange, openOld, readBackup, retireOld, saveState,
  takePrevious,
} from '../lib/btcStore.mjs'
import { chime, ting } from '../lib/goldSound'
import { startDotField } from '../lib/dotField'
import { sync, useCodeWaiting, useSync } from '../lib/sync'
import { bitcoin, carry } from '../lib/syncBooks.mjs'
import { prefersStill } from '../lib/useOnScreen'
import ThemeToggle from './ThemeToggle'
import SetArt from './gold/SetArt'
import Sheet from './gold/Sheet'
import { CloseIcon, SoundIcon } from './gold/kit'
import Board, { STRIP } from './bitcoin/Board'
import BlockCard from './bitcoin/BlockCard'
import EntryForm from './bitcoin/EntryForm'
import Grow from './bitcoin/Grow'
import Ledger from './bitcoin/Ledger'
import Month from './bitcoin/Month'
import OldRecords from './bitcoin/OldRecords'
import Plan from './bitcoin/Plan'
import Tracker from './bitcoin/Tracker'
import Wallet from './bitcoin/Wallet'
import Years from './bitcoin/Years'
import { useQuote, useToday, useWallet, useYear } from './bitcoin/feeds'
import { Book, Count, KIND, MenuIcon, download, fmtWhen, monthLook, plural, sourceOf, startLook, startMonth, yearArt, yearName } from './bitcoin/kit'
import SyncLine from './sync/SyncLine'
import SyncSheet from './sync/SyncSheet'
import './gold/gold.css'
import './bitcoin/bitcoin.css'

// #/bitcoin, and #/stack, its older address: a private, password-protected
// plan as a chain of monthly blocks. Logging a month's buy drops its block into
// place; below are the month, the price, the ledger, the wallet, projections,
// the plan and a coin tracker.
//
// The plan itself, with its amounts, starting transactions and wallet address,
// is encrypted in src/lib/bitcoinPayload.js and arrives here as `content` once the
// page is unlocked. These files only draw it, so keep its details out of them,
// comments included. The maths is in btcLedger.mjs, storage in btcStore.mjs and
// the drawings in btcArt.js; the blocks move on the gold album's stage
// (goldStage.js). What's logged stays in this browser and in backup files,
// unless someone links their devices (sync.js). Apart from that, the page only
// reads public prices and the wallet's public balance.

const TROUBLE = {
  blocked: "This browser won't let the page save, so what you log lasts until you close the tab.",
  unreadable: "The records saved here couldn't be read, so they were set aside. Restore a backup to get them back.",
}
const NO_RESTORE = {
  format: "That file isn't a backup from this page.",
  locked: 'That backup was sealed with the password this page had until 24 Nov 2026. Bring your earlier records over first, then restore it.',
  key: "That backup couldn't be opened.",
}
const SECTIONS = [
  ['bp-month', 'This month'], ['bp-years', 'Years'], ['bp-ledger', 'Ledger'], ['bp-wallet', 'Cold storage'], ['bp-grow', 'Projections'], ['bp-plan', 'Plan'], ['bp-coins', 'Coins'],
]
// The words for each thing that's due (see dueItems).
const DUE = {
  deploy: (d, B) => ({ text: `Buy with about ${B(d.amount)} from the reserve.`, go: 'Log it' }),
  cold: (d, B) => ({ text: `Move ${B(d.amount)} from the exchange to your own wallet.`, go: 'Log it' }),
  problems: (d) => ({ text: `The ledger has ${plural(d.n, 'entry', 'entries')} to fix.`, go: 'See' }),
  review: (d) => ({ text: `Do the yearly review for ${d.year}.`, go: 'Open' }),
  backup: (d) => ({ text: d.first ? 'Download your first backup.' : 'Download a fresh backup. The last one is over 30 days old.', go: 'Download' }),
}
// How many blocks the finale's sign is across and down, for the words under it.
const SIGN_SIZE = { '--across': Math.max(...SPELL.map((s) => s.x)) + 1, '--down': Math.max(...SPELL.map((s) => s.y)) + 1 }
const anyIn = (m) => m.fill.btc + m.fill.cash + m.fill.dep > 0
const without = (entry) => (all) => all.filter((e) => e.id !== entry.id)

// The records, saved the moment they change and shared with other tabs. All of
// them go through `fit`, which makes them ones for this plan.
function useRecords(data) {
  const fit = useCallback((s) => forPlan(s, data), [data])
  const [boot] = useState(() => { sync.mend(); const { st, trouble } = loadState(); return { st: fit(st), trouble } })
  const [st, setSt] = useState(boot.st)
  const [trouble, setTrouble] = useState(boot.trouble)
  const latest = useRef(st)
  const saved = useRef(st) // what's saved, as far as this tab knows. `latest` can have more, if saving failed.
  const put = useCallback((next) => {
    latest.current = next
    setSt(next)
    const done = saveState(next)
    if (done) saved.current = next
    setTrouble((was) => (done ? (was === 'blocked' ? '' : was) : 'blocked'))
    sync.touch('bitcoin')
    return done
  }, [])
  // Records from somewhere else: another tab, or another device. What this tab
  // couldn't save goes on top.
  const take = useCallback((other) => {
    const now = fit(other)
    if (JSON.stringify(now) === JSON.stringify(saved.current)) return
    latest.current = latest.current === saved.current ? now : fit(carry(bitcoin, saved.current, latest.current, now))
    saved.current = now
    setSt(latest.current)
  }, [fit])
  // The newest records there are, this tab's or another's.
  const newestNow = useCallback(() => {
    const now = newest(latest.current)
    if (now !== latest.current) take(now)
    return latest.current
  }, [take])
  const update = useCallback((fn) => put({ ...fn(newestNow()), changedAt: Date.now() }), [put, newestNow])
  return { st, latest, newestNow, fit, put, update, take, trouble, setTrouble }
}

export default function BitcoinPlan({ content: data }) {
  const { base, local } = data.meta.cur
  const { B, L } = useMemo(() => ({ B: (n, o) => money(n, base, o), L: (n, o) => money(n, local, o) }), [base, local])
  const halvings = useMemo(() => new Set(list(data.plan.events).filter((e) => /halving/i.test(e.label)).map((e) => ymOf(e.d))), [data])
  const today = useToday()
  const { st, latest, newestNow, fit, put, update, take, trouble, setTrouble } = useRecords(data)
  const [flying, setFlying] = useState('') // an entry that's logged but still in the air
  const [busy, setBusy] = useState(false)
  const [sheet, setSheet] = useState(null)
  const [cap, setCap] = useState(null)
  const [toast, setToast] = useState(null)
  const [said, setSaid] = useState('')
  const [stuck, setStuck] = useState(false)
  const [away, setAway] = useState(false)
  const [old, setOld] = useState(() => hasOld()) // records from before 24 Nov 2026
  const [planTab, setPlanTab] = useState('years')
  const still = busy || (!!sheet && sheet.kind !== 'sync') // nothing comes in meanwhile
  const devices = useSync('bitcoin', {
    busy: still, fit,
    onTake: (next) => {
      const more = next.entries.length - latest.current.entries.length
      take(next)
      setTrouble('')
      if (more > 0) setToast((t) => (t?.undo ? t : { text: `${plural(more, 'entry', 'entries')} came in from another device.` }))
    },
  })
  useCodeWaiting(() => setSheet({ kind: 'sync' }))
  useEffect(() => {
    if (still) return undefined
    const now = loadState()
    if (now.found) take(now.st)
    return onStateChange(take)
  }, [still, take])
  const board = useRef(null)
  const words = useRef(null)
  const panel = useRef(null)
  const dots = useRef(null)
  const field = useRef(null)
  const buttons = useRef(null)

  const feedOn = !st.feedOff && !!data.meta.feed?.url
  const [live, refresh] = useQuote(data.meta.feed, feedOn)
  const year = useYear(data.meta.feed, feedOn, live.status === 'live' || live.status === 'error')
  const wallet = useWallet(data.meta.wallet?.address)

  const p = useMemo(() => planOf(data, { plan: st.plan }), [data, st.plan])
  const bookOf = useCallback((entries) => {
    const bk = book(entries, { start: p.start, opening: { lots: p.openLots, where: p.openWhere } })
    return { bk, months: monthsOf(p, bk, today) }
  }, [data, p, today])
  // An entry in the air doesn't count until its block lands.
  const { bk, months } = useMemo(() => bookOf(flying ? st.entries.filter((e) => e.id !== flying) : st.entries), [bookOf, st.entries, flying])
  const years = useMemo(() => yearsOf(p, months), [p, months])
  const early = useMemo(() => earlierOf(p, bk, st.entries).map((b) => (b.id === flying ? { ...b, pending: true } : b)), [p, bk, st.entries, flying])
  const phases = useMemo(() => list(data.phases).map((ph, i, all) => (i === all.length - 1 ? { ...ph, to: p.years } : ph)), [data, p])
  const qt = useMemo(() => quoteOf(live, { manual: st.manual, quote: st.quote, cycle: st.cycle }, data.meta.seed), [data, live, st.manual, st.quote, st.cycle])

  // Keep a recent price for next time, and note a new high: it starts a new
  // cycle, which re-arms the reserve.
  useEffect(() => {
    if (live.status !== 'live') return
    const was = newestNow()
    let next = was
    if (!was.quote || live.at - num(was.quote.at) >= 30 * 60000) next = { ...next, quote: { price: live.price, local: live.local, fx: live.fx, high: live.high, highAt: live.highAt, at: live.at } }
    if (live.high > 0 && !(was.cycle && live.high <= num(was.cycle.high) + EPS)) next = { ...next, cycle: { high: live.high, at: live.highAt || localIso(), used: {} } }
    if (next !== was) put(next)
  }, [live, newestNow, put])

  const zone = zoneOf(data.plan.ladder, qt.dd)
  const k = monthIndex(p, today)
  const month = months[k]
  const monthName = month ? fmtYm(month.ym, 'long').split(' ')[0] : ''
  const left = monthsLeft(p, months, today)
  const value = bk.units * qt.price
  const gain = value - bk.basisB
  const priceDay = qt.at ? localIso(new Date(qt.at)) : ''
  const worthWord = qt.src === 'manual' ? 'Worth at your price' : qt.src === 'live' || priceDay === today ? 'Worth today' : `Worth on ${fmtDate(priceDay, { year: undefined })}`

  useEffect(() => {
    const was = document.title
    document.title = 'Bitcoin | Kranthi Kiran'
    window.scrollTo({ top: 0, behavior: 'instant' })
    return () => { document.title = was }
  }, [])

  // The grid of dots behind the first screen. A block that lands sends a ripple
  // through it.
  useEffect(() => {
    field.current = startDotField(dots.current, {
      scene: 'rest',
      calm: () => [...words.current.children, ...document.querySelectorAll('.kk-top-row > *')],
      solid: () => [panel.current],
    })
    return () => field.current.stop()
  }, [])

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  // Once the page's own button has scrolled away, the bar at the top has one.
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setAway(!e.isIntersecting), { rootMargin: '-68px 0px 0px' })
    seen.observe(buttons.current)
    return () => seen.disconnect()
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), toast.undo ? 10000 : 6500)
    return () => clearTimeout(timer)
  }, [toast])

  // While a block is coming in, a key or a tap gets it there sooner.
  useEffect(() => {
    if (!busy) return undefined
    const hurry = () => board.current?.stage?.hurry()
    window.addEventListener('keydown', hurry)
    window.addEventListener('pointerdown', hurry)
    return () => { window.removeEventListener('keydown', hurry); window.removeEventListener('pointerdown', hurry) }
  }, [busy])

  // Opens the earlier records and joins them to today's. The sealed originals
  // are only put away once the joined ones are safely saved.
  const bringOver = useCallback(async (key) => {
    const all = await openOld(key)
    setOld(false)
    if (!all) return
    const gone = sync.gone('bitcoin') // deleted on another device since
    const earlier = {
      ...all, entries: all.entries.filter((e) => !gone.has(`e/${e.id}`)), ticks: Object.fromEntries(Object.entries(all.ticks).filter(([key]) => !gone.has(`t/${key}`))),
    }
    if (put({ ...mergeStates(newestNow(), fit(earlier)), oldKey: key, changedAt: Date.now() })) retireOld()
    setSheet(null)
    setToast({ text: `Brought over ${plural(earlier.entries.length, 'earlier entry', 'earlier entries')}.` })
  }, [newestNow, fit, put])
  useEffect(() => {
    if (!old) return undefined
    let alive = true
    oldKeyRemembered().then((key) => { if (alive && key) bringOver(key).catch(() => {}) })
    return () => { alive = false }
  }, [old, bringOver])

  const go = (id) => {
    const el = document.getElementById(id)
    el?.scrollIntoView({ block: 'start', behavior: prefersStill() ? 'instant' : 'smooth' })
    el?.querySelector('h2')?.focus({ preventScroll: true })
  }
  const openPlan = (tab) => { setPlanTab(tab); requestAnimationFrame(() => go('bp-plan-tabs')) }

  const lookAtBoard = () => {
    const box = panel.current.getBoundingClientRect()
    if (box.top < 60 || box.bottom > window.innerHeight) panel.current.scrollIntoView({ block: 'center', behavior: prefersStill() ? 'instant' : 'smooth' })
  }
  // `board` is empty once the page is closing, even with a block still in the air.
  const celebrate = () => new Promise((done) => {
    if (!board.current) { done(); return }
    if (latest.current.sound) chime()
    board.current.stage.finale({
      onShow: () => setCap({ title: `${p.years} years`, line: `${months.length} months of Bitcoin`, finale: true }),
      onLeave: () => setCap(null),
      onDone: done,
    })
  })

  const replay = async () => {
    if (busy) return
    setBusy(true)
    lookAtBoard()
    await celebrate()
    setBusy(false)
  }

  // A finished year turns over on the board, and a note says what was reached.
  const award = async (before, after, at) => {
    const last = after.months.length - 1
    const was = yearsOf(p, before.months)
    const full = yearsOf(p, after.months).filter((y, i) => y.done && !was[i].done)
    const newly = (i) => !!after.months[i]?.done && !before.months[i].done
    full.forEach((y, i) => board.current?.stage.cheer(y.y - 1, i * 240))
    if (at === last && newly(last)) await celebrate()
    else if (full.length && latest.current.sound) chime()
    const y = full[full.length - 1]
    if (y) setToast({ art: [yearArt(y.y - 1)], text: `${yearName(y.y - 1)} is complete. That's year ${y.y} of ${p.years}.` })
    else if (newly(at) && halvings.has(after.months[at].ym)) setToast({ art: [HALF], text: 'The halving block is in.' })
  }

  // Entries are saved first and shown second, so closing the tab halfway
  // through loses nothing. `from` is where on the screen the block starts.
  const bringIn = async (entry, from) => {
    if (busy) return
    flushSync(() => {
      setSheet(null)
      setToast(null)
      setBusy(true)
      setFlying(entry.id)
      update((s) => ({ ...s, entries: [...s.entries, entry] }))
    })
    const all = latest.current.entries
    const after = bookOf(all)
    const before = bookOf(all.filter((e) => e.id !== entry.id))
    const start = earlierOf(p, after.bk, all)
    const at = ymIndex(ymOf(entry.d)) - ymIndex(p.start)
    const m = after.months[at]
    let slot = -1
    let piece = null
    let then
    if (at < 0) {
      slot = start.findIndex((b) => b.id === entry.id)
      piece = startLook(slot, start[slot]?.part)
    } else if (m && (entry.k === 'buy' || entry.k === 'res')) {
      then = monthLook(m, halvings)
      const added = (key) => Math.max(0, m.fill[key] - before.months[at].fill[key])
      piece = { ...then, btc: added('btc'), cash: added('cash'), dep: added('dep') }
      if (piece.btc + piece.cash + piece.dep > 0) slot = start.length + at
    }
    if (slot < 0) {
      setFlying('')
      setBusy(false)
      setToast({ text: `${KIND[entry.k]} logged.`, undo: () => goBack({ ...latest.current, entries: all }, { ...latest.current, entries: without(entry)(all) }) })
      return
    }

    lookAtBoard()
    const title = m ? fmtYm(m.ym, 'long') : fmtDate(entry.d)
    await new Promise((done) => {
      board.current.stage.fly([{ slot, ...piece, then }], {
        from,
        onShow: () => setCap({ title, line: m ? `${yearName(Math.floor(at / 12))}, ${(at % 12) + 1} of 12` : 'Before the plan' }),
        onLeave: () => setCap(null),
        onLand: () => {
          field.current?.pulse(board.current?.slot(slot))
          if (latest.current.sound) ting()
          setFlying('')
        },
        onDone: done,
      })
    })
    // Light runs along the whole chain to the new block.
    const lit = [...start.keys(), ...after.months.flatMap((x) => (anyIn(x) && x.k <= at ? [start.length + x.k] : []))]
    board.current?.stage.trace(lit, Math.min(42, 1100 / lit.length))
    setSaid(`${KIND[entry.k]} logged for ${title}. ${plural(monthsLeft(p, after.months, today), 'month')} to go.`)
    await award(before, after, at)
    setBusy(false)
  }

  // Undo takes back that one change and nothing else, so whatever came since,
  // here, in another tab or from another device, stays.
  const goBack = (after, before) => { put(carry(bitcoin, after, fit(before), newestNow(), true)); setToast(null) }
  const change = (entries, text) => {
    const before = latest.current
    const after = { ...before, entries }
    setSheet(null)
    put(carry(bitcoin, before, after, newestNow()))
    setToast({ text, undo: () => goBack(after, before) })
  }
  const saveEdit = (entry) => change(latest.current.entries.map((e) => (e.id === entry.id ? entry : e)), 'Saved.')
  const remove = (entry) => change(without(entry)(latest.current.entries), `Removed: ${KIND[entry.k]}, ${fmtDate(entry.d)}.`)
  const log = (preset = {}) => { if (!busy) setSheet({ kind: 'log', preset }) }
  const edit = (entry) => setSheet({ kind: 'edit', id: entry.id })
  const openSlot = (i) => {
    if (busy) return
    const m = months[i - early.length]
    if (m?.when === 'now' && !anyIn(m)) log()
    else setSheet({ kind: 'block', i })
  }

  const backup = () => {
    const at = Date.now()
    const file = backupFile(newestNow(), data.meta.csv, at)
    download(file.name, file.text, 'application/json')
    update((s) => ({ ...s, backupAt: at }))
    setToast({ text: 'Backup downloaded. Keep it somewhere safe.' })
  }
  const restore = async (file) => {
    const was = newestNow()
    const { st: next, at, error } = await readBackup(await file.text(), was.oldKey)
    if (error) { setToast({ text: NO_RESTORE[error] }); return }
    keepPrevious(was)
    const after = { ...fit(next), oldKey: was.oldKey, changedAt: Date.now() }
    put(after)
    setTrouble((t) => (t === 'unreadable' ? '' : t))
    setToast({
      text: `Restored ${plural(next.entries.length, 'entry', 'entries')}${at ? ` from ${fmtWhen(at)}` : ''}.`,
      undo: () => goBack(after, takePrevious() || was),
    })
  }
  const csv = () => download(`${data.meta.csv}-${localIso()}.csv`, `\ufeff${toCsv(st.entries, bk, data)}`, 'text/csv;charset=utf-8')

  const due = dueItems({ data, st, p, bk, qt, zone, today, synced: devices.on && !devices.trouble })
  const others = due.filter((d) => d.id !== 'buy').map((d) => ({ ...d, ...DUE[d.id](d, B) }))
  const act = (d) => ({
    deploy: () => log({ k: 'buy', reserve: true }), cold: () => log({ k: 'out' }), problems: () => go('bp-ledger'), review: () => openPlan('checks'), backup,
  })[d.id]()

  const editing = sheet?.kind === 'edit' ? st.entries.find((e) => e.id === sheet.id) : null
  useEffect(() => { if (sheet?.kind === 'edit' && !editing) setSheet(null) }, [sheet, editing])
  const close = () => setSheet(null)
  const total = early.length + months.length
  const shared = {
    data, st, update, p, bk, bookOf, months, years, early, phases, halvings, qt, zone, today, k, year, live, refresh, feedOn, wallet, worthWord, busy,
    base, local, B, L, log, edit, remove,
  }

  return (
    <Book.Provider value={shared}>
      <div className="pr-backdrop-base" aria-hidden="true" />
      <div className="kk-home gc-page bp-page min-h-screen text-foreground">
        <a href="#bp-main" className="btn-primary kk-skip" onClick={(e) => { e.preventDefault(); document.getElementById('bp-main').focus() }}>Skip to the plan</a>
        <nav className={`kk-top ${stuck ? 'is-stuck' : ''}`} aria-label="Site">
          <div className="kk-wrap kk-top-row">
            <a href="#home" className="kk-brand" aria-label="KK, Kranthi Kiran home"><span className="kk-monogram">KK</span></a>
            <Links go={go} due={due.length} />
            <div className="kk-top-end">
              {away && <button type="button" className="kk-top-btn" onClick={() => log()}>Log a buy</button>}
              <Links go={go} due={due.length} narrow />
              <ThemeToggle />
            </div>
          </div>
        </nav>

        <main id="bp-main" tabIndex={-1}>
          <section className="gc-first" style={{ '--rows': years.length + Math.ceil(early.length / STRIP) * (12 / STRIP) }}>
            <span className="kk-dots" aria-hidden="true"><canvas ref={dots} /></span>
            <div className="kk-wrap gc-first-grid">
              <div ref={words} className="gc-words bp-words">
                <p className="kk-label">Bitcoin</p>
                <h1 className="font-heading gc-have bp-have" style={{ '--chars': qty(bk.units).length }}>
                  <Count value={bk.units} format={(n, moving) => (moving ? n.toFixed(8) : qty(n))} /> <span className="bp-unit">BTC</span>
                  <span className="gc-left"><span className="sr-only">, </span>{left > 0 ? `${plural(left, 'month')} to go` : 'The plan is finished'}</span>
                </h1>
                <div className="gc-worth">
                  <p className="gc-quiet">{worthWord}</p>
                  <p className="gc-total"><Count value={value} format={(n) => B(n)} /> <span className="bp-local"><Count value={bk.units * qt.local} format={(n) => L(n)} /></span></p>
                  {bk.basisB > 0 && (
                    <p className="gc-gain">
                      <b className={gain < 0 ? 'is-down' : 'is-up'}>{signed(gain, base)} ({gain < 0 ? '\u2212' : '+'}{pct(Math.abs(gain) / bk.basisB)})</b> on what it cost
                    </p>
                  )}
                </div>
                <div className="gc-rate">
                  <p>
                    <span className={`kk-live ${qt.src === 'live' ? 'is-on' : ''}`} style={qt.src === 'live' ? undefined : { '--dot': 'var(--k-warn)' }} aria-hidden="true" />
                    <b>BTC</b> {B(qt.price)}
                    {Number.isFinite(qt.change) && <span className="bp-day"><span className={qt.change < 0 ? 'is-down' : 'is-up'}>{qt.change < 0 ? '\u2212' : '+'}{pct(Math.abs(qt.change) / 100)}</span> in 24h</span>}
                  </p>
                  <p className="gc-quiet">
                    {sourceOf(qt, today)}
                    {qt.failed && <button type="button" className="kk-link" onClick={refresh}>Try again</button>}
                  </p>
                </div>
                <div ref={buttons} className="kk-btns">
                  <button type="button" className="btn-primary" onClick={() => log()}>Log a buy</button>
                  {month && <p className="gc-quiet">{month.done ? `${monthName} is in.` : `${B(Math.max(0, month.due - month.got))} due for ${monthName}`}</p>}
                  {k < 0 && <p className="gc-quiet">Starts in {startMonth(p, today)} with {B(monthlyAt(p, 0))}</p>}
                </div>
                <SyncLine state={devices} onOpen={() => setSheet({ kind: 'sync' })} {...(st.entries.length ? {} : { off: 'Nothing is logged on this device yet.', act: 'Link this device' })}
                  trouble={TROUBLE[trouble] && <>{TROUBLE[trouble]}{trouble === 'unreadable' && <> <button type="button" className="kk-link" onClick={() => go('bp-backup')}>Restore one</button></>}</>} />
                {old && <p className="gc-private"><span>What you logged before 24 Nov 2026 is still sealed here, with the password this page had then. <button type="button" className="kk-link" onClick={() => setSheet({ kind: 'old' })}>Bring it over</button></span></p>}
              </div>

              <div ref={panel} className="kk-sheet gc-album">
                <div className="gc-album-top">
                  <p className="kk-label">Chain</p>
                  <div>
                    <button type="button" className="kk-icon-btn" aria-pressed={!!st.sound} aria-label="Block sounds" title={st.sound ? 'Turn block sounds off' : 'Turn block sounds on'}
                      onClick={() => { if (!st.sound) ting(); update((s) => ({ ...s, sound: !s.sound })) }}><SoundIcon on={!!st.sound} /></button>
                    <p className="gc-mono">{months.filter((m) => m.done).length}/{months.length}</p>
                  </div>
                </div>
                <Board early={early} months={months} years={years} phases={phases} halvings={halvings} base={base} onOpen={openSlot} stageRef={board} />
              </div>
            </div>
          </section>

          <Month due={others} onDue={act} />
          <Years onReplay={replay} />
          <Ledger onBackup={backup} onRestore={restore} onCsv={csv} onSettings={() => openPlan('settings')} synced={devices.on} />
          <Wallet />
          <Grow />
          <Plan tab={planTab} onTab={setPlanTab} />
          <Tracker onSettings={() => openPlan('settings')} />
        </main>
        <footer className="kk-foot">
          <div className="kk-wrap kk-credit gc-credit">
            <p>{data.meta.footer}</p>
            <p>© {new Date().getFullYear()} <a className="kk-fill" href="#home">Kranthi Kiran</a></p>
          </div>
        </footer>

        {cap && <div className={`gc-cap ${cap.finale ? 'bp-cap-finale' : ''}`} style={cap.finale ? SIGN_SIZE : undefined} aria-hidden="true"><p>{cap.title}</p><p>{cap.line}</p></div>}
        <p className="sr-only" role="status">{said}</p>
        {toast && (
          <div className="kk-sheet gc-toast" role="status">
            {toast.art?.map((rows, i) => <SetArt key={i} rows={rows} />)}
            <p>{toast.text}</p>
            {toast.undo
              ? <button type="button" className="kk-ctl" onClick={toast.undo}>Undo</button>
              : <button type="button" className="kk-icon-btn" onClick={() => setToast(null)} aria-label="Dismiss"><CloseIcon /></button>}
          </div>
        )}

        {sheet?.kind === 'log' && (
          <Sheet label="Log an entry" onClose={close}><EntryForm preset={sheet.preset} onSave={bringIn} onCancel={close} /></Sheet>
        )}
        {sheet?.kind === 'sync' && (
          <SyncSheet state={devices} has={st.entries.length} onClose={close} onBack={goBack}
            onDone={(text, undo) => setToast({ text, undo: undo && (() => { undo(); setToast(null) }) })} />
        )}
        {sheet?.kind === 'old' && <Sheet label="Earlier records" onClose={close}><OldRecords onOpen={bringOver} onClose={close} /></Sheet>}
        {editing && (
          <Sheet label="Edit an entry" onClose={close}><EntryForm key={editing.id} initial={editing} onSave={saveEdit} onCancel={close} /></Sheet>
        )}
        {sheet?.kind === 'block' && sheet.i < total && (
          <Sheet label="A block of the chain" onClose={close} onKey={(key) => {
            const i = sheet.i + ({ ArrowLeft: -1, ArrowRight: 1 }[key] || 0)
            if (i !== sheet.i && i >= 0 && i < total) setSheet({ kind: 'block', i })
          }}>
            <BlockCard i={sheet.i} onGo={(i) => setSheet({ kind: 'block', i })} onLog={(m) => log(m.when === 'now' ? {} : { d: `${m.ym}-01` })} onEdit={edit} onRemove={remove} onClose={close} />
          </Sheet>
        )}
      </div>
    </Book.Provider>
  )
}

// The sections, in the bar at the top: a row of links on a wide screen, a menu
// on a narrow one. The one on screen is underlined.
function Links({ go, due, narrow = false }) {
  const [here, setHere] = useState('')
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    if (narrow) return undefined
    const seen = new IntersectionObserver((all) => {
      for (const e of all) setHere((was) => (e.isIntersecting ? e.target.id : was === e.target.id ? '' : was))
    }, { rootMargin: '-35% 0px -60%' })
    SECTIONS.forEach(([id]) => seen.observe(document.getElementById(id)))
    return () => seen.disconnect()
  }, [narrow])
  useEffect(() => {
    if (!open) return undefined
    const shut = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', shut)
    document.addEventListener('keydown', shut)
    return () => { document.removeEventListener('pointerdown', shut); document.removeEventListener('keydown', shut) }
  }, [open])
  const links = SECTIONS.map(([id, name], i) => (
    <a key={id} href="#/bitcoin" className="kk-fill" data-active={here === id ? 'true' : undefined} onClick={(e) => { e.preventDefault(); setOpen(false); go(id) }}>
      {name}{i === 0 && due > 0 && <span className="tm-count" aria-label={`, ${due} due`}>{due}</span>}
    </a>
  ))
  if (!narrow) return <div className="kk-top-links bp-links">{links}</div>
  return (
    <div ref={box} className="bp-menu">
      <button type="button" className="kk-icon-btn" aria-label="Sections" aria-expanded={open} onClick={() => setOpen(!open)}><MenuIcon /></button>
      {open && <div className="kk-pop kk-sheet">{links}</div>}
    </div>
  )
}
