import React, { useEffect, useRef, useState } from 'react'
import { SHOPS } from '../../lib/bullion.mjs'
import { newId, readNumber } from '../../lib/goldCoins.mjs'
import { jingle } from '../../lib/goldSound'
import { FINE, gainOf, gramOf, gramPaid, rateFor, readWeight, showWeight, weigh, worthOf } from '../../lib/silver.mjs'
import { prefersStill } from '../../lib/useOnScreen'
import Money from '../gold/Money'
import Rate from '../gold/Rate'
import RateForm, { tradeName } from '../gold/RateForm'
import Sheet from '../gold/Sheet'
import { fmtDay, percent, rupees, signed } from '../gold/kit'
import SyncLine from '../sync/SyncLine'
import Anklet from './Anklet'
import EntryForm from './EntryForm'
import { Ornament, fineWords, paise, pointed, weightWords } from './kit'
import './silver.css'

// The silver on the Gold page: ornaments by weight, hung up as one long anklet. Its
// records come from useSilver, and the page shows its messages and has the panels'
// state, so only one thing is open at a time.

const TROUBLE = {
  blocked: "This browser won't let the page save, so your silver lasts until you close the tab.",
  unreadable: "The silver saved here couldn't be read, so it was set aside. Restore a backup to get it back.",
}
const FEW = 6
const PURE = 99.9

// The first thing it asks: one weight, and everything else can wait.
function FirstWeight({ typed, onType, onStart }) {
  const [bad, setBad] = useState(false)
  const field = useRef(null)
  const g = readWeight(typed)
  useEffect(() => setBad(false), [typed])
  return (
    <form className="gc-ask" noValidate onSubmit={(e) => { e.preventDefault(); if (g) onStart(g); else { setBad(true); field.current.focus() } }}>
      <label htmlFor="sv-have">How many grams do you have?</label>
      <div className="gc-ask-row">
        <input ref={field} id="sv-have" className="kk-field" inputMode="decimal" autoComplete="off" placeholder="0" value={typed} maxLength={12}
          aria-describedby="sv-have-note" aria-invalid={bad} onChange={(e) => onType(e.target.value)} />
        <button type="submit" className="btn-primary">Add it</button>
      </div>
      <p id="sv-have-note" className={bad ? 'gc-hint is-warn' : 'gc-hint'} role={bad ? 'alert' : undefined}>
        {bad ? 'A weight in grams, like 45.' : `All of it together. It counts as ${fineWords(FINE[0])} silver, and you can change that later.`}
      </p>
    </form>
  )
}

