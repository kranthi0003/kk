import React, { useEffect, useId, useRef, useState } from 'react'
import {
  AREA_LABEL, RESULT_IDEAS, fmtDate, lastVisit, newId, num, rangeFlag, rangeText, resultGroups,
} from '../../lib/healthJournal.mjs'
import { Btn, Card, Chip, Choice, Empty, Field, RULE, Sheet, Spark } from './kit'

export default function Doctor({ j, update, today, notify, openReport }) {
  return (
    <div className="space-y-4">
      <Card title="Seeing your doctor soon?" sub="A short summary of everything since your last visit, to print or show on your phone.">
        <Btn kind="primary" onClick={openReport}>Prepare my visit summary</Btn>
      </Card>
      <Visits j={j} update={update} today={today} notify={notify} />
      <Results j={j} update={update} today={today} notify={notify} />
      <Questions j={j} update={update} />
    </div>
  )
}

const FLAG = { low: ['Below range', 'bad'], high: ['Above range', 'bad'], in: ['In range', 'good'] }
export const FlagChip = ({ flag }) => (flag ? <Chip tone={FLAG[flag][1]}>{FLAG[flag][0]}</Chip> : null)

function Chevron() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="hj-chev text-muted-foreground flex-shrink-0" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
}

function Visits({ j, update, today, notify }) {
  const [sheet, setSheet] = useState(null)
  const visits = j.visits.slice().sort((a, b) => b.date.localeCompare(a.date))

  const save = (f) => {
    const fields = {
      date: f.date, doctor: f.doctor.trim(), clinic: f.clinic.trim(), areas: f.areas, said: f.said.trim(),
      diagnosis: f.diagnosis.trim(), prescribed: f.prescribed.trim(), tests: f.tests.trim(), next: f.next > f.date ? f.next : '',
    }
    update((d) => {
      if (sheet.item) d.visits = d.visits.map((v) => (v.id === sheet.item.id ? { ...v, ...fields } : v))
      else d.visits.push({ id: newId(), ...fields })
      return d
    })
    notify(f.date > today ? 'Visit added to Coming up' : 'Visit saved')
    setSheet(null)
  }
  const remove = () => {
    if (!window.confirm('Delete this visit and its notes?')) return
    update((d) => { d.visits = d.visits.filter((v) => v.id !== sheet.item.id); return d })
    notify('Deleted')
    setSheet(null)
  }

  return (
    <Card title="Visits" sub="What your doctor said, visit by visit." action={<Btn small kind="primary" onClick={() => setSheet({})}>Add visit</Btn>}>
      {!visits.length ? (
        <Empty>No visits yet. After an appointment, note what the doctor said, what they prescribed and when to go back. Booked one? Add it with its date.</Empty>
      ) : (
        <ul className="space-y-2">
          {visits.map((v, i) => <VisitItem key={v.id} v={v} today={today} both={j.areas.length > 1} open={i === 0} onEdit={() => setSheet({ item: v })} />)}
        </ul>
      )}
      {sheet && <VisitSheet j={j} item={sheet.item} today={today} onClose={() => setSheet(null)} onSave={save} onDelete={remove} />}
    </Card>
  )
}

function VisitItem({ v, today, both, open, onEdit }) {
  const upcoming = v.date > today
  const parts = [['What the doctor said', v.said], ['Diagnosis', v.diagnosis], ['Prescribed or changed', v.prescribed], ['Tests to do', v.tests]].filter(([, t]) => t)
  const who = [v.doctor, v.clinic].filter(Boolean).join(' · ') || 'Doctor visit'
  return (
    <li className="rounded-2xl" style={{ border: RULE }}>
      <details open={open} className="hj-details">
        <summary className="cursor-pointer px-3.5 py-3 flex items-center gap-3 rounded-2xl">
          <span className="flex-1 min-w-0">
            <span className="flex items-center gap-2 text-[15px] font-semibold">{fmtDate(v.date, { year: true })}{upcoming && <Chip tone="info">Upcoming</Chip>}</span>
            <span className="block text-[12.5px] text-muted-foreground truncate">{who}{both && v.areas.length ? ` · ${v.areas.map((a) => AREA_LABEL[a]).join(' and ')}` : ''}</span>
          </span>
          <Chevron />
        </summary>
        <div className="px-3.5 pb-3.5 space-y-3">
          {parts.map(([label, t]) => (
            <div key={label}>
              <p className="text-[11.5px] font-mono font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
              <p className="text-[14.5px] leading-relaxed whitespace-pre-line">{t}</p>
            </div>
          ))}
          {v.next && <p className="text-[14px]">Next visit: <b className="font-semibold">{fmtDate(v.next, { year: true })}</b></p>}
          {!parts.length && !v.next && <p className="text-[13.5px] text-muted-foreground">{upcoming ? 'Add notes after the visit.' : 'No notes yet.'}</p>}
          <Btn small onClick={onEdit}>{upcoming && !parts.length ? 'Edit' : 'Edit notes'}</Btn>
        </div>
      </details>
    </li>
  )
}

