import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fmtYm, localIso, utc, ymOf } from '../lib/btcLedger.mjs'
import { book as bookOf, isWaiting, readLink, waitingFor } from '../lib/usStocks.mjs'
import { backupText, blank, loadState, newest, onStateChange, readBackup, saveState } from '../lib/usStocksStore.mjs'
import { linkTaken } from '../lib/usStocksLink'
import { startDotField } from '../lib/dotField'
import { chime, ting } from '../lib/goldSound'
import { sync, useCodeWaiting, useSync } from '../lib/sync'
import { carry, usStocks } from '../lib/syncBooks.mjs'
import { prefersStill } from '../lib/useOnScreen'
import ThemeToggle from './ThemeToggle'
import { useToday } from './bitcoin/feeds'
import { Count, download, plural } from './bitcoin/kit'
import Sheet from './gold/Sheet'
import { CloseIcon, SoundIcon, fmtDay } from './gold/kit'
import SyncLine from './sync/SyncLine'
import SyncSheet from './sync/SyncSheet'
import EntryForm from './us-stocks/EntryForm'
import { nameOf } from './us-stocks/EntryRow'
import Heading from './us-stocks/Heading'
import Holdings from './us-stocks/Holdings'
import Log from './us-stocks/Log'
import Skyline from './us-stocks/Skyline'
import SpanCard from './us-stocks/SpanCard'
import { usePrices, useRate } from './us-stocks/feeds'
import { Us, change, fmtClose, inr, rate, signed, tone, unitsOf, usd, usdPrice } from './us-stocks/kit'
import './gold/gold.css'
import './bitcoin/bitcoin.css'
import './us-stocks/us-stocks.css'

// #/us-stocks: what went into US stocks, what it's worth in dollars and rupees,
// and where it's heading. There's no target here: every month that money goes in
// puts up another building in a skyline of dots.
//
// The page is behind the site's lock, and nothing about its owner is in these
// files: what's logged stays in this browser and in backup files, unless someone
// links their devices (sync.js). The maths is in src/lib/usStocks.mjs, storage in
// usStocksStore.mjs, the drawing in usSkyline.js and links that fill in the form
// in usStocksLink.js. The closes come from public/us-stocks.json, which
// scripts/gen-us-stocks.mjs fetches for every deploy.

const TROUBLE = {
  blocked: "This browser won't let the page save, so what you log lasts until you close the tab.",
  unreadable: "The records saved here couldn't be read, so they were set aside. Restore a backup to get them back.",
}
const OLD = 6 // days a last close can be old before something is wrong: longer than any run of holidays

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
    latest.current = latest.current === saved.current ? other : carry(usStocks, saved.current, latest.current, other)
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
    sync.touch(usStocks.id)
  }, [take])
  return { state, latest, update, take, trouble, setTrouble }
}

