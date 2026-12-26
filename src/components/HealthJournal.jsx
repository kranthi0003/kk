import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  AREAS, AREA_LABEL, BACKUP_APP, CERTAINTY, CONCERN_IDEAS, STORE_KEY, VERSION,
  emptyJournal, fmtDate, isEmpty, mergeJournals, newId, normalize, parseBackup, todayKey,
} from '../lib/healthJournal.mjs'
import { allPhotos, blobToDataUrl, clearPhotos, dataUrlToBlob, savePhotos } from '../lib/healthPhotos'
import { ACCENT, Btn, Card, Choice, Field, RULE, Sheet, TONE, download, tint, wash } from './health/kit'
import Today from './health/Today'
import Treatments from './health/Treatments'
import Doctor from './health/Doctor'
import Progress from './health/Progress'
import Report from './health/Report'

// #/health: a skin and hair journal anyone can use. Check in on how things
// are, keep the doctor's advice, treatments and results together, see what's
// changing, and print a one-page summary for the next visit. Everything stays
// in the visitor's browser: no account, nothing uploaded. The data model and
// the maths live in src/lib/healthJournal.mjs, photos in healthPhotos.js.

const TABS = [['today', 'Today'], ['treatments', 'Treatments'], ['doctor', 'Doctor'], ['progress', 'Progress']]

// The journal is always dark, whatever the site's theme toggle says: the
// site's own dark palette (index.css .dark) is set on the page, and on <html>
// while the page is open so the background and native pickers match. Leaving
// the page drops it again; the saved theme is never touched.
const CSS = `
.hj,html:has(.hj){color-scheme:dark;
--color-background:oklch(15% calc(0.011 * var(--site-chroma)) calc(var(--site-hue) + 10));
--color-foreground:oklch(84% calc(0.010 * var(--site-chroma)) var(--site-hue));
--color-card:oklch(19% calc(0.012 * var(--site-chroma)) calc(var(--site-hue) + 10));
--color-card-foreground:oklch(84% calc(0.010 * var(--site-chroma)) var(--site-hue));
--color-muted:oklch(23% calc(0.012 * var(--site-chroma)) calc(var(--site-hue) + 10));
--color-muted-foreground:oklch(58% calc(0.011 * var(--site-chroma)) var(--site-hue));
--color-accent:oklch(72% calc(0.055 * var(--site-chroma)) var(--site-hue));
--color-brand:oklch(70% calc(0.15 * var(--site-chroma)) var(--site-hue));
--color-accent-foreground:oklch(15% calc(0.012 * var(--site-chroma)) calc(var(--site-hue) + 10));
--color-border:oklch(27% calc(0.010 * var(--site-chroma)) calc(var(--site-hue) + 10));
--color-primary:oklch(84% calc(0.010 * var(--site-chroma)) var(--site-hue));
--color-primary-foreground:oklch(15% calc(0.012 * var(--site-chroma)) calc(var(--site-hue) + 10))}
.hj{--hj-muted:color-mix(in oklab,var(--color-muted-foreground) 75%,var(--color-foreground));--hj-line:color-mix(in oklab,var(--color-border) 80%,transparent)}
.hj .text-muted-foreground{color:var(--hj-muted)}
.hj-in{display:block;width:100%;min-height:44px;padding:9px 12px;border-radius:12px;font-size:16px;line-height:1.35;color:var(--color-foreground);background:color-mix(in oklab,var(--color-card) 80%,var(--color-background));border:1px solid var(--color-border)}
.hj-in::placeholder{color:var(--hj-muted);opacity:.8}
.hj-in-sm{min-height:38px;padding:6px 10px;font-size:15px;border-radius:10px}
textarea.hj-in{resize:vertical;min-height:64px}
.hj :focus{outline:none}
.hj :focus-visible,.hj .hj-in:focus{outline:2px solid ${ACCENT};outline-offset:2px}
.hj .hj-sheet-panel:focus-visible{outline:none}
.hj-opt input:focus-visible+span{outline:2px solid ${ACCENT};outline-offset:2px}
.hj-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:0 16px;border-radius:999px;font-size:14px;font-weight:600;line-height:1.2;white-space:nowrap;transition:transform .12s ease,background-color .15s ease,opacity .15s ease}
.hj-btn:active:not(:disabled){transform:scale(.97)}
.hj-btn:disabled{opacity:.5;cursor:not-allowed}
.hj-btn-sm{min-height:34px;padding:0 12px;font-size:13px}
.hj-btn-primary{background:var(--color-foreground);color:var(--color-background)}
.hj-btn-primary:hover:not(:disabled){background:color-mix(in oklab,var(--color-foreground) 86%,var(--color-background))}
.hj-btn-secondary{color:var(--color-foreground);box-shadow:inset 0 0 0 1px var(--color-border)}
.hj-btn-secondary:hover{background:color-mix(in oklab,var(--color-foreground) 6%,transparent)}
.hj-btn-ghost{color:var(--hj-muted);padding:0 10px}
.hj-btn-ghost:hover{color:var(--color-foreground);background:color-mix(in oklab,var(--color-foreground) 6%,transparent)}
.hj-btn-danger{color:color-mix(in oklab,${TONE.bad} 70%,var(--color-foreground));box-shadow:inset 0 0 0 1px color-mix(in oklab,${TONE.bad} 45%,transparent)}
.hj-btn-danger:hover{background:color-mix(in oklab,${TONE.bad} 10%,transparent)}
.hj-details>summary{list-style:none}
.hj-details>summary::-webkit-details-marker{display:none}
.hj-chev{transition:transform .2s ease}
.hj-details[open]>summary .hj-chev{transform:rotate(180deg)}
.hj-label-hidden>label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.hj-print-only{display:none}
html:has(.hj-tabs){scroll-padding-top:76px}
@media (prefers-reduced-motion:reduce){.hj-btn,.hj-chev{transition:none}}
@media print{
  html,body{overflow:visible!important;height:auto!important;background:#fff!important;color-scheme:light!important}
  body *{visibility:hidden!important}
  body *:not(:has(.hj-print)):not(.hj-print):not(.hj-print *){display:none!important}
  .hj{min-height:0!important}
  .hj-print,.hj-print *{visibility:visible!important}
  .hj-print header{display:block!important}
  .hj-noprint{display:none!important}
  .hj-print-shell{position:static!important;display:block!important;max-height:none!important;height:auto!important;overflow:visible!important;background:none!important;box-shadow:none!important;padding:0!important;border-radius:0!important}
  .hj-print-shell .hj-sheet-body{overflow:visible!important;padding:0!important}
  .hj-print{color:#000!important;font-size:11.5pt}
  .hj-print .text-muted-foreground{color:#444!important}
  .hj-print-only{display:block!important}
  .hj-avoid-break{break-inside:avoid}
}`

