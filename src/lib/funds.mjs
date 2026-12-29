// Mutual fund prices for the Wealth page (#/wealth). AMFI publishes every fund's
// official price each evening in one big text file. Browsers can't ask for it, so
// scripts/gen-funds.mjs does at every deploy, and writes public/funds.json. That
// has every direct growth plan, so it says nothing about which ones anyone holds.
// Plain functions, so `node --test` can check them.
import { isIso, list, utc } from './btcLedger.mjs'

const DAY = 86400000
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
function dayOf(text) {
  const [, d, m, y] = String(text).trim().match(/^(\d{1,2})-([a-z]{3})[a-z]*-(\d{4})$/i) || []
  const day = `${y}-${String(MONTHS.indexOf(m?.toLowerCase()) + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  return isIso(day) ? day : ''
}
const apart = (a, b) => (utc(a) - utc(b)) / DAY
const newestOf = (funds) => funds.reduce((m, f) => (f.day > m ? f.day : m), '')

// Names carry notes about what a fund used to be called, or how many of its bonds
// were set aside. They all come last.
const tidy = (name) => name.replace(/\(\s*(formerly|erstwhile|existing|no\. of|the scheme has)\b.*$/i, '').replace(/\s+/g, ' ').trim()

// AMFI's file as [{ code, name, price, day }]: direct plans that keep what they
// earn, and are still going. Throws if it isn't that file.
export function readAmfi(text) {
  const rows = String(text).split(/\r?\n/).map((line) => line.split(';').map((cell) => cell.trim()))
  const head = rows.find((r) => /^scheme code$/i.test(r[0]))
  const at = (name) => head.findIndex((cell) => name.test(cell))
  if (!head || at(/^net asset value$/i) < 0) throw new Error("not AMFI's price file")
  const [NAME, PLAN, OPTION, PRICE, ON] = [at(/^scheme name$/i), at(/^plan$/i), at(/^option$/i), at(/^net asset value$/i), at(/^date$/i)]
  const isin = (cell) => /^INF/.test(cell)
  // Before the plan and the option had columns of their own, they were in the name.
  const all = rows.filter((r) => /^\d+$/.test(r[0]) && r.length === head.length).map((r) => ({
    code: r[0], full: r[NAME], name: tidy(r[NAME]), price: Number(r[PRICE]), day: dayOf(r[ON]), plan: PLAN < 0 ? r[NAME] : r[PLAN],
    option: OPTION < 0 ? r[NAME] : r[OPTION], own: isin(r[1]), paysOut: isin(r[2]),
  })).filter((f) => /direct/i.test(f.plan) && (!f.option || /growth|cumulative/i.test(f.option)) && !/unclaimed/i.test(f.option + f.full) && f.price > 0 && f.day)
  const newest = newestOf(all)
  const going = all.filter((f) => apart(newest, f.day) <= 45)
  // Of two with one name, the one without a code for new units is money nobody
  // claimed, and one with a second code pays out, whatever its label says.
  const rivals = new Map()
  for (const f of going) rivals.set(f.name, [...(rivals.get(f.name) || []), f])
  return [...rivals.values()].flatMap((same) => {
    const real = same.filter((f) => f.own && !f.paysOut)
    const kept = (same.length > 1 && real.length ? real : same)
      .map((f) => ({ ...f, special: f.option.replace(/\b(direct|growth|cumulative|option|plan)\b|[-()]/gi, ' ').replace(/\s+/g, ' ').trim() }))
    const plain = kept.filter((f) => !f.special).length
    return kept.map(({ code, name, special, price, day }) => ({ code, name: kept.length < 2 || (!special && plain === 1) ? name : `${name} (${special || code})`, price, day }))
  })
}

// The newest prices joined with the ones from before. A fund that's gone from the
// file keeps its last price for a year. A price that moved by a third in a few
// days is more likely a mistake than a market, so it has to stand for a week.
const JUMP = Math.log(1.35)
export function renewFunds(kept, fresh) {
  const out = new Map(kept.map((f) => [f.code, f]))
  const odd = []
  for (const f of fresh) {
    const was = out.get(f.code)
    if (was && was.day > f.day) continue
    if (was && Math.abs(Math.log(f.price / was.price)) > JUMP && apart(f.day, was.day) < 7) { odd.push([was, f]); continue }
    out.set(f.code, f)
  }
  const newest = newestOf([...out.values()])
  const funds = [...out.values()].filter((f) => apart(newest, f.day) <= 366).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.code < b.code ? -1 : 1))
  return { funds, odd }
}

// public/funds.json: most prices are from the same day, so only others say theirs.
export function writeFunds(funds, at = new Date()) {
  const day = newestOf(funds)
  return JSON.stringify({ generated: at.toISOString(), source: 'AMFI', day, funds: funds.map((f) => [f.code, f.name, f.price, ...(f.day === day ? [] : [f.day])]) })
}
// The file as a map from a fund's code to { code, name, price, day }, or null when
// there's nothing in it.
export function readFunds(j) {
  const all = list(j?.funds).filter((f) => Array.isArray(f) && f[0] && f[2] > 0 && isIso(f[3] || j.day)).map(([code, name, price, day = j.day]) => [String(code), { code: String(code), name: String(name), price, day }])
  return all.length ? new Map(all) : null
}

// The funds that match what's typed. Every word has to be in the name, "flexicap"
// finds "Flexi Cap", and whole words and names that start with it come first.
export function findFunds(funds, typed, most = 8) {
  const words = String(typed).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !['fund', 'direct', 'growth', 'plan'].includes(w))
  if (!funds || !words.length) return []
  const found = []
  for (const f of funds.values()) {
    if (f.code === words[0]) return [f]
    const name = ` ${f.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ')}`
    const run = name.replace(/ /g, '')
    if (!words.every((w) => name.includes(` ${w}`) || (w.length > 3 && run.includes(w)))) continue
    const parts = words.filter((w) => !`${name} `.includes(` ${w} `)).length
    found.push([parts, name.startsWith(` ${words[0]}`) ? 0 : 1, f.name.length, f])
  }
  return found.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).slice(0, most).map((x) => x[3])
}
