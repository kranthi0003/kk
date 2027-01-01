import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { priceOf } from '../../lib/bullion.mjs'
import { blank, cleanSilver, rateFor, totals, weigh } from '../../lib/silver.mjs'
import { loadState, newest, onStateChange, saveState } from '../../lib/silverStore.mjs'
import { sync, useSync } from '../../lib/sync'
import { carry, silver } from '../../lib/syncBooks.mjs'

// The silver on the Gold page: its records, saved the moment they change and shared
// with other tabs and with linked devices, and what they're worth. Nothing comes in
// while `still` is true. `onMore` hears how many grams another device added.
export function useSilver({ prices, today, still, onMore }) {
  const [boot] = useState(() => loadState())
  const [st, setSt] = useState(() => boot.state || blank())
  const [trouble, setTrouble] = useState(boot.trouble)
  const latest = useRef(st)
  const saved = useRef(st) // what's saved, as far as this tab knows. `latest` can have more, if saving failed.
  // Records from somewhere else. What this tab couldn't save goes on top.
  const take = useCallback((other) => {
    if (JSON.stringify(other) === JSON.stringify(saved.current)) return
    latest.current = latest.current === saved.current ? other : carry(silver, saved.current, latest.current, other)
    saved.current = other
    setSt(latest.current)
  }, [])
  const update = useCallback((fn) => {
    const now = newest(latest.current)
    if (now !== latest.current) take(now)
    const was = latest.current
    const next = cleanSilver({ ...fn(was), changedAt: Math.max(Date.now(), was.changedAt + 1) })
    latest.current = next
    setSt(next)
    const done = saveState(next)
    if (done) saved.current = next
    setTrouble(done ? '' : 'blocked')
    sync.touch(silver.id)
  }, [take])
  // Undo takes back that one change and nothing else, so whatever came since stays.
  const goBack = useCallback((after, before) => update((s) => carry(silver, after, before, s, true)), [update])
  // Makes a change, and returns how to take it back.
  const change = useCallback((patch) => {
    const before = latest.current
    const after = { ...before, ...patch }
    update((s) => carry(silver, before, after, s))
    return () => goBack(after, before)
  }, [update, goBack])

  const more = useRef(onMore)
  more.current = onMore
  const link = useSync(silver.id, {
    busy: still,
    onTake: (next) => {
      const g = weigh(next.entries) - weigh(latest.current.entries)
      take(next)
      setTrouble('')
      if (g > 0) more.current(g)
    },
  })
  useEffect(() => {
    if (still) return undefined
    const { state } = loadState()
    if (state) take(state)
    return onStateChange((other) => take(other || blank()))
  }, [still, take])

  const price = useMemo(() => priceOf(prices, { today }), [prices, today])
  const rate = useMemo(() => rateFor({ pure: price?.pure, own: st.own, today }), [price, st.own, today])
  const sums = useMemo(() => totals(st.entries, rate), [st.entries, rate])
  return { st, latest, trouble, change, goBack, link, price, rate, sums, status: prices.status }
}