export default function UsStocks() {
  const today = useToday()
  const { state, latest, update, take, trouble, setTrouble } = useRecords()
  const { prices, status, reload } = usePrices()
  const liveRate = useRate()
  const [sheet, setSheet] = useState(null)
  const [toast, setToast] = useState(null)
  const [said, setSaid] = useState('')
  const [stuck, setStuck] = useState(false)
  const [away, setAway] = useState(false)
  const still = !!sheet && sheet.kind !== 'sync' // nothing comes in while someone is typing
  const devices = useSync(usStocks.id, {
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
  const stage = useRef(null)
  const words = useRef(null)
  const panel = useRef(null)
  const spot = useRef(null)
  const dots = useRef(null)
  const field = useRef(null)
  const buttons = useRef(null)
  const file = useRef(null)

  const lastRate = prices?.inr.at(-1)
  const fx = liveRate?.fx || lastRate?.[1] || null
  const book = useMemo(() => bookOf(state.entries, prices, fx), [state.entries, prices, fx])
  const gain = book.worth - book.put
  const gainR = book.worthR - book.putR
  const unsure = book.has && book.waiting.length > 0 && book.funds.every((f) => f.waiting >= f.worth) // nothing has its units yet

  useEffect(() => {
    const was = document.title
    document.title = 'US stocks | Kranthi Kiran'
    window.scrollTo({ top: 0, behavior: 'instant' })
    return () => { document.title = was }
  }, [])

  // The grid of dots behind the first screen. Something new going up sends a
  // ripple through it.
  useEffect(() => {
    field.current = startDotField(dots.current, {
      scene: 'rest',
      calm: () => [...words.current.children, ...document.querySelectorAll('.kk-top-row > *')],
      solid: () => [panel.current],
    })
    return () => field.current.stop()
  }, [book.has])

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
  }, [book.has])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), toast.undo ? 10000 : 7000)
    return () => clearTimeout(timer)
  }, [toast])

  // A link that fills in the form, whether it brought someone here or was
  // followed while the page was open. Units for a buy that's waiting for them go
  // into that one. It may have been logged on another device, so what's new
  // there comes in first.
  useEffect(() => {
    const check = async () => {
      const text = linkTaken()
      if (text === null) return
      const link = readLink(text)
      if (!link) { setToast({ text: 'That link had nothing in it to fill in.' }); return }
      if (sync.look(usStocks.id).on) {
        setToast({ text: 'Checking your other devices first\u2026' })
        await Promise.race([sync.now(), new Promise((done) => setTimeout(done, 4000))])
        setToast(null)
      }
      const waiting = waitingFor(latest.current.entries, link)
      setSheet(waiting ? { kind: 'edit', id: waiting.id, units: true, fill: link } : { kind: 'log', preset: link })
    }
    check()
    window.addEventListener('hashchange', check)
    return () => window.removeEventListener('hashchange', check)
  }, [latest])

  const lookAtCity = () => {
    const box = panel.current.getBoundingClientRect()
    if (box.top < 60 || box.bottom > window.innerHeight) panel.current.scrollIntoView({ block: 'center', behavior: prefersStill() ? 'instant' : 'smooth' })
  }
  const go = (id) => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: prefersStill() ? 'instant' : 'smooth' })
  // Each floor that goes up has its own note, if sounds are on.
  const floors = useRef(0)
  const onFloor = (part) => {
    const at = Math.floor(part * 5)
    if (part >= 1) { if (floors.current && latest.current.sound) chime(); floors.current = 0; return }
    if (at > floors.current) { floors.current = at; if (latest.current.sound) ting(at) }
  }
  const ripple = (id) => requestAnimationFrame(() => {
    spot.current.style.left = `${stage.current.middle(id)}px`
    field.current?.pulse(spot.current)
  })

  const log = (preset = {}) => setSheet({ kind: 'log', preset })
  const edit = (e) => setSheet({ kind: 'edit', id: e.id })
  const addUnits = (e) => setSheet({ kind: 'edit', id: e.id, units: true })
  // Undo takes back that one change and nothing else, so whatever came since,
  // here, in another tab or from another device, stays.
  const goBack = (after, before) => { update((s) => carry(usStocks, after, before, s, true)); setToast(null) }
  const save = (entries, text) => {
    const before = latest.current
    const after = { ...before, entries }
    setSheet(null)
    update((s) => carry(usStocks, before, after, s))
    setToast({ text, undo: () => goBack(after, before) })
  }
  const saveNew = (entry) => {
    save([...latest.current.entries, entry], isWaiting(entry) ? `Saved. Add its ${unitsOf(entry.s)} when your broker shows them.` : 'Saved.')
    setSaid(`Saved: ${nameOf(entry)}.`)
    if (entry.k !== 'sell') { lookAtCity(); ripple(ymOf(entry.d)) }
  }
  const saveEdit = (entry) => {
    const { entries } = latest.current
    const finished = isWaiting(entries.find((e) => e.id === entry.id)) && !isWaiting(entry)
    save(entries.map((e) => (e.id === entry.id ? entry : e)), finished ? `The ${unitsOf(entry.s)} are in. ${fmtYm(ymOf(entry.d), 'long').split(' ')[0]} is finished.` : 'Saved.')
    if (finished) { lookAtCity(); ripple(ymOf(entry.d)) }
  }
  const remove = (entry) => save(latest.current.entries.filter((e) => e.id !== entry.id), `Removed: ${nameOf(entry)}.`)

  const backup = () => {
    const at = new Date()
    download(`us-stocks-${localIso(at)}.json`, backupText(newest(latest.current), at), 'application/json')
    update((s) => ({ ...s, backupAt: at.getTime() }))
    setToast({ text: 'Backup downloaded. Keep it somewhere safe.' })
  }
  const restore = async (picked) => {
    const { state: next, at, error } = readBackup(await picked.text())
    if (error) { setToast({ text: error }); return }
    let was = null
    update((s) => { was = s; return { ...next, sound: s.sound } })
    const after = latest.current
    setTrouble((t) => (t === 'unreadable' ? '' : t))
    setToast({ text: `Restored ${plural(next.entries.length, 'entry', 'entries')}${at ? ` from ${fmtDay(localIso(at))}` : ''}.`, undo: () => goBack(after, was) })
  }

  // which day the prices are from, and whether newer ones should be here by now
  const shownDay = book.day || book.funds.find((f) => f.price)?.price[0] || ''
  const old = !!shownDay && (utc(today) - utc(shownDay)) / 86400000 > OLD
  const editing = sheet?.kind === 'edit' ? state.entries.find((e) => e.id === sheet.id) : null
  useEffect(() => { if (sheet?.kind === 'edit' && !editing) setSheet(null) }, [sheet, editing])
  const close = () => setSheet(null)
  const one = book.waiting.length === 1 ? book.waiting[0] : null
  const shared = { state, update, book, prices, fx, liveRate, today, log, edit, remove, addUnits }
  const picker = <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) restore(f) }} />

  return (
    <Us.Provider value={shared}>
      <div className="pr-backdrop-base" aria-hidden="true" />
      <div className="kk-home gc-page us-page min-h-screen text-foreground">
        <a href="#us-main" className="btn-primary kk-skip" onClick={(e) => { e.preventDefault(); document.getElementById('us-main').focus() }}>Skip to the page</a>
        <nav className={`kk-top ${stuck ? 'is-stuck' : ''}`} aria-label="Site">
          <div className="kk-wrap kk-top-row">
            <a href="#home" className="kk-brand" aria-label="KK, Kranthi Kiran home"><span className="kk-monogram">KK</span></a>
            <div className="kk-top-end">
              {away && <button type="button" className="kk-top-btn" onClick={() => log()}>Log a buy</button>}
              <ThemeToggle />
            </div>
          </div>
        </nav>

        <main id="us-main" tabIndex={-1}>
          <section className="gc-first us-first">
            <span className="kk-dots" aria-hidden="true"><canvas ref={dots} /></span>
            <div className="kk-wrap gc-first-grid">
              <div ref={words} className={`gc-words us-words ${book.has ? '' : 'is-asking'}`}>
                <p className="kk-label">US stocks</p>
                {book.has ? (
                  <>
                    <h1 className="font-heading gc-have us-have" style={{ '--chars': usd(book.worth).length }}>
                      <Count value={book.worth} format={(n) => usd(n)} />
                      <span className="gc-left"><span className="sr-only">, </span><Count value={book.worthR} format={(n) => inr(n)} />{unsure ? ' is what you paid' : " is what it's worth now"}</span>
                    </h1>
                    <dl className="us-sums">
                      <div><dt>Put in</dt><dd><Count value={book.put} format={(n) => usd(n)} /></dd><dd><Count value={book.putR} format={(n) => inr(n)} /></dd></div>
                      {unsure ? <div><dt>Profit or loss</dt><dd className="us-none">None to show until the units are in.</dd></div> : (
                        <div>
                          <dt>Profit or loss</dt>
                          <dd className={tone(gain, book.put)}><Count value={gain} format={(n) => signed(usd, n)} /> <small>{change(gain, book.put)}</small></dd>
                          <dd className={tone(gainR, book.putR)}><Count value={gainR} format={(n) => signed(inr, n)} /> <small>{change(gainR, book.putR)}</small></dd>
                        </div>
                      )}
                      {book.sold.n > 0 && <div><dt>From sales</dt><dd className={tone(book.sold.gain)}>{signed(usd, book.sold.gain)}</dd><dd className={tone(book.sold.gainR)}>{signed(inr, book.sold.gainR)}</dd></div>}
                    </dl>
                    <div className="gc-rate us-rate">
                      {shownDay ? (
                        <p>
                          <span className="kk-live" style={old || status === 'failed' ? { '--dot': 'var(--k-warn)' } : undefined} aria-hidden="true" />
                          {book.funds.filter((f) => f.price).map((f) => <span key={f.id}><b>{f.id}</b> {usdPrice(f.price[1])}</span>)}
                        </p>
                      ) : <p>{status === 'loading' ? 'Loading prices\u2026' : "Prices didn't load."}</p>}
                      <p className="gc-quiet">
                        <span>
                          {!shownDay ? status !== 'loading' && 'Everything counts at what it cost for now.'
                            : status === 'failed' ? `Newer prices didn't load. These are from ${fmtClose(shownDay, today)}.`
                              : old ? `The last prices are from ${fmtClose(shownDay, today)}. Newer ones haven't come in.`
                                : `Prices from ${fmtClose(shownDay, today)}.`}
                          {fx && ` ${rate(fx)} for $1${liveRate ? '' : `, ${fmtClose(lastRate[0], today)}`}.`}
                        </span>
                        {status === 'failed' && <button type="button" className="kk-link" onClick={reload}>Try again</button>}
                      </p>
                    </div>
                    <div ref={buttons} className="kk-btns">
                      <button type="button" className="btn-primary" onClick={() => log()}>Log a buy</button>
                    </div>
                    {book.waiting.length > 0 && (
                      <p className="us-waiting">
                        <span className="kk-live" aria-hidden="true" />
                        <span>
                          {one ? `${fmtYm(ymOf(one.d), 'long').split(' ')[0]}'s ${one.s} buy is waiting for its ${unitsOf(one.s)}.` : `${book.waiting.length} buys are waiting for their units.`}{' '}
                          <button type="button" className="kk-link" onClick={() => (one ? addUnits(one) : go('us-log'))}>{one ? 'Add them' : 'See them'}</button>
                        </span>
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <h1 className="font-heading">US stocks, <span>one buy at a time</span></h1>
                    <p className="us-lead">Log what you buy, and this shows what it's worth in dollars and rupees.</p>
                    <div ref={buttons} className="kk-btns">
                      <button type="button" className="btn-primary" onClick={() => log()}>Log your first buy</button>
                      <button type="button" className="kk-link" onClick={() => file.current.click()}>Restore a backup</button>
                      {picker}
                    </div>
                  </>
                )}
                <SyncLine state={devices} trouble={TROUBLE[trouble]} onOpen={() => setSheet({ kind: 'sync' })} {...(book.has ? {} : { off: 'Nothing is logged on this device yet.', act: 'Link this device' })} />
              </div>

              <div ref={panel} className="kk-sheet gc-album us-panel">
                <div className="gc-album-top">
                  <p className="kk-label">Skyline</p>
                  <div>
                    <button type="button" className="kk-icon-btn" aria-pressed={state.sound} aria-label="Building sounds" title={state.sound ? 'Turn building sounds off' : 'Turn building sounds on'}
                      onClick={() => { if (!state.sound) ting(); update((s) => ({ ...s, sound: !s.sound })) }}><SoundIcon on={state.sound} /></button>
                    {book.months.length > 0 && <p className="gc-mono">{plural(book.months.length, 'month')}</p>}
                  </div>
                </div>
                <i ref={spot} className="us-spot" aria-hidden="true" />
                <Skyline months={book.months} stageRef={stage} onFloor={onFloor} onOpen={(id) => setSheet({ kind: 'span', id })} />
              </div>
            </div>
          </section>

          {book.has && <Heading />}
          {book.has && <Holdings />}
          {book.has && <Log onBackup={backup} onRestore={restore} synced={devices.on} />}
        </main>
        <footer className="kk-foot">
          <div className="kk-wrap kk-credit gc-credit">
            <p>Prices from Yahoo Finance, updated every morning. The rupee rate is from CoinGecko.</p>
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

        {sheet?.kind === 'log' && (
          <Sheet label="Log an entry" onClose={close}><EntryForm preset={sheet.preset} onSave={saveNew} onCancel={close} /></Sheet>
        )}
        {editing && (
          <Sheet label={sheet.units ? 'Add the units' : 'Edit an entry'} onClose={close}>
            <EntryForm key={editing.id} initial={editing} preset={sheet.fill} units={sheet.units} onSave={saveEdit} onCancel={close} />
          </Sheet>
        )}
        {sheet?.kind === 'span' && <Sheet label="A building" onClose={close}><SpanCard id={sheet.id} onClose={close} /></Sheet>}
        {sheet?.kind === 'sync' && (
          <SyncSheet state={devices} has={state.entries.length} onClose={close} onBack={goBack}
            onDone={(text, undo) => setToast({ text, undo: undo && (() => { undo(); setToast(null) }) })} />
        )}
      </div>
    </Us.Provider>
  )
}
