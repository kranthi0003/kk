import React, { useState } from 'react'
import {
  AREA_LABEL, KINDS, TREAT_STATUS, WHEN, changeTreatment, fmtDate, howLong, lastVisit, newId, treatmentEvent,
} from '../../lib/healthJournal.mjs'
import { Btn, Card, Chip, Choice, Empty, Field, RULE, Sheet, TONE, tint } from './kit'

const ORDER = { active: 0, paused: 1, planned: 2, stopped: 3 }

export default function Treatments({ j, update, today, notify }) {
  const [sheet, setSheet] = useState(null)
  const mine = j.treatments.filter((t) => j.areas.includes(t.area))
  const current = mine.filter((t) => t.status !== 'stopped').sort((a, b) => ORDER[a.status] - ORDER[b.status] || (b.start || '').localeCompare(a.start || ''))
  const past = mine.filter((t) => t.status === 'stopped').sort((a, b) => (b.end || '').localeCompare(a.end || ''))

  const setStatus = (t, status, date = today, note = '') => {
    update((d) => { d.treatments = d.treatments.map((x) => (x.id === t.id ? changeTreatment(x, status, date, note) : x)); return d })
    notify(treatmentEvent(t.name, status, t.status))
    setSheet(null)
  }
  const onStatus = (t, status) => (status === 'paused' || status === 'stopped' ? setSheet({ kind: 'status', item: t, status }) : setStatus(t, status))

  const save = (f) => {
    const fields = {
      area: f.area, name: f.name.trim(), kind: f.kind, how: f.how.trim(), when: f.when, by: f.by,
      doctor: f.by === 'doctor' ? f.doctor.trim() : '', reason: f.reason.trim(), review: f.review,
      notes: f.notes.trim(), sideEffects: f.sideEffects.trim(),
    }
    const item = sheet.item
    update((d) => {
      if (item) {
        d.treatments = d.treatments.map((t) => (t.id === item.id ? { ...t, ...fields, start: f.start || t.start } : t))
      } else {
        const start = f.status === 'active' ? f.start || today : ''
        d.treatments.push({ id: newId(), ...fields, start, end: '', status: f.status, log: [{ date: start || today, status: f.status }] })
      }
      return d
    })
    notify(item ? 'Saved' : `Added ${fields.name}`)
    setSheet(null)
  }
  const remove = () => {
    if (!window.confirm(`Delete “${sheet.item.name}” completely? To keep it in your history, use Stop instead.`)) return
    update((d) => { d.treatments = d.treatments.filter((t) => t.id !== sheet.item.id); return d })
    notify('Deleted')
    setSheet(null)
  }

  const both = j.areas.length > 1
  return (
    <div className="space-y-4">
      <Card title="Treatments" sub="Only what your doctor prescribed or what you actually use."
        action={<Btn small kind="primary" onClick={() => setSheet({ kind: 'edit' })}>Add</Btn>}>
        {!current.length ? (
          <Empty>Nothing yet. When your doctor prescribes something, or you start a product, add it here.</Empty>
        ) : (
          <ul className="space-y-2.5">
            {current.map((t) => <TreatmentCard key={t.id} t={t} today={today} both={both} onEdit={() => setSheet({ kind: 'edit', item: t })} onStatus={(s) => onStatus(t, s)} />)}
          </ul>
        )}
      </Card>

      {past.length > 0 && (
        <Card title="Stopped" sub="Kept so you and your doctor can see what you’ve tried.">
          <ul className="space-y-2.5">
            {past.map((t) => <TreatmentCard key={t.id} t={t} today={today} both={both} onEdit={() => setSheet({ kind: 'edit', item: t })} onStatus={(s) => onStatus(t, s)} />)}
          </ul>
        </Card>
      )}

      {sheet?.kind === 'edit' && <TreatmentSheet j={j} item={sheet.item} today={today} onClose={() => setSheet(null)} onSave={save} onDelete={remove} />}
      {sheet?.kind === 'status' && (
        <StatusSheet t={sheet.item} status={sheet.status} today={today} onClose={() => setSheet(null)}
          onSave={(date, note) => setStatus(sheet.item, sheet.status, date, note)} />
      )}
    </div>
  )
}

