// The skin & hair journal (#/health): its data model and the maths behind the
// page. Whatever a visitor enters stays in their own browser (localStorage for
// the journal, IndexedDB for photos, see healthPhotos.js); nothing here talks
// to a server. Plain functions, so `node --test` can check them.

export const VERSION = 1
export const STORE_KEY = 'kk_health_v1'
export const BACKUP_APP = 'kk-health-journal'

export const AREAS = ['hair', 'skin']
export const AREA_LABEL = { hair: 'Hair', skin: 'Skin' }

// The 0–5 scale used for every self-rating.
export const SCALE = ['None', 'Barely', 'Mild', 'Moderate', 'Bad', 'Very bad']

export const SYMPTOMS = {
  hair: [
    { id: 'fall', label: 'Hair fall' },
    { id: 'itch', label: 'Itchy scalp' },
    { id: 'flakes', label: 'Dandruff' },
    { id: 'bumps', label: 'Scalp pimples' },
  ],
  skin: [
    { id: 'pimples', label: 'Pimples' },
    { id: 'deep', label: 'Painful, deep pimples' },
    { id: 'marks', label: 'Dark marks' },
    { id: 'dry', label: 'Dryness' },
  ],
}
const SYMPTOM_IDS = [...SYMPTOMS.hair, ...SYMPTOMS.skin].map((s) => s.id)

export const TOOK = [['all', 'All of them'], ['some', 'Some'], ['none', 'None']]
const TOOK_SCORE = { all: 1, some: 0.5, none: 0 }

// Starting points for "What's bothering you?", in everyday words. Doctors'
// terms (androgenetic alopecia and so on) go in the diagnosis field.
export const CONCERN_IDEAS = {
  hair: [
    ['Hair loss', ['Hair fall', 'Thinning at the crown', 'Thinning all over', 'Receding hairline', 'Thinner strands']],
    ['Scalp', ['Dandruff', 'Itchy scalp', 'Scalp redness', 'Scalp pimples']],
  ],
  skin: [
    ['Acne', ['Pimples', 'Cystic acne', 'Whiteheads and blackheads', 'Acne marks', 'Acne scars']],
    ['Tone', ['Uneven skin tone', 'Dark spots', 'Neck pigmentation', 'Under-eye dark circles', 'Dark elbows or knees', 'Underarm darkening']],
    ['Texture', ['Dryness', 'Rough texture', 'Dull skin', 'Large-looking pores', 'Fine lines', 'Sensitive skin']],
  ],
}

export const STATUS = {
  active: { label: 'Active', tone: 'warn' },
  improving: { label: 'Improving', tone: 'good' },
  stable: { label: 'Stable', tone: 'info' },
  checking: { label: 'Being checked', tone: 'info' },
  resolved: { label: 'Resolved', tone: 'muted' },
}

// Who says a concern is real. A suspicion is never shown as a diagnosis.
export const CERTAINTY = {
  me: 'Noticed by me',
  suspected: 'Doctor suspects',
  confirmed: 'Doctor confirmed',
}

export const KINDS = {
  oral: 'Tablet or capsule',
  topical: 'Applied to skin or scalp',
  shampoo: 'Shampoo',
  skincare: 'Skincare product',
  supplement: 'Supplement',
  procedure: 'Procedure or session',
}

export const TREAT_STATUS = {
  active: { label: 'Using', tone: 'good' },
  planned: { label: 'Not started', tone: 'info' },
  paused: { label: 'Paused', tone: 'warn' },
  stopped: { label: 'Stopped', tone: 'muted' },
}

export const WHEN = [['am', 'Morning'], ['pm', 'Night']]

