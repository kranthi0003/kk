import React, { useState } from 'react'
import {
  AREA_LABEL, SYMPTOMS, addDays, adherence, fmtDate, fmtNum, num, rangeFlag, resultChange, resultGroups,
  startNow, symptomPoints, timeline, treatmentEvent,
} from '../../lib/healthJournal.mjs'
import { Card, Chip, Choice, Empty, RULE, Spark } from './kit'
import PhotosCard from './Photos'
import { FlagChip } from './Doctor'

const RANGES = [['30', '1 month'], ['91', '3 months'], ['182', '6 months'], ['365', '1 year'], ['all', 'All time']]
const VERDICT = { better: ['Better', 'good'], worse: ['Worse', 'bad'], same: ['About the same', 'muted'] }

export default function Progress({ j, today, photos, setPhotos, photoError, notify }) {
  const [range, setRange] = useState('91')
  const from = range === 'all' ? '' : addDays(today, -Number(range))
  return (
    <div className="space-y-4">
      <PhotosCard j={j} photos={photos} setPhotos={setPhotos} photoError={photoError} today={today} notify={notify} />
      <Choice legend="Charts cover" options={RANGES} value={range} onChange={setRange} />
      {j.areas.map((area) => <AreaRatings key={area} j={j} area={area} from={from} today={today} />)}
      <Adherence j={j} from={from} />
      <ResultsProgress j={j} from={from} today={today} />
      <Timeline j={j} from={from} today={today} photos={photos} />
    </div>
  )
}

