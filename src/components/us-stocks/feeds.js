import { useCallback, useEffect, useRef, useState } from 'react'
import { localIso, num } from '../../lib/btcLedger.mjs'
import { QUOTES, readPrices, readQuotes, worthAsking } from '../../lib/usPrices.mjs'
import { getJson } from '../bitcoin/feeds'

// What the US stocks page reads from outside: the prices right now, from CNBC,
// and every close before that, which was fetched when the site was last built
// (scripts/gen-us-stocks.mjs). Nothing about the visitor is sent.
const FILE = `${import.meta.env.BASE_URL}us-stocks.json`
// The rupee, if CNBC doesn't have it. It's the Bitcoin page's feed too: Bitcoin
// in dollars and in rupees, which between them give the rate.
const RATE = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd,inr'
const MINUTE = 60000
const HALF_HOUR = 30 * MINUTE

// Runs `look` now, every minute while the tab is on screen, and when someone
// comes back to it or is online again. Those last ones get `true`.
function useWatch(look) {
  useEffect(() => {
    const seen = () => document.visibilityState === 'visible'
    const back = () => { if (seen()) look(true) }
    look(true)
    const timer = setInterval(() => { if (seen()) look(false) }, MINUTE)
    document.addEventListener('visibilitychange', back)
    window.addEventListener('pageshow', back)
    window.addEventListener('online', back)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', back)
      window.removeEventListener('pageshow', back)
      window.removeEventListener('online', back)
    }
  }, [look])
}

// The newest closes this browser saw, for when the file can't be reached.
const KEPT = 'kk_us_stocks_prices_v1'
function keep({ funds, inr }) {
  const few = Object.fromEntries(Object.entries(funds).map(([id, f]) => [id, { close: f.close.slice(-2), splits: f.splits }]))
  try { localStorage.setItem(KEPT, JSON.stringify({ funds: few, inr: inr.slice(-1) })) } catch { /* then there are none */ }
}
const kept = () => { try { return readPrices(JSON.parse(localStorage.getItem(KEPT))) } catch { return null } }

// { closes, status, reload }. The ones this browser kept are there until the file
// loads, and stay if it doesn't.
export function useCloses() {
  const [closes, setCloses] = useState(kept)
  const [status, setStatus] = useState('loading')
  const last = useRef(0)
  const reload = useCallback(async () => {
    last.current = Date.now()
    try {
      const next = readPrices(await getJson(FILE, 12000))
      if (!next) throw new Error('No prices')
      keep(next)
      setCloses(next)
      setStatus('ok')
    } catch {
      last.current = 0 // so it's tried again in a minute
      setStatus('failed')
    }
  }, [])
  useWatch(useCallback(() => { if (Date.now() - last.current > HALF_HOUR - 1000) reload() }, [reload]))
  return { closes, status, reload }
}

async function rupee() {
  const { bitcoin } = await getJson(RATE, 12000)
  const price = num(bitcoin?.inr) / num(bitcoin?.usd)
  if (!(price > 20 && price < 1000)) throw new Error('No rate')
  return { price, day: localIso(), at: Date.now(), was: 0 }
}

// { quotes, failed, now, again }: what CNBC said last, whether it didn't answer
// this time, and when that was looked at, because a price gets old by itself.
// It's asked once a minute while an exchange is open, and every half hour
// otherwise.
export function useQuotes() {
  const [state, setState] = useState(() => ({ quotes: null, failed: false, now: Date.now() }))
  const last = useRef(0)
  const other = useRef(null) // the rupee from the other feed
  const again = useCallback(async () => {
    last.current = Date.now()
    let quotes = null
    try { quotes = readQuotes(await getJson(QUOTES, 10000), Date.now()) } catch { /* the last ones stay, and get old */ }
    setState((s) => ({ quotes: quotes ? { INR: s.quotes?.INR, ...quotes } : s.quotes, failed: !quotes, now: Date.now() }))
    if (quotes?.INR) return
    try {
      if (!(Date.now() - other.current?.at < 10 * MINUTE)) other.current = await rupee()
      setState((s) => ({ ...s, quotes: { ...s.quotes, INR: other.current }, now: Date.now() }))
    } catch { /* its last close stands in */ }
  }, [])
  useWatch(useCallback((back) => {
    const now = Date.now()
    setState((s) => ({ ...s, now }))
    if (now - last.current > (back ? 5000 : worthAsking(now) ? MINUTE - 1000 : HALF_HOUR)) again()
  }, [again]))
  return { ...state, again }
}
