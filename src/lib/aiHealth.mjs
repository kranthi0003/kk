// Whether the AI chat works, learned from the calls the site makes anyway.
//
// Finding out by asking is too expensive: the account has a small daily
// allowance of AI requests, and a test question in every new browser session
// used it all up. A free check isn't enough either. Sending a broken request on
// purpose costs nothing, but Groq turned it away the same way after it had
// retired the model, so six features were down while the status said "up".
//
// So every real call notes what happened to it (groq.js), and until one has,
// the answer is "not tested", never "working". Opening the status panel asks
// one small question if nothing recent is known (testAi in healthChecks.js).

const KEY = 'ai_health'
const MIN = 60000
const PROOF = 10 * MIN // how long an answer counts as proof that it works
const FAULT = 2 * MIN // how long a failure counts, as many pass quickly

let note = null // the last call: { ok, backup, limit, at, until }
const listeners = new Set()

const UNIT = { h: 60 * MIN, m: MIN, s: 1000, ms: 1 }

// How long Groq asks to wait: "try again in 14m24s", or "7.66s", or "540ms".
// With both models at their limit, the first one back is the one that counts.
export function waitIn(why) {
  const waits = [...String(why).matchAll(/try again in ((?:[\d.]+(?:ms|h|m|s))+)/gi)].map(([, time]) =>
    [...time.matchAll(/([\d.]+)(ms|h|m|s)/gi)].reduce((sum, [, n, unit]) => sum + Number(n) * UNIT[unit.toLowerCase()], 0))
  return waits.length ? Math.min(...waits) : 0
}

// `backup` is true when the main model couldn't answer but the next one did,
// and `why` is the error when none of them could.
export function noteAi({ ok, backup = false, why = '' }, now = Date.now()) {
  const limit = !ok && /rate.?limit/i.test(why)
  const lasts = ok ? PROOF : limit ? Math.min(60 * MIN, Math.max(MIN, waitIn(why))) : FAULT
  note = { ok, backup, limit, at: now, until: now + lasts }
  try { sessionStorage.setItem(KEY, JSON.stringify(note)) } catch {}
  listeners.forEach((fn) => fn())
}

// The last call, or null if there hasn't been one recently enough to go on.
export function aiState(now = Date.now()) {
  if (!note) try { note = JSON.parse(sessionStorage.getItem(KEY)) } catch {}
  return note?.until > now ? note : null
}

export function onAiNote(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// The same thing as a row in the status panel.
export function aiCheck(now = Date.now()) {
  const last = aiState(now)
  if (!last) return { status: 'unknown', detail: 'not tested' }
  const at = new Date(last.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (last.ok) return { status: 'ok', detail: `${last.backup ? 'backup ' : ''}answered ${at}` }
  return { status: 'down', detail: `${last.limit ? 'at its limit' : 'no answer'} ${at}` }
}