// Suggestions for "Add a result": name, usual unit, which part it's about.
export const RESULT_IDEAS = [
  ['Vitamin D', 'ng/mL', ''],
  ['Vitamin B12', 'pg/mL', ''],
  ['Ferritin', 'ng/mL', ''],
  ['Haemoglobin', 'g/dL', ''],
  ['Serum iron', 'µg/dL', ''],
  ['TIBC', 'µg/dL', ''],
  ['Transferrin saturation', '%', ''],
  ['TSH', 'µIU/mL', ''],
  ['Zinc', 'µg/dL', ''],
  ['Hair density', 'hairs/cm²', 'hair'],
  ['Hair shaft diameter', 'µm', 'hair'],
  ['Miniaturised hairs', '%', 'hair'],
  ['Follicular unit density', 'units/cm²', 'hair'],
  ['Terminal-to-vellus ratio', '', 'hair'],
  ['Inflamed pimples (count)', '', 'skin'],
  ['Whiteheads and blackheads (count)', '', 'skin'],
  ['Cysts (count)', '', 'skin'],
  ['Acne grade (IGA 0–4)', '', 'skin'],
]

export const ANGLES = {
  hair: [['hairline', 'Hairline'], ['temple-l', 'Left temple'], ['temple-r', 'Right temple'], ['top', 'Top'], ['crown', 'Crown'], ['back', 'Back']],
  skin: [['face', 'Face'], ['cheek-l', 'Left cheek'], ['cheek-r', 'Right cheek'], ['forehead', 'Forehead'], ['chin', 'Chin'], ['nose', 'Nose'], ['neck', 'Neck'], ['other', 'Other area']],
}
export const angleLabel = (area, angle) => ANGLES[area]?.find(([id]) => id === angle)?.[1] || 'Photo'

// ── Dates ("YYYY-MM-DD" in local time) ─────────────────────────────────────
const pad = (n) => String(n).padStart(2, '0')
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }
export const isKey = (k) => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && toKey(fromKey(k)) === k
export const todayKey = (now = new Date()) => toKey(now)
export const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d) }
export const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000)

export function fmtDate(k, { year } = {}) {
  if (!isKey(k)) return 'Date not recorded'
  const d = fromKey(k)
  const withYear = year ?? d.getFullYear() !== new Date().getFullYear()
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) })
}

export function relDays(k, today) {
  const n = daysBetween(today, k)
  if (n === 0) return 'today'
  if (n === 1) return 'tomorrow'
  if (n === -1) return 'yesterday'
  return n > 0 ? `in ${n} days` : `${-n} days ago`
}

export function howLong(from, to) {
  const n = daysBetween(from, to)
  if (n < 1) return 'from today'
  if (n < 14) return `${n} day${n === 1 ? '' : 's'}`
  if (n < 60) return `${Math.floor(n / 7)} weeks`
  if (n < 730) { const m = Math.floor(n / 30.44); return `${m} month${m === 1 ? '' : 's'}` }
  const y = Math.floor(n / 365.25)
  return `${y} year${y === 1 ? '' : 's'}`
}

// ── Numbers ────────────────────────────────────────────────────────────────
// A reading as a number, or NaN for answers like "Normal" or "<5".
export function num(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN
  const s = String(v ?? '').trim().replace(',', '.')
  return /^-?\d+(\.\d+)?$/.test(s) ? parseFloat(s) : NaN
}
const round = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d
export const fmtNum = (x) => String(round(x, 2))

