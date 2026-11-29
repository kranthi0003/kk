import React, { useEffect, useId, useRef, useState } from 'react'
import {
  AREA_LABEL, CERTAINTY, CONCERN_IDEAS, SCALE, STATUS, SYMPTOMS, TOOK,
  changeConcern, comingUp, fmtDate, icsEvent, newId, relDays,
} from '../../lib/healthJournal.mjs'
import { Btn, Card, Chip, Choice, Empty, Field, Rating, RULE, SEVERITY, Sheet, TONE, download, tint } from './kit'

export default function Today({ j, update, today, photos, notify, go, onBackup }) {
  return (
    <div className="space-y-4">
      <CheckIn j={j} update={update} today={today} notify={notify} />
      <ComingUp j={j} today={today} photos={photos} go={go} onBackup={onBackup} />
      <Concerns j={j} update={update} today={today} notify={notify} />
    </div>
  )
}

const draftOf = (e) => ({ scores: { ...(e?.scores || {}) }, took: e?.took || '', note: e?.note || '' })

function CheckIn({ j, update, today, notify }) {
  const [date, setDate] = useState(today)
  const entry = j.checkins.find((c) => c.date === date)
  const [draft, setDraft] = useState(() => draftOf(entry))
  const [editing, setEditing] = useState(!entry)
  const [error, setError] = useState('')
  const using = j.treatments.some((t) => t.status === 'active' && j.areas.includes(t.area))

  const pickDate = (d) => {
    if (!d || d > today) return
    const e = j.checkins.find((c) => c.date === d)
    setDate(d)
    setDraft(draftOf(e))
    setEditing(!e)
    setError('')
  }

  // Past midnight, a page left open on "today" moves on to the new day.
  const shownToday = useRef(today)
  useEffect(() => {
    if (shownToday.current === today) return
    if (date === shownToday.current) {
      setDate(today)
      setDraft(draftOf())
      setEditing(true)
    }
    shownToday.current = today
  }, [today, date])

  const save = () => {
    const scores = Object.fromEntries(Object.entries(draft.scores).filter(([, v]) => Number.isInteger(v)))
    const note = draft.note.trim()
    if (!Object.keys(scores).length && !draft.took && !note) { setError('Rate at least one thing, or write a note.'); return }
    update((d) => {
      d.checkins = [...d.checkins.filter((c) => c.date !== date), { id: entry?.id || newId(), date, scores, took: draft.took, note }]
        .sort((a, b) => a.date.localeCompare(b.date))
      return d
    })
    setEditing(false)
    setError('')
    notify(date === today ? 'Today’s check-in is saved' : `Check-in for ${fmtDate(date)} saved`)
  }

  const remove = () => {
    if (!window.confirm('Delete this check-in?')) return
    update((d) => { d.checkins = d.checkins.filter((c) => c.date !== date); return d })
    setDraft(draftOf())
    setEditing(true)
    notify('Check-in deleted')
  }

  const title = date === today ? 'How is it today?' : `How was it on ${fmtDate(date)}?`
  const datePicker = (
    <label className="flex-shrink-0">
      <span className="sr-only">Check-in date</span>
      <input type="date" className="hj-in hj-in-sm" value={date} max={today} onChange={(e) => pickDate(e.target.value)} />
    </label>
  )

  if (!editing && entry) {
    const rated = j.areas.flatMap((a) => SYMPTOMS[a]).filter((s) => Number.isInteger(entry.scores[s.id]))
    return (
      <Card title={title} action={datePicker}>
        <p className="flex items-center gap-1.5 text-[14px] font-semibold" style={{ color: tint(TONE.good, 45) }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
          Checked in
        </p>
        {rated.length > 0 && (
          <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1.5">
            {rated.map((s) => {
              const v = entry.scores[s.id]
              return (
                <li key={s.id} className="flex items-baseline justify-between gap-3 text-[14.5px]">
                  <span>{s.label}</span>
                  <span className="tabular-nums font-medium" style={{ color: tint(SEVERITY[v], 40) }}>{v} · {SCALE[v]}</span>
                </li>
              )
            })}
          </ul>
        )}
        {entry.took && <p className="mt-2 text-[14px]">Treatments used: {TOOK.find(([k]) => k === entry.took)[1].toLowerCase()}</p>}
        {entry.note && <p className="mt-2 text-[14px] text-muted-foreground whitespace-pre-line">“{entry.note}”</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn small onClick={() => setEditing(true)}>Edit</Btn>
          <Btn small kind="ghost" onClick={remove}>Delete</Btn>
        </div>
      </Card>
    )
  }

  return (
    <Card title={title} sub="0 means none, 5 means very bad. Skip anything that doesn’t apply." action={datePicker}>
      <form onSubmit={(e) => { e.preventDefault(); save() }} noValidate>
        {j.areas.map((area) => (
          <div key={area} className="mb-2">
            {j.areas.length > 1 && <h3 className="mt-1 text-[11.5px] font-mono font-semibold uppercase tracking-wider text-muted-foreground">{AREA_LABEL[area]}</h3>}
            {SYMPTOMS[area].map((s) => (
              <Rating key={s.id} label={s.label} value={draft.scores[s.id]}
                onChange={(v) => setDraft((d) => ({ ...d, scores: { ...d.scores, [s.id]: v } }))} />
            ))}
          </div>
        ))}
        {(using || draft.took) && (
          <Choice className="mt-4" legend="Did you use your treatments?" options={TOOK} value={draft.took}
            onChange={(took) => setDraft((d) => ({ ...d, took }))} />
        )}
        <Field className="mt-4" as="textarea" rows={2} maxLength={1000} label="Anything new? (optional)"
          placeholder="Side effects, stress, sleep, a new product…" value={draft.note}
          onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))} />
        {error && <p role="alert" className="mt-3 text-[13.5px] font-medium" style={{ color: tint(TONE.bad, 70) }}>{error}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn kind="primary" type="submit">Save check-in</Btn>
          {entry && <Btn kind="ghost" onClick={() => { setDraft(draftOf(entry)); setEditing(false); setError('') }}>Cancel</Btn>}
        </div>
      </form>
    </Card>
  )
}

