import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { localIso } from '../lib/btcLedger.mjs'
import { addUp, figureOf, heldMark, isDue, maybeSilver, nameOf, pointsOf, thinned } from '../lib/wealth.mjs'
import { backupText, blank, loadState, newest, onStateChange, readBackup, saveState } from '../lib/wealthStore.mjs'
import { startDotField } from '../lib/dotField'
import { sync, useCodeWaiting, useSync } from '../lib/sync'
import { carry, wealth } from '../lib/syncBooks.mjs'
import { prefersStill } from '../lib/useOnScreen'
import ThemeToggle from './ThemeToggle'
import { useToday } from './bitcoin/feeds'
import { Count, download, fmtWhen, plural } from './bitcoin/kit'
import Sheet from './gold/Sheet'
import { CloseIcon, fmtDay } from './gold/kit'
import SyncLine from './sync/SyncLine'
import SyncSheet from './sync/SyncSheet'
import Table from './wealth/Table'
import EntryForm from './wealth/EntryForm'
import OverTime from './wealth/OverTime'
import Split from './wealth/Split'
import UpdateForm from './wealth/UpdateForm'
import { useFunds, useParts } from './wealth/feeds'
import { EyeIcon, HIDDEN, Wealth as Shared, inr as rupees, listOf, upper, usd as dollars, whenOf } from './wealth/kit'
import './gold/gold.css'
import './bitcoin/bitcoin.css'
import './wealth/wealth.css'

// #/wealth: everything someone owns, minus everything they owe, as one total. Gold
// and silver, Bitcoin and US stocks come in from their own pages at what they're
// worth right now, and everything else is typed in here. A sunflower shows how it's
// split.
//
// The page is behind the site's lock, and nothing about its owner is in these
// files: what's typed stays in this browser and in backup files, unless someone
// links their devices (sync.js). What the lock opens is the Bitcoin page's plan
// (`content`), because that page's functions need it. The maths is in
// src/lib/wealth.mjs, what the other pages bring in wealthParts.mjs, storage in
// wealthStore.mjs, and fund prices come from public/funds.json, which
// scripts/gen-funds.mjs fetches for every deploy.

const TROUBLE = {
  blocked: "This browser won't let the page save, so what you add lasts until you close the tab.",
  unreadable: "The records saved here couldn't be read, so they were set aside. Restore a backup to get them back.",
}
const PAGE = { gold: ['gold', '#/gold', 'coins'], silver: ['silver', '#/gold/silver', 'entries'], btc: ['Bitcoin', '#/bitcoin', 'entries'], us: ['US stocks', '#/us-stocks', 'entries'], funds: ['mutual funds'], rate: ['the dollar'] }
const named = (id) => PAGE[id][0]
// When each price is from: "Gold and Bitcoin are from 14:05, US stocks from Mon 28 Dec."
function timesOf(some, today) {
  const times = new Map()
  for (const p of some) { const when = whenOf(p.day, p.at, today); times.set(when, [...(times.get(when) || []), p.id]) }
  return `${upper([...times].map(([when, ids], i) => `${listOf(ids.map(named))}${i ? '' : ids.length > 1 || ['us', 'funds'].includes(ids[0]) ? ' are' : ' is'} from ${when}`).join(', '))}.`
}

// The records, saved the moment they change and shared with other tabs and with
// devices that are linked.
function useRecords() {
  const [boot] = useState(() => { sync.mend(); return loadState() })
  const [state, setState] = useState(() => boot.state || blank())
  const [trouble, setTrouble] = useState(boot.trouble)
  const latest = useRef(state)
  const saved = useRef(state) // what's saved, as far as this tab knows. `latest` can have more, if saving failed.
  // Records from somewhere else: another tab, or another device. What this tab
  // couldn't save goes on top.
  const take = useCallback((other) => {
    if (JSON.stringify(other) === JSON.stringify(saved.current)) return
    latest.current = latest.current === saved.current ? other : carry(wealth, saved.current, latest.current, other)
    saved.current = other
    setState(latest.current)
  }, [])
  const update = useCallback((fn) => {
    const now = newest(latest.current)
    if (now !== latest.current) take(now)
    const was = latest.current
    const next = { ...fn(was), changedAt: Math.max(Date.now(), was.changedAt + 1) }
    latest.current = next
    setState(next)
    const done = saveState(next)
    if (done) saved.current = next
    setTrouble((t) => (done ? (t === 'blocked' ? '' : t) : 'blocked'))
    sync.touch(wealth.id)
  }, [take])
  return { state, latest, update, take, trouble, setTrouble }
}