export const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`

// ── The journal ────────────────────────────────────────────────────────────
export function emptyJournal(areas = AREAS, today = todayKey()) {
  return {
    v: VERSION,
    areas: AREAS.filter((a) => areas.includes(a)),
    profile: { doctor: '', clinic: '', background: '', questions: '', started: today, backedUp: '' },
    concerns: [], checkins: [], treatments: [], visits: [], results: [],
  }
}

export const isEmpty = (j) => !j || !(j.concerns.length || j.checkins.length || j.treatments.length || j.visits.length || j.results.length)

const text = (v, max = 2000) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, max)
const oneOf = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback)
const dateOr = (v) => (isKey(v) ? v : '')
const list = (v) => (Array.isArray(v) ? v : [])

function uniqueIds(items) {
  const seen = new Set()
  for (const it of items) {
    if (!it.id || seen.has(it.id)) it.id = newId()
    seen.add(it.id)
  }
  return items
}

// Anything read from storage or a backup file goes through here, so the page
// only ever sees well-formed records. Returns null if it isn't a journal.
export function normalize(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const areas = list(raw.areas).filter((a) => AREAS.includes(a))
  const p = raw.profile && typeof raw.profile === 'object' ? raw.profile : {}
  const j = emptyJournal(areas.length ? areas : AREAS, dateOr(p.started) || todayKey())
  j.profile = {
    doctor: text(p.doctor, 120), clinic: text(p.clinic, 120), background: text(p.background), questions: text(p.questions),
    started: dateOr(p.started) || j.profile.started, backedUp: dateOr(p.backedUp),
  }
  // History entries keep only values the page knows how to show.
  const entries = (l, allowed) => list(l).filter((e) => e && isKey(e.date)).map((e) => {
    const o = { date: e.date }
    for (const [k, values] of Object.entries(allowed)) {
      if (values ? values.includes(e[k]) : e[k]) o[k] = values ? e[k] : text(e[k], 300)
    }
    return o
  })

  j.concerns = uniqueIds(list(raw.concerns).filter((c) => c && text(c.name).trim()).map((c) => ({
    id: text(c.id, 60), area: oneOf(c.area, AREAS, 'skin'), name: text(c.name, 120).trim(),
    status: oneOf(c.status, Object.keys(STATUS), 'active'), certainty: oneOf(c.certainty, Object.keys(CERTAINTY), 'me'),
    diagnosis: text(c.diagnosis, 300), since: dateOr(c.since), notes: text(c.notes),
    log: entries(c.log, { status: Object.keys(STATUS), certainty: Object.keys(CERTAINTY), note: null }).filter((e) => e.status || e.certainty),
  })))

  const byDate = new Map()
  for (const c of list(raw.checkins)) {
    if (!c || !isKey(c.date)) continue
    const scores = {}
    for (const id of SYMPTOM_IDS) {
      const v = c.scores?.[id]
      if (Number.isInteger(v) && v >= 0 && v <= 5) scores[id] = v
    }
    byDate.set(c.date, { id: text(c.id, 60), date: c.date, scores, took: oneOf(c.took, Object.keys(TOOK_SCORE), ''), note: text(c.note, 1000) })
  }
  j.checkins = uniqueIds([...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)))

  j.treatments = uniqueIds(list(raw.treatments).filter((t) => t && text(t.name).trim()).map((t) => ({
    id: text(t.id, 60), area: oneOf(t.area, AREAS, 'hair'), name: text(t.name, 120).trim(), kind: oneOf(t.kind, Object.keys(KINDS), ''),
    how: text(t.how, 300), when: WHEN.map(([w]) => w).filter((w) => list(t.when).includes(w)), by: oneOf(t.by, ['doctor', 'me'], 'doctor'),
    doctor: text(t.doctor, 120), start: dateOr(t.start), end: dateOr(t.end), review: dateOr(t.review),
    status: oneOf(t.status, Object.keys(TREAT_STATUS), 'active'), reason: text(t.reason, 300), notes: text(t.notes),
    sideEffects: text(t.sideEffects, 500), log: entries(t.log, { status: Object.keys(TREAT_STATUS), note: null }).filter((e) => e.status),
  })))

  j.visits = uniqueIds(list(raw.visits).filter((v) => v && isKey(v.date)).map((v) => ({
    id: text(v.id, 60), date: v.date, doctor: text(v.doctor, 120), clinic: text(v.clinic, 120),
    areas: AREAS.filter((a) => list(v.areas).includes(a)), said: text(v.said), diagnosis: text(v.diagnosis, 500),
    prescribed: text(v.prescribed, 1000), tests: text(v.tests, 500), next: dateOr(v.next),
  })))

  j.results = uniqueIds(list(raw.results).filter((r) => r && text(r.name).trim() && text(r.value).trim()).map((r) => ({
    id: text(r.id, 60), date: dateOr(r.date), name: text(r.name, 80).trim(), value: text(r.value, 40).trim(), unit: text(r.unit, 20).trim(),
    low: text(r.low, 12).trim(), high: text(r.high, 12).trim(), area: oneOf(r.area, ['', ...AREAS], ''),
    by: oneOf(r.by, ['lab', 'doctor', 'me'], 'lab'), note: text(r.note, 500),
  })))
  return j
}

// ── Status changes keep their history ──────────────────────────────────────
export function changeConcern(c, patch, date) {
  const entry = { date }
  if (patch.status && patch.status !== c.status) entry.status = patch.status
  if (patch.certainty && patch.certainty !== c.certainty) entry.certainty = patch.certainty
  const next = { ...c, ...patch }
  if (entry.status || entry.certainty) next.log = [...c.log, entry]
  return next
}

export function changeTreatment(t, status, date, note = '') {
  if (t.status === status) return t
  const next = { ...t, status, log: [...t.log, { date, status, ...(note ? { note } : {}) }] }
  if (status === 'stopped') next.end = date
  if (status === 'active') {
    next.end = ''
    if (t.status === 'planned' || !t.start) next.start = date
  }
  return next
}

export function treatmentEvent(name, status, prev) {
  if (status === 'active') return prev === 'paused' ? `Resumed ${name}` : prev === 'stopped' ? `Restarted ${name}` : `Started ${name}`
  if (status === 'planned') return `${name} prescribed, not started yet`
  if (status === 'paused') return `Paused ${name}`
  return `Stopped ${name}`
}

// ── Check-ins and trends ───────────────────────────────────────────────────
export const symptomPoints = (checkins, id, from = '') =>
  checkins.filter((c) => (!from || c.date >= from) && Number.isInteger(c.scores[id])).map((c) => ({ date: c.date, value: c.scores[id] }))

// Start versus now for a 0–5 rating, where lower is better. With six or more
// ratings it compares the average of the first three with the last three, so
// one bad day doesn't decide the verdict.
export function startNow(points) {
  if (points.length < 2) return null
  const k = points.length >= 6 ? 3 : 1
  const avg = (ps) => ps.reduce((s, p) => s + p.value, 0) / ps.length
  const start = round(avg(points.slice(0, k)))
  const now = round(avg(points.slice(-k)))
  const diff = round(now - start)
  return { start, now, diff, averaged: k > 1, verdict: diff <= -0.5 ? 'better' : diff >= 0.5 ? 'worse' : 'same' }
}

export function adherence(checkins, from = '') {
  const done = checkins.filter((c) => (!from || c.date >= from) && c.took)
  if (!done.length) return null
  const pct = Math.round((done.reduce((s, c) => s + TOOK_SCORE[c.took], 0) / done.length) * 100)
  return { n: done.length, all: done.filter((c) => c.took === 'all').length, pct }
}

// ── Results ────────────────────────────────────────────────────────────────
// High or low only against the range the lab printed. With no range given,
// there's no verdict: the page never invents normal values.
export function rangeFlag(r) {
  const v = num(r.value), lo = num(r.low), hi = num(r.high)
  if (Number.isNaN(v) || (Number.isNaN(lo) && Number.isNaN(hi))) return null
  if (!Number.isNaN(lo) && v < lo) return 'low'
  if (!Number.isNaN(hi) && v > hi) return 'high'
  return 'in'
}

export function rangeText(r) {
  const lo = r.low, hi = r.high
  if (lo && hi) return `${lo}–${hi}`
  if (lo) return `above ${lo}`
  if (hi) return `below ${hi}`
  return ''
}

const groupKey = (name) => name.trim().toLowerCase().replace(/\s+/g, ' ')

// One entry per test or measurement, oldest reading first. Readings without a
// date sort first, since they're usually old ones typed in later.
export function resultGroups(results) {
  const map = new Map()
  for (const r of results) {
    const k = groupKey(r.name)
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(r)
  }
  return [...map.entries()].map(([key, items]) => {
    const sorted = items.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    const latest = sorted[sorted.length - 1]
    const points = sorted.filter((r) => r.date && !Number.isNaN(num(r.value))).map((r) => ({ date: r.date, value: num(r.value) }))
    return { key, name: latest.name, unit: latest.unit, area: latest.area, items: sorted, latest, previous: sorted[sorted.length - 2] || null, points }
  }).sort((a, b) => (b.latest.date || '').localeCompare(a.latest.date || '') || a.name.localeCompare(b.name))
}

// First versus latest reading. A percentage change only where it means
// something: not for grades or scores, and percentages change in points.
export function resultChange(points, { name = '', unit = '' } = {}) {
  if (points.length < 2) return null
  const first = points[0], last = points[points.length - 1]
  const diff = round(last.value - first.value, 2)
  const ordinal = /grade|score|\biga\b|\b0\s*[–-]\s*\d/i.test(`${name} ${unit}`)
  const percent = unit.trim() === '%'
  const pct = !ordinal && !percent && first.value > 0 ? Math.round(((last.value - first.value) / first.value) * 100) : null
  return { first, last, diff, pct, diffUnit: percent ? 'points' : unit }
}

// ── Visits and what's coming up ────────────────────────────────────────────
export function lastVisit(j, today) {
  return j.visits.filter((v) => v.date <= today).sort((a, b) => b.date.localeCompare(a.date))[0] || null
}

export function nextVisit(j, today) {
  const options = []
  for (const v of j.visits) {
    if (v.date > today) options.push({ date: v.date, doctor: v.doctor, clinic: v.clinic })
    if (v.next && v.next > today) options.push({ date: v.next, doctor: v.doctor, clinic: v.clinic })
  }
  return options.sort((a, b) => a.date.localeCompare(b.date))[0] || null
}

export function comingUp(j, { today, photos = [] }) {
  const items = []
  const nv = nextVisit(j, today)
  if (nv) items.push({ kind: 'visit', date: nv.date, text: `Doctor visit${nv.doctor ? ` with ${nv.doctor}` : ''}`, visit: nv })
  for (const t of j.treatments) {
    if (t.review && t.review >= today && t.status !== 'stopped') items.push({ kind: 'review', date: t.review, text: `Review ${t.name} with your doctor` })
  }
  const lv = lastVisit(j, today)
  if (lv?.tests && !j.results.some((r) => r.date && r.date >= lv.date)) items.push({ kind: 'tests', date: '', text: `Tests from your last visit: ${lv.tests}` })
  const lastPhoto = photos.reduce((m, p) => (p.date > m ? p.date : m), '')
  if (!lastPhoto) items.push({ kind: 'photos', date: '', text: 'Take your first progress photos' })
  else if (daysBetween(lastPhoto, today) >= 30) items.push({ kind: 'photos', date: '', text: `Time for this month's photos (last ones ${fmtDate(lastPhoto)})` })
  const unsaved = j.profile.backedUp ? daysBetween(j.profile.backedUp, today) > 30 : daysBetween(j.profile.started || today, today) >= 7
  if (!isEmpty(j) && unsaved) items.push({ kind: 'backup', date: '', text: j.profile.backedUp ? `Back up your journal (last backup ${fmtDate(j.profile.backedUp)})` : 'Back up your journal: it lives only in this browser' })
  return items.sort((a, b) => (a.date ? 0 : 1) - (b.date ? 0 : 1) || a.date.localeCompare(b.date))
}

