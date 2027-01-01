// Build-time generator for the price of gold and silver in India, for #/gold and
// #/wealth.
//
// Source: IBJA, the bullion dealers' association, whose rates jewellers and the RBI
// go by. They come out around noon and around five on working days. Its site sends
// no CORS header, so the page can't ask it from a browser. Every deploy asks it here
// instead, and deploy.yml has two on weekdays for it. How it's read is in
// src/lib/bullion.mjs. Only the newest rate of each metal goes into the file, and
// it's never committed. The page says whose rate it is, and which day's.
//
// Safety contract, same as the other generators here: this must never break a
// deploy, and never goes back to an older rate. When IBJA doesn't answer, what's on
// the live site stays. Without this script there's no file, and the page estimates
// the price itself.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readIbja, readRates, renewRates } from '../src/lib/bullion.mjs'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'bullion.json')
const LIVE = 'https://kranthikiran.com/bullion.json'
const IBJA = ['https://ibjarates.com/', 'https://www.ibjarates.com/']

async function get(url, ms) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(ms) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res
}
const ibja = async (url) => readIbja(await (await get(url, 30000)).text())

try {
  console.log('gen-bullion: asking IBJA...')
  const kept = await get(LIVE, 15000).then((r) => r.json()).then(readRates).catch(() => null)
  const fresh = await ibja(IBJA[0]).catch((err) => { console.warn(`  ! IBJA: ${err.message}, trying again`); return ibja(IBJA[1]) })
    .catch((err) => { console.warn(`  ! IBJA: ${err.message}`); return null })
  const rates = renewRates(kept, fresh)
  if (!readRates(rates)) throw new Error('no rates anywhere, so the page estimates them')
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, `${JSON.stringify({ source: 'IBJA', ...rates })}\n`)
  console.log(`gen-bullion: ${Object.entries(rates).map(([metal, r]) => `${metal} ${r.gram} a gram (${r.day} ${r.part})`).join(', ')}${fresh ? '' : ', kept from the live site'}`)
} catch (err) {
  console.warn(`gen-bullion: skipped (${err.message})`)
}
