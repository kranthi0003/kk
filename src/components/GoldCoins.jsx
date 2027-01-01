import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { priceOf } from '../lib/bullion.mjs'
import { NUMBERS, SETS } from '../lib/goldArt'
import {
  GOAL, MAX_COINS, SET, albumOf, cleanAlbum, coinsOf, countCoins, dayKey, editEntry, emptyAlbum, newId, ratesFor, reached, splitOut, takeOut, totals,
} from '../lib/goldCoins.mjs'
import { backupText, loadAlbum, onAlbumChange, readBackup, saveAlbum } from '../lib/goldStore.mjs'
import { chime, ting } from '../lib/goldSound'
import { startDotField } from '../lib/dotField'
import { sync, useCodeWaiting, useSync } from '../lib/sync'
import { weigh } from '../lib/silver.mjs'
import { carry, gold } from '../lib/syncBooks.mjs'
import { prefersStill } from '../lib/useOnScreen'
import ThemeToggle from './ThemeToggle'
import Board from './gold/Board'
import CoinCard from './gold/CoinCard'
import EntryForm from './gold/EntryForm'
import GoldRate from './gold/GoldRate'
import Keep from './gold/Keep'
import Money from './gold/Money'
import Purchases from './gold/Purchases'
import Rate, { Ibja, isNewest } from './gold/Rate'
import SetArt from './gold/SetArt'
import Sets from './gold/Sets'
import Sheet from './gold/Sheet'
import { useBullion } from './gold/feeds'
import { BackIcon, CloseIcon, DownIcon, NextIcon, Purity, SoundIcon, coinsWord, fmtDay, percent, rupees, signed } from './gold/kit'
import Silver from './silver/Silver'
import { weightWords } from './silver/kit'
import { useSilver } from './silver/useSilver'
import SyncLine from './sync/SyncLine'
import SyncSheet from './sync/SyncSheet'
import './gold/gold.css'

// #/gold: an album for 1 gram gold coins, a hundred of them in ten sets of
// ten. Coins fly in when they're bought, and the page adds up what they're all
// worth at India's rate. Under it is the silver, by weight (gold/… and silver/…).
// What a visitor enters stays in their own browser, unless they link their devices
// (sync.js). The maths is in src/lib/goldCoins.mjs, storage in goldStore.mjs, the
// prices in bullion.mjs, the drawings in goldArt.js and the movement in goldStage.js.

const MILE = {
  25: "That's a quarter of the album.", 50: "That's half the album.", 75: 'Three quarters of the album.',
  100: 'The album is full. The next coin starts a second one.',
}
const TROUBLE = {
  blocked: "This browser won't let the page save, so your coins last until you close the tab.",
  unreadable: "The coins saved here couldn't be read, so they were set aside. Restore a backup to get them back.",
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const listOf = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0])

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

// Today's date, checked every minute and when the tab comes back.
function useToday() {
  const [day, setDay] = useState(() => dayKey())
  useEffect(() => {
    const check = () => setDay(dayKey())
    const timer = setInterval(check, 60000)
    document.addEventListener('visibilitychange', check)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check) }
  }, [])
  return day
}

// The first thing a new album asks. `n` is what's typed, or the slot tapped.
// `onLink` is for someone whose coins are on another device, or were here until
// the browser cleared them.
function FirstCount({ n, onType, onStart, onRestore, onLink }) {
  const [karat, setKarat] = useState(22)
  const [bad, setBad] = useState(false)
  const field = useRef(null)
  const file = useRef(null)
  const many = Number(n) || 0
  useEffect(() => setBad(false), [n])
  const submit = (e) => {
    e.preventDefault()
    if (many < 1 || many > MAX_COINS) { setBad(true); field.current.focus(); return }
    const r = e.currentTarget.querySelector('[type="submit"]').getBoundingClientRect()
    onStart(many, karat, { x: r.left + r.width / 2, y: r.top + r.height / 2, r: 10 })
  }
  return (
    <form onSubmit={submit} noValidate className="gc-ask">
      {onLink && <p className="sy-other">Got them on another device? <button type="button" className="kk-link" onClick={onLink}>Link this device</button></p>}
      <label htmlFor="gc-have">How many do you have already?</label>
      <div className="gc-ask-row">
        <input ref={field} id="gc-have" className="kk-field" inputMode="numeric" autoComplete="off" placeholder="0" value={n}
          aria-describedby="gc-have-note" aria-invalid={bad} onChange={(e) => onType(e.target.value.replace(/\D/g, '').slice(0, 4))} />
        <button type="submit" className="btn-primary">Put them in</button>
      </div>
      <p id="gc-have-note" className={bad ? 'gc-hint is-warn' : 'gc-hint'} role={bad ? 'alert' : undefined}>
        {bad ? `A number from 1 to ${MAX_COINS}.` : 'Type it, or tap a slot in the album. Prices can wait.'}
      </p>
      <Purity value={karat} onChange={setKarat} />
      <div className="gc-ask-more">
        <button type="button" className="kk-link" onClick={() => onStart(0)}>I have none yet</button>
        <button type="button" className="kk-link" onClick={() => file.current.click()}>Restore a backup</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onRestore(f) }} />
      </div>
    </form>
  )
}

