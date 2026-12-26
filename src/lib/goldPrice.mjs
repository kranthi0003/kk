// The international price of a gram of pure gold in rupees, for #/gold. Two
// free feeds that need no key: gold-api.com is live, and currency-api is
// updated once a day and steps in when the first can't be reached. India's own
// rate is worked out from this in goldCoins.mjs (ratesFor).
import { dayKey, isDay } from './goldCoins.mjs'

const OUNCE = 31.1034768 // grams in a troy ounce
const LIVE = 'https://api.gold-api.com/price/XAU/INR'
const DAILY = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/xau.min.json'

// Rupees per gram, or an error if the number can't be a gold price.
function perGram(ounce) {
  const gram = Number(ounce) / OUNCE
  if (!(gram > 1000 && gram < 1e6)) throw new Error('Not a gold price')
  return gram
}

// `day` is the day the price belongs to, so an old one is never shown as
// today's; `at` is the moment, and `exact` says whether the feed gave a time.
export function fromLive(d) {
  if (d?.currency !== 'INR') throw new Error('Not in rupees')
  const at = Date.parse(d.updatedAt)
  if (Number.isNaN(at)) throw new Error('No time on the price')
  return { world: perGram(d.price), at, day: dayKey(new Date(at)), exact: true, source: 'gold-api.com' }
}

export function fromDaily(d) {
  if (!isDay(d?.date)) throw new Error('No date on the price')
  return { world: perGram(d.xau?.inr), at: Date.parse(`${d.date}T00:00:00Z`), day: d.date, exact: false, source: 'currency-api' }
}

async function get(url, signal) {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), 8000)
  const cancel = () => stop.abort()
  signal?.addEventListener('abort', cancel)
  try {
    const res = await fetch(url, { signal: stop.signal, cache: 'no-cache' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

export async function fetchGold(signal) {
  try {
    return fromLive(await get(LIVE, signal))
  } catch (err) {
    if (signal?.aborted) throw err
    return fromDaily(await get(DAILY, signal))
  }
}