// What keeps the total from being whole and up to date, in words, with what can be
// done about it: { id, text, acts: [[words, an address or what to do]] }. `off` is
// { id, why, day, at, v }, one for each thing that's wrong.
function notesOf(off, { today, able, on, onLink, onNone, onRetry }) {
  const [none, apart, late, blankOnes] = ['none', 'apart', 'late', 'blank'].map((why) => off.filter((o) => o.why === why))
  const names = (some) => listOf(some.map((o) => named(o.id)))
  const out = []
  if (none.length) {
    const own = none.filter((o) => o.id !== 'btc') // for Bitcoin it's only what was logged that's missing
    const what = listOf([own.length && `your ${names(own)}`, none.length > own.length && 'what you logged on the Bitcoin page'].filter(Boolean))
    const many = own.length > 0
    out.push({
      id: 'none', text: `${upper(what)} ${many ? "aren't" : "isn't"} on this device, so ${many ? "they're" : "it's"} not in this total.${on ? ` ${many ? 'They' : 'It'} should come in from your other devices.` : ''}`,
      acts: on ? [] : [able && ['Link this device', onLink], ['There are none', () => onNone(none.map((o) => o.id))]],
    })
  }
  for (const { id } of apart) out.push({ id: `apart-${id}`, text: `This device and the synced copy have different ${named(id)} ${PAGE[id][2]}.`, acts: [['Choose which', PAGE[id][1]]] })
  if (late.length) out.push({ id: 'late', text: `${late.length > 1 ? 'Some prices' : 'A newer price'} didn't load. ${timesOf(late, today)}`, acts: [['Try again', onRetry]] })
  const [cost, gone] = [blankOnes.filter((o) => o.v !== null), blankOnes.filter((o) => o.v === null)]
  if (gone.length) out.push({ id: 'blank', text: `There's no price for ${names(gone)}, so ${gone.length > 1 ? "they're" : "that's"} not in this total.`, acts: [['Try again', onRetry]] })
  if (cost.length) out.push({ id: 'cost', text: `There's no price for ${names(cost)}, so ${cost[0].id === 'us' ? 'those count' : 'that counts'} at what ${cost[0].id === 'us' ? 'they' : 'it'} cost.`, acts: [['Try again', onRetry]] })
  // One "Try again" is enough for all of them.
  const last = out.findLast((n) => n.acts[0]?.[1] === onRetry)
  return out.map((n) => ({ ...n, acts: n.acts.filter((a) => a && (a[1] !== onRetry || n === last)) }))
}

const Note = ({ text, acts }) => (
  <p className="wl-wrong">
    <span className="kk-live" aria-hidden="true" />
    <span>{text}{acts.map(([words, act]) => <React.Fragment key={words}> {typeof act === 'string' ? <a className="kk-link" href={act}>{words}</a> : <button type="button" className="kk-link" onClick={act}>{words}</button>}</React.Fragment>)}</span>
  </p>
)

