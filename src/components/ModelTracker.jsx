import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  fetchModelCatalog,
  getPriceChange,
  getRankMovement,
  readModelSnapshots,
  saveModelSnapshot,
} from '../lib/modelTracker.mjs'

function formatDateTime(timestamp) {
  if (!Number.isFinite(timestamp)) return '—'
  return new Date(timestamp).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  })
}

function formatPrice(price) {
  if (price == null) return '—'
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  }).format(price * 1_000_000)
}

function formatContext(length) {
  if (length == null) return '—'
  return `${new Intl.NumberFormat().format(length)} tokens`
}

function Movement({ movement }) {
  if (movement.kind === 'unavailable') return <span className="text-muted-foreground">—</span>
  if (movement.kind === 'no-baseline') return <span className="text-muted-foreground">No baseline</span>
  if (movement.kind === 'new-to-history') return <span className="text-muted-foreground">New in history</span>
  if (movement.kind === 'unchanged') return <span className="text-muted-foreground">No change</span>

  const rising = movement.kind === 'up'
  return (
    <span className={rising ? 'font-medium text-emerald-600 dark:text-emerald-400' : 'font-medium text-rose-600 dark:text-rose-400'}>
      {rising ? '↑' : '↓'} {Math.abs(movement.places)}
    </span>
  )
}

function PriceMovement({ change }) {
  if (!change) return <span className="text-muted-foreground">—</span>
  if (change.kind === 'unchanged') return <span className="text-muted-foreground">No change</span>
  if (change.kind === 'available') return <span className="text-muted-foreground">Now available</span>
  if (change.kind === 'unavailable') return <span className="text-muted-foreground">Now unavailable</span>
  const decreased = change.kind === 'down'
  return (
    <span className={decreased ? 'font-medium text-emerald-600 dark:text-emerald-400' : 'font-medium text-rose-600 dark:text-rose-400'}>
      {change.percent == null ? (decreased ? '↓ to free' : '↑ from free') : `${decreased ? '↓' : '↑'} ${Math.abs(change.percent).toFixed(1)}%`}
    </span>
  )
}