function VisitSheet({ j, item, today, onClose, onSave, onDelete }) {
  const last = lastVisit(j, today)
  const [f, setF] = useState(() => (item
    ? { ...item }
    : { date: today, doctor: j.profile.doctor || last?.doctor || '', clinic: j.profile.clinic || last?.clinic || '', areas: [...j.areas], said: '', diagnosis: '', prescribed: '', tests: '', next: '' }))
  const [error, setError] = useState('')
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }))
  const save = () => { if (!f.date) { setError('Pick the date of the visit.'); return } onSave(f) }

  return (
    <Sheet title={item ? 'Edit visit' : 'Add a visit'} onClose={onClose} footer={(
      <>
        {item && <Btn kind="danger" className="mr-auto" onClick={onDelete}>Delete</Btn>}
        <Btn kind="ghost" onClick={onClose}>Cancel</Btn>
        <Btn kind="primary" onClick={save}>Save</Btn>
      </>
    )}>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save() }} noValidate>
        <Field label="Date" type="date" value={f.date} onChange={(e) => { set('date')(e); setError('') }} error={error}
          hint={f.date > today ? 'A future date shows it in Coming up. Add notes after the visit.' : undefined} />
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Doctor" value={f.doctor} onChange={set('doctor')} maxLength={120} />
          <Field label="Clinic (optional)" value={f.clinic} onChange={set('clinic')} maxLength={120} />
        </div>
        {j.areas.length > 1 && <Choice type="checkbox" legend="Was it about" options={j.areas.map((a) => [a, AREA_LABEL[a]])} value={f.areas} onChange={set('areas')} />}
        <Field as="textarea" rows={4} label="What the doctor said" value={f.said} onChange={set('said')} maxLength={2000}
          placeholder="Their observations and advice, in your own words" />
        <Field label="Diagnosis (optional)" value={f.diagnosis} onChange={set('diagnosis')} maxLength={500} placeholder="Only what the doctor actually said" />
        <Field as="textarea" rows={2} label="Prescribed or changed (optional)" value={f.prescribed} onChange={set('prescribed')} maxLength={1000}
          hint="Add new medicines on the Treatments tab too, so you can track them." />
        <Field label="Tests to do (optional)" value={f.tests} onChange={set('tests')} maxLength={500} placeholder="e.g. vitamin D, ferritin" />
        <Field label="Next visit (optional)" type="date" min={f.date || undefined} value={f.next} onChange={set('next')} />
      </form>
    </Sheet>
  )
}

function Results({ j, update, today, notify }) {
  const [sheet, setSheet] = useState(null)
  const groups = resultGroups(j.results.filter((r) => !r.area || j.areas.includes(r.area)))

  const save = (f) => {
    const fields = {
      date: f.date, name: f.name.trim(), value: f.value.trim(), unit: f.unit.trim(), low: f.low.trim(), high: f.high.trim(),
      area: f.area, by: f.by, note: f.note.trim(),
    }
    update((d) => {
      if (sheet.item) d.results = d.results.map((r) => (r.id === sheet.item.id ? { ...r, ...fields } : r))
      else d.results.push({ id: newId(), ...fields })
      return d
    })
    notify(`${fields.name} saved`)
    setSheet(null)
  }
  const remove = () => {
    if (!window.confirm('Delete this reading?')) return
    update((d) => { d.results = d.results.filter((r) => r.id !== sheet.item.id); return d })
    notify('Deleted')
    setSheet(null)
  }

  return (
    <Card title="Tests and measurements" sub="Lab results and anything your doctor measured."
      action={<Btn small kind="primary" onClick={() => setSheet({})}>Add result</Btn>}>
      {!groups.length ? (
        <Empty>No results yet. Add blood tests, like vitamin D or ferritin, or your doctor’s measurements, like hair density.</Empty>
      ) : (
        <ul>
          {groups.map((g) => (
            <ResultGroup key={g.key} g={g} onEdit={(r) => setSheet({ item: r })}
              onAdd={() => setSheet({ preset: { name: g.name, unit: g.latest.unit, low: g.latest.low, high: g.latest.high, area: g.latest.area, by: g.latest.by } })} />
          ))}
        </ul>
      )}
      <p className="mt-3 text-[12.5px] text-muted-foreground">“Above” or “below range” only uses the range printed on your report, never a guess.</p>
      {sheet && <ResultSheet j={j} item={sheet.item} preset={sheet.preset} today={today} onClose={() => setSheet(null)} onSave={save} onDelete={remove} />}
    </Card>
  )
}

