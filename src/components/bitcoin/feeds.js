import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchBtcWallet } from '../../lib/btcWallet'
import { list, localIso, num, pick } from '../../lib/btcLedger.mjs'

// What the Bitcoin page reads from outside: the price, its past year, and the
// cold-storage wallet. All public, and nothing about the visitor is sent. They
// pause while the tab is hidden.

export async function getJson(url, ms = 15000) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), ms)
  try {
    const r = await fetch(url, { signal: ctl.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return await r.json()
  } finally { clearTimeout(t) }
}

// Today's date, checked every minute and when the tab comes back.
export function useToday() {
  const [today, setToday] = useState(() => localIso())
  useEffect(() => {
    const check = () => setToday(localIso())
    const id = setInterval(check, 60000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check) }
  }, [])
  return today
}

// The live price, from the feed named in the plan.
export function useQuote(feed, enabled) {
  const [q, setQ] = useState({ status: 'off' })
  const busy = useRef(false)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const load = useCallback(async () => {
    if (!enabled || !feed?.url || busy.current) return
    busy.current = true
    setQ((p) => ({ ...p, status: p.price ? 'refreshing' : 'loading' }))
    try {
      const [a, b] = await Promise.all([getJson(feed.url, 12000), feed.localUrl ? getJson(feed.localUrl, 12000).catch(() => null) : null])
      const price = num(pick(a, feed.price))
      if (!(price > 0)) throw new Error('No price')
      const local = b ? num(pick(b, feed.local)) : 0
      if (alive.current) {
        setQ({
          status: 'live', price, high: num(pick(a, feed.high)), highAt: String(pick(a, feed.highAt) || '').slice(0, 10), local, fx: local > 0 ? local / price : 0,
          change: feed.change ? num(pick(a, feed.change), NaN) : NaN, at: Date.now(),
        })
      }
    } catch {
      if (alive.current) setQ((p) => ({ ...p, status: 'error' }))
    } finally {
      busy.current = false
    }
  }, [enabled, feed])
  useEffect(() => {
    if (!enabled || !feed?.url) { setQ({ status: 'off' }); return undefined }
    load()
    const id = setInterval(() => { if (document.visibilityState === 'visible') load() }, Math.max(60, num(feed.every, 180)) * 1000)
    return () => clearInterval(id)
  }, [enabled, feed, load])
  return [q, load]
}

// The past year of daily prices, as [time, price]. The last copy stays in this
// browser, so the chart is there at once and still there when the feed is busy.
const YEAR_KEY = 'btc_year_v1'
const FRESH = 6 * 3600000
const oldYear = () => {
  try {
    const kept = JSON.parse(localStorage.getItem(YEAR_KEY))
    return kept && Date.now() - kept.at < 30 * 86400000 ? { at: num(kept.at), points: list(kept.points).filter((q) => q?.[0] > 0 && q[1] > 0) } : null
  } catch { return null }
}
export function useYear(feed, enabled, ready) {
  const [year, setYear] = useState(() => oldYear()?.points || [])
  useEffect(() => {
    // one request at a time: CoinGecko turns away a burst
    if (!enabled || !ready || !feed?.historyUrl) return undefined
    const kept = oldYear()
    if (kept?.points.length > 300 && Date.now() - kept.at < FRESH) return undefined
    let alive = true
    let timer = 0
    let tries = 0
    const load = () => getJson(feed.historyUrl).then((j) => {
      const points = list(pick(j, feed.history)).map((q) => [num(q?.[0]), Math.round(num(q?.[1]))]).filter(([a, b]) => a > 0 && b > 0)
      if (!points.length) throw new Error('No history')
      if (alive) setYear(points)
      try { localStorage.setItem(YEAR_KEY, JSON.stringify({ at: Date.now(), points })) } catch {}
    }).catch(() => { if (alive && tries++ < 4) timer = setTimeout(load, 30000 * tries) })
    load()
    return () => { alive = false; clearTimeout(timer) }
  }, [enabled, ready, feed])
  return enabled ? year : []
}

// The cold-storage wallet's balance, straight from the chain.
export function useWallet(address) {
  const [w, setW] = useState({ status: address ? 'loading' : 'off' })
  useEffect(() => {
    if (!address) { setW({ status: 'off' }); return undefined }
    let alive = true
    const load = async () => {
      try {
        const d = await fetchBtcWallet(address)
        if (alive) setW({ status: 'live', units: d.final_balance / 1e8, n: d.n_tx, at: Date.now() })
      } catch {
        if (alive) setW((p) => ({ ...p, status: Number.isFinite(p.units) ? 'stale' : 'error' }))
      }
    }
    load()
    const id = setInterval(() => { if (document.visibilityState === 'visible') load() }, 300000)
    return () => { alive = false; clearInterval(id) }
  }, [address])
  return w
}