// ── Timeline ───────────────────────────────────────────────────────────────
export function timeline(j, { today, area = 'all', from = '', photos = [] } = {}) {
  const out = []
  const shows = (a) => area === 'all' || !a || a === area
  const add = (date, a, kind, label, detail = '') => {
    if (isKey(date) && (!from || date >= from) && shows(a)) out.push({ date, area: a, kind, label, detail })
  }
  for (const c of j.concerns) {
    if (c.since) add(c.since, c.area, 'concern', `First noticed: ${c.name}`)
    for (const e of c.log) {
      if (e.certainty === 'confirmed') add(e.date, c.area, 'concern', `Doctor confirmed: ${c.name}`, c.diagnosis)
      else if (e.certainty === 'suspected') add(e.date, c.area, 'concern', `Doctor suspects: ${c.name}`, c.diagnosis)
      if (e.status) add(e.date, c.area, 'concern', `${c.name}: ${STATUS[e.status]?.label.toLowerCase() || e.status}`)
    }
  }
  for (const t of j.treatments) {
    t.log.forEach((e, i) => add(e.date, t.area, 'treatment', treatmentEvent(t.name, e.status, t.log[i - 1]?.status), e.note || ''))
  }
  for (const v of j.visits) {
    const who = v.doctor ? ` with ${v.doctor}` : ''
    add(v.date, v.areas.length === 1 ? v.areas[0] : '', 'visit', v.date > today ? `Upcoming visit${who}` : `Doctor visit${who}`, v.diagnosis || '')
  }
  for (const r of j.results) {
    const flag = rangeFlag(r)
    add(r.date, r.area, 'result', `${r.name}: ${r.value}${r.unit ? ` ${r.unit}` : ''}`, flag === 'high' ? 'Above the lab range' : flag === 'low' ? 'Below the lab range' : '')
  }
  const shots = new Map()
  for (const p of photos) {
    const k = `${p.date}|${p.area}`
    if (!shots.has(k)) shots.set(k, { date: p.date, area: p.area, angles: [] })
    const name = angleLabel(p.area, p.angle)
    if (!shots.get(k).angles.includes(name)) shots.get(k).angles.push(name)
  }
  for (const s of shots.values()) add(s.date, s.area, 'photo', `Photos: ${s.angles.join(', ')}`)
  const order = { visit: 0, concern: 1, treatment: 2, result: 3, photo: 4 }
  return out.sort((a, b) => b.date.localeCompare(a.date) || order[a.kind] - order[b.kind])
}

