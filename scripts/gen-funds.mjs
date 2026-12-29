// Build-time generator for the mutual fund prices on #/wealth: the last one of
// every direct growth plan in India.
//
// Source: AMFI, the funds' own association, which publishes every price each
// evening. It sends no CORS header, so the page can't ask it from a browser. Every
// deploy and the daily one ask it here instead. How it's read, and which prices are
// believed, is in src/lib/funds.mjs. All the plans are in the file, never a list of
// the ones someone holds.
//
// Safety contract, same as the other generators here: this must never break a
// deploy. It also never goes back to older prices. A fund that isn't in the answer
// stays as it is on the live site or in the committed snapshot, whichever is newer,
// and every price carries its day, so the page can say how old it is.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readAmfi, readFunds, renewFunds, writeFunds } from '../src/lib/funds.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'dist', 'funds.json')
const SNAPSHOT = join(ROOT, 'public', 'funds.json')
const LIVE = 'https://kranthikiran.com/funds.json'
const AMFI = ['https://portal.amfiindia.com/spages/NAVAll.txt', 'https://www.amfiindia.com/spages/NAVAll.txt']

async function get(url, ms) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(ms) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res
}
const amfi = async (url) => readAmfi(await (await get(url, 45000)).text())

try {
  console.log('gen-funds: pulling prices...')
  const read = () => { try { return JSON.parse(readFileSync(SNAPSHOT, 'utf8')) } catch { return null } }
  const olds = [read(), await get(LIVE, 15000).then((r) => r.json()).catch(() => null)].map((j) => [...(readFunds(j)?.values() || [])])
  const kept = renewFunds(...olds).funds
  const fresh = await amfi(AMFI[0]).catch((err) => { console.warn(`  ! AMFI: ${err.message}, trying its other address`); return amfi(AMFI[1]) })
    .catch((err) => { console.warn(`  ! AMFI: ${err.message}`); return [] })
  const { funds, odd } = renewFunds(kept, fresh)
  for (const [was, now] of odd) console.warn(`  ! ${was.name}: ${was.price} on ${was.day}, then ${now.price} on ${now.day}. Keeping the first for now`)
  if (!funds.length) throw new Error('no prices anywhere')

  const text = writeFunds(funds)
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, text)
  writeFileSync(SNAPSHOT, text) // keeps the committed fallback useful
  console.log(`gen-funds: ${funds.length} funds, ${fresh.length} from AMFI, newest ${JSON.parse(text).day}`)
} catch (err) {
  console.warn(`gen-funds: skipped (${err.message}); keeping committed snapshot`)
}