// `part` is the one the address names: #/gold/silver opens the page at the silver.
export default function GoldCoins({ part }) {
  const today = useToday()
  const bullion = useBullion()
  const [start] = useState(() => { sync.mend(); return loadAlbum() })
  const [album, setAlbum] = useState(() => start.album || emptyAlbum())
  const [trouble, setTrouble] = useState(start.trouble)
  const [flying, setFlying] = useState(0) // coins bought but still in the air
  const [busy, setBusy] = useState(false) // from the first of them to the end of the finale
  const [hanging, setHanging] = useState(0) // how many lots of silver are on their way down
  const [page, setPage] = useState(() => albumOf(countCoins(album.entries))) // which hundred is open
  const [sheet, setSheet] = useState(null)
  const [cap, setCap] = useState(null)
  const [first, setFirst] = useState('') // the answer to "how many do you have already?"
  const [toast, setToast] = useState(null)
  const [said, setSaid] = useState('')
  const [stuck, setStuck] = useState(false)
  const [away, setAway] = useState(false)
  const latest = useRef(album)
  const saved = useRef(album) // what's saved, as far as this tab knows. `latest` can have more, if saving failed.
  const board = useRef(null)
  const words = useRef(null)
  const panel = useRef(null)
  const dots = useRef(null)
  const field = useRef(null)
  const buttons = useRef(null)
  const top = useRef(null)
  const ornaments = useRef(null)

  const keep = useCallback((change) => {
    let next = cleanAlbum({ ...latest.current, ...change })
    // Another tab can have saved something this one hasn't heard of yet.
    const now = loadAlbum().album
    if (now && !same(now, saved.current)) next = cleanAlbum(carry(gold, saved.current, next, { ...now, sound: next.sound, started: next.started }))
    latest.current = next
    setAlbum(next)
    const done = saveAlbum(next)
    saved.current = done ? next : now || saved.current
    setTrouble(done ? '' : 'blocked')
    sync.touch('gold')
  }, [])
  // Records from somewhere else: another tab, or another device. What this tab
  // couldn't save goes on top.
  const take = useCallback((other) => {
    if (same(other, saved.current)) return
    const next = same(latest.current, saved.current) ? other : cleanAlbum(carry(gold, saved.current, latest.current, { ...other, sound: latest.current.sound }))
    saved.current = other
    latest.current = next
    setAlbum(next)
    setPage(albumOf(countCoins(next.entries)))
  }, [])
  const still = busy || hanging > 0 || (!!sheet && sheet.kind !== 'sync') // nothing comes in meanwhile
  const devices = useSync('gold', {
    busy: still,
    onTake: (next) => {
      const more = countCoins(next.entries) - countCoins(latest.current.entries)
      take(next)
      setTrouble('')
      if (more > 0) setToast((t) => (t?.undo ? t : { text: `${coinsWord(more)} came in from another device.` }))
    },
  })
  const silver = useSilver({
    prices: bullion.silver, today, still,
    onMore: (g) => setToast((t) => (t?.undo ? t : { text: `${weightWords(g)} of silver came in from another device.` })),
  })
  useCodeWaiting(() => setSheet({ kind: 'sync' }))

  const coins = useMemo(() => coinsOf(album.entries), [album.entries])
  const total = coins.length
  const landed = total - flying
  const inAlbum = useMemo(() => coins.slice(0, landed), [coins, landed])
  const price = priceOf(bullion.gold, { duty: album.duty, today })
  const rates = useMemo(() => ratesFor({ pure: price?.pure, own: album.own, today }), [price?.pure, album.own, today])
  const fresh = isNewest(price, rates?.own, today)
  const worth = rates ? inAlbum.reduce((s, c) => s + rates[c.karat], 0) : null
  const sums = useMemo(() => totals(album.entries, rates), [album.entries, rates])
  const asking = !album.started
  const left = GOAL - landed

  useEffect(() => {
    const was = document.title
    document.title = 'Gold coins | Kranthi Kiran'
    return () => { document.title = was }
  }, [])
  useEffect(() => {
    if (part !== 'silver') { window.scrollTo({ top: 0, behavior: 'instant' }); return undefined }
    // What's above it grows once the prices are in, so for a moment it's found again,
    // unless someone is already doing something.
    const found = new ResizeObserver(() => ornaments.current?.scrollIntoView({ behavior: 'instant' }))
    found.observe(top.current)
    const stop = () => found.disconnect()
    const timer = setTimeout(stop, 4000)
    const all = ['pointerdown', 'wheel', 'keydown', 'touchstart']
    all.forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }))
    return () => { stop(); clearTimeout(timer); all.forEach((e) => window.removeEventListener(e, stop)) }
  }, [part])
  useEffect(() => {
    if (still) return undefined
    const { album: now } = loadAlbum()
    if (now) take(now)
    return onAlbumChange((other) => take(other || emptyAlbum()))
  }, [still, take])

  // The grid of dots behind the first screen. A coin that lands sends a ripple
  // through it.
  useEffect(() => {
    field.current = startDotField(dots.current, {
      scene: 'rest',
      calm: () => [...words.current.children, ...document.querySelectorAll('.kk-top-row > *')],
      solid: () => [panel.current],
    })
    return () => field.current.stop()
  }, [asking])

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  // Once the page's own button has scrolled away, the bar at the top has one.
  useEffect(() => {
    if (!buttons.current) { setAway(false); return undefined }
    const seen = new IntersectionObserver(([e]) => setAway(!e.isIntersecting), { rootMargin: '-68px 0px 0px' })
    seen.observe(buttons.current)
    return () => seen.disconnect()
  }, [asking])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), toast.undo ? 10000 : 6500)
    return () => clearTimeout(timer)
  }, [toast])

  // While coins are coming in, a key or a tap gets them there sooner.
  useEffect(() => {
    if (!busy) return undefined
    const hurry = () => board.current?.stage?.hurry()
    window.addEventListener('keydown', hurry)
    window.addEventListener('pointerdown', hurry)
    return () => { window.removeEventListener('keydown', hurry); window.removeEventListener('pointerdown', hurry) }
  }, [busy])

  const lookAtAlbum = () => {
    const box = panel.current.getBoundingClientRect()
    if (box.top < 60 || box.bottom > window.innerHeight) panel.current.scrollIntoView({ block: 'center', behavior: prefersStill() ? 'instant' : 'smooth' })
  }
  const celebrate = () => new Promise((done) => {
    if (latest.current.sound) chime()
    board.current.stage.finale({
      onShow: () => setCap({ title: 'A hundred grams', line: 'Every slot is full', finale: true }),
      onLeave: () => setCap(null),
      onDone: done,
    })
  })
  const replay = async () => {
    if (busy) return
    flushSync(() => { setPage(0); setBusy(true) })
    lookAtAlbum()
    await celebrate()
    setBusy(false)
  }

  // Finished sets turn over in the album, and a note says what was reached.
  const award = (before, after) => {
    const { sets, milestones } = reached(before, after)
    const open = Math.floor((after - 1) / GOAL)
    sets.filter((s) => Math.floor(s / SET) === open).forEach((s, i) => board.current?.stage.cheer(s % SET, i * 240))
    if (!sets.length && !milestones.length) return
    if (latest.current.sound) chime()
    const names = sets.map((s) => SETS[s % SET].name)
    const mile = milestones.at(-1)
    setToast({
      art: [...(sets.length > 3 ? [] : sets.map((s) => SETS[s % SET].rows)), ...(mile ? [NUMBERS[mile]] : [])],
      text: [
        names.length > 3 ? `${names.length} sets are complete.` : names.length ? `${listOf(names)} ${names.length > 1 ? 'are' : 'is'} complete.` : '',
        mile ? MILE[mile] : '',
      ].filter(Boolean).join(' '),
    })
  }

  // Coins are saved first and shown second, so closing the tab halfway through
  // loses nothing. `from` is where on the screen they start.
  const bringIn = async (entry, from) => {
    if (busy) return
    const before = countCoins(latest.current.entries)
    const after = before + entry.n
    flushSync(() => {
      setSheet(null)
      setToast(null)
      setBusy(true)
      keep({ started: true, entries: [...latest.current.entries, { ...entry, id: newId() }] })
      setFlying(entry.n)
      setPage(Math.floor(before / GOAL))
    })
    lookAtAlbum()

    // One album at a time: coin 101 goes into a new one.
    for (let at = before; at < after;) {
      const hundred = Math.floor(at / GOAL)
      const upTo = Math.min(after, (hundred + 1) * GOAL)
      flushSync(() => setPage(hundred))
      const list = Array.from({ length: upTo - at }, (_, i) => {
        const slot = (at + i) % GOAL
        return { slot, set: Math.floor(slot / SET), karat: entry.karat }
      })
      const first = at + 1
      let down = 0
      let told = 0
      // In a long run, the page counts several landings at a time.
      const count = () => {
        const n = down - told
        told = down
        setFlying((f) => Math.max(0, f - n))
      }
      await new Promise((done) => {
        board.current.stage.fly(list, {
          from: at === before ? from : undefined,
          onShow: () => setCap({ title: list.length > 1 ? `Nos. ${first} to ${upTo}` : `No. ${first}`, line: `${SETS[list[0].set].name}, ${(list[0].slot % SET) + 1} of ${SET}` }),
          onLeave: () => setCap(null),
          onLand: (slot) => {
            if (list.length <= 12 || down % 4 === 0) {
              if (list.length <= 30 || down % 12 === 0) field.current?.pulse(board.current.slot(slot))
              if (latest.current.sound) ting(down)
            }
            down++
            if (list.length <= 30 || down % 4 === 0 || down === list.length) count()
          },
          onDone: done,
        })
      })
      at = upTo
      if (at === GOAL) await celebrate()
    }
    setBusy(false)
    setSaid(`${coinsWord(entry.n)} added. ${after} in the album.`)
    award(before, after)
  }

  const openAdd = (count = 1) => { if (!busy) setSheet({ kind: 'add', count }) }
  const fillTo = (no) => {
    if (!asking) { openAdd(Math.max(1, no - total)); return }
    setFirst(String(no))
    // With a mouse, Enter is next. On a phone the keyboard would cover it all.
    const field = document.getElementById('gc-have')
    if (window.matchMedia('(hover: hover)').matches) field.focus()
    else field.form.scrollIntoView({ block: 'nearest', behavior: prefersStill() ? 'instant' : 'smooth' })
  }
  // Every change that loses something can be taken back: that one, and nothing
  // that came in from another device since.
  const goBack = (after, before) => {
    keep(carry(gold, after, before, latest.current, true))
    setPage(albumOf(countCoins(latest.current.entries)))
    setToast(null)
  }
  const change = (next, text) => {
    const before = latest.current
    keep(next)
    setPage(albumOf(countCoins(latest.current.entries)))
    setToast({ text, undo: () => goBack({ ...before, ...next }, before) })
  }
  const removeCoin = (no) => {
    setSheet(null)
    change({ entries: takeOut(latest.current.entries, no) }, `Removed coin ${no}.`)
  }
  const removeEntry = (id) => {
    const { entries } = latest.current
    const entry = entries.find((e) => e.id === id)
    if (entry) change({ entries: entries.filter((e) => e !== entry) }, `Removed ${coinsWord(entry.n)}.`)
  }
  const saveEdit = (patch) => {
    let { entries } = latest.current
    let { id } = sheet
    if (sheet.only) ({ entries, id } = splitOut(entries, sheet.no))
    setSheet(null)
    change({ entries: editEntry(entries, id, patch) }, 'Saved.')
  }
  const held = { coins: album.entries.length > 0, silver: silver.st.entries.length > 0 }
  const backup = () => {
    const at = new Date()
    download(`gold-${held.silver ? 'and-silver' : 'coins'}-${dayKey(at)}.json`, backupText(album, at, silver.st))
    keep({ backupAt: at.getTime() })
    setToast({ text: 'Backup downloaded. Keep it somewhere safe.' })
  }
  // A file with only one of the two leaves the other as it is.
  const restore = async (file) => {
    const { album: next, silver: more, at, error } = readBackup(await file.text())
    const n = countCoins(next?.entries || [])
    const g = weigh(more?.entries || [])
    if (error || !(n || g)) { setToast({ text: error || "There's nothing in that backup." }); return }
    const before = latest.current
    if (n) { keep({ ...next, sound: album.sound }); setPage(albumOf(n)) }
    const after = latest.current
    const back = g ? silver.change({ entries: more.entries }) : null
    setToast({
      text: `Restored ${[n && coinsWord(n), g && `${weightWords(g)} of silver`].filter(Boolean).join(' and ')}${at ? ` from ${fmtDay(dayKey(at))}` : ''}.`,
      undo: () => { back?.(); if (n) goBack(after, before); else setToast(null) },
    })
  }

  const wordFor = (p, own) => (own || p?.day === today ? 'Worth today' : isNewest(p, own, today) ? 'Worth now' : p ? `Worth on ${fmtDay(p.day, { year: undefined })}` : 'Worth')
  const worthWord = wordFor(price, rates?.own)
  const rateWord = worthWord === 'Worth today' ? "today's" : 'the latest'
  const toSilver = useCallback(() => {
    ornaments.current.focus({ preventScroll: true })
    ornaments.current.scrollIntoView({ behavior: prefersStill() ? 'instant' : 'smooth' })
  }, [])
  // Under the gold: what the silver weighs and is worth, leading down to it. An old
  // price says its day here too, because the gold's can be newer.
  const silverFresh = isNewest(silver.price, silver.rate?.own, today)
  const also = silver.link.ask ? <button type="button" className="kk-link" onClick={() => setSheet({ kind: 'sync', book: 'silver' })}>Which silver is right?</button>
    : (held.silver || !asking) && (
      <button type="button" className="kk-link" onClick={toSilver}>
        <i aria-hidden="true" />{held.silver ? `${asking ? '' : 'And '}${weightWords(silver.sums.g)} of silver${silver.rate ? `, ${rupees(silver.sums.value)}${silverFresh ? '' : ` on ${fmtDay(silver.price.day, { year: undefined })}`}` : ''}` : 'Add your silver'}<DownIcon />
      </button>
    )
  const editing = sheet?.kind === 'edit' ? album.entries.find((e) => e.id === sheet.id) : null
  useEffect(() => { if (sheet?.kind === 'edit' && !editing) setSheet(null) }, [sheet, editing])
  const lastPage = Math.max(page, albumOf(landed))
  const close = () => setSheet(null)
  const showCoin = (no) => { setSheet({ kind: 'coin', no }); setPage(Math.floor((no - 1) / GOAL)) }
  const from = [...new Set([price?.from, silver.price?.from].filter(Boolean))]
  const copy = (
    <Keep synced={devices.on} backupAt={album.backupAt} any={held.coins || held.silver} onBackup={backup} onRestore={restore}
      onEmpty={held.coins ? () => change({ entries: [], started: false }, devices.on ? 'Album emptied, on every device.' : 'Album emptied.') : null} />
  )

  return (
    <>
      <div className="pr-backdrop-base" aria-hidden="true" />
      <div className="kk-home gc-page min-h-screen text-foreground">
        <a href="#gc-main" className="btn-primary kk-skip" onClick={(e) => { e.preventDefault(); document.getElementById('gc-main').focus() }}>Skip to the album</a>
        <nav className={`kk-top ${stuck ? 'is-stuck' : ''}`} aria-label="Site">
          <div className="kk-wrap kk-top-row">
            <a href="#home" className="kk-brand" aria-label="KK, Kranthi Kiran home"><span className="kk-monogram">KK</span></a>
            <div className="kk-top-end">
              {away && !asking && <button type="button" className="kk-top-btn" onClick={() => openAdd()}>Add coins</button>}
              <ThemeToggle />
            </div>
          </div>
        </nav>

        <main id="gc-main" tabIndex={-1}>
          <section ref={top} className="gc-first">
            <span className="kk-dots" aria-hidden="true"><canvas ref={dots} /></span>
            <div className="kk-wrap gc-first-grid">
              <div ref={words} className={`gc-words ${asking ? 'is-asking' : ''}`}>
                <p className="kk-label">Gold coins</p>
                {asking ? (
                  <>
                    <h1 className="font-heading">A hundred coins, <span>one gram at a time</span></h1>
                    <FirstCount n={first} onType={setFirst} onRestore={restore} onLink={devices.able && !devices.on ? () => setSheet({ kind: 'sync' }) : null} onStart={(n, karat, from) => {
                      setFirst('')
                      if (n) bringIn({ n, karat, paid: null, date: '', note: '' }, from)
                      else keep({ started: true })
                    }} />
                    {also && <p className="gc-also">{also}</p>}
                  </>
                ) : (
                  <>
                    <h1 className="font-heading gc-have">
                      <span className="gc-tick" key={landed}>{landed}</span> coin{landed === 1 ? '' : 's'}
                      <span className="gc-left"><span className="sr-only">, </span>{left > 0 ? `${left} to go` : left === 0 ? 'All of them' : 'And counting'}</span>
                    </h1>
                    <div className="gc-worth">
                      <p className="gc-quiet">{worthWord}</p>
                      <p className="gc-total">{worth === null ? '\u2014' : <Money value={worth} />}</p>
                      {sums.gain !== null && !flying && (
                        <>
                          <p className="gc-gain">
                            <b className={sums.gain < 0 ? 'is-down' : 'is-up'}>{signed(sums.gain)}{sums.gainPct !== null && ` (${percent(sums.gainPct)})`}</b>{' '}
                            {sums.unpriced ? `on the ${coinsWord(sums.priced)} with a price` : 'on what you paid'}
                          </p>
                          <p className="gc-quiet">
                            {sums.unpriced > 0 && `The other ${sums.unpriced} count${sums.unpriced === 1 ? 's' : ''} towards the value only. `}
                            {sums.gain < 0 && 'New coins start lower: GST and making are in the price you paid.'}
                          </p>
                        </>
                      )}
                      {sums.gain === null && total > 0 && rates && !flying && <p className="gc-quiet">Tap a coin to add what you paid for it.</p>}
                      {also && <p className="gc-also">{also}</p>}
                    </div>
                    <Rate metal="gold" name="22K" text={rates ? rupees(rates[22]) : ''} price={price} own={rates?.own} status={bullion.gold.status} today={today}
                      onRetry={bullion.reload} onChange={() => setSheet({ kind: 'rate' })} />
                    <div ref={buttons} className="kk-btns">
                      <button type="button" className="btn-primary" onClick={() => openAdd()} disabled={total >= MAX_COINS}>Add coins</button>
                    </div>
                  </>
                )}
                <SyncLine state={devices} trouble={TROUBLE[trouble]} act={asking ? '' : undefined} onOpen={() => setSheet({ kind: 'sync' })} />
              </div>

              <div ref={panel} className="kk-sheet gc-album">
                <div className="gc-album-top">
                  <p className="kk-label">Album{lastPage > 0 && ` ${page + 1}`}</p>
                  <div>
                    {lastPage > 0 && (
                      <>
                        <button type="button" className="kk-icon-btn" onClick={() => setPage(page - 1)} disabled={busy || page === 0} aria-label="Previous album"><BackIcon /></button>
                        <button type="button" className="kk-icon-btn" onClick={() => setPage(page + 1)} disabled={busy || page === lastPage} aria-label="Next album"><NextIcon /></button>
                      </>
                    )}
                    <button type="button" className="kk-icon-btn" aria-pressed={album.sound} aria-label="Coin sounds" title={album.sound ? 'Turn coin sounds off' : 'Turn coin sounds on'}
                      onClick={() => { if (!album.sound) ting(); keep({ sound: !album.sound }) }}><SoundIcon on={album.sound} /></button>
                    <p className="gc-mono">{Math.min(GOAL, Math.max(0, landed - page * GOAL))}/{GOAL}</p>
                  </div>
                </div>
                <Board album={page} coins={inAlbum} next={landed} wish={asking ? Math.min(GOAL, Number(first) || 0) : 0} stageRef={board}
                  onOpen={(no) => { if (!busy) showCoin(no) }} onFill={fillTo} />
              </div>
            </div>
          </section>

          <Silver silver={silver} today={today} worthWord={wordFor(silver.price, silver.rate?.own)} fresh={silverFresh} sound={album.sound} onSound={() => keep({ sound: !album.sound })} place={ornaments}
            sheet={sheet} onSheet={setSheet} onToast={setToast} onBusy={(n) => setHanging((h) => h + n)} onRetry={bullion.reload} />
          <Sets entries={album.entries} album={page} coins={landed} onReplay={replay} />
          {!asking && (
            <Purchases entries={album.entries} rates={rates} rateWord={rateWord} today={today}
              onOpen={showCoin} onEdit={(id) => setSheet({ kind: 'edit', id })} onRemove={removeEntry}>{copy}</Purchases>
          )}
          {asking && held.silver && <div className="kk-section"><div className="kk-wrap">{copy}</div></div>}
        </main>
        <footer className="kk-foot">
          <div className="kk-wrap kk-credit gc-credit">
            {from.length > 0 && <p>Worked out from the rates of {from.map((f, i) => <React.Fragment key={f}>{i > 0 && ' and '}{f === 'india' ? <Ibja /> : <a className="kk-fill" href="https://gold-api.com" target="_blank" rel="noopener noreferrer">gold-api.com</a>}</React.Fragment>)}</p>}
            <p>© {new Date().getFullYear()} <a className="kk-fill" href="#home">Kranthi Kiran</a></p>
          </div>
        </footer>

        {cap && <div className={`gc-cap ${cap.finale ? 'is-finale' : ''}`} aria-hidden="true"><p>{cap.title}</p><p>{cap.line}</p></div>}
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

        {sheet?.kind === 'add' && (
          <Sheet label="Add coins" onClose={close}>
            <EntryForm count={sheet.count} from={total + 1} room={MAX_COINS - total} rates={rates} fresh={fresh} rateWord={rateWord} today={today} onSave={bringIn} onCancel={close} />
          </Sheet>
        )}
        {editing && (
          <Sheet label="Edit coins" onClose={close}>
            <EntryForm key={sheet.only ? 'one' : 'all'} entry={editing} from={coins.findIndex((c) => c.entry === editing) + 1} room={MAX_COINS - total + editing.n}
              scope={sheet.no && editing.n > 1 ? { only: sheet.only, no: sheet.no, set: (only) => setSheet({ ...sheet, only }) } : null}
              rates={rates} fresh={fresh} rateWord={rateWord} today={today} onSave={saveEdit} onCancel={close} />
          </Sheet>
        )}
        {sheet?.kind === 'coin' && coins[sheet.no - 1] && (
          <Sheet label={`Coin ${sheet.no}`} onClose={close} onKey={(key) => {
            const no = sheet.no + ({ ArrowLeft: -1, ArrowRight: 1 }[key] || 0)
            if (no !== sheet.no && coins[no - 1]) showCoin(no)
          }}>
            <CoinCard coin={coins[sheet.no - 1]} total={total} rates={rates} worthWord={worthWord}
              onGo={showCoin}
              onEdit={() => setSheet({ kind: 'edit', id: coins[sheet.no - 1].entry.id, no: sheet.no, only: false })}
              onRemove={() => removeCoin(sheet.no)} onClose={close} />
          </Sheet>
        )}
        {sheet?.kind === 'sync' && (
          <SyncSheet key={sheet.book} state={sheet.book ? silver.link : devices} has={sheet.book ? silver.st.entries.length : total} onClose={close} onBack={sheet.book ? silver.goBack : goBack}
            onDone={(text, undo) => setToast({ text, undo: undo && (() => { undo(); setToast(null) }) })} />
        )}
        {sheet?.kind === 'rate' && (
          <Sheet label="Gold rate" onClose={close}>
            <GoldRate album={album} price={price} today={today} onClose={close} onChange={(next, text) => { keep(next); close(); setToast({ text }) }} />
          </Sheet>
        )}
      </div>
    </>
  )
}