// ── Summary for the next appointment ───────────────────────────────────────
export function buildReport(j, { today, photos = [] }) {
  const last = lastVisit(j, today)
  const started = j.profile.started && j.profile.started <= today ? j.profile.started : ''
  const since = last ? last.date : started || addDays(today, -90)
  const sinceLabel = last ? `your visit on ${fmtDate(last.date, { year: true })}` : started ? `you started this journal (${fmtDate(started, { year: true })})` : 'the last 3 months'
  const next = nextVisit(j, today)

  const concerns = j.concerns.slice().sort((a, b) => a.area.localeCompare(b.area))
  const treatments = j.treatments.filter((t) => t.status === 'active' || t.status === 'paused' || t.status === 'planned')

  const changes = []
  for (const t of j.treatments) {
    t.log.forEach((e, i) => { if (e.date >= since) changes.push({ date: e.date, text: treatmentEvent(t.name, e.status, t.log[i - 1]?.status), note: e.note || '' }) })
  }
  for (const c of j.concerns) {
    for (const e of c.log) {
      if (e.date < since) continue
      if (e.status) changes.push({ date: e.date, text: `${c.name} marked ${STATUS[e.status]?.label.toLowerCase()}`, note: '' })
      if (e.certainty && e.certainty !== 'me') changes.push({ date: e.date, text: `${CERTAINTY[e.certainty]}: ${c.name}`, note: c.diagnosis })
    }
  }
  changes.sort((a, b) => a.date.localeCompare(b.date))

  const ratings = []
  for (const area of j.areas) {
    for (const s of SYMPTOMS[area]) {
      const points = symptomPoints(j.checkins, s.id, since)
      const sn = startNow(points)
      if (sn) ratings.push({ area, label: s.label, ...sn, n: points.length })
    }
  }

  const results = resultGroups(j.results).map((g) => ({ ...g, flag: rangeFlag(g.latest), range: rangeText(g.latest) }))
  const notes = j.checkins.filter((c) => c.date >= since && c.note.trim()).slice(-8).reverse()
  const recentPhotos = photos.filter((p) => p.date >= since).length

  return {
    today, since, sinceLabel, next, last,
    doctor: j.profile.doctor || last?.doctor || '', clinic: j.profile.clinic || last?.clinic || '',
    background: j.profile.background.trim(), concerns, treatments, changes, ratings,
    adherence: adherence(j.checkins, since), results, notes, recentPhotos,
    questions: j.profile.questions.split('\n').map((q) => q.trim()).filter(Boolean),
  }
}

