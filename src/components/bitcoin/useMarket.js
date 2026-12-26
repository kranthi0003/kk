import { useCallback, useEffect, useRef, useState } from 'react'
import { num } from '../../lib/btcLedger.mjs'
import { MARKET_PARTS, snapshots } from '../../lib/btcMarket.mjs'
import { getJson } from './feeds'

// CoinGecko's public market feeds for the coin tracker, read only while the
// tracker is on screen and kept in this browser between visits. CoinGecko
// turns away bursts, so feeds load one at a time, each with its own freshness
// (seconds; who holds Bitcoin changes slowly). One that fails is tried again
// after 30 seconds, then 60 and so on, up to five minutes.
const KEY = 'btc_market_v1'
const HOLDERS_KEY = 'btc_holders_v1'
const TTL = { markets: 300, trending: 300, global: 900, companies: 21600, governments: 21600 }
const FIRST = ['markets', 'trending', 'companies', 'global']
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* it just isn't kept */ } }

export function useMarket(cfg, enabled) {
  const [m, setM] = useState(() => read(KEY))
  const [busy, setBusy] = useState(false)
  const want = useRef(new Set(FIRST))
  const backoff = useRef({})
  const running = useRef(false)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const load = useCallback(async (force = false) => {
    if (!enabled || !cfg || running.current) return
    const cache = read(KEY) || {}
    const at = typeof cache.at === 'object' && cache.at ? { ...cache.at } : {}
    const now = Date.now()
    const ttl = (k) => num(cfg.ttl?.[k], TTL[k] || 300) * 1000
    const keys = [...want.current].filter((k) => cfg[k] && MARKET_PARTS[k] && (
      force ? (ttl(k) <= 900000 || !cache.data?.[k] || (cache.failed || []).includes(k))
        : !(now - num(at[k]) < ttl(k)) && !(now < num(backoff.current[k]?.next))))
    if (!keys.length) return
    running.current = true
    setBusy(true)
    const data = { ...(cache.data || {}) }
    const failed = (cache.failed || []).filter((k) => !keys.includes(k))
    for (const [i, k] of keys.entries()) {
      if (i) await pause(1200)
      if (!alive.current) break
      try {
        data[k] = MARKET_PARTS[k](await getJson(cfg[k]))
        at[k] = Date.now()
        delete backoff.current[k]
      } catch {
        failed.push(k)
        const n = (backoff.current[k]?.n || 0) + 1
        backoff.current[k] = { n, next: Date.now() + Math.min(30000 * 2 ** (n - 1), 300000) }
      }
      // show each part as it comes, instead of waiting for all of them
      const next = { data: { ...data }, at: { ...at }, failed: [...failed] }
      write(KEY, next)
      if (alive.current) setM(next)
    }
    running.current = false
    if (alive.current) setBusy(false)
  }, [cfg, enabled])
  const need = useCallback((k) => {
    if (want.current.has(k)) return
    want.current.add(k)
    load()
  }, [load])
  useEffect(() => {
    if (!enabled || !cfg) return undefined
    load()
    const id = setInterval(() => { if (document.visibilityState === 'visible') load() }, 30000)
    return () => clearInterval(id)
  }, [enabled, cfg, load])
  return [m, busy, load, need]
}

// The oldest snapshot of each holders list from the past month.
export function useSince(m, today) {
  const [since, setSince] = useState({})
  useEffect(() => {
    const next = snapshots(read(HOLDERS_KEY), m?.data, today)
    write(HOLDERS_KEY, next.kept)
    setSince(next.since)
  }, [m, today])
  return since
}
