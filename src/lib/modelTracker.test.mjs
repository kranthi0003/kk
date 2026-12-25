import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fetchModelCatalog,
  getPriceChange,
  getRankMovement,
  MODEL_HISTORY_KEY,
  normalizeModelCatalog,
  readModelSnapshots,
  saveModelSnapshot,
} from './modelTracker.mjs'

function catalogItem(overrides = {}) {
  return {
    id: 'provider/model',
    name: 'Provider: Model',
    pricing: { prompt: '0.000002', completion: '0.00001' },
    context_length: 128000,
    supported_parameters: ['tools', 'reasoning'],
    ...overrides,
  }
}

test('normalizes only real comparable catalog values and keeps API rank positions', () => {
  const models = normalizeModelCatalog([
    catalogItem(),
    catalogItem({ id: 'provider/model:free' }),
    catalogItem({ id: 'provider/dynamic', pricing: { prompt: '-1', completion: null }, supported_parameters: [] }),
  ])

  assert.deepEqual(models.map(model => model.rank), [1, 3])
  assert.equal(models[0].inputPrice, 0.000002)
  assert.equal(models[0].reasoningSupported, true)
  assert.equal(models[1].inputPrice, null)
  assert.equal(models[1].outputPrice, null)
  assert.equal(models[1].reasoningSupported, false)
})

test('tracks actual popularity movement and input-price changes from a prior snapshot', () => {
  const previous = [
    { id: 'provider/model', rank: 6, latencyRank: 8, inputPrice: 0.000002 },
    { id: 'provider/other', rank: 2, latencyRank: null, inputPrice: null },
  ]
  const current = { id: 'provider/model', rank: 3, latencyRank: 4, inputPrice: 0.000001 }

  assert.deepEqual(getRankMovement(current, previous), { kind: 'up', places: 3 })
  assert.deepEqual(getRankMovement(current, previous, 'latencyRank'), { kind: 'up', places: 4 })
  assert.deepEqual(getPriceChange(current, previous), { kind: 'down', percent: -50 })
  assert.deepEqual(
    getPriceChange({ ...current, outputPrice: 0.00002 }, [{ ...previous[0], outputPrice: 0.00001 }], 'outputPrice'),
    { kind: 'up', percent: 100 }
  )
  assert.deepEqual(getRankMovement(current, null), { kind: 'no-baseline', places: null })
  assert.deepEqual(getPriceChange({ ...current, inputPrice: null }, previous), { kind: 'unavailable', percent: null })
  assert.deepEqual(
    getPriceChange(current, [{ ...previous[0], inputPrice: null }]),
    { kind: 'available', percent: null }
  )
  assert.deepEqual(
    getPriceChange({ ...current, inputPrice: 0.000001 }, [{ ...current, inputPrice: 0 }]),
    { kind: 'up', percent: null }
  )
})

test('fetches the public catalog on each call and surfaces HTTP failures', async () => {
  let requests = 0
  const urls = []
  const fetcher = async (url, options) => {
    requests += 1
    urls.push(url)
    assert.equal(options.cache, 'no-store')
    return {
      ok: true,
      headers: new Headers({ date: 'Wed, 23 Dec 2026 05:16:45 GMT' }),
      json: async () => ({
        data: url.includes('latency-low-to-high')
          ? [catalogItem()]
          : [catalogItem()],
      }),
    }
  }

  const first = await fetchModelCatalog(fetcher)
  await fetchModelCatalog(fetcher)
  assert.equal(requests, 4)
  assert.equal(first.models[0].latencyRank, 1)
  assert.ok(urls.some(url => url.includes('sort=most-popular')))
  assert.ok(urls.some(url => url.includes('sort=latency-low-to-high')))

  const withoutLatency = await fetchModelCatalog(async (url, options) => ({
    ok: !url.includes('latency-low-to-high'),
    status: 503,
    headers: new Headers(),
    json: async () => ({ data: [catalogItem()] }),
  }))
  assert.equal(withoutLatency.latencyStatus, 'unavailable')
  assert.equal(withoutLatency.models[0].latencyRank, null)

  await assert.rejects(
    fetchModelCatalog(async url => ({
      ok: !url.includes('most-popular'),
      status: 503,
      headers: new Headers(),
      json: async () => ({ data: [catalogItem()] }),
    })),
    /OpenRouter returned 503/
  )
})

test('persists only bounded browser snapshots without changing their source values', () => {
  const values = new Map()
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
  const first = { observedAt: 100, models: [{ id: 'provider/model', rank: 5, inputPrice: null }] }
  const second = { observedAt: 200, models: [{ id: 'provider/model', rank: 2, inputPrice: 0 }] }

  saveModelSnapshot(storage, first)
  saveModelSnapshot(storage, second)

  assert.equal(values.has(MODEL_HISTORY_KEY), true)
  assert.deepEqual(readModelSnapshots(storage), [first, second])
})
