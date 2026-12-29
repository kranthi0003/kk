import { useCallback, useEffect, useRef, useState } from 'react'
import { num } from '../../lib/btcLedger.mjs'
import { readPrices } from '../../lib/usStocks.mjs'
import { keepPrices, keptPrices } from '../../lib/usStocksStore.mjs'
import { getJson } from '../bitcoin/feeds'

// What the US stocks page reads from outside: the closes that were fetched when
// the site was last built (scripts/gen-us-stocks.mjs), and what a dollar costs in
// rupees right now. Nothing about the visitor is sent.
const FILE = `${import.meta.env.BASE_URL}us-stocks.json`
// The Bitcoin page's feed too: Bitcoin in dollars and in rupees, which between
// them give the rate.
const RATE = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd,inr'
const AGAIN = 30 * 60000

// Runs `load` now, every half hour while the tab is visible, and when it comes
// back after longer than that.
function useEvery(load) {
  const last = useRef(0)
  const go = useCallback(() => { last.current = Date.now(); return load() }, [load])
  useEffect(() => {
    const again = () => { if (document.visibilityState === 'visible' && Date.now() - last.current > AGAIN - 1000) go() }
    go()
    const timer = setInterval(again, AGAIN)
    document.addEventListener('visibilitychange', again)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', again) }
  }, [go])
  return go
}

// { prices, status, reload }. The last closes this browser saw are there until
// the file loads, and stay if it doesn't.
export function usePrices() {
  const [prices, setPrices] = useState(() => keptPrices())
  const [status, setStatus] = useState('loading')
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const load = useCallback(async () => {
    try {
      const next = readPrices(await getJson(FILE, 12000))
      if (!next) throw new Error('No prices')
      keepPrices(next)
      if (alive.current) { setPrices(next); setStatus('ok') }
    } catch { if (alive.current) setStatus('failed') }
  }, [])
  return { prices, status, reload: useEvery(load) }
}

// Rupees for a dollar, live, or null until it has loaded.
export function useRate() {
  const [live, setLive] = useState(null)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const load = useCallback(async () => {
    try {
      const { bitcoin } = await getJson(RATE, 12000)
      const fx = num(bitcoin?.inr) / num(bitcoin?.usd)
      if (fx > 20 && fx < 1000 && alive.current) setLive({ fx, at: Date.now() })
    } catch { /* the last close stands in */ }
  }, [])
  useEvery(load)
  return live
}