function TreatmentCard({ t, today, both, onEdit, onStatus }) {
  const s = TREAT_STATUS[t.status]
  const when = WHEN.filter(([w]) => t.when.includes(w)).map(([, l]) => l).join(' and ')
  const use = [t.how, when].filter(Boolean).join(' · ') || KINDS[t.kind] || ''
  const period = t.status === 'planned' ? 'Not started yet'
    : t.status === 'stopped' ? `${t.start ? `${fmtDate(t.start)} to ` : 'Until '}${fmtDate(t.end)}`
      : t.start ? `Since ${fmtDate(t.start)} (${howLong(t.start, today)})` : ''
  const who = t.by === 'doctor' ? `Prescribed${t.doctor ? ` by ${t.doctor}` : ''}` : 'My own choice'
  const stopNote = t.status === 'stopped' ? t.log.filter((e) => e.status === 'stopped').pop()?.note : ''
  return (
    <li className="rounded-2xl p-3.5" style={{ border: RULE }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15.5px] font-semibold leading-snug">{t.name}</h3>
          {use && <p className="text-[13.5px] text-muted-foreground mt-0.5">{use}</p>}
        </div>
        <Chip tone={s.tone}>{s.label}</Chip>
      </div>
      <p className="text-[12.5px] text-muted-foreground mt-2">{[both && AREA_LABEL[t.area], period, who].filter(Boolean).join(' · ')}</p>
      {stopNote && <p className="text-[13px] text-muted-foreground mt-1">Why stopped: {stopNote}</p>}
      {t.sideEffects && <p className="text-[13px] mt-1.5 font-medium" style={{ color: tint(TONE.warn, 55) }}>Side effects: {t.sideEffects}</p>}
      {t.review && t.status !== 'stopped' && <p className="text-[12.5px] text-muted-foreground mt-1">Review with your doctor: {fmtDate(t.review)}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Btn small onClick={onEdit}>Edit</Btn>
        {t.status === 'planned' && <Btn small onClick={() => onStatus('active')}>Started today</Btn>}
        {t.status === 'active' && <Btn small onClick={() => onStatus('paused')}>Pause</Btn>}
        {t.status === 'paused' && <Btn small onClick={() => onStatus('active')}>Resume</Btn>}
        {t.status !== 'stopped' && <Btn small onClick={() => onStatus('stopped')}>Stop</Btn>}
        {t.status === 'stopped' && <Btn small onClick={() => onStatus('active')}>Use again</Btn>}
      </div>
    </li>
  )
}

function TreatmentSheet({ j, item, today, onClose, onSave, onDelete }) {
  const doctor = j.profile.doctor || lastVisit(j, today)?.doctor || ''
  const [f, setF] = useState(() => (item
    ? { ...item }
    : { area: j.areas[0], name: '', kind: '', how: '', when: [], by: 'doctor', doctor, status: 'active', start: today, reason: '', review: '', notes: '', sideEffects: '' }))
  const [error, setError] = useState('')
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }))
  const save = () => { if (!f.name.trim()) { setError('Add its name, as written on the prescription or pack.'); return } onSave(f) }

  return (
    <Sheet title={item ? `Edit ${item.name}` : 'Add a treatment'} onClose={onClose} footer={(
      <>
        {item && <Btn kind="danger" className="mr-auto" onClick={onDelete}>Delete</Btn>}
        <Btn kind="ghost" onClick={onClose}>Cancel</Btn>
        <Btn kind="primary" onClick={save}>Save</Btn>
      </>
    )}>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save() }} noValidate>
        <Field label="Name" value={f.name} onChange={(e) => { set('name')(e); setError('') }} maxLength={120}
          placeholder="With the strength, e.g. 2% lotion" error={error} />
        {j.areas.length > 1 && <Choice legend="For your" options={j.areas.map((a) => [a, AREA_LABEL[a]])} value={f.area} onChange={set('area')} />}
        <Field as="select" label="Type (optional)" value={f.kind} onChange={set('kind')}>
          <option value="">Choose…</option>
          {Object.entries(KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </Field>
        <Field label="How to use it" value={f.how} onChange={set('how')} maxLength={300} placeholder="Dose and how, as your doctor said" />
        <Choice type="checkbox" legend="When (optional)" options={WHEN} value={f.when} onChange={set('when')} />
        <Choice legend="Who suggested it?" options={[['doctor', 'My doctor'], ['me', 'Me']]} value={f.by} onChange={set('by')} />
        {f.by === 'doctor' && <Field label="Doctor’s name (optional)" value={f.doctor} onChange={set('doctor')} maxLength={120} />}
        {!item && <Choice legend="Have you started it?" options={[['active', 'Yes, using it'], ['planned', 'Not yet']]} value={f.status} onChange={set('status')} />}
        {(item ? item.status !== 'planned' : f.status === 'active') && (
          <Field label="Started on" type="date" max={today} value={f.start} onChange={set('start')} />
        )}
        <details className="rounded-2xl px-4 py-1" style={{ border: RULE }} open={Boolean(item && (item.reason || item.review || item.notes || item.sideEffects))}>
          <summary className="cursor-pointer py-2.5 text-[14px] font-medium">More details (optional)</summary>
          <div className="space-y-4 pb-4 pt-1">
            <Field label="What it’s for" value={f.reason} onChange={set('reason')} maxLength={300} />
            <Field label="Review it with your doctor on" type="date" value={f.review} onChange={set('review')} />
            <Field as="textarea" rows={2} label="Instructions and notes" value={f.notes} onChange={set('notes')} maxLength={2000} />
            <Field as="textarea" rows={2} label="Side effects" value={f.sideEffects} onChange={set('sideEffects')} maxLength={500}
              placeholder="Anything it’s caused, even if mild" />
          </div>
        </details>
      </form>
    </Sheet>
  )
}

function StatusSheet({ t, status, today, onClose, onSave }) {
  const [date, setDate] = useState(today)
  const [note, setNote] = useState('')
  const verb = status === 'paused' ? 'Pause' : 'Stop'
  return (
    <Sheet title={`${verb} ${t.name}`} onClose={onClose} footer={(
      <>
        <Btn kind="ghost" onClick={onClose}>Cancel</Btn>
        <Btn kind="primary" onClick={() => onSave(date || today, note.trim())}>{verb}</Btn>
      </>
    )}>
      <div className="space-y-5">
        <Field label="From" type="date" value={date} max={today} min={t.start || undefined} onChange={(e) => setDate(e.target.value)} />
        <Field as="textarea" rows={3} label="Why? (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300}
          placeholder={status === 'stopped' ? 'e.g. course finished, side effects, doctor’s advice' : 'e.g. travelling, irritation'} />
        <p className="text-[13px] text-muted-foreground">It stays in your history either way.</p>
      </div>
    </Sheet>
  )
}