const read = () => {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    return raw ? normalize(JSON.parse(raw)) : null
  } catch {
    return null
  }
}
const clone = (x) => (typeof structuredClone === 'function' ? structuredClone(x) : JSON.parse(JSON.stringify(x)))

function tabFromHash() {
  const id = window.location.hash.match(/^#\/health\/([\w-]+)/i)?.[1]?.toLowerCase()
  if (id === 'photos') return 'progress'
  return TABS.some(([t]) => t === id) ? id : 'today'
}

// Today's date, refreshed after midnight and when the tab comes back.
function useToday() {
  const [day, setDay] = useState(() => todayKey())
  useEffect(() => {
    let timer = 0
    const arm = () => {
      clearTimeout(timer)
      const next = new Date()
      next.setHours(24, 0, 5, 0)
      timer = setTimeout(() => { setDay(todayKey()); arm() }, next - Date.now())
    }
    const onShow = () => { if (document.visibilityState === 'visible') { setDay(todayKey()); arm() } }
    arm()
    document.addEventListener('visibilitychange', onShow)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onShow) }
  }, [])
  return day
}

const Icon = ({ d, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)
const BACK = 'M19 12H5M12 19l-7-7 7-7'
const LOCK = 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z'
const GEAR = 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'

export default function HealthJournal({ onBack }) {
  const today = useToday()
  const [journal, setJournal] = useState(read)
  const current = useRef(journal)
  const [photos, setPhotos] = useState([])
  const [photoError, setPhotoError] = useState('')
  const [tab, setTab] = useState(tabFromHash)
  const [sheet, setSheet] = useState(null)
  const [toast, setToast] = useState('')
  const [saveError, setSaveError] = useState('')
  const toastTimer = useRef(0)
  const tabsRef = useRef(null)
  const restoreInput = useRef(null)

  const persist = useCallback((next) => {
    current.current = next
    setJournal(next)
    try {
      if (next) localStorage.setItem(STORE_KEY, JSON.stringify(next))
      else localStorage.removeItem(STORE_KEY)
      setSaveError('')
    } catch {
      setSaveError('Couldn’t save. This browser’s storage may be full or switched off, so changes will be lost when you leave.')
    }
  }, [])
  const update = useCallback((fn) => persist(fn(clone(current.current))), [persist])
  const notify = useCallback((msg) => {
    clearTimeout(toastTimer.current)
    setToast(msg)
    toastTimer.current = setTimeout(() => setToast(''), 2800)
  }, [])

  useEffect(() => {
    const title = document.title
    document.title = 'Skin & hair journal · Kranthi Kiran'
    let live = true
    allPhotos().then((p) => { if (live) setPhotos(p) })
      .catch(() => { if (live) setPhotoError('Photos can’t be saved in this browser, for example in a private window. Everything else works.') })
    // Another tab of this page saved something: show it here too.
    const onStorage = (e) => { if (e.key === STORE_KEY) { const j = read(); current.current = j; setJournal(j) } }
    window.addEventListener('storage', onStorage)
    return () => {
      live = false
      document.title = title
      window.removeEventListener('storage', onStorage)
      clearTimeout(toastTimer.current)
    }
  }, [])

  const go = useCallback((id, anchor) => {
    setTab(id)
    try { window.history.replaceState(window.history.state, '', id === 'today' ? '#/health' : `#/health/${id}`) } catch { /* not allowed here */ }
    requestAnimationFrame(() => {
      const target = anchor && document.getElementById(anchor)
      if (target) { target.scrollIntoView({ behavior: 'instant', block: 'start' }); return }
      const panel = document.getElementById('hj-panel')
      if (!panel) return
      const top = panel.getBoundingClientRect().top + window.scrollY - (tabsRef.current?.offsetHeight || 0) - 12
      if (window.scrollY > top) window.scrollTo({ top, behavior: 'instant' })
    })
  }, [])

  const start = (areas, picked) => {
    const j = emptyJournal(areas, today)
    j.concerns = picked.map((k) => k.split('|')).filter(([area]) => areas.includes(area))
      .map(([area, name]) => ({ id: newId(), area, name, status: 'active', certainty: 'me', diagnosis: '', since: '', notes: '', log: [] }))
    persist(j)
    navigator.storage?.persist?.().catch(() => {})
    notify('Your journal is ready')
  }

  const exportBackup = useCallback(async () => {
    const j = current.current
    if (!j) return
    try {
      const stored = await allPhotos().catch(() => [])
      const pics = []
      for (const p of stored) pics.push({ id: p.id, date: p.date, area: p.area, angle: p.angle, note: p.note, dataUrl: await blobToDataUrl(p.blob) })
      const day = todayKey()
      const stamped = { ...j, profile: { ...j.profile, backedUp: day } }
      download(`skin-hair-journal-${day}.json`, JSON.stringify({ app: BACKUP_APP, version: VERSION, exported: new Date().toISOString(), journal: stamped, photos: pics }), 'application/json')
      persist(stamped)
      notify('Backup downloaded. Keep the file somewhere private.')
    } catch {
      notify('The backup could not be made.')
    }
  }, [persist, notify])

  const openBackup = async (file) => {
    if (!file) return
    if (file.size > 300 * 1024 * 1024) { setSheet({ kind: 'import', error: 'That file is too big to be a journal backup.' }); return }
    let text = ''
    try { text = await file.text() } catch { setSheet({ kind: 'import', error: 'That file could not be read.' }); return }
    const parsed = parseBackup(text)
    setSheet(parsed.error ? { kind: 'import', error: parsed.error } : { kind: 'import', parsed, name: file.name })
  }

  const applyBackup = async (mode) => {
    const { journal: incoming, photos: pics } = sheet.parsed
    const base = current.current
    const replace = mode === 'replace' || !base
    let lost = false
    if (replace) await clearPhotos().catch(() => {})
    persist(replace ? incoming : mergeJournals(base, incoming))
    try {
      const have = new Set(replace ? [] : photos.map((p) => p.id))
      const fresh = pics.filter((p) => !have.has(p.id))
        .map((p) => ({ id: p.id, date: p.date, area: p.area, angle: p.angle, note: p.note, blob: dataUrlToBlob(p.dataUrl) }))
      if (fresh.length) await savePhotos(fresh)
      setPhotos(await allPhotos())
    } catch {
      lost = pics.length > 0
    }
    setSheet(null)
    setTab('today')
    notify(lost ? 'Journal restored, but the photos could not be saved here.' : replace ? 'Journal restored' : 'Backup added to your journal')
  }

  const deleteAll = async () => {
    if (!window.confirm('Delete your whole journal and its photos from this browser? This can’t be undone, so download a backup first if you might want it later.')) return
    await clearPhotos().catch(() => {})
    persist(null)
    setPhotos([])
    setSheet(null)
    setTab('today')
    notify('Journal deleted from this browser')
  }

  return (
    <div className="hj min-h-screen text-foreground" style={{ background: 'var(--color-background)' }}>
      <style>{CSS}</style>
      <main className="hj-noprint max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-20">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-2 h-9 rounded-lg text-[13px] text-muted-foreground hover:text-foreground transition-colors">
            <Icon d={BACK} />Back
          </button>
          {journal && <Btn small kind="ghost" onClick={() => setSheet({ kind: 'settings' })}><Icon d={GEAR} />Settings</Btn>}
        </div>

        <header className="mt-3 mb-4">
          <h1 className="text-[30px] sm:text-[38px] font-bold tracking-tight leading-[1.1]">Skin &amp; hair journal</h1>
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <Icon d={LOCK} size={14} />Saved only in this browser. Nothing is uploaded.
          </p>
        </header>

        {saveError && (
          <p role="alert" className="mb-4 rounded-2xl px-4 py-3 text-[14px] font-medium" style={{ background: wash(TONE.bad, 12), color: tint(TONE.bad, 60) }}>{saveError}</p>
        )}

        {!journal ? (
          <Start onStart={start} onRestore={() => restoreInput.current?.click()} />
        ) : (
          <>
            <Tabs tab={tab} go={go} innerRef={tabsRef} />
            <div id="hj-panel" role="tabpanel" aria-labelledby={`hj-tab-${tab}`} className="mt-3">
              {tab === 'today' && <Today j={journal} update={update} today={today} photos={photos} notify={notify} go={go} onBackup={exportBackup} />}
              {tab === 'treatments' && <Treatments j={journal} update={update} today={today} notify={notify} />}
              {tab === 'doctor' && <Doctor j={journal} update={update} today={today} notify={notify} openReport={() => setSheet({ kind: 'report' })} />}
              {tab === 'progress' && <Progress j={journal} today={today} photos={photos} setPhotos={setPhotos} photoError={photoError} notify={notify} />}
            </div>
          </>
        )}

        <p className="mt-12 text-center text-[12px] text-muted-foreground">A personal journal, not medical advice. Always follow your doctor.</p>
      </main>

      <input ref={restoreInput} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; openBackup(f) }} />

      {sheet?.kind === 'settings' && journal && (
        <Settings j={journal} update={update} onClose={() => setSheet(null)} onExport={exportBackup}
          onRestore={() => restoreInput.current?.click()} onDeleteAll={deleteAll} />
      )}
      {sheet?.kind === 'report' && journal && <Report j={journal} today={today} photos={photos} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'import' && <ImportSheet sheet={sheet} hasData={!isEmpty(journal)} onClose={() => setSheet(null)} onApply={applyBackup} />}

      <div role="status" className="hj-noprint fixed inset-x-0 top-3 z-[90] flex justify-center px-4 pointer-events-none">
        {toast && (
          <p className="max-w-md px-4 py-2.5 rounded-full text-[14px] font-medium text-center shadow-lg" style={{ background: 'var(--color-foreground)', color: 'var(--color-background)' }}>
            {toast}
          </p>
        )}
      </div>
    </div>
  )
}

