// The maths behind the Bitcoin page (#/bitcoin): the plan's schedule, the
// ledger with first-in-first-out costs, projections, buying rules, and the
// chain of months the page draws. Plain functions, so `node --test` can check
// them. The plan itself is encrypted in bitcoinPayload.js, and where a ledger is
// kept is btcStore.mjs.

export const DAY_MS = 86400000
export const EPS = 1e-9
const pad = (n) => String(n).padStart(2, '0')
export const list = (v) => (Array.isArray(v) ? v : v ? [v] : [])
export const num = (v, d = 0) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[,\s_]/g, ''))
  return Number.isFinite(n) ? n : d
}
// Reads an amount the way people type one: "₹12,345", "$250", "0.025", "-20".
// Blank or unreadable is NaN, never zero.
export function readAmount(v) {
  const s = String(v ?? '').replace(/rs\.?|inr|usd|btc|[₹$,\s_]/gi, '').replace(/^\u2212/, '-')
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN
}
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)
export const fill = (text, vars) => String(text || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''))
export const pick = (obj, path) => String(path || '').split('.').filter(Boolean).reduce((o, k) => (o == null ? o : o[k]), Array.isArray(obj) ? obj[0] : obj)

// ── Dates (calendar maths on whole UTC days and on month indexes) ─────────
export const localIso = (t = new Date()) => `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
export const utc = (iso) => Date.parse(`${iso}T00:00:00Z`)
export const isIso = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(utc(v))
export const isYm = (v) => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v)
export const ymOf = (iso) => String(iso).slice(0, 7)
export const ymIndex = (ym) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1
const ymFrom = (i) => `${Math.floor(i / 12)}-${pad((i % 12) + 1)}`
export const ymAdd = (ym, n) => ymFrom(ymIndex(ym) + n)
export const fmtYm = (ym, month = 'short') => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 1))
  .toLocaleDateString('en-GB', { month, year: 'numeric', timeZone: 'UTC' })
export const fmtDate = (iso, opts) => (isIso(iso) ? new Date(utc(iso)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC', ...opts }) : '')
const fyOf = (iso, startMonth = 4) => { const y = Number(iso.slice(0, 4)); return Number(iso.slice(5, 7)) >= startMonth ? y : y - 1 }

// ── Number formats ───────────────────────────────────────────────────────
const fmts = new Map()
export function nf(locale, opts) {
  const k = `${locale}|${JSON.stringify(opts)}`
  if (!fmts.has(k)) fmts.set(k, new Intl.NumberFormat(locale, opts))
  return fmts.get(k)
}
export function money(n, c, { compact = false, cents = false, always = false } = {}) {
  if (!Number.isFinite(n) || !c) return '—'
  const abs = Math.abs(n)
  const opts = { style: 'currency', currency: c.code, minimumFractionDigits: 0, maximumFractionDigits: cents || abs < 100 ? 2 : 0 }
  if (compact && abs >= (always ? 1000 : c.compactFrom || 10000)) Object.assign(opts, { notation: 'compact', maximumFractionDigits: abs >= 1e6 && abs < 1e9 ? 2 : 1 })
  try { return nf(c.locale || 'en-US', opts).format(n) } catch { return `${c.sym || ''}${Math.round(n)}` }
}
export const signed = (n, c, o) => (Math.abs(n) < 0.005 ? money(0, c, o) : `${n > 0 ? '+' : '−'}${money(Math.abs(n), c, o)}`)
export const qty = (n, dp = 8) => (Number.isFinite(n) ? nf('en-US', { minimumFractionDigits: 0, maximumFractionDigits: dp }).format(Math.abs(n) < 1e-12 ? 0 : n) : '—')
export const pct = (x, dp = 1) => (Number.isFinite(x) ? `${(x * 100).toFixed(dp).replace(/\.0+$/, '')}%` : '—')

// ── Plan maths ───────────────────────────────────────────────────────────
// The starting stack. The plan file can list it as on-chain lots, each costed
// at the price when it arrived; entering the actual total paid in Settings
// scales every lot's cost to match. Otherwise it is one lot from the starting
// units and amount.
function openingOf(data, d, o, v, openBase) {
  const sum = (xs, k) => xs.reduce((t, x) => t + x[k], 0)
  const chain = list(d.openLots).filter((x) => x && isIso(x.d) && num(x.u) > 0)
    .map((x) => ({ d: x.d, u: num(x.u), p: num(x.p), b: Math.max(0, num(x.b)), l: Math.max(0, num(x.l)), tx: typeof x.tx === 'string' ? x.tx : '' }))
    .sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0))
  if (chain.length) {
    const est = sum(chain, 'l')
    const costSet = o.openLocal !== undefined && o.openLocal !== null && o.openLocal !== '' && Number.isFinite(Number(o.openLocal))
    const paid = costSet ? Math.max(0, Number(o.openLocal)) : est
    const k = est > 0 ? paid / est : 1
    const off = o.openOff === true || o.openUnits === 0
    return {
      onChain: true, costSet, openOff: off, openCount: chain.length, openUnits: sum(chain, 'u'), openLocal: paid, openLocalEst: est, openWhere: 'wallet',
      openLots: off ? [] : chain.map((x) => ({ ...x, b: x.b * k, l: x.l * k, src: costSet ? 'entered' : 'estimate' })),
    }
  }
  const u = Math.max(0, v('openUnits'))
  const l = Math.max(0, v('openLocal', openBase * num(data.meta?.seed?.fx, 1)))
  return {
    onChain: false, costSet: false, openOff: false, openCount: 0, openUnits: u, openLocal: l, openLocalEst: l,
    openWhere: (o.openWhere || d.openWhere) === 'wallet' ? 'wallet' : 'exchange',
    openLots: u > EPS ? [{ d: '', u, p: 0, b: openBase, l, tx: '', src: 'settings' }] : [],
  }
}

// Plan settings come from the plan file; anything saved in st.plan overrides.
export function planOf(data, st) {
  const d = data.plan || {}
  const o = (st && st.plan) || {}
  const v = (k, dflt = 0) => {
    const x = o[k]
    return x !== undefined && x !== null && x !== '' && Number.isFinite(Number(x)) ? Number(x) : num(d[k], dflt)
  }
  const openBase = Math.max(0, v('openBase'))
  const open = openingOf(data, d, o, v, openBase)
  return {
    start: isYm(o.start) ? o.start : isYm(d.start) ? d.start : ymOf(localIso()),
    years: Math.max(1, Math.round(num(d.years, 10))),
    openBase, ...open, openCost: open.openLots.reduce((t, x) => t + x.b, 0),
    monthly: Math.max(0, v('monthly')), step: v('step'), every: clamp(Math.round(v('every', 12)), 1, 120), cap: Math.max(0, v('cap')),
    target: Math.max(0, v('target')), threshold: Math.max(0, v('threshold')), capMonths: Math.max(0, v('capMonths', 6)),
    surcharge: Math.max(0, v('surcharge')),
    tax: num(d.tax?.rate) * (1 + Math.max(0, v('surcharge'))) * (1 + num(d.tax?.cess)),
  }
}

// The monthly amount for month k (0 = the first plan month): stepped up every
// `every` months, never past `cap` when one is set.
export const monthlyAt = (p, k) => {
  const m = num(p.monthly) * Math.pow(1 + num(p.step), Math.floor(Math.max(0, k) / Math.max(1, p.every || 12)))
  return p.cap > 0 ? Math.min(p.cap, m) : m
}
export function plannedThrough(p, k) {
  let s = 0
  for (let i = 0; i <= Math.min(k, p.years * 12 - 1); i++) s += monthlyAt(p, i)
  return s
}
// The next step-up after month k: when, to how much, and whether it's the last.
// Null once there are none to come, because of the limit or the plan's end.
export function nextStep(p, k) {
  const up = (i) => i < p.years * 12 && monthlyAt(p, i) > monthlyAt(p, i - 1) + 0.005
  const at = (Math.floor(Math.max(0, k) / p.every) + 1) * p.every
  return up(at) ? { ym: ymAdd(p.start, at), amount: monthlyAt(p, at), last: !up(at + p.every) } : null
}
// The month (0 = the first) the step-ups reach the limit, or null if they never do.
export function limitAt(p) {
  for (let k = 0; p.cap > 0 && k < p.years * 12; k += p.every) if (monthlyAt(p, k) >= p.cap) return k
  return null
}

// Grows `open` and the contributions at the monthly rate equivalent to `rate`
// a year. Money lands at each month's end and `extra` at each year's end.
// With `run` longer than `years`, nothing new goes in after `years`.
export function simulate({ open = 0, monthly = 0, step = 0, every = 12, cap = 0, years = 1, run, rate = 0, extra = 0 }) {
  const i = Math.pow(1 + rate, 1 / 12) - 1
  const total = Math.max(years, run || 0)
  const P = { monthly, step, every, cap }
  let v = open
  let paid = open
  const pts = [{ v, paid }]
  for (let k = 0; k < total * 12; k++) {
    const m = k < years * 12 ? monthlyAt(P, k) : 0
    v = v * (1 + i) + m
    paid += m
    if ((k + 1) % 12 === 0) {
      if (k < years * 12) { v += extra; paid += extra }
      pts.push({ v, paid })
    }
  }
  return pts
}
const finalOf = (a) => { const pts = simulate(a); return pts[pts.length - 1] }
function bisect(f, target, lo, hi) {
  for (let n = 0; n < 90; n++) {
    const mid = (lo + hi) / 2
    if (f(mid) < target) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}
// The yearly rate that reaches `target`; 0 when contributions alone do, NaN when out of reach.
export function rateNeeded(a, target) {
  if (finalOf({ ...a, rate: 0 }).v >= target) return 0
  if (finalOf({ ...a, rate: 5 }).v < target) return NaN
  return bisect((r) => finalOf({ ...a, rate: r }).v, target, 0, 5)
}
export function crossYear(a, target, max = 40) {
  const pts = simulate({ ...a, run: max })
  const y = pts.findIndex((q) => q.v >= target)
  return y < 0 ? null : y
}

// Buying rules by distance from the high: the row a drawdown falls in.
export const zoneOf = (ladder, dd) => list(ladder).reduce((z, r, i) => (dd >= num(r.from) - EPS ? i : z), 0)
// Reserve tranches still armed up to the current zone, taken in order.
export function deployPlan(ladder, zone, reserve, used = {}) {
  let left = Math.max(0, reserve)
  let total = 0
  const steps = []
  for (let i = 1; i <= zone && i < list(ladder).length; i++) {
    if (used[i]) continue
    const amt = left * clamp(num(ladder[i].deploy), 0, 1)
    steps.push({ i, amt })
    total += amt
    left -= amt
  }
  return { total, steps }
}
export function splitFor(p, ladder, zone, reserve, monthly) {
  const row = list(ladder)[zone] || {}
  let core = num(row.core, 1)
  let res = num(row.reserve, 0)
  const cap = p.capMonths * monthly
  const capped = res > 0 && cap > 0 && reserve >= cap - 0.5
  if (capped) { core += res; res = 0 }
  return { core: monthly * core, res: monthly * res, capped, cap }
}

// ── Ledger maths ─────────────────────────────────────────────────────────
// Entries: buy, sell, out (exchange → own wallet), in (wallet → exchange) and
// res (cash set aside for the reserve). Amounts are in the base or local
// currency with the local-per-base rate of the day, so both are always known.
// The starting stack from the plan settings is the first, oldest lot.
export const KINDS = ['buy', 'sell', 'out', 'in', 'res']
export function cleanEntry(e) {
  return {
    id: String(e.id || uid()), k: KINDS.includes(e.k) ? e.k : 'buy', d: isIso(e.d) ? e.d : localIso(),
    u: Math.max(0, num(e.u)), c: e.c === 'base' ? 'base' : 'local', a: num(e.a), f: Math.max(0, num(e.f)), x: Math.max(0, num(e.x)),
    r: e.k === 'buy' && !!e.r, t: Math.max(0, num(e.t)), nf: Math.max(0, num(e.nf)), v: String(e.v || '').slice(0, 80), n: String(e.n || '').slice(0, 300),
  }
}
export const inBase = (e, amt) => (e.c === 'base' ? amt : e.x > 0 ? amt / e.x : 0)
const inLocal = (e, amt) => (e.c === 'local' ? amt : amt * e.x)

export function book(entries, { tax, start, fyStart, opening }) {
  const sorted = entries.map((e, i) => ({ e, i })).sort((a, b) => (a.e.d < b.e.d ? -1 : a.e.d > b.e.d ? 1 : a.i - b.i)).map((o) => o.e)
  const lots = []
  const months = {}
  const fys = {}
  const sells = {}
  const problems = []
  const startIdx = ymIndex(start)
  const first = opening ? list(opening.lots).filter((x) => x && x.u > EPS) : []
  const open = first.length ? {
    u: first.reduce((t, x) => t + x.u, 0), b: first.reduce((t, x) => t + x.b, 0), l: first.reduce((t, x) => t + x.l, 0), where: opening.where, lots: first,
  } : null
  let units = open ? open.u : 0
  let cold = open && open.where === 'wallet' ? open.u : 0
  let reserve = 0
  let investB = open ? open.b : 0
  let investL = open ? open.l : 0
  let contrib = 0
  let since = 0
  for (const x of first) lots.push({ u: x.u, b: x.b, l: x.l })
  const take = (q) => {
    let need = q
    let b = 0
    let l = 0
    while (need > EPS && lots.length) {
      const lot = lots[0]
      const part = Math.min(need, lot.u)
      const share = part / lot.u
      b += lot.b * share
      l += lot.l * share
      lot.u -= part
      lot.b -= lot.b * share
      lot.l -= lot.l * share
      need -= part
      if (lot.u <= EPS) lots.shift()
    }
    return { b, l }
  }
  for (const e of sorted) {
    const ym = ymOf(e.d)
    const mo = months[ym] || (months[ym] = { core: 0, res: 0, dep: 0, sold: 0, bought: 0 })
    const pre = ymIndex(ym) < startIdx
    if (e.k === 'buy') {
      const cb = inBase(e, e.a + e.f)
      const cl = inLocal(e, e.a + e.f)
      units += e.u
      lots.push({ u: e.u, b: cb, l: cl })
      investB += cb
      investL += cl
      mo.bought += e.u
      if (e.r) { reserve -= cb; mo.dep += cb } else {
        mo.core += cb
        contrib += cb
        if (!pre) since += cb
      }
    } else if (e.k === 'res') {
      const rb = inBase(e, e.a)
      reserve += rb
      mo.res += rb
      contrib += rb
      if (!pre) since += rb
    } else if (e.k === 'sell') {
      const q = Math.min(e.u, Math.max(0, units - cold))
      if (e.u - q > EPS) problems.push({ id: e.id, d: e.d, k: 'oversell' })
      const cost = take(q)
      units -= q
      const share = e.u > 0 ? q / e.u : 0
      const proceedsL = inLocal(e, e.a) * share
      const gainL = proceedsL - cost.l
      const taxL = gainL > 0 ? gainL * tax : 0
      const fy = fyOf(e.d, fyStart)
      const Y = fys[fy] || (fys[fy] = { fy, units: 0, proceeds: 0, cost: 0, gains: 0, losses: 0, tax: 0, tds: 0, n: 0 })
      Y.units += q
      Y.proceeds += proceedsL
      Y.cost += cost.l
      if (gainL > 0) Y.gains += gainL
      else Y.losses -= gainL
      Y.tax += taxL
      Y.tds += e.t
      Y.n += 1
      sells[e.id] = { q, proceedsL, costL: cost.l, gainL, taxL, gainB: inBase(e, e.a) * share - cost.b, fy }
      mo.sold += inBase(e, e.a) * share
    } else if (e.k === 'out' || e.k === 'in') {
      const from = e.k === 'out' ? Math.max(0, units - cold) : Math.max(0, cold)
      const q = Math.min(e.u, from)
      if (e.u - q > EPS) problems.push({ id: e.id, d: e.d, k: 'overmove' })
      const fee = Math.min(e.nf, q)
      take(fee)
      units -= fee
      cold += e.k === 'out' ? q - fee : -q
    }
  }
  if (reserve < -0.5) problems.push({ id: '', d: '', k: 'reserve' })
  const basisB = lots.reduce((s, l) => s + l.b, 0)
  const basisL = lots.reduce((s, l) => s + l.l, 0)
  units = Math.max(0, units)
  cold = clamp(cold, 0, units)
  return {
    units, cold, exch: Math.max(0, units - cold), reserve, investB, investL, basisB, basisL, contrib, since, months,
    open, putIn: (open ? open.b : 0) + contrib,
    fys: Object.values(fys).sort((a, b) => b.fy - a.fy), sells, problems, count: entries.length, has: entries.length > 0 || !!open,
  }
}

// ── Price ────────────────────────────────────────────────────────────────
// The price to use right now: live, else your own, else the last saved one,
// else the plan's reference. The high is the best one known.
export function quoteOf(live, st, seed = {}) {
  const has = num(live.price) > 0
  const manual = st.manual
  const cached = st.quote
  let q
  if (has && live.status !== 'error') q = { src: 'live', price: live.price, local: live.local, fx: live.fx, at: live.at, change: live.change }
  else if (manual) q = { src: 'manual', price: num(manual.price), fx: num(manual.fx), at: num(manual.at) }
  else if (has) q = { src: 'cached', price: live.price, local: live.local, fx: live.fx, at: live.at }
  else if (cached) q = { src: 'cached', price: num(cached.price), local: num(cached.local), fx: num(cached.fx), at: num(cached.at) }
  else q = { src: 'seed', price: num(seed.price), local: num(seed.local), fx: num(seed.fx), at: utc(seed.at) || 0 }
  if (!(q.fx > 0)) q.fx = num(live.fx) || num(cached?.fx) || num(seed.fx) || 1
  if (!(q.local > 0)) q.local = q.price * q.fx
  const high = [
    { v: num(seed.high), at: seed.highAt },
    { v: num(live.high), at: live.highAt },
    { v: num(cached?.high), at: cached?.highAt },
    { v: num(st.cycle?.high), at: st.cycle?.at },
  ].reduce((a, b) => (b.v > a.v ? b : a), { v: 0, at: '' })
  return { ...q, high: high.v, highAt: high.at || '', dd: high.v > 0 ? clamp(1 - q.price / high.v, 0, 1) : 0, failed: live.status === 'error' }
}

// ── The yearly review ────────────────────────────────────────────────────
// A checklist for one month of every year, ticked off by calendar year. A day
// belongs to the review coming up or, for a month afterwards, the one just gone.
export const reviewOf = (data) => Object.values(data.sections || {}).flat().find((b) => b && b.type === 'checklist' && b.per === 'year')
export const tickKey = (b, item, year) => (b.per === 'year' ? `${b.id}:${year}:${item}` : `${b.id}:${item}`)
export function reviewYear(month, day) {
  const i = ymIndex(ymOf(day)) - 1
  return Math.floor((i + (month + 11 - (i % 12)) % 12) / 12)
}
// Which year's review to show today, and whether it's due. One from before the
// plan never is.
export function reviewNow(b, p, today) {
  const now = monthIndex(p, today)
  const year = reviewYear(b.month, today)
  const at = year * 12 + b.month - 1 - ymIndex(p.start)
  if (at <= 0) return { year: now > at ? year + 1 : year, due: false }
  const last = Math.floor((ymIndex(p.start) + p.years * 12 - b.month) / 12)
  return { year: Math.min(year, last), due: now >= at && year <= last }
}

// ── Where the plan is up to ──────────────────────────────────────────────
export const monthIndex = (p, today) => ymIndex(ymOf(today)) - ymIndex(p.start)
// What should have gone in by month k: whatever went in before the plan began
// (the starting stack and any earlier buys), plus the plan's contributions.
export const before = (bk) => bk.putIn - bk.since
export const plannedTo = (p, k, bk) => before(bk) + (k > 0 ? plannedThrough(p, Math.min(k, p.years * 12) - 1) : 0) + (k >= 0 && k < p.years * 12 ? monthlyAt(p, k) : 0)
export const planArgs = (p) => ({ open: p.openBase, monthly: p.monthly, step: p.step, every: p.every, cap: p.cap, years: p.years })
export const endYear = (p, y) => String(Number(ymAdd(p.start, y * 12 - 1).slice(0, 4)))

export const UNIT_KINDS = ['buy', 'sell', 'out', 'in']
export const MONEY_KINDS = ['buy', 'sell', 'res']
const csvCell = (v, text) => {
  let s = v === undefined || v === null ? '' : String(v)
  if (text && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export function toCsv(entries, bk, data) {
  const fyStart = num(data.plan.tax?.fyStart, 4)
  const head = ['date', 'type', 'units', 'currency', 'amount', 'fee', 'rate_local_per_base', 'amount_base', 'amount_local', 'price_base', 'price_local',
    'from_reserve', 'network_fee_units', 'tax_deducted_local', 'where', 'note', 'tax_year', 'cost_local_fifo', 'gain_local', 'est_tax_local']
  const cur = data.meta.cur
  const rows = [...entries].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)).map((e) => {
    const s = bk.sells[e.id]
    const m = MONEY_KINDS.includes(e.k)
    const fy = fyOf(e.d, fyStart)
    return [
      e.d, e.k, UNIT_KINDS.includes(e.k) ? e.u : '', m ? (e.c === 'base' ? cur.base.code : cur.local.code) : '', m ? e.a : '', e.f || '', m ? e.x : '',
      m ? inBase(e, e.a).toFixed(2) : '', m ? inLocal(e, e.a).toFixed(2) : '',
      m && e.u > 0 ? (inBase(e, e.a) / e.u).toFixed(2) : '', m && e.u > 0 ? (inLocal(e, e.a) / e.u).toFixed(2) : '',
      e.r ? 'yes' : '', e.nf || '', e.t || '', csvCell(e.v, true), csvCell(e.n, true), `${fy}-${String((fy + 1) % 100).padStart(2, '0')}`,
      s ? s.costL.toFixed(2) : '', s ? s.gainL.toFixed(2) : '', s ? s.taxL.toFixed(2) : '',
    ].map((v, i) => (i === 14 || i === 15 ? v : csvCell(v))).join(',')
  })
  const o = bk.open
  const why = {
    estimate: 'cost estimated at the price in the hour it arrived',
    entered: 'cost scaled to the total entered in Settings',
    settings: 'starting stack from plan settings; log the original purchases for tax records',
  }
  const first = o ? o.lots.map((x) => [
    x.d, 'opening', x.u, cur.base.code, x.b.toFixed(2), '', x.b > 0 ? (x.l / x.b).toFixed(4) : '', x.b.toFixed(2), x.l.toFixed(2),
    (x.b / x.u).toFixed(2), (x.l / x.u).toFixed(2), '', '', '', o.where,
    csvCell(x.tx ? `on-chain transaction ${x.tx}; ${why[x.src]}` : why.settings, true), '', '', '', '',
  ].map((v, i) => (i === 15 ? v : csvCell(v))).join(',')) : []
  return [head.join(','), ...first, ...rows].join('\r\n')
}

// ── What's due ───────────────────────────────────────────────────────────
// Things to do now, most pressing first. The page puts them into words.
export function dueItems({ data, st, p, bk, qt, zone, today }) {
  const out = []
  const ym = ymOf(today)
  const k = ymIndex(ym) - ymIndex(p.start)
  const K = p.years * 12
  if (k >= 0 && k < K) {
    const target = monthlyAt(p, k)
    const m = bk.months[ym] || {}
    const got = (m.core || 0) + (m.res || 0)
    if (got < target - 0.5) out.push({ id: 'buy', amount: target - got })
  }
  const dep = deployPlan(data.plan.ladder, zone, bk.reserve, st.cycle?.used || {})
  if (dep.total >= 1) out.push({ id: 'deploy', amount: dep.total })
  const exchV = bk.exch * qt.price
  if (p.threshold > 0 && exchV >= p.threshold) out.push({ id: 'cold', amount: exchV })
  if (bk.problems.length) out.push({ id: 'problems', n: bk.problems.length })
  const review = reviewOf(data)
  if (review) {
    const { year, due } = reviewNow(review, p, today)
    if (due && list(review.items).some((it) => !st.ticks[tickKey(review, it.id, year)])) out.push({ id: 'review', year })
  }
  if (bk.count && (!st.backupAt || Date.now() - st.backupAt > 30 * DAY_MS)) out.push({ id: 'backup', first: !st.backupAt })
  return out
}

// ── The chain ────────────────────────────────────────────────────────────
// Every month of the plan as a block. `btc`, `cash` and `dep` are what was
// bought, set aside, and bought from the reserve, as shares of what was due, so
// the page can show a month as part full, full or over. Only the first two
// count towards the month, the same as everywhere else on the page.
export function monthsOf(p, bk, today) {
  const start = ymIndex(p.start)
  const now = monthIndex(p, today)
  return Array.from({ length: p.years * 12 }, (_, k) => {
    const ym = ymFrom(start + k)
    const m = bk.months[ym] || {}
    const due = monthlyAt(p, k)
    const got = (m.core || 0) + (m.res || 0)
    const share = (amt) => (amt > 0.005 ? (due > 0 ? amt / due : 1) : 0)
    return {
      k, ym, due, got, core: m.core || 0, res: m.res || 0, dep: m.dep || 0, sold: m.sold || 0, units: m.bought || 0,
      done: got > 0 && got >= due - 0.5, when: k < now ? 'past' : k > now ? 'ahead' : 'now',
      fill: { btc: share(m.core), cash: share(m.res), dep: share(m.dep) },
    }
  })
}

// The plan's years, twelve blocks each. A year is finished by its total, so a
// doubled month makes up for a missed one.
export function yearsOf(p, months) {
  return Array.from({ length: p.years }, (_, i) => {
    const mine = months.slice(i * 12, i * 12 + 12)
    const due = mine.reduce((s, m) => s + m.due, 0)
    const got = mine.reduce((s, m) => s + Math.max(0, m.got), 0)
    const done = got > 0 && (got >= due - 0.5 || mine.every((m) => m.done))
    return { y: i + 1, from: mine[0].ym, to: mine[11].ym, due, got, done, share: done ? 1 : due > 0 ? Math.min(1, got / due) : 0 }
  })
}

// What came before the plan: the starting stack's transactions, then anything
// put in with an earlier date, oldest first. `part` is what it's made of, as in
// a month's `fill`: Bitcoin, cash set aside, or Bitcoin bought from that.
export function earlierOf(p, bk, entries) {
  const lots = list(bk.open?.lots).map((x) => ({ id: x.tx || `open-${x.d}-${x.u}`, d: x.d, u: x.u, b: x.b, l: x.l, p: x.p, tx: x.tx, src: x.src, part: 'btc' }))
  const mine = entries.filter((e) => (e.k === 'buy' || (e.k === 'res' && e.a > 0)) && ymIndex(ymOf(e.d)) < ymIndex(p.start))
    .map((e) => ({ id: e.id, d: e.d, u: e.u, b: inBase(e, e.a + e.f), l: inLocal(e, e.a + e.f), p: 0, tx: '', src: 'entry', part: e.k === 'res' ? 'cash' : e.r ? 'dep' : 'btc' }))
  return [...lots, ...mine].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0))
}

// Months of the plan not finished yet, counting this one until it's logged.
export const monthsLeft = (p, months, today) => {
  const k = monthIndex(p, today)
  return Math.max(0, months.length - Math.max(0, k) - (months[k]?.done ? 1 : 0))
}