// Every entry, newest first.
function Entries({ entries, rate, lit, onLit, onEdit, onRemove }) {
  const [all, setAll] = useState(false)
  const rows = [...entries].reverse()
  return (
    <>
      <ul className="kk-sheet gc-buys sv-list">
        {(all ? rows : rows.slice(0, FEW)).map((e) => {
          const gain = gainOf(e, rate)
          const which = `${weightWords(e.g)}${e.what ? ` of ${e.what}` : ''}`
          return (
            <li key={e.id} className={lit === e.id ? 'is-lit' : ''} onPointerMove={(ev) => { if (pointed(ev)) onLit(e.id) }} onPointerLeave={(ev) => { if (ev.pointerType === 'mouse') onLit(null) }}>
              <span className="sv-what"><Ornament what={e.what} /></span>
              <div className="gc-buy-what">
                <p><b>{weightWords(e.g)}</b>{e.fine !== FINE[0] && <span className="kk-chip">{fineWords(e.fine)}</span>}</p>
                <p>{e.what || 'Silver'}, {e.date ? fmtDay(e.date) : 'no date'}</p>
              </div>
              <div className="gc-buy-paid">
                <p>{rate ? <b>{rupees(worthOf(e, rate))}</b> : '\u2014'}</p>
                <p>{e.paid === null ? <span className="gc-quiet">No price</span> : <>paid {rupees(e.paid)}{gain !== null && <> <span className={gain < 0 ? 'is-down' : 'is-up'}>{signed(gain)}</span></>}</>}</p>
                {e.paid > 0 && <p>at {paise(gramPaid(e))} a gram</p>}
              </div>
              <div className="gc-buy-act">
                <button type="button" className="kk-ctl" onClick={() => onEdit(e.id)} aria-label={`Edit ${which}`}>Edit</button>
                <button type="button" className="kk-ctl" onClick={() => onRemove(e.id)} aria-label={`Remove ${which}`}>Remove</button>
              </div>
            </li>
          )
        })}
      </ul>
      {rows.length > FEW && <p className="gc-more"><button type="button" className="kk-link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</button></p>}
    </>
  )
}

export default function Silver({ silver, today, worthWord, fresh, sound, onSound, sheet, onSheet, onToast, onBusy, onRetry, place }) {
  const { st, price, rate, sums, link, status, trouble, change } = silver
  const { entries } = st
  const [typed, setTyped] = useState('')
  const [lit, setLit] = useState(null)
  const anklet = useRef(null)
  const loud = useRef(sound)
  loud.current = sound
  const none = !entries.length
  // The first question goes away once it's answered, and the cursor was in it.
  const asked = useRef(none)
  useEffect(() => {
    if (asked.current && !none && document.activeElement === document.body) place.current.focus({ preventScroll: true })
    asked.current = none
  }, [none, place])
  const close = () => onSheet(null)
  const toast = (text, back) => onToast({ text, undo: back && (() => { back(); onToast(null) }) })

  const look = () => {
    const box = anklet.current.el.getBoundingClientRect()
    if (box.top < 60 || box.bottom > window.innerHeight) anklet.current.el.scrollIntoView({ block: 'center', behavior: prefersStill() ? 'instant' : 'smooth' })
  }
  // Saved at once and shown little by little, so closing the tab halfway loses
  // nothing. The beads start down before the total changes, or they'd be there already.
  const hang = async (entry) => {
    const list = silver.latest.current.entries
    close()
    onToast(null)
    setLit(null)
    setTyped('')
    onBusy(1)
    look()
    const landed = anklet.current.stage.add(weigh([...list, entry]))
    const back = change({ entries: [...list, { ...entry, id: newId() }] })
    await landed
    onBusy(-1)
    anklet.current?.stage?.show(weigh(silver.latest.current.entries)) // something else may have changed meanwhile
    // Something removed while the beads were falling has its own Undo up, and that stays.
    onToast((t) => (t && !t.added ? t : { added: true, text: `${weightWords(entry.g)} added.`, undo: () => { back(); onToast(null) } }))
  }
  useEffect(() => {
    const hurry = () => anklet.current?.stage?.hurry()
    window.addEventListener('keydown', hurry)
    window.addEventListener('pointerdown', hurry)
    return () => { window.removeEventListener('keydown', hurry); window.removeEventListener('pointerdown', hurry) }
  }, [])

  const editing = sheet?.kind === 'silver-edit' ? entries.find((e) => e.id === sheet.id) : null
  useEffect(() => { if (sheet?.kind === 'silver-edit' && !editing) close() }, [sheet, editing])
  const save = (patch) => {
    const back = change({ entries: silver.latest.current.entries.map((e) => (e.id === editing.id ? { ...e, ...patch } : e)) })
    close()
    toast('Saved.', back)
  }
  const remove = (id) => {
    const list = silver.latest.current.entries
    const gone = list.find((e) => e.id === id)
    if (!gone) return
    setLit(null)
    toast(`Removed ${weightWords(gone.g)}.`, change({ entries: list.filter((e) => e !== gone) }))
  }

  const own = rate?.own ? st.own : null
  const page = rateFor({ pure: price?.pure, today }) // the one the page has, whatever someone typed in
  const since = !rate || fresh ? '' : ` on ${fmtDay(price.day, { year: undefined })}` // an old price says so wherever it's used
  const kinds = [...new Set(entries.map((e) => e.fine))]
  const [number, unit] = showWeight(sums.g)
  return (
    <section id="gc-silver" ref={place} className="kk-section sv" aria-labelledby="sv-name sv-title" tabIndex={-1}>
      <div className="kk-wrap">
        <div className="sv-grid">
          <div className="gc-words sv-words">
            <p id="sv-name" className="kk-label">Silver</p>
            {none ? (
              <>
                <h2 id="sv-title" className="kk-h2">Ornaments, <span>by the gram</span></h2>
                <FirstWeight typed={typed} onType={setTyped} onStart={(g) => hang({ g, what: '', fine: FINE[0], paid: null, date: '' })} />
              </>
            ) : (
              <>
                <h2 id="sv-title" className="sv-have"><span className="gc-tick" key={sums.g}>{number}</span> {unit}</h2>
                <div className="gc-worth">
                  <p className="gc-quiet">{worthWord}</p>
                  <p className="gc-total">{rate ? <Money value={sums.value} /> : '\u2014'}</p>
                  {sums.gain !== null && (
                    <p className="gc-gain">
                      <b className={sums.gain < 0 ? 'is-down' : 'is-up'}>{signed(sums.gain)}{sums.gainPct !== null && ` (${percent(sums.gainPct)})`}</b>{' '}
                      {sums.unpriced ? `on the ${weightWords(sums.priced)} with a price` : 'on what you paid'}
                    </p>
                  )}
                  <p className="gc-quiet">The metal only, {kinds.length > 1 ? 'by its purity' : `at ${fineWords(kinds[0])}`}, without making charges.</p>
                </div>
                <Rate metal="silver" name={fineWords(PURE)} text={rate ? paise(rate.gram) : ''} price={price} own={!!own} status={status} today={today} onRetry={onRetry} onChange={() => onSheet({ kind: 'silver-rate' })} />
                <div className="kk-btns"><button type="button" className="btn-primary" onClick={() => onSheet({ kind: 'silver' })}>Add silver</button></div>
              </>
            )}
            {(trouble || link.ask || (link.on && !none)) && <SyncLine state={link} trouble={TROUBLE[trouble]} onOpen={() => onSheet({ kind: 'sync', book: 'silver' })} />}
          </div>
          <div className="kk-sheet sv-panel">
            <Anklet entries={entries} rate={rate} wish={none ? readWeight(typed) || 0 : 0} lit={lit} sound={sound} onSound={() => { if (!sound) jingle(); onSound() }} onLit={setLit} onOpen={(id) => onSheet({ kind: 'silver-edit', id })}
              onBead={() => { if (loud.current) jingle(0.6) }} onRub={(push) => { if (loud.current) jingle(push) }} stageRef={anklet} />
          </div>
        </div>
        {!none && <Entries entries={entries} rate={rate} lit={lit} onLit={setLit} onEdit={(id) => onSheet({ kind: 'silver-edit', id })} onRemove={remove} />}
      </div>

      {sheet?.kind === 'silver' && <Sheet label="Add silver" onClose={close}><EntryForm rate={rate} since={since} today={today} onSave={hang} onCancel={close} /></Sheet>}
      {editing && <Sheet label="Edit silver" onClose={close}><EntryForm entry={editing} rate={rate} since={since} today={today} onSave={save} onCancel={close} /></Sheet>}
      {sheet?.kind === 'silver-rate' && (
        <Sheet label="Silver rate" onClose={close}>
          <RateForm name="Silver rate" label={`${fineWords(PURE)} silver, a gram or a kilo`} example="Use the price of a gram, like 150, or of a kilo."
            read={(text) => { const n = readNumber(text); const gram = n >= 20000 ? n / 1000 : n; return gram >= 20 && gram <= 2000 ? gram : null }}
            base={page?.gram} own={own} price={price} today={today}
            facts={page ? [[tradeName(price, fineWords(PURE)), paise(price.trade)], [`In shops, about ${SHOPS.silver}% more`, paise(page.gram)], ...FINE.filter((f) => f < PURE).map((f) => [`${fineWords(f)} of that`, paise(gramOf(f, page))])] : []}
            onUse={(gram) => { change({ own: { rate: gram, on: today } }); close(); toast(`Using ${paise(gram)} a gram today.`) }}
            onBack={() => { change({ own: null }); close(); toast("Back to the page's rate.") }} onClose={close} />
        </Sheet>
      )}
    </section>
  )
}