function Tabs({ tab, go, innerRef }) {
  const onKey = (e) => {
    const i = TABS.findIndex(([id]) => id === tab)
    const n = TABS.length
    const next = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key]
    if (next == null) return
    e.preventDefault()
    go(TABS[next][0])
    document.getElementById(`hj-tab-${TABS[next][0]}`)?.focus()
  }
  return (
    <div ref={innerRef} className="hj-tabs sticky top-0 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-2"
      style={{ background: 'color-mix(in oklab, var(--color-background) 88%, transparent)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}>
      <div role="tablist" aria-label="Journal sections" onKeyDown={onKey} className="flex gap-1 p-1 rounded-2xl"
        style={{ background: 'color-mix(in oklab, var(--color-foreground) 6%, transparent)' }}>
        {TABS.map(([id, label]) => {
          const on = id === tab
          return (
            <button key={id} id={`hj-tab-${id}`} type="button" role="tab" aria-selected={on} aria-controls="hj-panel" tabIndex={on ? 0 : -1}
              onClick={() => go(id)}
              className="flex-auto h-9 px-1.5 rounded-xl text-[13px] min-[380px]:text-[14px] font-medium whitespace-nowrap transition-colors"
              style={on
                ? { background: 'var(--color-background)', color: 'var(--color-foreground)', boxShadow: '0 1px 2px rgba(0,0,0,.12), inset 0 0 0 1px var(--color-border)' }
                : { color: 'var(--hj-muted)' }}>
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Start({ onStart, onRestore }) {
  const [areas, setAreas] = useState([...AREAS])
  const [picked, setPicked] = useState([])
  return (
    <div className="space-y-4">
      <p className="text-[16px] leading-relaxed max-w-xl">
        A simple place to note how your skin and hair are doing, keep your doctor’s advice and results together, and see what’s changing.
      </p>
      <Card>
        <div className="space-y-6">
          <Choice type="checkbox" legend="What do you want to track?" options={AREAS.map((a) => [a, AREA_LABEL[a]])} value={areas}
            onChange={(v) => { if (v.length) setAreas(v) }} />
          <fieldset>
            <legend className="text-[13px] font-medium">
              What’s bothering you? <span className="font-normal text-muted-foreground">Optional. You can add more later.</span>
            </legend>
            <div className="mt-3 space-y-4">
              {areas.flatMap((area) => CONCERN_IDEAS[area].map(([group, names]) => (
                <Choice key={`${area}-${group}`} type="checkbox" legend={areas.length > 1 ? `${AREA_LABEL[area]}: ${group.toLowerCase()}` : group}
                  options={names.map((n) => [`${area}|${n}`, n])} value={picked} onChange={setPicked} />
              )))}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Btn kind="primary" onClick={() => onStart(areas, picked)}>Start my journal</Btn>
            <button type="button" onClick={onRestore} className="text-[14px] font-medium underline underline-offset-4 rounded">Restore a backup</button>
          </div>
        </div>
      </Card>
    </div>
  )
}

function Settings({ j, update, onClose, onExport, onRestore, onDeleteAll }) {
  const set = (k) => (e) => { const v = e.target.value; update((d) => { d.profile[k] = v; return d }) }
  return (
    <Sheet title="Settings" onClose={onClose}>
      <div className="space-y-7">
        <section>
          <Choice type="checkbox" legend="What you track" options={AREAS.map((a) => [a, AREA_LABEL[a]])} value={j.areas}
            onChange={(v) => { if (v.length) update((d) => { d.areas = AREAS.filter((a) => v.includes(a)); return d }) }} />
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">Turning one off only hides it. Nothing is deleted.</p>
        </section>
        <section className="space-y-4">
          <h3 className="text-[15px] font-semibold">For your visit summary</h3>
          <Field label="Your dermatologist" value={j.profile.doctor} onChange={set('doctor')} maxLength={120} />
          <Field label="Clinic" value={j.profile.clinic} onChange={set('clinic')} maxLength={120} />
          <Field as="textarea" rows={3} label="Background your doctor should know" value={j.profile.background} onChange={set('background')} maxLength={2000}
            placeholder="Family history, recent weight change, allergies, other conditions or medicines" />
        </section>
        <section>
          <h3 className="text-[15px] font-semibold">Your data</h3>
          <p className="mt-1 text-[14px] text-muted-foreground leading-relaxed">
            Your journal lives only in this browser on this device. There’s no account and nothing is uploaded. Clearing your browser data deletes it,
            so download a backup now and then. A backup also moves it to another phone or computer.
          </p>
          <p className="mt-2 text-[13.5px]">Last backup: <b className="font-semibold">{j.profile.backedUp ? fmtDate(j.profile.backedUp, { year: true }) : 'never'}</b></p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Btn onClick={onExport}>Download backup</Btn>
            <Btn onClick={onRestore}>Restore or add a backup</Btn>
          </div>
          <div className="mt-6 pt-4" style={{ borderTop: RULE }}>
            <Btn kind="danger" onClick={onDeleteAll}>Delete everything</Btn>
          </div>
        </section>
      </div>
    </Sheet>
  )
}

function Preview({ title, items }) {
  return (
    <div>
      <h3 className="text-[13px] font-medium mb-1">{title}</h3>
      <ul className="text-[14px] text-muted-foreground space-y-0.5">
        {items.slice(0, 15).map((t, i) => <li key={i}>{t}</li>)}
        {items.length > 15 && <li>and {items.length - 15} more</li>}
      </ul>
    </div>
  )
}

// What a backup holds, shown before anything is saved.
function ImportSheet({ sheet, hasData, onClose, onApply }) {
  const [busy, setBusy] = useState(false)
  const run = async (mode) => { setBusy(true); await onApply(mode) }
  if (sheet.error) {
    return (
      <Sheet title="Restore a backup" onClose={onClose} footer={<Btn kind="primary" onClick={onClose}>OK</Btn>}>
        <p role="alert" className="text-[15px]">{sheet.error}</p>
      </Sheet>
    )
  }
  const { journal: j, photos } = sheet.parsed
  const counts = [[j.concerns.length, 'concern'], [j.treatments.length, 'treatment'], [j.visits.length, 'visit'], [j.results.length, 'test result'], [j.checkins.length, 'check-in'], [photos.length, 'photo']]
    .filter(([n]) => n).map(([n, word]) => `${n} ${word}${n === 1 ? '' : 's'}`)
  return (
    <Sheet title="Restore a backup" onClose={onClose} footer={hasData ? (
      <>
        <Btn kind="ghost" onClick={onClose}>Cancel</Btn>
        <Btn kind="danger" disabled={busy} onClick={() => run('replace')}>Replace everything</Btn>
        <Btn kind="primary" disabled={busy} onClick={() => run('merge')}>Add to my journal</Btn>
      </>
    ) : (
      <>
        <Btn kind="ghost" onClick={onClose}>Cancel</Btn>
        <Btn kind="primary" disabled={busy} onClick={() => run('replace')}>Restore</Btn>
      </>
    )}>
      <div className="space-y-4">
        <p className="text-[15px]">
          <span className="text-muted-foreground">{sheet.name}</span><br />
          It has {counts.length ? counts.join(', ') : 'nothing in it yet'}.
        </p>
        {j.concerns.length > 0 && <Preview title="Concerns" items={j.concerns.map((c) => `${c.name} (${CERTAINTY[c.certainty].toLowerCase()})`)} />}
        {j.results.length > 0 && (
          <Preview title="Test results" items={j.results.map((r) => `${r.name}: ${r.value}${r.unit ? ` ${r.unit}` : ''}${r.date ? `, ${fmtDate(r.date, { year: true })}` : ', no date'}`)} />
        )}
        {hasData && (
          <p className="text-[13px] text-muted-foreground">
            “Add” keeps everything you have and adds what’s new. “Replace” swaps your journal and photos for the backup.
          </p>
        )}
      </div>
    </Sheet>
  )
}