function ResultGroup({ g, onEdit, onAdd }) {
  const flag = rangeFlag(g.latest)
  const band = { low: num(g.latest.low), high: num(g.latest.high) }
  return (
    <li style={{ borderTop: RULE }}>
      <details className="hj-details">
        <summary className="cursor-pointer py-3 flex items-center gap-3 rounded-xl">
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-medium leading-snug">{g.name}</span>
            <span className="block text-[12.5px] text-muted-foreground">{fmtDate(g.latest.date)}{g.items.length > 1 ? ` · ${g.items.length} readings` : ''}</span>
          </span>
          <span className="flex flex-col items-end gap-1 text-right">
            <span className="text-[16px] font-semibold tabular-nums leading-none">{g.latest.value}{g.latest.unit && <span className="text-[12px] font-normal text-muted-foreground"> {g.latest.unit}</span>}</span>
            <FlagChip flag={flag} />
          </span>
          <Chevron />
        </summary>
        <div className="pb-3">
          {g.points.length > 1 && (
            <div className="mb-3">
              <Spark points={g.points} band={band} height={72} label={`${g.name} over time, from ${g.points[0].value} to ${g.points[g.points.length - 1].value}`} />
            </div>
          )}
          <ul className="space-y-1.5">
            {g.items.slice().reverse().map((r) => (
              <li key={r.id} className="flex items-center gap-3 text-[14px]">
                <span className="w-24 flex-shrink-0 text-muted-foreground tabular-nums text-[13px]">{r.date ? fmtDate(r.date, { year: true }) : 'No date'}</span>
                <span className="flex-1 min-w-0">
                  <span className="font-medium tabular-nums">{r.value}{r.unit ? ` ${r.unit}` : ''}</span>
                  {rangeText(r) && <span className="text-muted-foreground text-[12.5px]"> · range {rangeText(r)}</span>}
                  {r.note && <span className="block text-muted-foreground text-[12.5px]">{r.note}</span>}
                </span>
                <Btn small kind="ghost" onClick={() => onEdit(r)} aria-label={`Edit ${g.name} from ${r.date ? fmtDate(r.date, { year: true }) : 'no date'}`}>Edit</Btn>
              </li>
            ))}
          </ul>
          <Btn small className="mt-3" onClick={onAdd}>Add a new reading</Btn>
        </div>
      </details>
    </li>
  )
}

