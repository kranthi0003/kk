import React, { useEffect, useRef, useState } from 'react'
import { ANGLES, AREA_LABEL, angleLabel, daysBetween, fmtDate, newId } from '../../lib/healthJournal.mjs'
import { deletePhoto, savePhoto, shrinkPhoto } from '../../lib/healthPhotos'
import { Btn, Card, Choice, Empty, Field, Sheet, TONE, tint } from './kit'

const TIPS = {
  hair: 'Same spot, same light, about once a month. Dry hair, combed the same way each time.',
  skin: 'Same spot, same light, about once a month. Clean skin, no makeup, no filters.',
}

// Object URLs for the stored photos, released when they change.
function usePhotoUrls(photos) {
  const [urls, setUrls] = useState({})
  useEffect(() => {
    const map = Object.fromEntries(photos.map((p) => [p.id, URL.createObjectURL(p.blob)]))
    setUrls(map)
    return () => Object.values(map).forEach((u) => URL.revokeObjectURL(u))
  }, [photos])
  return urls
}

export default function PhotosCard({ j, photos, setPhotos, photoError, today, notify }) {
  const [sheet, setSheet] = useState(null)
  const urls = usePhotoUrls(photos)
  const mine = photos.filter((p) => j.areas.includes(p.area))

  const added = (p) => setPhotos((list) => [...list, p].sort((a, b) => a.date.localeCompare(b.date)))
  const removed = async (p) => {
    if (!window.confirm('Delete this photo?')) return
    try {
      await deletePhoto(p.id)
      setPhotos((list) => list.filter((x) => x.id !== p.id))
      notify('Photo deleted')
    } catch {
      notify('That photo could not be deleted.')
    }
  }

  return (
    <Card id="hj-photos" title="Photos" sub="Photos show change over time. They can’t measure hair density; your doctor’s measurements can."
      action={!photoError && <Btn small kind="primary" onClick={() => setSheet({ kind: 'add' })}>Add photos</Btn>}>
      {photoError ? <Empty>{photoError}</Empty> : !mine.length ? (
        <Empty action={<Btn small onClick={() => setSheet({ kind: 'add' })}>Take your first photos</Btn>}>
          No photos yet. A few from the same angles each month make the change easy to see.
        </Empty>
      ) : (
        j.areas.map((area) => {
          const tiles = ANGLES[area].map(([id, label]) => [id, label, mine.filter((p) => p.area === area && p.angle === id)]).filter(([, , ps]) => ps.length)
          if (!tiles.length) return null
          return (
            <div key={area} className="mb-3 last:mb-0">
              {j.areas.length > 1 && <h3 className="mb-2 text-[11.5px] font-mono font-semibold uppercase tracking-wider text-muted-foreground">{AREA_LABEL[area]}</h3>}
              <ul className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {tiles.map(([id, label, ps]) => {
                  const latest = ps[ps.length - 1]
                  return (
                    <li key={id}>
                      <button type="button" onClick={() => setSheet({ kind: 'angle', area, angle: id })}
                        className="block w-full text-left rounded-2xl overflow-hidden" style={{ boxShadow: 'inset 0 0 0 1px var(--color-border)' }}>
                        <span className="block aspect-square bg-muted/40">
                          {urls[latest.id] && <img src={urls[latest.id]} alt="" className="w-full h-full object-cover" loading="lazy" />}
                        </span>
                        <span className="block px-2 py-1.5">
                          <span className="block text-[12.5px] font-medium leading-tight truncate">{label}</span>
                          <span className="block text-[11.5px] text-muted-foreground">{ps.length > 1 ? `${ps.length} photos` : fmtDate(latest.date)}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })
      )}
      {sheet?.kind === 'add' && <AddPhotos j={j} photos={photos} today={today} onClose={() => setSheet(null)} onSaved={added} notify={notify} />}
      {sheet?.kind === 'angle' && (
        <AngleSheet area={sheet.area} angle={sheet.angle} photos={mine.filter((p) => p.area === sheet.area && p.angle === sheet.angle)}
          urls={urls} onClose={() => setSheet(null)} onDelete={removed} />
      )}
    </Card>
  )
}

// After each photo the sheet moves on to the next angle not yet taken that
// day, so a monthly set is one tap per angle.
function AddPhotos({ j, photos, today, onClose, onSaved, notify }) {
  const [area, setArea] = useState(j.areas[0])
  const [date, setDate] = useState(today)
  const nextAngle = (a, d, taken = []) => {
    const done = new Set([...photos.filter((p) => p.area === a && p.date === d).map((p) => p.angle), ...taken])
    return (ANGLES[a].find(([id]) => !done.has(id)) || ANGLES[a][0])[0]
  }
  const [angle, setAngle] = useState(() => nextAngle(j.areas[0], today))
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState([])
  const file = useRef(null)

  const pick = async (e) => {
    const chosen = e.target.files?.[0]
    e.target.value = ''
    if (!chosen) return
    setBusy(true)
    setError('')
    try {
      const blob = await shrinkPhoto(chosen)
      const p = { id: newId(), date: date || today, area, angle, note: note.trim(), blob }
      await savePhoto(p)
      onSaved(p)
      const done = [...saved, angle]
      setSaved(done)
      setNote('')
      notify(`${angleLabel(area, angle)} saved`)
      setAngle(nextAngle(area, date || today, done))
    } catch (err) {
      setError(err?.message || 'That photo could not be saved.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet title="Add progress photos" onClose={onClose} footer={(
      <>
        <Btn kind="ghost" onClick={onClose}>{saved.length ? 'Done' : 'Cancel'}</Btn>
        <Btn kind="primary" onClick={() => file.current?.click()} disabled={busy}>{busy ? 'Saving…' : `Choose ${angleLabel(area, angle).toLowerCase()} photo`}</Btn>
      </>
    )}>
      <div className="space-y-5">
        {j.areas.length > 1 && (
          <Choice legend="Photos of your" options={j.areas.map((a) => [a, AREA_LABEL[a]])} value={area}
            onChange={(a) => { setArea(a); setAngle(nextAngle(a, date || today, [])); setSaved([]) }} />
        )}
        <Choice legend="Which view?" options={ANGLES[area]} value={angle} onChange={setAngle} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Taken on" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
          <Field label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300}
            placeholder={area === 'hair' ? 'e.g. dry hair' : 'e.g. window light'} />
        </div>
        <p className="text-[13px] text-muted-foreground">{TIPS[area]}</p>
        {saved.length > 0 && (
          <p className="text-[13.5px] font-medium" style={{ color: tint(TONE.good, 45) }}>
            Saved: {saved.map((a) => angleLabel(area, a)).join(', ')}
          </p>
        )}
        {error && <p role="alert" className="text-[13.5px] font-medium" style={{ color: tint(TONE.bad, 70) }}>{error}</p>}
        <input ref={file} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={pick} />
      </div>
    </Sheet>
  )
}

function AngleSheet({ area, angle, photos, urls, onClose, onDelete }) {
  const list = photos.slice().sort((a, b) => a.date.localeCompare(b.date))
  const [before, setBefore] = useState(list[0]?.id)
  const [after, setAfter] = useState(list[list.length - 1]?.id)
  const label = angleLabel(area, angle)
  const pa = list.find((p) => p.id === before) || list[0]
  const pb = list.find((p) => p.id === after) || list[list.length - 1]
  useEffect(() => { if (!list.length) onClose() }, [list.length, onClose])
  if (!list.length) return null
  const option = (p) => <option key={p.id} value={p.id}>{fmtDate(p.date, { year: true })}{p.note ? ` · ${p.note}` : ''}</option>

  return (
    <Sheet wide title={`${AREA_LABEL[area]}: ${label}`} onClose={onClose}>
      {list.length > 1 && (
        <section aria-label="Compare two photos">
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            {[['Before', pa, before, setBefore], ['After', pb, after, setAfter]].map(([name, p, value, set]) => (
              <figure key={name} className="min-w-0">
                <label className="block text-[12.5px] font-medium mb-1">
                  {name}
                  <select className="hj-in hj-in-sm mt-1" value={value} onChange={(e) => set(e.target.value)}>{list.map(option)}</select>
                </label>
                <span className="block aspect-[3/4] rounded-2xl overflow-hidden bg-muted/40">
                  {urls[p.id] && <img src={urls[p.id]} alt={`${label}, ${fmtDate(p.date, { year: true })}`} className="w-full h-full object-contain" />}
                </span>
              </figure>
            ))}
          </div>
          <p className="mt-2 text-center text-[13px] text-muted-foreground">{Math.abs(daysBetween(pa.date, pb.date))} days apart</p>
        </section>
      )}
      <h3 className={`text-[13px] font-medium mb-2 ${list.length > 1 ? 'mt-5' : ''}`}>All {label.toLowerCase()} photos</h3>
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {list.slice().reverse().map((p) => (
          <li key={p.id}>
            <span className="block aspect-[3/4] rounded-2xl overflow-hidden bg-muted/40">
              {urls[p.id] && <img src={urls[p.id]} alt={`${label}, ${fmtDate(p.date, { year: true })}`} className="w-full h-full object-contain" loading="lazy" />}
            </span>
            <div className="mt-1 flex items-start justify-between gap-2">
              <span className="min-w-0">
                <span className="block text-[13px] font-medium">{fmtDate(p.date, { year: true })}</span>
                {p.note && <span className="block text-[12px] text-muted-foreground truncate">{p.note}</span>}
              </span>
              <Btn small kind="ghost" onClick={() => onDelete(p)} aria-label={`Delete the photo from ${fmtDate(p.date, { year: true })}`}>Delete</Btn>
            </div>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