export default function Wealth({ content: plan }) {
  const today = useToday()
  const { state, latest, update, take, trouble, setTrouble } = useRecords()
  const [sheet, setSheet] = useState(null)
  const [toast, setToast] = useState(null)
  const [said, setSaid] = useState('')
  const [stuck, setStuck] = useState(false)
  const [away, setAway] = useState(false)
  const still = !!sheet && sheet.kind !== 'sync' // nothing comes in while someone is typing
  const { parts, links, rate, reload } = useParts({ plan, today, busy: still, none: state.none })
  const devices = useSync(wealth.id, {
    busy: still,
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
    const { state: now } = loadState()
    if (now) take(now)
    return onStateChange(take)
  }, [still, take])
  const words = useRef(null)
  const panel = useRef(null)
  const dots = useRef(null)
  const field = useRef(null)
  const buttons = useRef(null)
  const file = useRef(null)

  const codes = useMemo(() => [...new Set(state.entries.map((e) => e.s).filter(Boolean))], [state.entries])
  const { funds, status: fundsStatus, off: fundsOff, day: fundsDay, reload: reloadFunds } = useFunds(codes, codes.length > 0 || still, today)
  const silver = parts.some((p) => p.id === 'silver')
  const sums = useMemo(() => addUp({ entries: state.entries, parts, fx: rate.fx, funds, today }), [state.entries, parts, rate.fx, funds, today])
  const { hidden } = state
  const { inr, usd, count } = hidden ? HIDDEN : { inr: rupees, usd: dollars, count: (n) => n }
  const inDollars = (n) => (rate.fx > 0 ? usd(n / rate.fx) : '')

  // What's still on its way, and what's wrong. The dollar only matters to the total
  // when something in it is counted in dollars.
  const needsRate = parts.find((p) => p.id === 'us').n > 0 || state.entries.some((e) => e.c === 'usd')
  const others = [{ ...rate, off: needsRate ? rate.off : [] }, { id: 'funds', off: fundsOff, day: fundsDay, at: 0, v: null }]
  const waiting = [...parts, ...others].some((p) => p.off.includes('wait'))
  const off = [...parts, ...others].flatMap((p) => p.off.filter((why) => why !== 'wait').map((why) => ({ ...p, why })))
  // A rate that's missing already says why US stocks have no value.
  const wrong = off.filter((o) => !(o.id === 'us' && o.why === 'blank' && o.v === null && off.some((x) => x.id === 'rate')))
  const blind = waiting && parts.some((p) => p.v === null && p.off.includes('wait')) // there's no number to show yet
  // What could be the silver from the Gold page typed in here as well, and so counted
  // twice. Only they know, so it stays as it is until they say or change something.
  const twice = silver ? state.entries.filter((e) => maybeSilver(e) && !state.apart?.includes(e.id)) : []
  const whole = !waiting && !wrong.length && !devices.ask && !twice.length
  const partial = wrong.length > 0 || !!devices.ask
  const fresh = !state.entries.length && parts.every((p) => p.off.includes('none') || p.v === 0)

  // Once a day, and when something is added or changed on any of the pages, today's
  // total is kept for the chart. Only a whole one: a price that's missing, or a page
  // that hasn't synced yet, isn't a loss, and silver that may be in it twice isn't a gain.
  const opened = useRef(Date.now())
  const inStep = !devices.on || [devices, ...Object.values(links)].every((l) => l.joined && !l.trouble && l.at >= opened.current)
  const held = useMemo(() => heldMark(parts, state.entries), [parts, state.entries])
  const done = useRef(null)
  const keepFigure = useRef(null)
  keepFigure.current = (wait) => {
    if (!whole || !inStep || still || today !== localIso() || !(sums.own > 0 || sums.owe > 0)) return
    const figure = figureOf(sums, rate.fx, held)
    if (!isDue(latest.current.days[today], figure, { done: done.current, wait })) return
    done.current = held
    update((s) => ({ ...s, days: thinned({ ...s.days, [today]: figure }) }))
  }
  useEffect(() => { keepFigure.current() }, [whole, inStep, still, today, sums, rate.fx, held])
  useEffect(() => {
    const leaving = () => { if (document.visibilityState === 'hidden') keepFigure.current(10) }
    document.addEventListener('visibilitychange', leaving)
    return () => document.removeEventListener('visibilitychange', leaving)
  }, [])
  const points = useMemo(() => pointsOf(state.days, whole && sums.own + sums.owe > 0 ? { day: today, figure: figureOf(sums, rate.fx, held) } : null), [state.days, whole, sums, rate.fx, held, today])

  useEffect(() => {
    const was = document.title
    document.title = 'Wealth | Kranthi Kiran'
    window.scrollTo({ top: 0, behavior: 'instant' })
    return () => { document.title = was }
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
  }, [fresh])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), toast.undo ? 10000 : 7000)
    return () => clearTimeout(timer)
  }, [toast])

  // Goes to a category's row, or to the emergency fund, and marks it.
  const go = (k) => {
    const el = document.querySelector(`.wl-table [data-k="${CSS.escape(k)}"]`)
    if (!el) return
    el.scrollIntoView({ block: el.offsetHeight > window.innerHeight / 2 ? 'start' : 'center', behavior: prefersStill() ? 'instant' : 'smooth' })
    const row = el.querySelector(':scope > .wl-row') || el
    row.focus({ preventScroll: true })
  }
  // After a sheet closes, focus is on the row it was about. A new value can have moved
  // that row, because the biggest come first.
  const about = useRef(null)
  useEffect(() => {
    if (sheet) { about.current = sheet.id; return }
    const row = about.current && document.getElementById(`wl-${about.current}`)
    if (!row) return
    row.focus({ preventScroll: true })
    row.scrollIntoView({ block: 'nearest', behavior: prefersStill() ? 'instant' : 'smooth' })
  }, [sheet])
  const add = (preset = {}) => setSheet({ kind: 'add', preset })
  const open = (id) => setSheet({ kind: 'update', id })
  // Undo takes back that one change and nothing else, so whatever came since,
  // here, in another tab or from another device, stays.
  const goBack = (after, before) => { update((s) => carry(wealth, after, before, s, true)); setToast(null) }
  // `seen` is an entry that was just typed or changed, so if it could be the same
  // silver as on the Gold page, they know.
  const save = (entries, text, seen) => {
    const before = latest.current
    const marks = [...(before.apart || []), ...(silver && seen ? [seen] : [])]
    const after = { ...before, entries, apart: before.apart || marks.length ? entries.map((e) => e.id).filter((id) => marks.includes(id)) : undefined }
    setSheet(null)
    update((s) => carry(wealth, before, after, s))
    setToast({ text, undo: () => goBack(after, before) })
    setSaid(text)
  }
  const saveNew = (entry) => {
    save([...latest.current.entries, entry], `Added: ${nameOf(entry)}.`, entry.id)
    field.current?.pulse(panel.current, { from: 260 })
  }
  const saveEdit = (entry) => save(latest.current.entries.map((e) => (e.id === entry.id ? entry : e)), `Saved: ${nameOf(entry)}.`, entry.id)
  const remove = (entry) => save(latest.current.entries.filter((e) => e.id !== entry.id), `Removed: ${nameOf(entry)}.`)

  const keepBoth = (id) => {
    const before = latest.current
    const after = { ...before, apart: [...(before.apart || []), id] }
    update((s) => carry(wealth, before, after, s))
    setToast({ text: 'Then both count.', undo: () => goBack(after, before) })
  }

  // Someone says there's nothing on those pages, so what's missing isn't missing.
  const noneThere = (ids) => {
    const was = latest.current.none
    update((s) => ({ ...s, none: [...new Set([...s.none, ...ids])] }))
    setToast({ text: 'Then this is everything.', undo: () => { update((s) => ({ ...s, none: was })); setToast(null) } })
  }

  const backup = () => {
    const at = new Date()
    download(`wealth-${localIso(at)}.json`, backupText(newest(latest.current), at), 'application/json')
    update((s) => ({ ...s, backupAt: at.getTime() }))
    setToast({ text: 'Backup downloaded. Keep it somewhere safe.' })
  }
  const restore = async (picked) => {
    const { state: next, at, error } = readBackup(await picked.text())
    if (error) { setToast({ text: error }); return }
    let was = null
    // The days since the backup happened all the same, so they stay in the chart.
    update((s) => { was = s; return { ...next, hidden: s.hidden, none: s.none, days: thinned({ ...next.days, ...s.days }) } })
    const after = latest.current
    setTrouble((t) => (t === 'unreadable' ? '' : t))
    setToast({ text: `Restored ${plural(next.entries.length, 'entry', 'entries')}${at ? ` from ${fmtDay(localIso(at))}` : ''}.`, undo: () => goBack(after, was) })
  }

  const chosen = sheet?.id ? state.entries.find((e) => e.id === sheet.id) : null
  useEffect(() => { if (sheet?.id && !chosen) setSheet(null) }, [sheet, chosen])
  const close = () => setSheet(null)
  const link = () => setSheet({ kind: 'sync' })
  const notes = fresh ? [] : notesOf(wrong, { today, able: devices.able, on: devices.on, onLink: link, onNone: noneThere, onRetry: () => { reload(); reloadFunds() } })

  const priced = [...parts.filter((p) => p.n > 0 && p.day), ...(codes.length && fundsDay ? [{ id: 'funds', day: fundsDay, at: 0 }] : [])]

  const shared = { state, sums, parts, silver, rate, funds, fundsStatus, today, fresh, blind, partial, hidden, inr, usd, count, open, add, go }
  const total = inr(sums.total)
  const rows = [['Savings and investments', sums.rest.v], ['Emergency fund', sums.safe.v], ['You owe', -sums.owe]].filter(([, v]) => v !== 0)

  // The grid of dots behind the first screen. Something new sends a ripple out from
  // the flower. It starts again when the words change shape, to keep clear of them.
  const shape = [fresh, blind, rows.length, sums.split.length, twice.length, ...notes.map((n) => n.id)].join()
  useEffect(() => {
    field.current = startDotField(dots.current, {
      scene: 'rest',
      calm: () => [...words.current.children, ...document.querySelectorAll('.kk-top-row > *')],
      solid: () => [panel.current],
    })
    return () => field.current.stop()
  }, [shape])

  const picker = <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) restore(f) }} />

  return (
    <Shared.Provider value={shared}>
      <div className="pr-backdrop-base" aria-hidden="true" />
      <div className="kk-home gc-page wl-page min-h-screen text-foreground">
        <a href="#wl-main" className="btn-primary kk-skip" onClick={(e) => { e.preventDefault(); document.getElementById('wl-main').focus() }}>Skip to the page</a>
        <nav className={`kk-top ${stuck ? 'is-stuck' : ''}`} aria-label="Site">
          <div className="kk-wrap kk-top-row">
            <a href="#home" className="kk-brand" aria-label="KK, Kranthi Kiran home"><span className="kk-monogram">KK</span></a>
            <div className="kk-top-end">
              {away && <button type="button" className="kk-top-btn" onClick={() => add()}>Add something</button>}
              <button type="button" className="kk-icon-btn" aria-pressed={hidden} aria-label="Hide the amounts" title={hidden ? 'Show the amounts' : 'Hide the amounts'} onClick={() => update((s) => ({ ...s, hidden: !s.hidden }))}><EyeIcon off={hidden} /></button>
              <ThemeToggle />
            </div>
          </div>
        </nav>

        <main id="wl-main" tabIndex={-1}>
          <section className="gc-first wl-first">
            <span className="kk-dots" aria-hidden="true"><canvas ref={dots} /></span>
            <div className="kk-wrap gc-first-grid">
              <div ref={words} className={`gc-words wl-words ${fresh ? 'is-asking' : ''}`}>
                <p className="kk-label">Wealth</p>
                {fresh ? (
                  <>
                    <h1 className="font-heading">Everything you own, <span>in one total</span></h1>
                    <p className="wl-lead">
                      {parts.every((p) => !p.off.includes('none')) ? 'Gold, Bitcoin and US stocks come in by themselves. Add the rest, and what you owe, and this keeps the total.'
                        : devices.on ? "Your gold, Bitcoin and US stocks aren't here yet. They come in from your other devices."
                          : "Your gold, Bitcoin and US stocks aren't on this device yet. Link it, and they come in with everything else you've added."}
                    </p>
                    <div ref={buttons} className="kk-btns">
                      {devices.able && !devices.on && <button type="button" className="btn-primary" onClick={link}>Link this device</button>}
                      <button type="button" className={devices.able && !devices.on ? 'btn-secondary' : 'btn-primary'} onClick={() => add()}>Add something</button>
                      <button type="button" className="kk-link" onClick={() => file.current.click()}>Restore a backup</button>
                      {picker}
                    </div>
                  </>
                ) : (
                  <>
                    <h1 className="font-heading gc-have wl-have" style={{ '--chars': blind ? 4 : total.length }}>
                      {blind ? <span className="wl-wait">{'\u20b9'}<i>.</i><i>.</i><i>.</i></span> : hidden ? <span>{total}</span> : <Count value={sums.total} format={(n) => inr(n)} />}
                      <span className="gc-left">
                        <span className="sr-only">, </span>
                        {blind ? 'Adding it up' : partial ? `${inDollars(sums.total)} so far, but it isn't complete` : <>{inDollars(sums.total)} {sums.owe > 0 ? 'after what you owe' : 'in all'}</>}
                      </span>
                    </h1>
                    {rows.length > 1 && !blind && (
                      <dl className="wl-sums">
                        {rows.map(([name, v]) => <div key={name}><dt>{name}</dt><dd>{inr(v)}</dd><dd>{inDollars(v)}</dd></div>)}
                      </dl>
                    )}
                    <div className="gc-rate wl-state">
                      {notes.length ? <div role="status">{notes.map((n) => <Note key={n.id} {...n} />)}</div> : (
                        <p>
                          <span className={`kk-live ${waiting ? '' : 'is-on'}`} style={waiting ? { '--dot': 'var(--k-warn)' } : undefined} aria-hidden="true" />
                          <span>{waiting ? 'Checking today\u2019s prices\u2026' : priced.length ? `${timesOf(priced, today)}${rate.fx ? ` \u20b9${rate.fx.toFixed(2)} for $1.` : ''}` : 'Everything is up to date.'}</span>
                        </p>
                      )}
                      {twice.map((e) => <Note key={e.id} text={`Is your silver in "${nameOf(e)}" too? Then it's counted twice.`} acts={[['Open it', () => open(e.id)], ["It isn't", () => keepBoth(e.id)]]} />)}
                    </div>
                    <div ref={buttons} className="kk-btns">
                      <button type="button" className="btn-primary" onClick={() => add()}>Add something</button>
                    </div>
                  </>
                )}
                <SyncLine state={devices} trouble={TROUBLE[trouble]} act={fresh ? '' : undefined} onOpen={link} {...(state.entries.length || fresh ? {} : { off: 'What you add is saved in this browser only.' })} />
              </div>

              <div ref={panel} className="kk-sheet gc-album wl-panel">
                <div className="gc-album-top">
                  <p className="kk-label">Sunflower</p>
                  <p className="gc-mono">1 seed = 1%</p>
                </div>
                <Split />
              </div>
            </div>
          </section>

          {!fresh && !blind && <OverTime points={points} />}
          <Table />
          <section className="kk-section wl-end" aria-label="Backup">
            <div className="kk-wrap">
              <div className="kk-sheet gc-keep">
                <div>
                  <p className="kk-h3">Keep a copy</p>
                  <p>{devices.on ? 'What you add is on all your linked devices. A backup file is one more way to get it back, and restoring one changes it everywhere.' : 'What you add is only in this browser. A backup file brings it back here or on another device.'} {state.backupAt ? `Last one: ${fmtWhen(state.backupAt)}.` : 'None made yet.'}</p>
                </div>
                <div className="gc-keep-act">
                  <button type="button" className="btn-secondary" onClick={backup} disabled={!state.entries.length && !Object.keys(state.days).length}>Download a backup</button>
                  <button type="button" className="btn-secondary" onClick={() => file.current.click()}>Restore</button>
                  {!fresh && picker}
                </div>
              </div>
            </div>
          </section>
        </main>
        <footer className="kk-foot">
          <div className="kk-wrap kk-credit gc-credit">
            <p>{silver ? 'Gold and silver' : 'Gold'} worked out from the rates of {parts.some((p) => p.from === 'world') ? 'gold-api.com' : 'IBJA'}, Bitcoin from CoinGecko, US stocks and the dollar from CNBC, mutual funds from AMFI.</p>
            <p>© {new Date().getFullYear()} <a className="kk-fill" href="#home">Kranthi Kiran</a></p>
          </div>
        </footer>

        <p className="sr-only" role="status">{said}</p>
        {toast && (
          <div className="kk-sheet gc-toast" role="status">
            <p>{toast.text}</p>
            {toast.undo
              ? <button type="button" className="kk-ctl" onClick={toast.undo}>Undo</button>
              : <button type="button" className="kk-icon-btn" onClick={() => setToast(null)} aria-label="Dismiss"><CloseIcon /></button>}
          </div>
        )}

        {sheet?.kind === 'add' && (
          <Sheet label="Add something" onClose={close}><EntryForm key={JSON.stringify(sheet.preset)} preset={sheet.preset} onSave={saveNew} onCancel={close} onTwin={open} /></Sheet>
        )}
        {sheet?.kind === 'update' && chosen && (
          <Sheet label={`Update ${nameOf(chosen)}`} onClose={close}><UpdateForm key={chosen.id} e={chosen} onSave={saveEdit} onEdit={() => setSheet({ kind: 'edit', id: chosen.id })} onRemove={() => remove(chosen)} onCancel={close} /></Sheet>
        )}
        {sheet?.kind === 'edit' && chosen && (
          <Sheet label={`Edit ${nameOf(chosen)}`} onClose={close}><EntryForm key={chosen.id} initial={chosen} onSave={saveEdit} onCancel={close} onTwin={open} /></Sheet>
        )}
        {sheet?.kind === 'sync' && (
          // What's on the other pages counts too: only a device with nothing at all is a new one.
          <SyncSheet state={devices} has={state.entries.length + parts.filter((p) => p.n > 0 && !p.off.includes('none')).length} onClose={close} onBack={goBack}
            onDone={(text, undo) => setToast({ text, undo: undo && (() => { undo(); setToast(null) }) })} />
        )}
      </div>
    </Shared.Provider>
  )
}
