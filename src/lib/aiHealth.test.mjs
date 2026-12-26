import test from 'node:test'
import assert from 'node:assert/strict'
import { aiCheck, aiState, noteAi, waitIn } from './aiHealth.mjs'

const MIN = 60000
const T = Date.parse('2026-06-30T10:00:00Z')
const limit = (model, wait) => `rate_limit_exceeded Rate limit reached for model \`${model}\` on requests per day (RPD): Limit 1000, Used 1000, Requested 1. Please try again in ${wait}.`

test('nothing is claimed until a call has shown it', () => {
  assert.equal(aiState(T), null)
  assert.deepEqual(aiCheck(T), { status: 'unknown', detail: 'not tested' })
})

test('an answer counts for ten minutes, then it goes back to not tested', () => {
  noteAi({ ok: true }, T)
  assert.equal(aiCheck(T + 9 * MIN).status, 'ok')
  assert.match(aiCheck(T).detail, /^answered \d/)
  assert.equal(aiCheck(T + 10 * MIN).status, 'unknown')
})

test('when only the backup answers, the chat works and the row says how', () => {
  noteAi({ ok: true, backup: true }, T)
  assert.equal(aiCheck(T).status, 'ok')
  assert.match(aiCheck(T).detail, /^backup answered \d/)
})

test('with every model at its limit, it stays down until the first one is back', () => {
  noteAi({ ok: false, why: `${limit('main', '14m24s')}; ${limit('backup', '6m')}` }, T)
  assert.match(aiCheck(T + 5 * MIN).detail, /^at its limit \d/)
  assert.equal(aiCheck(T + 5 * MIN).status, 'down')
  assert.equal(aiCheck(T + 6 * MIN).status, 'unknown')
})

test('a limit of a few seconds still shows for a minute, and a long one for an hour at most', () => {
  noteAi({ ok: false, why: limit('main', '7.66s') }, T)
  assert.equal(aiCheck(T + MIN - 1).status, 'down')
  assert.equal(aiCheck(T + MIN).status, 'unknown')
  noteAi({ ok: false, why: limit('main', '9h12m3s') }, T)
  assert.equal(aiCheck(T + 60 * MIN).status, 'unknown')
})

test('any other failure counts as down, for two minutes', () => {
  noteAi({ ok: false, why: 'model_decommissioned The model has been decommissioned' }, T)
  assert.match(aiCheck(T).detail, /^no answer \d/)
  assert.equal(aiCheck(T + 2 * MIN - 1).status, 'down')
  assert.equal(aiCheck(T + 2 * MIN).status, 'unknown')
})

test("Groq's waits are read in every form it uses", () => {
  assert.equal(waitIn('Please try again in 14m24s. Need more?'), 14 * MIN + 24000)
  assert.equal(waitIn('try again in 7.66s'), 7660)
  assert.equal(waitIn('try again in 1h2m3s'), 62 * MIN + 3000)
  assert.equal(waitIn('try again in 540ms'), 540)
  assert.equal(waitIn('nothing about waiting'), 0)
})