const UP_ICON = { visit: '🩺', review: '💊', tests: '🧪', photos: '📷', backup: '💾' }

function ComingUp({ j, today, photos, go, onBackup }) {
  const items = comingUp(j, { today, photos })
  if (!items.length) return null
  const calendar = (it) => download(
    `doctor-visit-${it.date}.ics`,
    icsEvent({ date: it.date, title: `Dermatologist visit${it.visit.doctor ? ` with ${it.visit.doctor}` : ''}`, details: it.visit.clinic }),
    'text/calendar',
  )
  const action = {
    visit: (it) => <Btn small onClick={() => calendar(it)}>Add to calendar</Btn>,
    tests: () => <Btn small onClick={() => go('doctor')}>Add results</Btn>,
    photos: () => <Btn small onClick={() => go('progress', 'hj-photos')}>Photos</Btn>,
    backup: () => <Btn small onClick={onBackup}>Back up</Btn>,
  }
  return (
    <Card title="Coming up">
      <ul>
        {items.map((it, i) => (
          <li key={`${it.kind}-${i}`} className="flex items-center gap-3 py-2.5" style={i ? { borderTop: RULE } : undefined}>
            <span aria-hidden="true" className="w-7 text-center text-[18px] flex-shrink-0">{UP_ICON[it.kind]}</span>
            <div className="flex-1 min-w-0">
              <p className="text-[14.5px] leading-snug">{it.text}</p>
              {it.date && <p className="text-[12.5px] text-muted-foreground">{fmtDate(it.date)} · {relDays(it.date, today)}</p>}
            </div>
            {action[it.kind]?.(it)}
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Concerns({ j, update, today, notify }) {
  const [sheet, setSheet] = useState(null)
  const mine = j.concerns.filter((c) => j.areas.includes(c.area))
  const open = mine.filter((c) => c.status !== 'resolved')
  const resolved = mine.filter((c) => c.status === 'resolved')

  const save = (f) => {
    const fields = {
      area: f.area, name: f.name.trim(), status: f.status, certainty: f.certainty,
      diagnosis: f.certainty === 'me' ? '' : f.diagnosis.trim(), since: f.since, notes: f.notes.trim(),
    }
    update((d) => {
      if (sheet.item) d.concerns = d.concerns.map((c) => (c.id === sheet.item.id ? changeConcern(c, fields, today) : c))
      else d.concerns.push({ id: newId(), ...fields, log: fields.certainty === 'me' ? [] : [{ date: today, certainty: fields.certainty }] })
      return d
    })
    notify(sheet.item ? 'Saved' : `Now tracking: ${fields.name}`)
    setSheet(null)
  }
  const remove = () => {
    if (!window.confirm(`Delete “${sheet.item.name}” and its history?`)) return
    update((d) => { d.concerns = d.concerns.filter((c) => c.id !== sheet.item.id); return d })
    notify('Deleted')
    setSheet(null)
  }

  return (
    <Card title="What you’re tracking" sub="Your concerns, and what your doctor says about them."
      action={<Btn small onClick={() => setSheet({})}>Add</Btn>}>
      {!mine.length ? (
        <Empty>Nothing yet. Add what’s bothering you, like hair fall or dark spots.</Empty>
      ) : (
        <>
          {j.areas.map((area) => {
            const items = open.filter((c) => c.area === area)
            if (!items.length) return null
            return (
              <div key={area} className="mb-2 last:mb-0">
                {j.areas.length > 1 && <h3 className="text-[11.5px] font-mono font-semibold uppercase tracking-wider text-muted-foreground">{AREA_LABEL[area]}</h3>}
                <ul>{items.map((c) => <ConcernRow key={c.id} c={c} onOpen={() => setSheet({ item: c })} />)}</ul>
              </div>
            )
          })}
          {resolved.length > 0 && (
            <details className="mt-2">
              <summary className="cursor-pointer text-[13.5px] font-medium text-muted-foreground py-1">Resolved ({resolved.length})</summary>
              <ul>{resolved.map((c) => <ConcernRow key={c.id} c={c} onOpen={() => setSheet({ item: c })} />)}</ul>
            </details>
          )}
        </>
      )}
      {sheet && <ConcernSheet j={j} item={sheet.item} today={today} onClose={() => setSheet(null)} onSave={save} onDelete={remove} />}
    </Card>
  )
}

function ConcernRow({ c, onOpen }) {
  return (
    <li style={{ borderTop: RULE }}>
      <button type="button" onClick={onOpen} className="w-full text-left py-2.5 flex items-center gap-3 rounded-lg">
        <span className="flex-1 min-w-0">
          <span className="block text-[15px] font-medium leading-snug">{c.name}</span>
          <span className="block text-[12.5px] text-muted-foreground mt-0.5">{CERTAINTY[c.certainty]}{c.diagnosis ? ` · ${c.diagnosis}` : ''}</span>
        </span>
        <Chip tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Chip>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-muted-foreground flex-shrink-0" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </button>
    </li>
  )
}

function ConcernSheet({ j, item, today, onClose, onSave, onDelete }) {
  const [f, setF] = useState(() => (item
    ? { ...item }
    : { area: j.areas[0], name: '', status: 'active', certainty: 'me', diagnosis: '', since: '', notes: '' }))
  const [error, setError] = useState('')
  const listId = useId()
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }))
  const tracked = new Set(j.concerns.map((c) => `${c.area}|${c.name.toLowerCase()}`))
  const ideas = CONCERN_IDEAS[f.area].flatMap(([, names]) => names).filter((n) => !tracked.has(`${f.area}|${n.toLowerCase()}`))
  const save = () => { if (!f.name.trim()) { setError('Give it a name, like “Hair fall”.'); return } onSave(f) }

  return (
    <Sheet title={item ? 'Edit concern' : 'Add a concern'} onClose={onClose} footer={(
      <>
        {item && <Btn kind="danger" className="mr-auto" onClick={onDelete}>Delete</Btn>}
        <Btn kind="ghost" onClick={onClose}>Cancel</Btn>
        <Btn kind="primary" onClick={save}>Save</Btn>
      </>
    )}>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save() }} noValidate>
        {j.areas.length > 1 && (
          <Choice legend="It’s about your" options={j.areas.map((a) => [a, AREA_LABEL[a]])} value={f.area} onChange={set('area')} />
        )}
        <div>
          <Field label="What is it?" value={f.name} onChange={(e) => { set('name')(e); setError('') }} list={listId}
            placeholder={f.area === 'hair' ? 'e.g. Hair fall' : 'e.g. Dark spots'} maxLength={120} error={error} />
          <datalist id={listId}>{ideas.map((n) => <option key={n} value={n} />)}</datalist>
          {!item && !f.name && ideas.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ideas.slice(0, 8).map((n) => (
                <button key={n} type="button" onClick={() => setF((x) => ({ ...x, name: n }))}
                  className="px-2.5 py-1 rounded-full text-[12.5px] text-muted-foreground hover:text-foreground" style={{ boxShadow: 'inset 0 0 0 1px var(--color-border)' }}>
                  {n}
                </button>
              ))}
            </div>
          )}
        </div>
        <Choice legend="How is it now?" options={Object.entries(STATUS).map(([k, s]) => [k, s.label])} value={f.status} onChange={set('status')} />
        <Choice legend="Who says so?" options={Object.entries(CERTAINTY)} value={f.certainty} onChange={set('certainty')} />
        {f.certainty !== 'me' && (
          <Field label="Doctor’s words (optional)" value={f.diagnosis} onChange={set('diagnosis')} maxLength={300}
            placeholder="What the doctor called it" />
        )}
        <Field label="First noticed (optional)" type="date" max={today} value={f.since} onChange={set('since')} />
        <Field as="textarea" rows={3} label="Notes (optional)" value={f.notes} onChange={set('notes')} maxLength={2000} />
        {item?.log.length > 0 && (
          <div>
            <h3 className="text-[13px] font-medium mb-1">History</h3>
            <ul className="text-[13.5px] text-muted-foreground space-y-0.5">
              {item.log.slice().reverse().map((e, i) => (
                <li key={i}>
                  {fmtDate(e.date, { year: true })} · {[e.status && STATUS[e.status].label, e.certainty && CERTAINTY[e.certainty]].filter(Boolean).join(' · ')}
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </Sheet>
  )
}