function AreaRatings({ j, area, from, today }) {
  const changes = j.treatments.filter((t) => t.area === area)
    .flatMap((t) => t.log.map((e, i) => ({ date: e.date, text: treatmentEvent(t.name, e.status, t.log[i - 1]?.status) })))
    .filter((c) => (!from || c.date >= from) && c.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date))
  const markers = [...new Set(changes.map((c) => c.date))]
  const rows = SYMPTOMS[area].map((s) => {
    const points = symptomPoints(j.checkins, s.id, from)
    return { s, points, sn: startNow(points) }
  })
  const rated = rows.filter((r) => r.points.length)

  return (
    <Card title={`${AREA_LABEL[area]}: how you rated it`} sub="Your own 0–5 ratings from check-ins. Lower is better.">
      {!rated.length ? (
        <Empty>No ratings in this period. Check in on the Today tab, daily or weekly.</Empty>
      ) : (
        <ul className="grid sm:grid-cols-2 gap-2.5">
          {rows.map(({ s, points, sn }) => (
            <li key={s.id} className="min-w-0 rounded-2xl p-3" style={{ border: RULE }}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[14.5px] font-medium leading-snug">{s.label}</h3>
                {sn && <Chip tone={VERDICT[sn.verdict][1]}>{VERDICT[sn.verdict][0]}</Chip>}
              </div>
              {!points.length ? (
                <p className="text-[13px] text-muted-foreground mt-1">Not rated in this period</p>
              ) : (
                <>
                  <p className="text-[13px] text-muted-foreground mt-0.5 tabular-nums">
                    {sn ? `${sn.start} → ${sn.now}${sn.averaged ? ', averages of 3 check-ins' : ''}` : `${points[0].value} on ${fmtDate(points[0].date)}`}
                  </p>
                  <div className="mt-2">
                    <Spark points={points} min={0} max={5} markers={markers} from={from || points[0].date} to={today} height={48}
                      label={`${s.label}: ${points.length} rating${points.length === 1 ? '' : 's'}, latest ${points[points.length - 1].value} out of 5`} />
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {changes.length > 0 && rated.length > 0 && (
        <div className="mt-3 text-[13px] text-muted-foreground">
          <p>Dashed lines mark treatment changes:</p>
          <ul className="mt-1 space-y-0.5">{changes.map((c, i) => <li key={i}>{fmtDate(c.date)} · {c.text}</li>)}</ul>
        </div>
      )}
    </Card>
  )
}

function Adherence({ j, from }) {
  const a = adherence(j.checkins, from)
  if (!a) return null
  return (
    <Card title="Sticking to treatments">
      <p className="text-[15px]">
        You used all of them on <b className="font-semibold tabular-nums">{a.all} of {a.n}</b> check-ins
        <span className="text-muted-foreground"> ({a.pct}% when “some” counts as half)</span>.
      </p>
    </Card>
  )
}

function ResultsProgress({ j, from, today }) {
  const groups = resultGroups(j.results.filter((r) => !r.area || j.areas.includes(r.area)))
  if (!groups.length) return null
  return (
    <Card title="Doctor and lab results" sub="Measured by a lab or your doctor, kept apart from your own ratings.">
      <ul className="space-y-2.5">
        {groups.map((g) => {
          const points = g.points.filter((p) => !from || p.date >= from)
          const ch = resultChange(points, { name: g.name, unit: g.unit })
          const unit = g.unit ? ` ${g.unit}` : ''
          const numeric = (r) => !Number.isNaN(num(r.value))
          const undated = g.items.filter((r) => !r.date && numeric(r)).length
          return (
            <li key={g.key} className="rounded-2xl p-3" style={{ border: RULE }}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[14.5px] font-medium leading-snug">{g.name}</h3>
                <FlagChip flag={rangeFlag(g.latest)} />
              </div>
              {ch ? (
                <>
                  <p className="text-[13.5px] mt-0.5 tabular-nums">
                    {fmtNum(ch.first.value)} → <b className="font-semibold">{fmtNum(ch.last.value)}</b>{unit}
                    <span className="text-muted-foreground">
                      {' '}({ch.diff > 0 ? '+' : ''}{fmtNum(ch.diff)}{ch.diffUnit === 'points' ? ' points' : unit}{ch.pct != null ? `, ${ch.pct > 0 ? '+' : ''}${ch.pct}%` : ''})
                    </span>
                  </p>
                  <p className="text-[12.5px] text-muted-foreground">{fmtDate(ch.first.date, { year: true })} to {fmtDate(ch.last.date, { year: true })}</p>
                  <div className="mt-2">
                    <Spark points={points} band={{ low: num(g.latest.low), high: num(g.latest.high) }} from={from || points[0].date} to={today} height={56}
                      label={`${g.name} from ${fmtNum(ch.first.value)} to ${fmtNum(ch.last.value)}${unit}`} />
                  </div>
                </>
              ) : (
                <p className="text-[13.5px] mt-0.5">
                  <b className="font-semibold">{g.latest.value}</b>{unit}
                  <span className="text-muted-foreground"> · {fmtDate(g.latest.date, { year: true })}{numeric(g.latest) && g.latest.date && g.points.length < 2 ? ' · add another reading to see a trend' : ''}</span>
                </p>
              )}
              {undated > 0 && <p className="mt-1 text-[12px] text-muted-foreground">{undated} reading{undated === 1 ? '' : 's'} without a date, not charted</p>}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

const KIND_DOT = { visit: '#3b82f6', concern: '#f59e0b', treatment: '#14b8a6', result: '#8b5cf6', photo: '#94a3b8' }

function Timeline({ j, from, today, photos }) {
  const [area, setArea] = useState('all')
  const [limit, setLimit] = useState(25)
  const events = timeline(j, { today, area, from, photos })
  return (
    <Card title="Timeline" sub="Everything that happened, newest first.">
      {j.areas.length > 1 && (
        <Choice className="mb-3" legend="Show" options={[['all', 'Everything'], ...j.areas.map((a) => [a, AREA_LABEL[a]])]} value={area} onChange={setArea} />
      )}
      {!events.length ? <Empty>Nothing in this period yet.</Empty> : (
        <ol>
          {events.slice(0, limit).map((e, i) => (
            <li key={i} className="flex gap-3 py-2" style={i ? { borderTop: RULE } : undefined}>
              <span className="w-[4.75rem] flex-shrink-0 text-[12.5px] text-muted-foreground tabular-nums pt-0.5">{fmtDate(e.date)}</span>
              <span aria-hidden="true" className="mt-[7px] w-2 h-2 rounded-full flex-shrink-0" style={{ background: KIND_DOT[e.kind] }} />
              <span className="min-w-0">
                <span className="block text-[14px] leading-snug">{e.label}</span>
                {e.detail && <span className="block text-[12.5px] text-muted-foreground">{e.detail}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
      {events.length > limit && (
        <button type="button" className="mt-2 text-[13.5px] font-medium underline underline-offset-4" onClick={() => setLimit((n) => n + 50)}>
          Show more ({events.length - limit})
        </button>
      )}
    </Card>
  )
}
