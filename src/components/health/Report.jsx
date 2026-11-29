import React, { useMemo } from 'react'
import { AREA_LABEL, CERTAINTY, KINDS, STATUS, TREAT_STATUS, WHEN, buildReport, fmtDate, howLong } from '../../lib/healthJournal.mjs'
import { Btn, RULE, Sheet } from './kit'

const VERDICT = { better: 'better', worse: 'worse', same: 'about the same' }
const FLAG = { low: 'below the lab range', high: 'above the lab range', in: 'in the lab range' }

function Sec({ title, children }) {
  return (
    <section className="hj-avoid-break pt-4" style={{ borderTop: RULE }}>
      <h3 className="text-[13px] font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-2">{title}</h3>
      {children}
    </section>
  )
}

const None = ({ children }) => <p className="text-muted-foreground">{children}</p>

// The one-page summary to take to an appointment. It only restates what's in
// the journal and says where each piece came from; it never interprets.
export default function Report({ j, today, photos, onClose }) {
  const r = useMemo(() => buildReport(j, { today, photos }), [j, today, photos])
  const both = j.areas.length > 1
  const area = (a) => (both ? `${AREA_LABEL[a]}: ` : '')

  return (
    <Sheet wide title="Visit summary" readLabel="Summary text" onClose={onClose} className="hj-print-shell" panelClass="hj-print-shell" footer={(
      <>
        <Btn kind="ghost" onClick={onClose}>Close</Btn>
        <Btn kind="primary" onClick={() => window.print()}>Print or save as PDF</Btn>
      </>
    )}>
      <article className="hj-print space-y-4 text-[14.5px] leading-relaxed">
        <header>
          <p className="hj-print-only text-[22px] font-bold mb-1">Skin and hair summary</p>
          <p>
            Prepared {fmtDate(today, { year: true })}{r.doctor ? ` for ${r.doctor}` : ''}{r.clinic ? `, ${r.clinic}` : ''}.
            {' '}Covers the time since {r.sinceLabel}.
            {r.next ? ` Next visit: ${fmtDate(r.next.date, { year: true })}.` : ''}
          </p>
        </header>

        {r.background && <Sec title="Background"><p className="whitespace-pre-line">{r.background}</p></Sec>}

        <Sec title="Concerns">
          {!r.concerns.length ? <None>None recorded.</None> : (
            <ul className="space-y-1">
              {r.concerns.map((c) => (
                <li key={c.id}>
                  <b className="font-semibold">{area(c.area)}{c.name}</b>: {STATUS[c.status].label.toLowerCase()}. {CERTAINTY[c.certainty]}{c.diagnosis ? ` (“${c.diagnosis}”)` : ''}.
                  {c.since ? ` First noticed ${fmtDate(c.since, { year: true })}.` : ''}
                </li>
              ))}
            </ul>
          )}
        </Sec>

        <Sec title="Treatments now">
          {!r.treatments.length ? <None>None recorded.</None> : (
            <ul className="space-y-1.5">
              {r.treatments.map((t) => {
                const when = WHEN.filter(([w]) => t.when.includes(w)).map(([, l]) => l.toLowerCase()).join(' and ')
                const use = [t.how, when].filter(Boolean).join(', ') || (t.kind ? KINDS[t.kind] : '')
                return (
                  <li key={t.id}>
                    <b className="font-semibold">{area(t.area)}{t.name}</b>{use ? `: ${use}` : ''}.
                    {' '}{t.status === 'active' && t.start ? `Using since ${fmtDate(t.start, { year: true })} (${howLong(t.start, today)}).` : `${TREAT_STATUS[t.status].label}.`}
                    {' '}{t.by === 'doctor' ? `Prescribed${t.doctor ? ` by ${t.doctor}` : ''}.` : 'My own choice.'}
                    {t.sideEffects && <span className="block">Side effects: {t.sideEffects}</span>}
                  </li>
                )
              })}
            </ul>
          )}
        </Sec>

        <Sec title={`Changes since ${fmtDate(r.since, { year: true })}`}>
          {!r.changes.length ? <None>No changes recorded.</None> : (
            <ul className="space-y-1">
              {r.changes.map((c, i) => <li key={i}>{fmtDate(c.date)}: {c.text}{c.note ? ` (${c.note})` : ''}</li>)}
            </ul>
          )}
        </Sec>

        <Sec title="How I’ve rated my symptoms">
          {!r.ratings.length ? <None>Not enough check-ins in this period to compare.</None> : (
            <>
              <ul className="space-y-1">
                {r.ratings.map((x) => (
                  <li key={`${x.area}-${x.label}`}>
                    {area(x.area)}{x.label}: {x.start} → <b className="font-semibold">{x.now}</b> out of 5, {VERDICT[x.verdict]} ({x.n} check-ins{x.averaged ? ', averages of 3' : ''})
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-[12.5px] text-muted-foreground">My own ratings: 0 is none, 5 is very bad.</p>
            </>
          )}
          {r.adherence && <p className="mt-2">Used all my treatments on {r.adherence.all} of {r.adherence.n} check-ins.</p>}
          {r.recentPhotos > 0 && <p className="mt-2">Progress photos taken in this period: {r.recentPhotos}, on my phone.</p>}
        </Sec>

        <Sec title="Test results">
          {!r.results.length ? <None>None recorded.</None> : (
            <ul className="space-y-1">
              {r.results.map((g) => (
                <li key={g.key}>
                  <b className="font-semibold">{g.name}</b>: {g.latest.value}{g.latest.unit ? ` ${g.latest.unit}` : ''} ({fmtDate(g.latest.date, { year: true })})
                  {g.range ? `, lab range ${g.range}` : ''}{g.flag && g.flag !== 'in' ? `, ${FLAG[g.flag]}` : ''}.
                  {g.previous ? ` Before that: ${g.previous.value}${g.previous.unit ? ` ${g.previous.unit}` : ''} (${fmtDate(g.previous.date, { year: true })}).` : ''}
                </li>
              ))}
            </ul>
          )}
        </Sec>

        {r.notes.length > 0 && (
          <Sec title="Notes from my check-ins">
            <ul className="space-y-1">{r.notes.map((c) => <li key={c.id}>{fmtDate(c.date)}: {c.note}</li>)}</ul>
          </Sec>
        )}

        {r.last && (r.last.said || r.last.diagnosis || r.last.prescribed || r.last.tests) && (
          <Sec title={`At my last visit (${fmtDate(r.last.date, { year: true })})`}>
            {r.last.said && <p className="whitespace-pre-line">{r.last.said}</p>}
            {r.last.diagnosis && <p>Diagnosis: {r.last.diagnosis}</p>}
            {r.last.prescribed && <p className="whitespace-pre-line">Prescribed or changed: {r.last.prescribed}</p>}
            {r.last.tests && <p>Tests asked for: {r.last.tests}</p>}
          </Sec>
        )}

        <Sec title="My questions">
          {!r.questions.length ? <None>Add them on the Doctor tab.</None> : (
            <ol className="list-decimal pl-5 space-y-1">{r.questions.map((q, i) => <li key={i}>{q}</li>)}</ol>
          )}
        </Sec>

        <p className="pt-3 text-[12px] text-muted-foreground" style={{ borderTop: RULE }}>
          From my personal skin and hair journal. Ratings and notes are my own. Diagnoses come only from items marked “Doctor confirmed” or “Doctor suspects”.
        </p>
      </article>
    </Sheet>
  )
}
