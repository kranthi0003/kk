import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BACKUP_APP, rangeFlag, resultChange, startNow, parseBackup, mergeJournals, emptyJournal,
  buildReport, changeTreatment, icsEvent,
} from './healthJournal.mjs'

test('results are flagged only against the range the lab gave', () => {
  assert.equal(rangeFlag({ value: '11', low: '', high: '' }), null)
  assert.equal(rangeFlag({ value: '11', low: '30', high: '100' }), 'low')
  assert.equal(rangeFlag({ value: '42,4', low: '30', high: '400' }), 'in')
  assert.equal(rangeFlag({ value: '5.1', low: '', high: '4.5' }), 'high')
  assert.equal(rangeFlag({ value: 'Normal', low: '0.4', high: '4' }), null)
})

test('percentage change only where it means something', () => {
  const pts = (a, b) => [{ date: '2026-01-01', value: a }, { date: '2026-04-01', value: b }]
  assert.deepEqual(
    resultChange(pts(120, 150), { name: 'Hair density', unit: 'hairs/cm²' }),
    { first: pts(120, 150)[0], last: pts(120, 150)[1], diff: 30, pct: 25, diffUnit: 'hairs/cm²' },
  )
  assert.equal(resultChange(pts(3, 2), { name: 'Acne grade (IGA 0–4)' }).pct, null)
  const pct = resultChange(pts(20, 15), { name: 'Miniaturised hairs', unit: '%' })
  assert.equal(pct.pct, null)
  assert.equal(pct.diffUnit, 'points')
  assert.equal(resultChange(pts(10, 5).slice(0, 1), {}), null)
})

test('self-ratings compare start and now, averaging once there are enough', () => {
  const pts = (...vs) => vs.map((value, i) => ({ date: `2026-01-${String(i + 1).padStart(2, '0')}`, value }))
  assert.equal(startNow(pts(3)), null)
  assert.deepEqual(startNow(pts(4, 2)), { start: 4, now: 2, diff: -2, averaged: false, verdict: 'better' })
  const avg = startNow(pts(4, 4, 5, 1, 2, 2))
  assert.equal(avg.averaged, true)
  assert.equal(avg.start, 4.3)
  assert.equal(avg.now, 1.7)
  assert.equal(avg.verdict, 'better')
  assert.equal(startNow(pts(2, 2, 3, 2, 2, 3)).verdict, 'same')
})

test('backups are checked and cleaned before anything is loaded', () => {
  assert.ok(parseBackup('not json').error)
  assert.ok(parseBackup({ app: 'something-else', journal: {} }).error)
  const { journal, photos } = parseBackup({
    app: BACKUP_APP,
    journal: {
      areas: ['hair', 'nails'],
      checkins: [
        { date: '2026-01-02', scores: { fall: 3, itch: 9, pimples: 2.5 } },
        { date: '2026-01-02', scores: { fall: 2 } },
        { date: '2026-02-30', scores: { fall: 1 } },
      ],
      results: [{ name: 'Vitamin D', value: '11', unit: 'ng/mL', date: '' }, { name: '', value: '1' }],
      concerns: [{ name: 'Hair fall', status: 'gone', log: [{ date: '2026-01-02', status: 'nope' }] }],
    },
    photos: [{ date: '2026-01-02', area: 'hair', dataUrl: 'javascript:alert(1)' }],
  })
  assert.deepEqual(journal.areas, ['hair'])
  assert.deepEqual(journal.checkins.map((c) => [c.date, c.scores]), [['2026-01-02', { fall: 2 }]])
  assert.deepEqual(journal.results.map((r) => [r.name, r.date]), [['Vitamin D', '']])
  assert.equal(journal.concerns[0].status, 'active')
  assert.deepEqual(journal.concerns[0].log, [])
  assert.deepEqual(photos, [])
})

test('adding a backup never duplicates what is already there', () => {
  const base = emptyJournal(['skin'], '2026-01-01')
  base.concerns.push({ id: 'a', area: 'skin', name: 'Dryness', status: 'active', certainty: 'me', diagnosis: '', since: '', notes: '', log: [] })
  base.profile.doctor = 'Dr. Rao'
  const add = emptyJournal(['hair', 'skin'], '2026-01-01')
  add.concerns.push({ id: 'b', area: 'skin', name: ' dryness ', status: 'active', certainty: 'me', diagnosis: '', since: '', notes: '', log: [] })
  add.concerns.push({ id: 'c', area: 'hair', name: 'Hair fall', status: 'active', certainty: 'me', diagnosis: '', since: '', notes: '', log: [] })
  add.profile.doctor = 'Someone else'
  add.profile.background = 'Family history of hair loss'
  const out = mergeJournals(base, add)
  assert.deepEqual(out.concerns.map((c) => c.id), ['a', 'c'])
  assert.deepEqual(out.areas, ['hair', 'skin'])
  assert.equal(out.profile.doctor, 'Dr. Rao')
  assert.equal(out.profile.background, 'Family history of hair loss')
})

test('the visit summary covers what changed since the last visit', () => {
  const j = emptyJournal(['hair'], '2026-01-01')
  j.visits.push({ id: 'v', date: '2026-02-01', doctor: 'Dr. Rao', clinic: '', areas: ['hair'], said: '', diagnosis: '', prescribed: '', tests: '', next: '2026-05-01' })
  let t = { id: 't', area: 'hair', name: 'Minoxidil 5%', kind: 'topical', how: '1 ml', when: ['pm'], by: 'doctor', doctor: '', start: '', end: '', review: '', status: 'planned', reason: '', notes: '', sideEffects: '', log: [{ date: '2026-01-10', status: 'planned' }] }
  t = changeTreatment(t, 'active', '2026-02-03')
  assert.equal(t.start, '2026-02-03')
  j.treatments.push(t)
  j.checkins.push(
    { id: '1', date: '2026-01-20', scores: { fall: 5 }, took: '', note: '' },
    { id: '2', date: '2026-02-10', scores: { fall: 4 }, took: 'all', note: 'Scalp a bit itchy' },
    { id: '3', date: '2026-03-10', scores: { fall: 2 }, took: 'some', note: '' },
  )
  const r = buildReport(j, { today: '2026-03-15' })
  assert.equal(r.since, '2026-02-01')
  assert.deepEqual(r.changes.map((c) => c.text), ['Started Minoxidil 5%'])
  assert.deepEqual(r.ratings.map((x) => [x.label, x.start, x.now, x.verdict]), [['Hair fall', 4, 2, 'better']])
  assert.deepEqual(r.adherence, { n: 2, all: 1, pct: 75 })
  assert.deepEqual(r.notes.map((n) => n.note), ['Scalp a bit itchy'])
  assert.equal(r.next.date, '2026-05-01')
})

test('calendar reminders are all-day events with escaped text', () => {
  const ics = icsEvent({ date: '2026-12-31', title: 'Visit, Dr. Rao; skin', now: new Date('2026-12-01T10:00:00Z') })
  assert.match(ics, /DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/)
  assert.match(ics, /SUMMARY:Visit\\, Dr\. Rao\\; skin/)
  assert.match(ics, /DTSTAMP:20261201T100000Z/)
  assert.match(ics, /TRIGGER:-PT15H/)
})
