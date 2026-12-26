import React, { useEffect, useRef } from 'react'
import { DotArt } from '../components/Dots'
import { startDotField } from '../lib/dotField'
import { Figure, Head, Heart, Knots, PhoneIcon, PlusIcon, Rich, Section, useWide } from './parts'
import { mail, useWords } from './words'

// The page below its first screen, top to bottom. What it says is in the payload.
// `vine` and `phone` are the points the vine passes through in each section.

export function Story() {
  const { story, beliefs } = useWords()
  return (
    <Section part="name" className="lt-story" vine={[['R', 6], ['R-14', 38], ['R+8', 66], [74, 100]]} phone={[['R', 8], ['R-3', 46], ['R', 74], [70, 100]]}>
      <div className="kk-wrap lt-story-grid">
        <div className="lt-glyphs" data-calm="">
          {story.words.map((w) => <p key={w.lang}><span lang={w.lang}>{w.word}</span><small>{w.in}</small></p>)}
        </div>
        <div className="lt-story-words" data-calm="">
          <p className="kk-label">{story.label}</p>
          <h2 id="lt-name-title" className="kk-h2" tabIndex={-1}>{story.title}</h2>
          {story.text.map((t) => <p key={t}>{t}</p>)}
        </div>
      </div>
      <div className="kk-wrap lt-beliefs">
        <h3 className="kk-label" data-calm="">{beliefs.label}</h3>
        <ul className="kk-sheet lt-slips reveal">
          {beliefs.list.map((b) => (
            <li key={b.title}>
              <DotArt rows={b.art} className="lt-slip-art" />
              <h4 className="kk-h3">{b.title}</h4>
              <p>{b.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

const Ticks = ({ list }) => <ul className="kk-ticks">{list.map((t) => <li key={t}><Rich>{t}</Rich></li>)}</ul>

export function Plan() {
  const { plan } = useWords()
  const wide = useWide()
  const hearts = wide ? [[128, 62], [92, 78]] : [[80, 44], [66, 0]] // how big, and how far down it hangs
  return (
    <Section part="plan" vine={[[26, '-4px'], ['L+16', '104px'], ['L-4', '230px']]} phone={[[26, '2px'], ['L', '70px'], ['L-2', '210px']]}>
      <div className="kk-wrap">
        <Head part="plan" {...plan} />
        <div className="lt-two">
          <Knots wide={[[7, '-62px'], [32, '-50px'], [66, '-58px'], [92, '-44px'], ['calc(100% + 40px)', '70px'], ['calc(100% + 34px)', 46], ['calc(100% + 46px)', 84]]}
            phone={[[12, '-46px'], [55, '-42px'], [92, '-34px'], ['calc(100% + 9px)', '60px'], ['calc(100% + 7px)', 50], ['calc(100% + 10px)', 94]]} />
          {plan.sides.map((p, i) => (
            <article key={p.big} className="kk-sheet lt-side" aria-labelledby={`lt-side-${i}`}>
              <Heart size={hearts[i][0]} stalk={hearts[i][1]} turn={i ? 84 : 95} lit={i ? 1 : -1} />
              <p className="lt-side-big" aria-hidden="true">{p.big}</p>
              <h3 id={`lt-side-${i}`}><span className="sr-only">{p.big}: </span>{p.title}</h3>
              <dl>
                <div><dt>{plan.rows[0]}</dt><dd><Ticks list={p.who} /></dd></div>
                <div><dt>{plan.rows[1]}</dt><dd><Ticks list={p.cover} /></dd></div>
                <div><dt>{plan.rows[2]}</dt><dd><Rich>{p.apply}</Rich></dd></div>
                <div><dt>{plan.rows[3]}</dt><dd><Rich>{p.choose}</Rich></dd></div>
              </dl>
            </article>
          ))}
        </div>
      </div>
    </Section>
  )
}

// One group in the lists. On a phone the details open with a tap.
function Group({ group, wide }) {
  const { today } = useWords()
  return (
    <section className="kk-sheet lt-group reveal">
      <h3 className="kk-h3">{group.title}</h3>
      <ul>
        {group.list.map((a) => {
          const top = <><b>{a.name}</b><span>{a.gives}</span></>
          const more = (
            <>
              <p>{a.text}</p>
              {a.ask && <p className="lt-group-ask"><b>{today.ask}</b> <Rich>{`${a.ask}.`}</Rich></p>}
              <p className="lt-group-at">{a.at.map(([label, at]) => <a key={at} className="lt-a" href={at} target="_blank" rel="noopener noreferrer">{label}{label === today.official ? <span className="sr-only">: {a.name}</span> : null}</a>)}</p>
            </>
          )
          return (
            <li key={a.name}>
              {wide ? <><p className="lt-group-top">{top}</p>{more}</> : <details><summary><span className="lt-group-top">{top}</span><PlusIcon /></summary>{more}</details>}
            </li>
          )
        })}
      </ul>
      {group.note && <p className="lt-group-note"><Rich>{group.note}</Rich></p>}
    </section>
  )
}

export function Today() {
  const { today } = useWords()
  const wide = useWide()
  return (
    <Section part="today" vine={[[72, '-6px'], [28, '4px'], ['L+14', '120px'], ['L-10', 30], ['L+6', 62], ['L-12', 90], [26, 100]]} phone={[[72, '-4px'], [26, '4px'], ['L', '80px'], ['L-2', 40], ['L', 80], ['L-1', 98], [30, 100]]}>
      <div className="kk-wrap">
        <Head part="today" {...today} />
        <ul className="kk-sheet lt-lines reveal">
          {today.lines.map((l) => (
            <li key={l.n}>
              <a className="lt-call" href={`tel:${l.n}`}><PhoneIcon />{l.n}</a>
              <h3>{l.name}</h3>
              <p>{l.text}</p>
              <p className="lt-when">{l.when}<a className="lt-a" href={l.at} target="_blank" rel="noopener noreferrer">{today.official}<span className="sr-only">: {l.name}</span></a></p>
            </li>
          ))}
        </ul>
        <p className="lt-safe" data-calm="">{today.safe}</p>
        <div className="lt-groups">
          {today.columns.map((groups) => <div key={groups[0].title}>{groups.map((g) => <Group key={g.title} group={g} wide={wide} />)}</div>)}
        </div>
        <p className="lt-more" data-calm=""><Rich>{today.more}</Rich></p>
      </div>
    </Section>
  )
}

export function Why() {
  const { why } = useWords()
  return (
    <Section part="why" vine={[[72, '-4px'], ['R-22', '104px'], ['R-2', '230px'], ['R+8', 56], ['R-8', 88], [74, 100]]} phone={[[70, '4px'], ['R', '80px'], ['R-2', 40], ['R', 94], [70, 100]]}>
      <div className="kk-wrap">
        <Head part="why" {...why} />
        <ul className="kk-sheet lt-figures reveal">
          {why.list.map((f) => (
            <li key={f.number}>
              <Figure {...f} />
              <div>
                <p className="lt-figure-n">{f.number}</p>
                <p>{f.text}</p>
                <p className="lt-source"><a className="lt-a" href={f.at} target="_blank" rel="noopener noreferrer">{f.source}</a>. {f.note}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

export function Give() {
  const { give, email } = useWords()
  const { donate, ways, note } = give
  return (
    <Section part="give" vine={[[26, '-4px'], ['L+16', '104px'], ['L', '240px'], ['L-10', 56], ['L+4', 88], [26, 100]]} phone={[[26, '4px'], ['L', '80px'], ['L-2', 40], ['L', 94], [30, 100]]}>
      <div className="kk-wrap">
        <Head part="give" {...give} />
        <div className="kk-sheet lt-donate reveal">
          <DotArt rows={donate.art} className="lt-give-art" />
          <div>
            <h3>{donate.title} <span className="kk-chip">{donate.chip}</span></h3>
            {donate.text.map((t) => <p key={t}>{t}</p>)}
            <a className="btn-primary" href={mail(email, donate.subject)}>{donate.button}</a>
          </div>
        </div>
        <ul className="lt-ways">
          {ways.map((w) => (
            <li key={w.title} className="kk-sheet reveal">
              <h3 className="kk-h3">{w.title}</h3>
              <p>{w.text}</p>
              <a className="kk-link" href={mail(email, w.subject)}>{w.button}</a>
            </li>
          ))}
        </ul>
        <p className="lt-more" data-calm=""><Rich>{note}</Rich></p>
      </div>
    </Section>
  )
}

export function Money() {
  const { money } = useWords()
  const { how, papers } = money
  return (
    <Section part="money" vine={[[74, '-4px'], ['R-18', '104px'], ['R-2', '230px'], ['R+6', 62], ['R-10', 92]]} phone={[[72, '4px'], ['R', '80px'], ['R-2', 50], ['R', 94]]}>
      <div className="kk-wrap">
        <Head part="money" {...money} />
        <div className="lt-money">
          <div className="kk-sheet lt-rules reveal">
            <h3 className="kk-h3">{how.title}</h3>
            <Ticks list={how.list} />
            <DotArt rows={how.art} className="lt-corner-art" />
          </div>
          <div className="kk-sheet lt-papers reveal">
            <h3 className="kk-h3">{papers.title}</h3>
            <ul>
              {papers.list.map(([name, what, state]) => (
                <li key={name}><span><b>{name}</b><span>{what}</span></span><span className="kk-chip">{state}</span></li>
              ))}
            </ul>
            <p>{papers.note}</p>
          </div>
        </div>
      </div>
    </Section>
  )
}

export function Road() {
  const { road } = useWords()
  return (
    <Section part="road" vine={[['R-30', '80px'], ['R-130', '230px']]} phone={[['R', '40px'], ['R-3', '170px']]}>
      <div className="kk-wrap">
        <Head part="road" {...road} />
        <div className="lt-road-top"><Knots wide={[[70, 0], [56, 10]]} phone={[[74, '-4px'], [22, '-2px']]} /></div>
        <ol className="lt-road">
          {road.steps.map((s, i) => (
            <li key={s.title} className={i ? '' : 'is-here'} data-calm="">
              <i data-vine={i ? 'ghost' : ''} className="lt-knot" aria-hidden="true" />
              <i data-leaf={s.hearts ? 'hearts' : i ? 'ghost' : 'leaf'} className="lt-knot is-leaf" aria-hidden="true" />
              <h3 className="kk-h3"><span className="lt-step" aria-hidden="true">{i + 1}</span>{s.title}</h3>
              {!i && <span className="kk-chip lt-here">{road.here}</span>}
              {s.chip && <span className="kk-chip">{s.chip}</span>}
              <p><Rich>{s.text}</Rich></p>
              {s.note && <p className="lt-note"><Rich>{s.note}</Rich></p>}
            </li>
          ))}
        </ol>
      </div>
    </Section>
  )
}

export function Questions() {
  const { questions } = useWords()
  return (
    <Section part="questions">
      <div className="kk-wrap">
        <Head part="questions" {...questions} />
        <div className="kk-sheet lt-questions">
          {questions.list.map(([q, a]) => (
            <details key={q}>
              <summary><h3>{q}</h3><PlusIcon /></summary>
              <p><Rich>{a}</Rich></p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  )
}

export function Promises() {
  const { promises } = useWords()
  const { privacy, rules } = promises
  return (
    <Section part="promises">
      <div className="kk-wrap">
        <Head part="promises" {...promises} />
        <div className="lt-promises">
          <div className="kk-sheet reveal">
            <h3 className="kk-h3">{privacy.title}</h3>
            <p className="is-lead">{privacy.lead}</p>
            <p>{privacy.more}</p>
            <ul className="lt-plain">{privacy.list.map((t) => <li key={t}>{t}</li>)}</ul>
            <p>{privacy.mail}</p>
          </div>
          <div className="kk-sheet reveal">
            <h3 className="kk-h3">{rules.title}</h3>
            <p className="is-lead">{rules.lead}</p>
            <Ticks list={rules.list} />
            <DotArt rows={rules.art} className="lt-corner-art" />
          </div>
        </div>
      </div>
    </Section>
  )
}

// The last screen: dots stacking up along the bottom, like the home page's.
export function Contact() {
  const { contact, email } = useWords()
  const canvas = useRef(null)
  const words = useRef(null)
  useEffect(() => {
    const field = startDotField(canvas.current, { scene: 'build', calm: () => [...(words.current?.children ?? [])] })
    return () => field.stop()
  }, [])
  return (
    <section id="lt-contact" className="kk-section kk-last lt-last" aria-labelledby="lt-contact-title">
      <span className="kk-dots" aria-hidden="true"><canvas ref={canvas} /></span>
      <div className="kk-wrap">
        <div ref={words} className="kk-head">
          <p className="kk-label">{contact.label}</p>
          <h2 id="lt-contact-title" className="kk-h2" tabIndex={-1}>{contact.title}</h2>
          <p>{contact.text}</p>
          <a className="btn-primary" href={mail(email, contact.subject)}>{contact.button}</a>
          <p className="lt-email">{email}</p>
        </div>
      </div>
    </section>
  )
}