function ResultSheet({ j, item, preset, today, onClose, onSave, onDelete }) {
  const [f, setF] = useState(() => item
    ? { ...item }
    : { date: today, name: '', value: '', unit: '', low: '', high: '', area: '', by: 'lab', note: '', ...preset })
  const [errors, setErrors] = useState({})
  const listId = useId()
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }))
  const ideas = RESULT_IDEAS.filter(([, , area]) => !area || j.areas.includes(area))
  const known = [...new Set([...j.results.map((r) => r.name), ...ideas.map(([n]) => n)])]
  const setName = (name) => {
    const idea = RESULT_IDEAS.find(([n]) => n.toLowerCase() === name.trim().toLowerCase())
    const past = j.results.filter((r) => r.name.toLowerCase() === name.trim().toLowerCase()).pop()
    setF((x) => ({
      ...x, name,
      unit: x.unit || past?.unit || idea?.[1] || '',
      area: x.area || past?.area || idea?.[2] || '',
      low: x.low || past?.low || '', high: x.high || past?.high || '',
    }))
    setErrors((e) => ({ ...e, name: '' }))
  }
  const save = () => {
    const e = { name: f.name.trim() ? '' : 'What was tested or measured?', value: f.value.trim() ? '' : 'Add the result.' }
    setErrors(e)
    if (!e.name && !e.value) onSave(f)
  }
  const areaOptions = [['', 'General'], ...j.areas.map((a) => [a, AREA_LABEL[a]])]

  return (
    <Sheet title={item ? `Edit ${item.name}` : preset ? `New ${preset.name} reading` : 'Add a result'} onClose={onClose} footer={(
      <>
        {item && <Btn kind="danger" className="mr-auto" onClick={onDelete}>Delete</Btn>}
        <Btn kind="ghost" onClick={onClose}>Cancel</Btn>
        <Btn kind="primary" onClick={save}>Save</Btn>
      </>
    )}>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save() }} noValidate>
        {!preset && (
          <div>
            <Field label="Test or measurement" value={f.name} onChange={(e) => setName(e.target.value)} list={listId} maxLength={80}
              placeholder="e.g. Vitamin D" error={errors.name} />
            <datalist id={listId}>{known.map((n) => <option key={n} value={n} />)}</datalist>
            {!item && !f.name && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ideas.slice(0, 9).map(([n]) => (
                  <button key={n} type="button" onClick={() => setName(n)}
                    className="px-2.5 py-1 rounded-full text-[12.5px] text-muted-foreground hover:text-foreground" style={{ boxShadow: 'inset 0 0 0 1px var(--color-border)' }}>
                    {n}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="grid grid-cols-[1fr_7.5rem] gap-3">
          <Field label="Result" value={f.value} onChange={(e) => { set('value')(e); setErrors((x) => ({ ...x, value: '' })) }} maxLength={40}
            placeholder="e.g. 32, or Normal" error={errors.value} />
          <Field label="Unit" value={f.unit} onChange={set('unit')} maxLength={20} placeholder="ng/mL" />
        </div>
        <Field label="Date" type="date" max={today} value={f.date} onChange={set('date')}
          hint="Leave it empty if you don’t know. Results without a date aren’t charted." />
        <fieldset>
          <legend className="text-[13px] font-medium mb-1.5">Normal range on the report (optional)</legend>
          <div className="grid grid-cols-2 gap-3">
            <Field label="From" value={f.low} onChange={set('low')} inputMode="decimal" maxLength={12} placeholder="e.g. 30" />
            <Field label="To" value={f.high} onChange={set('high')} inputMode="decimal" maxLength={12} placeholder="e.g. 100" />
          </div>
          <p className="mt-1 text-[12px] text-muted-foreground">Copy it from the report. Leave it empty if none is printed.</p>
        </fieldset>
        <Choice legend="About" options={areaOptions} value={f.area} onChange={set('area')} />
        <Choice legend="Source" options={[['lab', 'Lab report'], ['doctor', 'My doctor'], ['me', 'Me']]} value={f.by} onChange={set('by')} />
        <Field label="Note (optional)" value={f.note} onChange={set('note')} maxLength={500} />
      </form>
    </Sheet>
  )
}

function Questions({ j, update }) {
  const [text, setText] = useState(j.profile.questions)
  const pending = useRef(null)
  const timer = useRef(0)
  const flush = () => {
    clearTimeout(timer.current)
    if (pending.current == null) return
    const v = pending.current
    pending.current = null
    update((d) => { d.profile.questions = v; return d })
  }
  const flushRef = useRef(flush)
  flushRef.current = flush
  useEffect(() => () => flushRef.current(), [])
  const change = (v) => {
    setText(v)
    pending.current = v
    clearTimeout(timer.current)
    timer.current = setTimeout(() => flushRef.current(), 600)
  }
  return (
    <Card title="Questions for your next visit" sub="One per line. They go on your visit summary.">
      <Field as="textarea" rows={4} label="Your questions" className="hj-label-hidden" value={text} maxLength={2000}
        placeholder={'Is the hair fall normal at this stage?\nCan I use sunscreen with this cream?'}
        onChange={(e) => change(e.target.value)} onBlur={flush} />
    </Card>
  )
}
