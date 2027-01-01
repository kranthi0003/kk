import React, { useEffect, useRef, useState } from 'react'
import { Head } from '../bitcoin/kit'
import Pick from './Pick'
import Row, { Line } from './Row'
import { toneOf, useWealth } from './kit'

// With its decimal every time, so they line up.
const percent = (x) => (x < 0.0005 ? '<0.1%' : x === 1 ? '100%' : x >= 0.9995 ? '>99.9%' : `${(x * 100).toFixed(1)}%`)

// Everything there is on one table, in the same three parts as the sums at the top of
// the page: a row for each category, biggest first, with a bar. All the bars start
// at the same place and are on one scale, what's owed too, so the longest one is the
// most money. What's for emergencies is hollow, like its rings in the sunflower.
export default function Table() {
  const { sums, add, state, silver, fresh, blind, partial, inr, usd, rate } = useWealth()
  const { rest, safe, owed, own, owe, total } = sums
  const most = Math.max(1, ...[rest, safe, owed].flatMap((part) => part.kinds.map((kind) => kind.v ?? 0)))
  const share = (v) => (own > 0 && v > 0 && !fresh ? percent(v / own) : '')
  // The bars grow the first time they're on screen.
  const table = useRef(null)
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (seen) return undefined
    const look = new IntersectionObserver(([e]) => { if (e.isIntersecting) setSeen(true) }, { rootMargin: '0px 0px -12%' })
    look.observe(table.current)
    return () => look.disconnect()
  }, [seen])

  const part = (id, name, { lines, kinds, v }, empty) => {
    const says = id === 'owed' && owe > own ? <span>more than you own</span> : share(v) && <><b>{share(v)}</b> <span>of what you own</span></>
    // What's owed isn't a share of anything. What's for emergencies all looks the same.
    const look = (kind) => ({ name: kind.name, dot: id === 'safe' ? 'safe' : kind.k, share: id === 'owed' ? '' : share(kind.v), most })
    return (
      <div role="group" className={`wl-part ${id === 'safe' ? 'is-safe' : ''}`} data-k={id} tabIndex={-1} aria-labelledby={`wl-${id}-h`}>
        <div className="wl-line wl-part-top">
          <h3 id={`wl-${id}-h`} className="wl-what">{name}</h3>
          {lines.length > 0 && <p className="wl-worth">{inr(id === 'owed' && v ? -v : v)}</p>}
          <p className="wl-says">{lines.length ? says : <span>{empty}</span>}</p>
        </div>
        {lines.length > 0 && (
          <ul>
            {kinds.map((kind) => (
              // The sunflower goes to a category by its `data-k`. One that's for emergencies too is only there once.
              <li key={kind.k} className="wl-cat" data-k={id === 'safe' ? undefined : kind.k} tabIndex={-1} style={{ '--tone': toneOf(look(kind).dot) }}>
                {kind.lines.length === 1 ? <Row line={kind.lines[0]} {...look(kind)} /> : (
                  <>
                    <div className="wl-line wl-cat-top"><Line v={kind.v} minus={id === 'owed'} {...look(kind)} /></div>
                    <ul>{kind.lines.map((line) => <li key={line.id}><Row line={line} most={most} /></li>)}</ul>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <section className="kk-section" id="wl-all" aria-labelledby="wl-all-h">
      <div className="kk-wrap">
        <Head id="wl-all-h" label="Line by line" title="What it's made of">Gold, {silver && 'silver, '}Bitcoin and US stocks come in from their own pages. Tap anything else to update it.</Head>
        <div ref={table} className={`kk-sheet wl-table ${seen ? 'is-seen' : ''}`}>
          {part('rest', 'Savings and investments', rest)}
          {part('safe', 'Emergency fund', safe, <>Tick "emergency fund" on anything you add, and it's kept here, apart from your investments. It still counts in the total.</>)}
          {part('owed', 'You owe', owed, <>Nothing. <button type="button" className="kk-link" onClick={() => add({ owed: true })}>Add a loan or a card</button></>)}
          {!fresh && (
            <div className="wl-line wl-total">
              <h3 className="wl-what">{partial ? 'Total so far' : 'Total'}</h3>
              <p className="wl-worth">{blind ? '\u2014' : inr(total)}</p>
              <p className="wl-says">{!blind && rate.fx > 0 && <span>{usd(total / rate.fx)}</span>}</p>
            </div>
          )}
        </div>
        <div className="kk-sheet wl-board" id="wl-more">
          <p className="kk-h3">{state.entries.length ? 'Add something else' : 'Add the rest'}</p>
          <Pick onPick={(k) => add({ k })} />
        </div>
      </div>
    </section>
  )
}