export default function ModelTracker({ onBack }) {
  const [models, setModels] = useState([])
  const [history, setHistory] = useState([])
  const [observedAt, setObservedAt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [stale, setStale] = useState(false)
  const [error, setError] = useState('')
  const [historyNotice, setHistoryNotice] = useState('')
  const [latencyStatus, setLatencyStatus] = useState('unavailable')
  const controllerRef = useRef(null)
  const modelsRef = useRef([])

  const refresh = useCallback(async () => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setLoading(true)
    setError('')

    try {
      const result = await fetchModelCatalog(fetch, controller.signal)
      const snapshot = {
        observedAt: result.observedAt,
        latencyStatus: result.latencyStatus,
        models: result.models,
      }
      modelsRef.current = snapshot.models
      setModels(snapshot.models)
      setObservedAt(snapshot.observedAt)
      setLatencyStatus(result.latencyStatus)
      setStale(false)
      try {
        const nextHistory = saveModelSnapshot(window.localStorage, snapshot)
        setHistory(nextHistory)
        setHistoryNotice('')
      } catch {
        setHistoryNotice('This browser could not save local rank history.')
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err instanceof Error ? err.message : 'Could not load model data.')
        setStale(modelsRef.current.length > 0)
      }
    } finally {
      if (controllerRef.current === controller) {
        setLoading(false)
        controllerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    try {
      const saved = readModelSnapshots(window.localStorage)
      setHistory(saved)
      const latest = saved.at(-1)
      if (latest) {
        modelsRef.current = latest.models
        setModels(latest.models)
        setObservedAt(latest.observedAt)
        setLatencyStatus(latest.latencyStatus || 'unavailable')
        setStale(true)
      }
    } catch {
      setHistoryNotice('Saved browser history could not be read.')
    }

    refresh()
    return () => controllerRef.current?.abort()
  }, [refresh])

  const previous = history.length > 1 ? history[history.length - 2] : null
  const movements = useMemo(() => {
    if (!previous) return []
    return models.filter(model => {
      const before = previous.models.find(item => item.id === model.id)
      return !before || before.rank !== model.rank ||
        before.latencyRank !== model.latencyRank ||
        before.inputPrice !== model.inputPrice ||
        before.outputPrice !== model.outputPrice ||
        before.inputIsDynamic !== model.inputIsDynamic ||
        before.outputIsDynamic !== model.outputIsDynamic
    })
  }, [models, previous])

  return (
    <main className="min-h-screen bg-background text-foreground px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <a
            href="#/"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <span aria-hidden="true">←</span> Back to home
          </a>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-accent/50 disabled:cursor-wait disabled:opacity-60"
          >
            <span aria-hidden="true" className={loading ? 'animate-spin' : ''}>↻</span>
            {loading ? 'Refreshing…' : 'Refresh data'}
          </button>
        </div>

        <header className="mb-8 border-b border-border pb-6">
          <p className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-accent">AI models · live catalog</p>
          <h1 className="font-heading text-4xl sm:text-5xl">Model tracker</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Follow OpenRouter’s most-popular model order, compare published prices, and see rank changes between checks.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            No quality score is inferred; latency is shown only as a relative rank when the catalog returns one.
          </p>
          <p className="mt-3 text-xs text-muted-foreground" aria-live="polite">
            {observedAt != null
              ? <>Observed at: <time dateTime={new Date(observedAt).toISOString()}>{formatDateTime(observedAt)}</time></>
              : 'Waiting for first fetch'}
          </p>
        </header>

        {error && (
          <div role="alert" className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-sm">
            <p className="font-medium text-rose-700 dark:text-rose-300">
              {models.length ? 'Refresh failed' : 'Could not load model data'}
            </p>
            <p className="mt-1 text-muted-foreground">
              {error}{models.length ? ' Showing the last available snapshot.' : ''}
            </p>
          </div>
        )}

        {historyNotice && (
          <p className="mb-4 text-xs text-muted-foreground" role="status">{historyNotice}</p>
        )}

        {models.length === 0 && loading && (
          <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground" role="status">
            Fetching the latest public model catalog…
          </div>
        )}

        {models.length === 0 && !loading && error && (
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground">No saved snapshot is available on this browser.</p>
            <button type="button" onClick={refresh} className="mt-4 text-sm font-medium text-accent hover:underline">
              Try again
            </button>
          </div>
        )}

        {models.length > 0 && (
          <>
            {stale && loading && (
              <p className="mb-4 text-xs text-muted-foreground" role="status">Showing saved data while the live catalog refreshes…</p>
            )}

            <section aria-label="Model movement overview" className="mb-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Models tracked</p>
                <p className="mt-1 font-mono text-2xl tabular-nums">{models.length}</p>
                <p className="mt-1 text-xs text-muted-foreground">from the current popular-order response</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Models changed since last check</p>
                <p className="mt-1 font-mono text-2xl tabular-nums">{previous ? movements.length : '—'}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {previous ? `compared with ${formatDateTime(previous.observedAt)}` : 'another successful check builds a baseline'}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Saved observations</p>
                <p className="mt-1 font-mono text-2xl tabular-nums">{history.length}</p>
                <p className="mt-1 text-xs text-muted-foreground">kept only in this browser</p>
              </div>
            </section>

            <section aria-labelledby="models-heading" className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
                <div>
                  <h2 id="models-heading" className="text-lg font-semibold">Popular models</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Rank is OpenRouter’s current catalog order. Movement compares the prior saved check.
                  </p>
                </div>
                {previous && <p className="text-xs text-muted-foreground">Baseline: {formatDateTime(previous.observedAt)}</p>}
              </div>

              <div className="overflow-x-auto" tabIndex="0" aria-label="Scrollable model comparison table">
                <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                  <thead className="bg-muted/40 text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">Model</th>
                      <th scope="col" className="px-3 py-3 font-medium">Popular rank</th>
                      <th scope="col" className="px-3 py-3 font-medium">Move</th>
                      <th scope="col" className="px-3 py-3 font-medium">Latency rank</th>
                      <th scope="col" className="px-3 py-3 font-medium">Latency move</th>
                      <th scope="col" className="px-3 py-3 font-medium">Input / 1M</th>
                      <th scope="col" className="px-3 py-3 font-medium">Output / 1M</th>
                      <th scope="col" className="px-3 py-3 font-medium">Context</th>
                      <th scope="col" className="px-3 py-3 font-medium">Reasoning</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {models.map(model => {
                      const movement = getRankMovement(model, previous?.models ?? null)
                      const latencyMovement = getRankMovement(model, previous?.models ?? null, 'latencyRank')
                      const priceChange = getPriceChange(model, previous?.models ?? null)
                      const outputPriceChange = getPriceChange(model, previous?.models ?? null, 'outputPrice')
                      return (
                        <tr key={model.id} className="align-middle">
                          <th scope="row" className="max-w-[240px] px-4 py-3 font-medium">
                            <span className="block truncate">{model.name}</span>
                            <span className="mt-0.5 block truncate font-mono text-[10px] font-normal text-muted-foreground">{model.id}</span>
                          </th>
                          <td className="px-3 py-3 font-mono tabular-nums">#{model.rank}</td>
                          <td className="px-3 py-3">
                            <Movement movement={movement} />
                          </td>
                          <td className="px-3 py-3 font-mono tabular-nums">{model.latencyRank == null ? '—' : `#${model.latencyRank}`}</td>
                          <td className="px-3 py-3">
                            <Movement movement={latencyMovement} />
                          </td>
                          <td className="px-3 py-3 font-mono tabular-nums">
                            <span>{model.inputIsDynamic ? 'Dynamic' : formatPrice(model.inputPrice)}</span>
                            {priceChange && <span className="mt-1 block text-xs"><PriceMovement change={priceChange} /></span>}
                          </td>
                          <td className="px-3 py-3 font-mono tabular-nums">
                            {model.outputIsDynamic ? 'Dynamic' : formatPrice(model.outputPrice)}
                            {outputPriceChange && <span className="mt-1 block text-xs"><PriceMovement change={outputPriceChange} /></span>}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">{formatContext(model.contextLength)}</td>
                          <td className="px-3 py-3">
                            {model.reasoningSupported == null ? '—' : model.reasoningSupported ? 'Supported' : 'Not listed'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground sm:px-5">
                Source: <a className="underline underline-offset-2 hover:text-foreground" href="https://openrouter.ai/docs/api_reference/models" target="_blank" rel="noreferrer">OpenRouter Models API</a>
                {' · '}prices are USD per million tokens; context and reasoning are model metadata, not quality scores.
                Missing values stay blank. Popularity and latency positions are provider-catalog ranks, not global rankings.
              </div>
            </section>

            <details className="mt-5 rounded-xl border border-border bg-card px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              <summary className="cursor-pointer font-medium text-foreground">Sources and limits</summary>
              <p className="mt-3">
                The page requests OpenRouter’s public Models API on every visit and refresh. The time above is when this browser received the response;
                the catalog does not publish per-price update timestamps, and repeated checks may return identical data.
                Rank history is stored locally in this browser and is not a global historical leaderboard.
              </p>
              <p className="mt-2">
                Latency rank is the model’s position in OpenRouter’s documented lowest-latency ordering of up to 100 returned models; the API response does not provide a numeric latency value here.
                {latencyStatus === 'available'
                  ? ''
                  : latencyStatus === 'no-matches'
                    ? ' No latency rank was returned for these tracked models.'
                    : ' The latency ordering endpoint was unavailable on the latest successful snapshot.'}
              </p>
              <p className="mt-2">
                <a className="underline underline-offset-2 hover:text-foreground" href="https://openrouter.ai/api/v1/models?sort=most-popular&limit=40" target="_blank" rel="noreferrer">OpenRouter model data</a>
                {' · '}
                <a className="underline underline-offset-2 hover:text-foreground" href="https://openrouter.ai/docs/api_reference/models" target="_blank" rel="noreferrer">API documentation</a>
                {' · '}
                <a className="underline underline-offset-2 hover:text-foreground" href="https://openrouter.ai/docs/guides/features/rankings-methodology" target="_blank" rel="noreferrer">Ranking methodology</a>
                {' · '}
                <a className="underline underline-offset-2 hover:text-foreground" href="https://openrouter.ai/docs/cookbook/administration/data-api" target="_blank" rel="noreferrer">Daily token rankings (API key required)</a>
                {' · '}
                <a className="underline underline-offset-2 hover:text-foreground" href="https://openrouter.ai/terms" target="_blank" rel="noreferrer">Terms of Service</a>
              </p>
              <p className="mt-2">
                The public catalog does not provide numeric speed or an independent quality score. The site’s existing proxy is for Groq; the tracker does not use a server-side integration for Artificial Analysis benchmarks or OpenRouter’s daily token rankings. Those datasets require API keys. No usage or capability scores are inferred here.
              </p>
              <p className="mt-2">
                <a className="underline underline-offset-2 hover:text-foreground" href="https://artificialanalysis.ai/data-api/docs" target="_blank" rel="noreferrer">Artificial Analysis API access and tiers</a>
              </p>
            </details>
          </>
        )}
      </div>
    </main>
  )
}
