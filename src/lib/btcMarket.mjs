// The coin tracker on #/bitcoin: what's kept from CoinGecko's public feeds, and
// which coins are worth comparing. Plain functions, so `node --test` can check
// them; the fetching is in src/components/bitcoin/useMarket.js.
import { DAY_MS, isIso, list, nf, num, pct, utc } from './btcLedger.mjs'

const https = (u) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : '')
function holdersOf(j, key) {
  const rows = list(j?.[key]).filter((c) => c && c.name && num(c.total_holdings) > 0)
    .map((c) => ({ n: String(c.name), c: String(c.country || ''), h: num(c.total_holdings), e: num(c.total_entry_value_usd), pct: num(c.percentage_of_total_supply, NaN) }))
  return { total: num(j?.total_holdings), dom: num(j?.market_cap_dominance, NaN), list: rows.sort((a, b) => b.h - a.h).slice(0, 30) }
}

// Only the fields the page shows, so the saved copy stays small.
export const MARKET_PARTS = {
  markets: (j) => list(j).filter((c) => c && c.id).map((c) => ({
    id: String(c.id), s: String(c.symbol || '').toUpperCase(), n: String(c.name || c.id), img: https(c.image), p: num(c.current_price, NaN), mc: num(c.market_cap), r: num(c.market_cap_rank), v: num(c.total_volume),
    h1: num(c.price_change_percentage_1h_in_currency, NaN), d1: num(c.price_change_percentage_24h_in_currency ?? c.price_change_percentage_24h, NaN), w1: num(c.price_change_percentage_7d_in_currency, NaN),
  })),
  trending: (j) => list(j?.coins).map((x) => x?.item).filter((c) => c && c.id).map((c) => ({
    id: String(c.id), s: String(c.symbol || '').toUpperCase(), n: String(c.name || c.id), img: https(c.small || c.thumb), r: num(c.market_cap_rank), p: num(c.data?.price, NaN),
    d1: num(c.data?.price_change_percentage_24h?.usd, NaN), spark: https(c.data?.sparkline),
  })),
  global: (j) => ({ mc: num(j?.data?.total_market_cap?.usd), ch: num(j?.data?.market_cap_change_percentage_24h_usd, NaN), btc: num(j?.data?.market_cap_percentage?.btc, NaN) }),
  companies: (j) => holdersOf(j, 'companies'),
  governments: (j) => holdersOf(j, 'governments'),
}

// Coins worth comparing: enough trading, and not stablecoins or tokenized
// stocks, gold or funds, which only follow what they track.
const NOT_COINS = /tokeni[sz]ed|\bgold\b|\bstocks?\b|\bfund\b|\bvault\b|treasur|t-?bill|\bcredit\b|\bclo\b|wrapped|bridged|\bstaked\b|restaked/i
export function marketCoins(rows, minVolume = 5e6) {
  return list(rows).filter((c) => c.mc > 0 && c.v >= minVolume && Number.isFinite(c.p)
    && !(Math.abs(c.p - 1) < 0.05 && Math.abs(num(c.d1)) < 2) && !(/usd|eur/i.test(c.s) && c.p > 0.8 && c.p < 1.3)
    && !NOT_COINS.test(c.n) && !/^pc\d+$/i.test(c.s))
}

// One snapshot of each holders list a day, kept for a month. Returns what to
// keep, and the oldest one before today, to show who has added since.
export function snapshots(kept, data, today) {
  const next = { ...(kept || {}) }
  const since = {}
  for (const kind of ['companies', 'governments']) {
    const rows = list(data?.[kind]?.list)
    const days = list(kept?.[kind]).filter((x) => x && isIso(x.d) && x.h && typeof x.h === 'object' && x.d <= today && (utc(today) - utc(x.d)) / DAY_MS <= 31)
    since[kind] = days.find((x) => x.d < today) || null
    if (rows.length && !days.some((x) => x.d === today)) days.push({ d: today, h: Object.fromEntries(rows.map((r) => [r.n, r.h])) })
    next[kind] = days.slice(-32)
  }
  return { kept: next, since }
}

export const usdShort = (n) => (n > 0 ? nf('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: n >= 1e12 ? 2 : 1 }).format(n) : '\u2014')
export function coinPrice(p) {
  if (!Number.isFinite(p)) return '\u2014'
  const o = p >= 1000 ? { maximumFractionDigits: 0 } : p >= 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumSignificantDigits: 4 }
  return nf('en-US', { style: 'currency', currency: 'USD', ...o }).format(p)
}
export const signPct = (x) => (Number.isFinite(x) ? `${x >= 0 ? '+' : '\u2212'}${pct(Math.abs(x) / 100)}` : '\u2014')
