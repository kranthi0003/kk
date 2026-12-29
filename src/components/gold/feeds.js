import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchGold } from '../../lib/goldPrice.mjs'
import { loadPrice, savePrice } from '../../lib/goldStore.mjs'

const REFRESH = 5 * 60000

// The newest price there is: the last one that loaded, until a newer one does.
export function useGoldPrice() {
  const [price, setPrice] = useState(() => loadPrice())
  const [status, setStatus] = useState('loading')
  const tried = useRef(0)
  const load = useCallback(async (signal) => {
    tried.current = Date.now()
    setStatus('loading')
    try {
      const next = await fetchGold(signal)
      setPrice((now) => {
        if (now && now.at > next.at) return now
        savePrice(next)
        return next
      })
      setStatus('ok')
    } catch { if (!signal?.aborted) setStatus('failed') }
  }, [])
  useEffect(() => {
    const stop = new AbortController()
    const again = () => { if (!document.hidden && Date.now() - tried.current > REFRESH - 1000) load(stop.signal) }
    load(stop.signal)
    const timer = setInterval(again, REFRESH)
    document.addEventListener('visibilitychange', again)
    return () => { stop.abort(); clearInterval(timer); document.removeEventListener('visibilitychange', again) }
  }, [load])
  return { price, status, reload: () => load() }
}