// ── Backups ────────────────────────────────────────────────────────────────
export function parseBackup(raw) {
  let data = raw
  if (typeof raw === 'string') {
    try { data = JSON.parse(raw) } catch { return { error: "That file isn't a journal backup." } }
  }
  if (!data || data.app !== BACKUP_APP) return { error: "That file isn't a journal backup." }
  const journal = normalize(data.journal)
  if (!journal) return { error: 'That backup is damaged and could not be read.' }
  const photos = list(data.photos).filter((p) => p && isKey(p.date) && AREAS.includes(p.area)
    && typeof p.dataUrl === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.dataUrl))
    .map((p) => ({ id: text(p.id, 60) || newId(), date: p.date, area: p.area, angle: text(p.angle, 20), note: text(p.note, 300), dataUrl: p.dataUrl }))
  return { journal, photos }
}

// Adds a backup to what's already here without duplicating anything: same id,
// or the same concern, check-in day, treatment, visit or reading.
export function mergeJournals(base, add) {
  const out = JSON.parse(JSON.stringify(base))
  out.areas = AREAS.filter((a) => base.areas.includes(a) || add.areas.includes(a))
  for (const k of ['doctor', 'clinic', 'background', 'questions']) if (!out.profile[k].trim() && add.profile[k].trim()) out.profile[k] = add.profile[k]
  const same = {
    concerns: (x) => `${x.area}|${groupKey(x.name)}`,
    checkins: (x) => x.date,
    treatments: (x) => `${groupKey(x.name)}|${x.start}`,
    visits: (x) => `${x.date}|${groupKey(x.doctor)}`,
    results: (x) => `${groupKey(x.name)}|${x.date}|${x.value}`,
  }
  for (const [col, key] of Object.entries(same)) {
    const ids = new Set(out[col].map((x) => x.id))
    const keys = new Set(out[col].map(key))
    for (const x of add[col]) {
      if (ids.has(x.id) || keys.has(key(x))) continue
      out[col].push(x)
      ids.add(x.id)
      keys.add(key(x))
    }
  }
  out.checkins.sort((a, b) => a.date.localeCompare(b.date))
  return out
}

// ── Calendar reminder ──────────────────────────────────────────────────────
// An all-day event with an alert at 9 am the day before.
export function icsEvent({ date, title, details = '', now = new Date() }) {
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, (m) => `\\${m}`)
  const day = date.replace(/-/g, '')
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//kranthikiran.com//Skin and hair journal//EN', 'BEGIN:VEVENT',
    `UID:${day}-${newId()}@kranthikiran.com`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day}`,
    `DTEND;VALUE=DATE:${addDays(date, 1).replace(/-/g, '')}`, `SUMMARY:${esc(title)}`,
    ...(details ? [`DESCRIPTION:${esc(details)}`] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:-PT15H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n')
}
