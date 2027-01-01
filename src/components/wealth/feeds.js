import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as btcStore from '../../lib/btcStore.mjs'
import { readFunds } from '../../lib/funds.mjs'
import { loadAlbum, onAlbumChange } from '../../lib/goldStore.mjs'
import * as silverStore from '../../lib/silverStore.mjs'
import { useSync } from '../../lib/sync'
import { withQuotes } from '../../lib/usPrices.mjs'
import * as usStore from '../../lib/usStocksStore.mjs'
import { bitcoinPart, goldPart, isStale, ratePart, silverPart, stocksPart } from '../../lib/wealthParts.mjs'
import { keepFunds, keepQuote, keptFunds, keptQuote } from '../../lib/wealthStore.mjs'
import { getJson, useQuote } from '../bitcoin/feeds'
import { useBullion } from '../gold/feeds'
import { useCloses, useQuotes } from '../us-stocks/feeds'

// What the Wealth page reads that isn't its own: the records of the other three
// pages, the prices each of them uses, and fund prices. It asks for them with those
// pages' own feeds, so a value here is the one its page shows, and it never writes
// to their records.
const FILE = `${import.meta.env.BASE_URL}funds.json`
const AGAIN = 60 * 60000 // the file changes once a day
const LOOK = 5 * 60000
const PATIENCE = 14000 // a feed that hasn't answered by then isn't going to

// Another page's records as they are now, and what syncing says about them. They
// change when someone does something on that page in another tab, and, because this
// page keeps them syncing too, on another device.
function useRecordsOf(id, load, onChange, busy) {
  const [records, setRecords] = useState(() => load())
  const again = useCallback(() => setRecords(load()), [load])
  useEffect(() => onChange(again), [onChange, again])
  const link = useSync(id, { busy, onTake: again })
  return [records, link]
}
const loadGold = () => loadAlbum().album
const loadSilver = () => silverStore.loadState().state
const loadStocks = () => usStore.loadState().state

// Whether that much time has passed since the page opened.
function useLate(ms) {
  const [late, setLate] = useState(false)
  useEffect(() => { const timer = setTimeout(() => setLate(true), ms); return () => clearTimeout(timer) }, [ms])
  return late
}

// { parts, links, rate, reload }: what Gold, Bitcoin and US stocks are worth, and
// silver if there is any, what syncing says about each, and rupees for a dollar.
// `none` lists the ones someone has said they have nothing in.
export function useParts({ plan, today, busy, none }) {
  const [album, goldLink] = useRecordsOf('gold', loadGold, onAlbumChange, busy)
  const [silver, silverLink] = useRecordsOf('silver', loadSilver, silverStore.onStateChange, busy)
  const [ledger, btcLink] = useRecordsOf('bitcoin', btcStore.loadState, btcStore.onStateChange, busy)
  const [stocks, usLink] = useRecordsOf('us-stocks', loadStocks, usStore.onStateChange, busy)
  const bullion = useBullion(!!silver?.entries.length)
  const [live, refreshBtc] = useQuote(plan.meta.feed, !ledger.st.feedOff)
  const { closes, status, reload: reloadCloses } = useCloses()
  const { quotes, failed, now, again } = useQuotes()
  const { prices, fresh } = useMemo(() => withQuotes(closes, quotes, now), [closes, quotes, now])
  const late = useLate(PATIENCE)

  const [quote, setQuote] = useState(keptQuote)
  useEffect(() => {
    if (live.status !== 'live' || !(live.local > 0)) return
    keepQuote(live)
    setQuote(live)
  }, [live])

  const asking = !late && !quotes?.INR
  const rate = useMemo(() => ratePart({ prices, quotes, fresh, asking, today }), [prices, quotes, fresh, asking, today])
  const { fx } = rate
  const parts = useMemo(() => [
    goldPart({ album, price: bullion.gold, today, link: goldLink, sure: none.includes('gold') }),
    silverPart({ st: silver, price: bullion.silver, today, link: silverLink }),
    bitcoinPart({ plan, st: ledger.st, live, kept: quote, today, link: btcLink, sure: none.includes('btc') }),
    stocksPart({ st: stocks, prices, fresh, fx, asking: (!quotes && !failed) || (failed && status === 'loading'), failed, today, link: usLink, sure: none.includes('us') }),
  ].filter(Boolean), [album, silver, bullion, plan, ledger, live, quote, stocks, prices, fresh, fx, quotes, failed, status, today, none, ...[goldLink, silverLink, btcLink, usLink].flatMap((l) => [l.on, l.joined, !!l.ask])]) // eslint-disable-line react-hooks/exhaustive-deps
  const reload = () => { bullion.reload(); refreshBtc(); again(); if (status === 'failed') reloadCloses() }
  return { parts, links: { gold: goldLink, silver: silverLink, btc: btcLink, us: usLink }, rate, reload }
}

// { funds, off, day, reload }: every fund's price once the file is there, or the
// last ones of those that are held (`codes`) until then. The file is only asked
// for when somebody needs it (`wanted`).
export function useFunds(codes, wanted, today) {
  const [funds, setFunds] = useState(keptFunds)
  const [status, setStatus] = useState('loading')
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const tried = useRef(0)
  const load = useCallback(async () => {
    tried.current = Date.now()
    try {
      const next = readFunds(await getJson(FILE, 12000))
      if (!next) throw new Error('No prices')
      // One that has left the file keeps the last price this browser saw.
      if (alive.current) { setFunds(new Map([...(keptFunds() || []), ...next])); setStatus('ok') }
    } catch {
      tried.current = 0 // so it's tried again in a few minutes
      if (alive.current) setStatus('failed')
    }
  }, [])
  useEffect(() => {
    if (!wanted) return undefined
    const again = () => { if (document.visibilityState === 'visible' && Date.now() - tried.current > AGAIN - 1000) load() }
    again()
    const timer = setInterval(again, LOOK)
    document.addEventListener('visibilitychange', again)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', again) }
  }, [wanted, load])
  const held = codes.join()
  useEffect(() => { if (status === 'ok' && held) keepFunds(held.split(',').map((c) => funds.get(c)).filter(Boolean)) }, [status, held, funds])

  const mine = codes.map((c) => funds?.get(c))
  const day = mine.reduce((d, f) => (f && f.day > d ? f.day : d), '') // the newest: some funds are always a day or two behind
  const off = !codes.length ? [] : status === 'loading' ? ['wait'] : mine.some((f) => !f) ? ['blank'] : status === 'failed' || isStale(day, today) ? ['late'] : []
  return { funds, status, off, day, reload: load }
}
