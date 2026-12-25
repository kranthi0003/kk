export const MODEL_HISTORY_KEY = 'kk_model_tracker_history_v1'
export const MODEL_CATALOG_URL = 'https://openrouter.ai/api/v1/models?sort=most-popular&limit=40'
export const MODEL_LATENCY_URL = 'https://openrouter.ai/api/v1/models?sort=latency-low-to-high&limit=100'
export const MAX_TRACKED_MODELS = 12
export const MAX_MODEL_SNAPSHOTS = 30

function readPrice(value) {
  if (value == null || value === '') return null
  const price = Number(value)
  return Number.isFinite(price) && price >= 0 ? price : null
}

function readContextLength(value) {
  const length = Number(value)
  return Number.isInteger(length) && length > 0 ? length : null
}

export function normalizeModelCatalog(data) {
  if (!Array.isArray(data)) throw new Error('OpenRouter returned an invalid model list.')

  const models = []
  for (const [index, item] of data.entries()) {
    if (!item || typeof item.id !== 'string' || !item.id || typeof item.name !== 'string' || item.id.includes(':')) continue

    const inputPrice = readPrice(item.pricing?.prompt)
    const outputPrice = readPrice(item.pricing?.completion)
    const inputIsDynamic = Number(item.pricing?.prompt) < 0
    const outputIsDynamic = Number(item.pricing?.completion) < 0
    const supportedParameters = Array.isArray(item.supported_parameters) ? item.supported_parameters : null
    const reasoningSupported = supportedParameters
      ? supportedParameters.includes('reasoning')
      : null

    models.push({
      id: item.id,
      name: item.name,
      rank: index + 1,
      inputPrice,
      outputPrice,
      inputIsDynamic,
      outputIsDynamic,
      contextLength: readContextLength(item.context_length),
      reasoningSupported,
      latencyRank: null,
    })

    if (models.length === MAX_TRACKED_MODELS) break
  }

  return models
}

export async function fetchModelCatalog(fetcher = globalThis.fetch, signal) {
  if (typeof fetcher !== 'function') throw new Error('This browser does not support fetching model data.')

  const request = async url => {
    const response = await fetcher(url, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal,
    })
    if (!response.ok) throw new Error(`OpenRouter returned ${response.status}.`)
    return response.json()
  }

  const [popular, latency] = await Promise.all([
    request(MODEL_CATALOG_URL),
    request(MODEL_LATENCY_URL).catch(() => null),
  ])
  const models = normalizeModelCatalog(popular?.data)
  if (models.length === 0) throw new Error('OpenRouter returned no comparable models.')

  const latencyRanks = new Map(
    (Array.isArray(latency?.data) ? latency.data : [])
      .filter(item => typeof item?.id === 'string')
      .map((item, index) => [item.id, index + 1])
  )
  const rankedModels = models.map(model => ({
    ...model,
    latencyRank: latencyRanks.get(model.id) ?? null,
  }))
  const latencyStatus = !latency
    ? 'unavailable'
    : rankedModels.some(model => model.latencyRank != null)
      ? 'available'
      : 'no-matches'
  return {
    models: rankedModels,
    latencyStatus,
    observedAt: Date.now(),
  }
}

export function readModelSnapshots(storage) {
  const raw = storage.getItem(MODEL_HISTORY_KEY)
  if (!raw) return []

  const parsed = JSON.parse(raw)
  if (!Array.isArray(parsed)) throw new Error('Saved model history has an invalid format.')
  return parsed.filter(snapshot =>
    Number.isFinite(snapshot?.observedAt) &&
    Array.isArray(snapshot?.models) &&
    snapshot.models.every(model => typeof model?.id === 'string' && Number.isFinite(model?.rank))
  ).slice(-MAX_MODEL_SNAPSHOTS)
}

export function saveModelSnapshot(storage, snapshot) {
  const history = readModelSnapshots(storage)
  const next = [...history, snapshot].slice(-MAX_MODEL_SNAPSHOTS)
  storage.setItem(MODEL_HISTORY_KEY, JSON.stringify(next))
  return next
}

export function getRankMovement(model, previousModels, rankField = 'rank') {
  if (model[rankField] == null) return { kind: 'unavailable', places: null }
  if (!previousModels) return { kind: 'no-baseline', places: null }
  const previous = previousModels.find(item => item.id === model.id)
  if (!previous || previous[rankField] == null) return { kind: 'new-to-history', places: null }
  const places = previous[rankField] - model[rankField]
  return { kind: places > 0 ? 'up' : places < 0 ? 'down' : 'unchanged', places }
}

export function getPriceChange(model, previousModels, priceField = 'inputPrice') {
  const previous = previousModels?.find(item => item.id === model.id)
  if (!previous) return null
  const currentPrice = model[priceField]
  const previousPrice = previous[priceField]
  if (currentPrice == null && previousPrice == null) return null
  if (currentPrice == null) return { kind: 'unavailable', percent: null }
  if (previousPrice == null) return { kind: 'available', percent: null }
  if (currentPrice === previousPrice) return { kind: 'unchanged', percent: 0 }
  return {
    kind: currentPrice < previousPrice ? 'down' : 'up',
    percent: previousPrice === 0
      ? null
      : ((currentPrice - previousPrice) / previousPrice) * 100,
  }
}
