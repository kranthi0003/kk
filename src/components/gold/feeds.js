import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { COPY, METALS, fetchWorld, getJson, isUsable, mayBeNewer, readCopy, readRates, renewRates } from '../../lib/bullion.mjs'
import { loadPrice, loadRates, savePrice, saveRates } from '../../lib/goldStore.mjs'

const FILE = `${import.meta.env.BASE_URL}bullion.json` // India's rates, made when the site is built
const REFRESH = 5 * 60000

// The newest prices there are, for the Gold page and Wealth: { gold, silver, reload },
// each metal { metal, india, world, status } for priceOf (bullion.mjs). They're the
// last ones that loaded until newer ones do. The copy of India's rates is only asked
// when there could be newer ones than the site was built with, and the world price
// when there's none from India to go by. Silver's is only asked for when somebody
// needs it (`silver`).
export function useBullion(silver = true) {
  const [got, setGot] = useState(() => ({ india: loadRates(), gold: loadPrice('gold'), silver: loadPrice('silver') }))
  const [status, setStatus] = useState({ gold: 'loading', silver: 'loading' })
  const tried = useRef(0)
  const load = useCallback(async (signal) => {
    tried.current = Date.now()
    setStatus({ gold: 'loading', silver: 'loading' })
    let here = false
    let out = false
    const take = (rates) => { here = true; const india = renewRates(loadRates(), rates); saveRates(india); setGot((s) => ({ ...s, india })) }
    try { const rates = readRates(await getJson(FILE, signal)); if (rates) take(rates) } catch (err) {
      if (signal?.aborted) return
      // No file is an answer too: the site has stopped using these rates.
      out = err.status === 404
      if (out) { saveRates(null); setGot((s) => ({ ...s, india: null })) }
    }
    if (!out && METALS.some((m) => mayBeNewer(loadRates()?.[m]))) {
      try { take(readCopy(await getJson(COPY, signal))) } catch { if (signal?.aborted) return }
    }
    const india = loadRates()
    await Promise.all(METALS.filter((m) => m === 'gold' || silver).map(async (m) => {
      let how = here ? 'ok' : 'failed'
      if (!isUsable(india?.[m])) {
        try {
          const next = await fetchWorld(m, signal)
          setGot((s) => {
            if (s[m] && s[m].at > next.at) return s
            savePrice(m, next)
            return { ...s, [m]: next }
          })
          how = 'ok'
        } catch { how = 'failed' }
      }
      if (!signal?.aborted) setStatus((s) => ({ ...s, [m]: how }))
    }))
  }, [silver])
  useEffect(() => {
    const stop = new AbortController()
    const again = () => { if (!document.hidden && Date.now() - tried.current > REFRESH - 1000) load(stop.signal) }
    load(stop.signal)
    const timer = setInterval(again, REFRESH)
    document.addEventListener('visibilitychange', again)
    return () => { stop.abort(); clearInterval(timer); document.removeEventListener('visibilitychange', again) }
  }, [load])
  return useMemo(() => {
    const of = (m) => ({ metal: m, india: got.india?.[m] || null, world: got[m], status: status[m] })
    return { gold: of('gold'), silver: of('silver'), reload: () => load() }
  }, [got, status, load])
}
