// Centralized Groq API proxy — routes through Supabase Edge Function
// This keeps the API key server-side (never exposed to the browser)
//
// The model is named here and nowhere else. The terminal, the meme
// generator, stranger chat and the collab editor run through this one
// function, and none of them pass a model of their own. The site agent at
// #/ask and the AI twin use the function at the bottom of this file instead:
// the agent calls tools, and the twin must answer only from its own memory,
// which compound-mini's web search would undermine. Their models are named
// here too.
//
// That turned out to matter. Groq decommissioned llama-3.1-8b-instant and
// all six broke at once, quietly: the proxy still answers 200 with an
// error object in the body, so nothing looked wrong from the outside.
//
// Picking the replacement was less obvious than it sounds, because this
// account can reach very few models and each family has a catch:
//
//   groq/compound-*     work, but they're agentic wrappers that call
//                       gpt-oss-120b underneath, so they inherit its rate
//                       limit. Fine for one person, not for a public page.
//   openai/gpt-oss-*    reasoning models. Left alone they spend the whole
//                       token budget thinking and return content: "" at
//                       the 150–350 limits these features use, which reads
//                       as the assistant replying with nothing. With
//                       reasoning_effort low they answer normally.
//   allam-2-7b          answers in Arabic.
//
// So: gpt-oss-20b with the reasoning kept short, and compound-mini behind
// it. Anything that suggests the model rather than the request is at fault
// — retired, rate limited, or an empty answer — retries once on the other
// one, and whichever works is remembered for the rest of the session.

import { SUPABASE_URL, SUPABASE_KEY as SUPABASE_ANON_KEY } from './supabase'
import { noteAi } from './aiHealth.mjs'

const PRIMARY = 'openai/gpt-oss-20b'
const FALLBACK = 'groq/compound-mini'

// Only the gpt-oss family accepts this, and the others reject the whole
// request if it's present.
const wantsReasoningEffort = (model) => /gpt-oss/.test(model)

// Faults a different model would actually fix, as opposed to a malformed
// request, which it would not.
const SWITCHABLE = /model_not_found|model_decommissioned|does not exist|rate.?limit/i

let active = null // the model known to work this session

async function call(model, messages, max_tokens, temperature, extra = {}, signal) {
  const body = { model, max_tokens, temperature, messages, ...extra }
  if (wantsReasoningEffort(model)) body.reasoning_effort = 'low'

  const res = await fetch(`${SUPABASE_URL}/functions/v1/groq-proxy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
    signal,
  })

  if (!res.ok) throw new Error(`Proxy error: ${res.status}`)
  return res.json()
}

// The status page is about the chat, which asks the main model first, so an
// answer from that one here proves the chat works too. Anything else doesn't
// say: the chat has a different backup.
const provesChat = (model) => { if (model === PRIMARY) noteAi({ ok: true }) }

// A reply with no text in it is a failure however cheerfully it's returned.
const isEmpty = (data) =>
  !data?.error && !(data?.choices?.[0]?.message?.content || '').trim()

export async function groqChat(messages, { max_tokens = 150, temperature = 0.7, model } = {}) {
  const first = model || active || PRIMARY
  const data = await call(first, messages, max_tokens, temperature)

  const err = data?.error
  const switchable = err && SWITCHABLE.test(`${err.code || ''} ${err.message || ''}`)
  if (!switchable && !isEmpty(data)) {
    if (!err && !model) active = first
    if (!err) provesChat(first)
    return data
  }

  // A caller that named its own model gets the truth back rather than a
  // silent substitution.
  if (model) return data

  const spare = first === FALLBACK ? PRIMARY : FALLBACK
  const retry = await call(spare, messages, max_tokens, temperature)
  if (!retry?.error && !isEmpty(retry)) {
    active = spare
    provesChat(spare)
    return retry
  }
  // Both are unhappy — hand back whichever said something more useful.
  return retry?.error ? retry : data
}

/* ------------------------------------------------------------------ *
 * Tool calling, for the site agent at #/ask.
 *
 * The chat fallback above can't serve here: compound-* is an agent with
 * its own fixed tools and won't take ours. Both gpt-oss models do, so
 * this chain is 20b and then 120b, remembered separately from the chat
 * one so a rate limit on one feature doesn't reroute the other.
 *
 * tool_use_failed is the model writing a malformed call, which the
 * other model may well get right, so it counts as a reason to switch.
 *
 * It returns which model answered and how long it took, because the
 * page shows both. It throws only when no model could be used at all,
 * which is the agent's signal to fall back to its own router.
 * ------------------------------------------------------------------ */
const TOOL_MODELS = [PRIMARY, 'openai/gpt-oss-120b']
const TOOL_SWITCHABLE = /tool_use_failed|model_not_found|model_decommissioned|does not exist|rate.?limit|capacity|unavailable/i

let activeTool = null

export async function groqTools(messages, { tools, tool_choice = 'auto', max_tokens = 150, temperature = 0.2, signal } = {}) {
  const order = activeTool ? [activeTool, ...TOOL_MODELS.filter((m) => m !== activeTool)] : TOOL_MODELS
  const skipped = []

  for (const model of order) {
    const t0 = performance.now()
    let data
    try {
      data = await call(model, messages, max_tokens, temperature, tools ? { tools, tool_choice } : {}, signal)
    } catch (e) {
      if (e?.name === 'AbortError') throw e
      skipped.push({ model, reason: e.message })
      continue
    }
    const ms = Math.round(performance.now() - t0)

    const err = data?.error
    if (err) {
      const reason = `${err.code || ''} ${err.message || ''}`.trim()
      if (TOOL_SWITCHABLE.test(reason)) {
        skipped.push({ model, reason })
        continue
      }
      // A malformed request fails the same way on any model.
      noteAi({ ok: false, why: reason })
      const e = new Error(err.message || 'The model rejected the request')
      e.skipped = skipped
      throw e
    }

    const message = data?.choices?.[0]?.message
    if (!message?.tool_calls?.length && !(message?.content || '').trim()) {
      skipped.push({ model, reason: 'empty reply' })
      continue
    }

    activeTool = model
    noteAi({ ok: true, backup: model !== PRIMARY })
    return { data, message, model, ms, skipped }
  }

  noteAi({ ok: false, why: skipped.map((s) => s.reason).join('; ') })
  const e = new Error(skipped.map((s) => `${s.model}: ${s.reason}`).join('; ') || 'No model available')
  e.skipped = skipped
  throw e
}
