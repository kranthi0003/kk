import React, { useEffect, useState } from 'react'

// The routine page (#/routine; the navbar's Lock-In button opens it, and old
// #/transformation links land here): Lock-In 2027's weekly workout, the daily
// diet and the weekly shopping list for it, with today's workout and the next
// meal highlighted. To change the plan, edit the lists below; they're written
// the way the plans were drafted ("activity; activity" and
// "item – amount; …"). The page is always dark.

const LOCKIN = { name: 'Lock-In 2027', start: new Date(2026, 10, 30) } // Monday 30 Nov 2026; months count from 0

const ACCENT = '#f97316'
const KIND = { strength: '#f43f5e', cardio: '#38bdf8', recovery: '#22c55e', rest: '#94a3b8' }
const tint = (c, p = 55) => `color-mix(in oklab, ${c} ${p}%, var(--color-foreground))`
const wash = (c, p = 14) => `color-mix(in oklab, ${c} ${p}%, transparent)`
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const nb = (s) => s.replace(/([\d½]) /g, '$1\u00a0') // keeps "150 g" on one line
// "a b · c d" wraps only after a "·", so each part stays on one line.
const keepParts = (s) => (s.includes(' · ') ? s.split(' · ').map((p) => p.replace(/ /g, '\u00a0')).join('\u00a0· ') : s)
// "name – amount; name – amount" as [name, amount] pairs.
const pairs = (list) => list.split(/;\s*/).map((item) => {
  const [name, amount = ''] = item.split(/\s+–\s+/)
  return [name, nb(amount)]
})

// F1-inspired athletic training: what to do, then for how long ("—" is no set time).
const WORKOUT = [
  ['Mon', 'Strength A', 'strength', 'Goblet squats; dumbbell floor press; single-arm rows; glute bridges; dead bugs', '45 min'],
  ['Tue', 'Cardio + mobility', 'cardio', 'Zone 2 walking/cycling; hip and shoulder mobility', '40 min'],
  ['Wed', 'Strength B', 'strength', 'Romanian deadlifts; incline push-ups; shoulder press; bird dogs; side planks', '45 min'],
  ['Thu', 'Recovery', 'recovery', 'Easy walking; hip, ankle and thoracic mobility', '30 min'],
  ['Fri', 'Athletic strength C', 'strength', 'Reverse lunges; dumbbell rows; step-ups; farmer carries; planks', '45 min'],
  ['Sat', 'Endurance + agility', 'cardio', 'Cycling/brisk walking; tennis ball reaction drills; recreational tennis', '45–60 min'],
  ['Sun', 'Rest', 'rest', 'Recovery and gentle movement', '—'],
].map(([day, name, kind, work, time]) => ({ day, name, kind, moves: work.split(/;\s*/).map(cap), time: time === '—' ? '' : nb(time) }))

// Sets and reps on the strength days.
const PRESCRIPTION = [
  ['Squats / lunges', '2', '8–12'],
  ['Pressing movements', '2', '8–12'],
  ['Dumbbell rows', '2', '10–12'],
  ['Romanian deadlifts', '2', '10'],
  ['Core exercises', '2', '10–12'],
  ['Farmer carries', '3', '20 sec'],
].map((row) => row.map(nb))

// The same four meals every day, about 1,800 kcal.
const DIET = [
  ['Breakfast', '8 AM', 'Rolled oats – 40 g; Greek yogurt – 150 g; Chia seeds – 5 g; Banana – ½ medium'],
  ['Lunch', '1 PM', 'Grilled chicken breast (raw weight) – 180 g; Cooked rice – 130 g; Mixed vegetables – 200 g; Curd – 100 g; Cooking oil – 1 tsp'],
  ['Evening', '4:30 PM', 'Whey isolate – 1 scoop; Guava – 150 g'],
  ['Dinner', '7:30 PM', 'Whole eggs – 2; Fish (raw weight) – 100 g; Whole-wheat roti – 1 medium; Leafy vegetables – 150 g; Almonds – 10 g'],
].map(([name, time, foods]) => {
  const [, h, m = '0', half] = time.match(/^(\d+)(?::(\d+))? ([AP])M$/)
  const at = ((Number(h) % 12) + (half === 'P' ? 12 : 0)) * 60 + Number(m) // minutes after midnight
  return { name, time: nb(time), at, foods: pairs(foods) }
})
const MEAL_ICON = { Breakfast: '🥣', Lunch: '🍛', Evening: '🥤', Dinner: '🌙' }

const TARGETS = [
  ['Calories', '~1,800 kcal'],
  ['Protein', '135–145 g'],
  ['Carbohydrates', '170–185 g'],
  ['Fat', '50–55 g'],
  ['Fibre', '30–35 g'],
  ['Water, adjusted for activity', '2.5–3 L'],
].map(([what, amount]) => [what, nb(amount)])

// A week of the diet above, by where it's bought.
// Ticks stay in this browser until "Reset checklist".
const SHOPPING = [
  ['market', 'Vegetable market', '🥬', 'Leafy vegetables – 1.05 kg; Mixed vegetables – 1.4 kg; Guava – 1.05 kg; Bananas – 4'],
  ['dmart', 'DMart', '🛒', 'Rolled oats – 280 g; Greek yogurt – 1.05 kg; Curd – 700 g; Chia seeds – 35 g; Almonds – 70 g; Rice – 325 g raw; Atta – 210 g; Whey isolate – 7 scoops; Cooking oil – 35 ml'],
  ['meat', 'Chicken, egg and fish shop', '🍗', 'Chicken breast – 1.3 kg; Eggs – 14; Fish – 700 g'],
].map(([id, name, icon, list]) => ({
  id, name, icon,
  items: pairs(list).map(([label, qty]) => ({ key: `${id}:${label.toLowerCase()}`, label, qty })),
}))
const SHOP_TOTAL = SHOPPING.reduce((n, g) => n + g.items.length, 0)
const SHOP_KEY = 'lockin_shop_v1'
const SHOP_NOTES = {
  Rice: 'Makes about 910 g cooked.',
  Atta: 'About 30 g for each roti.',
  'Whey isolate': 'A 1 kg tub lasts about a month.',
  'Chicken breast': 'The week needs 1.26 kg.',
  Fish: 'Seer fish, pomfret, rohu, mackerel or sardines.',
}

const MEAL_PREP = [
  'Portion the chicken into 7 packs of 180 g and freeze them.',
  'Portion the fish into 7 packs of 100 g and freeze them.',
  'Cook rice in batches, but refrigerate it promptly and reheat it thoroughly.',
  'Portion the chia seeds and almonds into small daily containers.',
  'Buy leafy vegetables twice a week, so they stay fresh.',
]

// Healthy swaps and extras that are easy to find in India. Ticks here don't
// count towards the weekly list.
const OPTIONAL = [
  ['Prawns', '180 g a meal', 'In place of chicken.'],
  ['Low-fat paneer', '100 g', 'In place of chicken now and then. Less protein.'],
  ['Hung curd', '150 g', 'In place of Greek yogurt; easy to make at home.'],
  ['Moong sprouts', '100 g', 'Add to a salad.'],
  ['Ragi or jowar atta', '210 g', 'In place of wheat atta for the roti.'],
  ['Seasonal vegetables: lauki, cabbage, cauliflower, methi', '300 g', 'In place of any vegetable, for variety.'],
  ['Buttermilk (chaas)', '1 glass a day', 'A light drink with lunch.'],
  ['Morning juice', '1 glass a day', 'Carrot 100 g, beetroot 50 g, cucumber 100 g, 1 amla, ginger 5 g and ½ lemon. An extra with breakfast.'],
].map(([label, qty, note]) => ({ key: `extra:${label.toLowerCase()}`, label, qty: nb(qty), note: nb(note) }))

const GOAL = 'The goal is a lean, athletic physique with strength, endurance and healthy skin, not simply a lower number on the scale.'
const RULES = [
  ['🍗', 'Keep protein consistent'],
  ['📈', 'Train progressively'],
  ['😴', 'Sleep 7.5–9 hours'],
  ['📏', 'Track your waist and weight trends'],
  ['🐢', 'Avoid aggressive weight loss'],
]

// Monday is 0, like the plan.
const weekday = (d) => (d.getDay() + 6) % 7
const FULL_DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
// The next meal still to come today, or else tomorrow's breakfast.
const nextMeal = (d) => DIET.find((m) => m.at > d.getHours() * 60 + d.getMinutes()) || DIET[0]

// The current time, refreshed at each meal time, after midnight and when the
// tab comes back.
function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer = 0
    const arm = () => {
      clearTimeout(timer)
      const d = new Date()
      const at = (minutes, seconds) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, minutes, seconds)
      const wake = [...DIET.map((m) => at(m.at, 1)), at(24 * 60, 5)].find((t) => t > d)
      timer = setTimeout(sync, wake - d)
    }
    const sync = () => { setNow(new Date()); arm() }
    const onShow = () => { if (document.visibilityState === 'visible') sync() }
    arm()
    document.addEventListener('visibilitychange', onShow)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onShow) }
  }, [])
  return now
}

function statusNote(now) {
  const start = LOCKIN.start
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const day = Math.round((today - start) / 86400000)
  const when = start.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  if (day < 0) return day === -1 ? `Starts tomorrow, ${when}` : `Starts ${when}`
  return `Day ${day + 1} · Week ${Math.floor(day / 7) + 1}`
}

// Today's row and card can be scrolled to and focused from the tiles up top.
const todayAttrs = (is, kind) => (is ? { 'data-today': kind, tabIndex: -1, 'aria-current': 'date' } : {})

const CARD = { border: '1px solid var(--color-border)', background: 'var(--color-card)' }
const RULE = '1px solid var(--tp-line)'
const HEAD_BG = 'color-mix(in oklab, var(--color-foreground) 3.5%, transparent)'
const TODAY_BG = wash(ACCENT, 9)
const INK = '#1c1007' // dark text on the orange accent

// Always dark: the site's dark palette with brighter text, set on the page and
// on <html> while it's open, so the page and native controls match. One font
// (Sora) for everything, including headings.
const CSS = `
.tp-root,html:has(.tp-root){color-scheme:dark;
--color-background:oklch(14% calc(0.012 * var(--site-chroma)) calc(var(--site-hue) + 10));
--color-foreground:oklch(94% calc(0.006 * var(--site-chroma)) var(--site-hue));
--color-card:oklch(18.5% calc(0.013 * var(--site-chroma)) calc(var(--site-hue) + 10));
--color-card-foreground:oklch(94% calc(0.006 * var(--site-chroma)) var(--site-hue));
--color-muted:oklch(23% calc(0.013 * var(--site-chroma)) calc(var(--site-hue) + 10));
--color-muted-foreground:oklch(73% calc(0.012 * var(--site-chroma)) var(--site-hue));
--color-border:oklch(28% calc(0.012 * var(--site-chroma)) calc(var(--site-hue) + 10));
--color-accent:oklch(72% calc(0.055 * var(--site-chroma)) var(--site-hue));
--color-accent-foreground:oklch(15% calc(0.012 * var(--site-chroma)) calc(var(--site-hue) + 10));
--color-primary:oklch(94% calc(0.006 * var(--site-chroma)) var(--site-hue));
--color-primary-foreground:oklch(15% calc(0.012 * var(--site-chroma)) calc(var(--site-hue) + 10))}
.tp-root{--tp-line:color-mix(in oklab,var(--color-border) 85%,transparent);font-family:'Sora',system-ui,sans-serif;letter-spacing:-0.005em;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
.tp-root h1,.tp-root h2,.tp-root h3{font-family:'Sora',system-ui,sans-serif;font-weight:700;letter-spacing:-0.02em}
.tp-root h1{font-weight:800;letter-spacing:-0.035em}
.tp-label{font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--color-muted-foreground)}
.tp-root [data-today],.tp-root #plan-shopping{scroll-margin-top:16px}
.tp-root :focus{outline:none}
.tp-root :focus-visible{outline:2px solid ${ACCENT};outline-offset:2px}
.tp-root [data-today]:focus-visible{outline-offset:-2px}
.tp-box{width:22px;height:22px;border-radius:7px;flex-shrink:0;display:grid;place-items:center;box-shadow:inset 0 0 0 1.5px color-mix(in oklab,var(--color-foreground) 45%,transparent);transition:background-color .15s,box-shadow .15s}
.tp-box svg{opacity:0;transform:scale(.6);transition:opacity .15s,transform .15s}
.tp-opt input:checked+.tp-box{background:${ACCENT};box-shadow:none}
.tp-opt input:checked+.tp-box svg{opacity:1;transform:none}
.tp-opt input:focus-visible+.tp-box{outline:2px solid ${ACCENT};outline-offset:2px}
.tp-root details>summary{list-style:none}
.tp-root details>summary::-webkit-details-marker{display:none}
.tp-chev{transition:transform .2s}
.tp-root details[open] .tp-chev{transform:rotate(180deg)}
.tp-tile{transition:border-color .15s,background-color .15s}
.tp-tile:hover{border-color:color-mix(in oklab,${ACCENT} 55%,transparent)!important}
@media (prefers-reduced-motion:reduce){.tp-box,.tp-box svg,.tp-chev,.tp-tile{transition:none}}`

function Chip({ children }) {
  return (
    <span className="inline-flex items-center h-[22px] px-2 rounded-full text-[11px] font-bold uppercase tracking-[0.06em]" style={{ background: ACCENT, color: INK }}>
      {children}
    </span>
  )
}

function KindChip({ w }) {
  const c = KIND[w.kind]
  return (
    <span className="inline-flex items-center h-7 px-2.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap tracking-normal"
      style={{ background: wash(c, 16), color: tint(c, 35), boxShadow: `inset 0 0 0 1px ${wash(c, 32)}` }}>
      {w.name}
    </span>
  )
}

function Moves({ w }) {
  return (
    <ul className="space-y-1.5 text-[15px] leading-snug">
      {w.moves.map((m) => <li key={m}>{m}</li>)}
    </ul>
  )
}

function WorkoutWeek({ today }) {
  return (
    <>
      <div className="hidden md:block rounded-3xl overflow-hidden" style={CARD}>
        <table className="w-full">
          <thead>
            <tr style={{ background: HEAD_BG }}>
              <th scope="col" className="tp-label text-left px-5 py-3 w-[8.5rem]">Day</th>
              <th scope="col" className="tp-label text-left px-5 py-3 w-[12rem]">Workout</th>
              <th scope="col" className="tp-label text-left px-5 py-3">Exercises / activity</th>
              <th scope="col" className="tp-label text-left px-5 py-3 w-[8rem]">Duration</th>
            </tr>
          </thead>
          <tbody>
            {WORKOUT.map((w, i) => {
              const on = i === today
              return (
                <tr key={w.day} {...todayAttrs(on, 'workout')} style={{ borderTop: RULE, ...(on ? { background: TODAY_BG } : null) }}>
                  <th scope="row" className="px-5 py-4 text-left align-top font-normal" style={on ? { boxShadow: `inset 3px 0 0 ${ACCENT}` } : undefined}>
                    <span className="block text-[15px] font-semibold">{FULL_DAY[i]}</span>
                    {on && <span className="inline-block mt-1.5"><Chip>Today</Chip></span>}
                  </th>
                  <td className="px-5 py-4 align-top"><KindChip w={w} /></td>
                  <td className="px-5 py-4 align-top"><Moves w={w} /></td>
                  <td className="px-5 py-4 align-top text-[14px] leading-snug text-muted-foreground">
                    {w.time || <><span aria-hidden="true">—</span><span className="sr-only">No set time</span></>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <ul className="md:hidden space-y-3">
        {WORKOUT.map((w, i) => {
          const on = i === today
          return (
            <li key={w.day} {...todayAttrs(on, 'workout')} className="rounded-2xl p-4"
              style={{ ...CARD, ...(on ? { background: TODAY_BG, borderColor: wash(ACCENT, 60) } : null) }}>
              <div className="flex items-center justify-between gap-3 mb-3.5">
                <h3 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[17px]">{FULL_DAY[i]} <KindChip w={w} /></h3>
                {on && <Chip>Today</Chip>}
              </div>
              <Moves w={w} />
              {w.time && (
                <p className="mt-3.5 pt-3 flex items-center gap-2 text-[14px] leading-snug text-muted-foreground" style={{ borderTop: RULE }}>
                  <span aria-hidden="true">⏱️</span>{w.time}
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

function DailyMeals({ next }) {
  return (
    <ul className="grid sm:grid-cols-2 gap-3">
      {DIET.map((meal) => {
        const on = meal === next
        return (
          <li key={meal.name} {...(on ? { 'data-today': 'meal', tabIndex: -1 } : null)} className="rounded-2xl p-4"
            style={{ ...CARD, ...(on ? { background: TODAY_BG, borderColor: wash(ACCENT, 60) } : null) }}>
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="flex items-center gap-2.5 text-[17px]">
                <span aria-hidden="true">{MEAL_ICON[meal.name]}</span>
                <span>{meal.name} <span className="ml-1 text-[14px] font-medium tracking-normal text-muted-foreground">{meal.time}</span></span>
              </h3>
              {on && <Chip>Next</Chip>}
            </div>
            <ul className="space-y-1.5">
              {meal.foods.map(([food, amount]) => (
                <li key={food} className="flex items-baseline justify-between gap-4 text-[15px] leading-snug">
                  <span>{food}</span>
                  <span className="text-[14px] font-semibold tabular-nums whitespace-nowrap" style={{ color: tint(ACCENT, 42) }}>{amount}</span>
                </li>
              ))}
            </ul>
          </li>
        )
      })}
    </ul>
  )
}

function MiniTable({ head, rows }) {
  return (
    <div className="rounded-2xl overflow-hidden sm:max-w-md" style={CARD}>
      <table className="w-full">
        <thead>
          <tr style={{ background: HEAD_BG }}>
            {head.map((h, i) => <th key={h} scope="col" className={`tp-label px-4 py-3 ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells]) => (
            <tr key={name} style={{ borderTop: RULE }}>
              <th scope="row" className="px-4 py-3 text-left text-[15px] font-medium">{name}</th>
              {cells.map((c, i) => <td key={i} className="px-4 py-3 text-right text-[15px] font-semibold tabular-nums whitespace-nowrap">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CheckRow({ item, on, onToggle, note }) {
  return (
    <label className="tp-opt flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-foreground/5">
      <input type="checkbox" className="sr-only" checked={on} onChange={onToggle} />
      <span className="tp-box mt-[1px]" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      </span>
      <span className="flex-1 min-w-0">
        <span className={`block text-[15px] leading-snug ${on ? 'line-through text-muted-foreground' : ''}`}>{item.label}</span>
        {note && <span className="block mt-1 text-[13px] leading-snug text-muted-foreground">{note}</span>}
      </span>
      {item.qty && <span className={`max-w-[45%] text-right text-[14px] leading-snug tabular-nums text-muted-foreground ${on ? 'line-through' : ''}`}>{item.qty}</span>}
    </label>
  )
}

function CountChip({ n, of }) {
  const full = n === of
  return (
    <span className="text-[12.5px] font-semibold tabular-nums px-2 py-0.5 rounded-full"
      style={full ? { background: ACCENT, color: INK } : { background: 'color-mix(in oklab, var(--color-foreground) 8%, transparent)', color: 'var(--color-muted-foreground)' }}>
      {n}/{of}
    </span>
  )
}

function Chevron() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="tp-chev text-muted-foreground flex-shrink-0" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
}

function Shopping({ got, toggle, reset }) {
  const done = SHOPPING.reduce((n, g) => n + g.items.filter((it) => got.has(it.key)).length, 0)
  const picked = OPTIONAL.filter((it) => got.has(it.key)).length
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px]" aria-live="polite"><b className="font-bold tabular-nums">{done} of {SHOP_TOTAL}</b> <span className="text-muted-foreground">bought this week</span></p>
        <button type="button" onClick={reset} disabled={!done && !picked}
          className="text-[13px] font-semibold h-9 px-4 rounded-full transition-colors hover:bg-foreground/5 disabled:opacity-40 disabled:hover:bg-transparent"
          style={{ boxShadow: 'inset 0 0 0 1px var(--color-border)' }}>
          Reset checklist
        </button>
      </div>
      <div aria-hidden="true" className="mt-3 mb-5 h-2 rounded-full overflow-hidden" style={{ background: 'color-mix(in oklab, var(--color-foreground) 8%, transparent)' }}>
        <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${(done / SHOP_TOTAL) * 100}%`, background: `linear-gradient(90deg, #fdba74, ${ACCENT})` }} />
      </div>
      <div className="grid md:grid-cols-3 gap-3 items-start">
        {SHOPPING.map((g) => (
          <section key={g.id} aria-labelledby={`shop-${g.id}`} className="rounded-2xl overflow-hidden" style={CARD}>
            <div className="flex items-center justify-between gap-3 px-4 py-3.5" style={{ borderBottom: RULE, background: HEAD_BG }}>
              <h3 id={`shop-${g.id}`} className="flex items-center gap-2.5 text-[16px]"><span aria-hidden="true">{g.icon}</span>{g.name}</h3>
              <CountChip n={g.items.filter((it) => got.has(it.key)).length} of={g.items.length} />
            </div>
            <ul>
              {g.items.map((it, i) => (
                <li key={it.key} style={i ? { borderTop: RULE } : undefined}>
                  <CheckRow item={it} on={got.has(it.key)} onToggle={() => toggle(it.key)} note={SHOP_NOTES[it.label]} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <details className="mt-3 rounded-2xl overflow-hidden" style={CARD}>
        <summary className="cursor-pointer flex items-center justify-between gap-3 px-4 py-3.5" style={{ background: HEAD_BG }}>
          <span className="min-w-0">
            <span className="flex items-center gap-2.5 text-[16px] font-bold tracking-[-0.02em]"><span aria-hidden="true">✨</span>Optional swaps and extras</span>
            <span className="block mt-0.5 text-[13px] text-muted-foreground">Prawns, paneer, millets, the morning juice and more, all easy to find in India</span>
          </span>
          <span className="flex items-center gap-2 flex-shrink-0">
            {picked > 0 && <span className="text-[12.5px] font-semibold tabular-nums px-2 py-0.5 rounded-full" style={{ background: ACCENT, color: INK }}>{picked} picked</span>}
            <Chevron />
          </span>
        </summary>
        <p className="px-4 pt-3 pb-2 text-[13px] text-muted-foreground" style={{ borderTop: RULE }}>Swaps keep you near 1,800 kcal; extras add to it. These don’t count towards the weekly list.</p>
        <ul className="md:grid md:grid-cols-2">
          {OPTIONAL.map((it) => (
            <li key={it.key} style={{ borderTop: RULE }}>
              <CheckRow item={it} on={got.has(it.key)} onToggle={() => toggle(it.key)} note={it.note} />
            </li>
          ))}
        </ul>
      </details>
    </>
  )
}

function Section({ id, icon, title, lead, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-14 sm:mt-16">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="w-10 h-10 rounded-xl grid place-items-center text-[19px] flex-shrink-0" style={{ background: wash(ACCENT, 14), boxShadow: `inset 0 0 0 1px ${wash(ACCENT, 30)}` }}>{icon}</span>
        <h2 id={`${id}-title`} tabIndex={-1} className="text-[24px] sm:text-[28px] leading-tight">{title}</h2>
      </div>
      {lead && <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted-foreground">{keepParts(lead)}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Tile({ icon, label, value, sub, onClick }) {
  return (
    <button type="button" onClick={onClick} className="tp-tile flex flex-col text-left rounded-2xl p-2.5 min-[375px]:p-3 sm:p-4 min-w-0" style={CARD}>
      <span aria-hidden="true" className="block text-[18px] sm:text-[20px] leading-none">{icon}</span>
      <span className="block mt-2 text-[11.5px] sm:text-[12.5px] leading-tight text-muted-foreground">{label}</span>
      <span className="block mt-0.5 text-[13px] min-[375px]:text-[15px] sm:text-[17px] font-bold leading-tight tracking-[-0.02em]">{value}</span>
      {sub && <span className="block mt-1 text-[12px] sm:text-[13px] leading-tight text-muted-foreground">{sub}</span>}
    </button>
  )
}

export default function TransformationPlan({ onBack }) {
  const now = useNow()
  const today = weekday(now)
  const next = nextMeal(now)
  const status = statusNote(now)
  const [got, setGot] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(SHOP_KEY) || '[]')) } catch { return new Set() }
  })
  useEffect(() => {
    try { localStorage.setItem(SHOP_KEY, JSON.stringify([...got])) } catch { /* private mode */ }
  }, [got])
  const toggle = (key) => setGot((s) => {
    const n = new Set(s)
    if (n.has(key)) n.delete(key)
    else n.add(key)
    return n
  })
  const resetShop = () => { if (window.confirm('Clear every tick for a new week?')) setGot(new Set()) }
  const bought = SHOPPING.reduce((n, g) => n + g.items.filter((it) => got.has(it.key)).length, 0)

  useEffect(() => {
    // The page used to live at #/transformation; keep old links working.
    if (/^#\/transformation/i.test(window.location.hash)) {
      try { window.history.replaceState(window.history.state, '', '#/routine') } catch { /* not allowed here */ }
    }
    const prev = document.title
    document.title = `${LOCKIN.name} routine · Kranthi Kiran`
    return () => { document.title = prev }
  }, [])

  // Today's workout is drawn twice (a table row on wide screens, a card on
  // phones), so jump to whichever one is showing.
  const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const jump = (kind) => {
    const el = [...document.querySelectorAll(`[data-today="${kind}"]`)].find((n) => n.getClientRects().length > 0)
    if (!el) return
    el.scrollIntoView({ behavior: still() ? 'instant' : 'smooth', block: 'start' })
    el.focus({ preventScroll: true })
  }
  const toShopping = () => {
    document.getElementById('plan-shopping')?.scrollIntoView({ behavior: still() ? 'instant' : 'smooth', block: 'start' })
    document.getElementById('plan-shopping-title')?.focus({ preventScroll: true })
  }

  return (
    <main className="tp-root min-h-screen text-foreground" style={{ background: 'var(--color-background)' }}>
      <style>{CSS}</style>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-20">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 h-9 -ml-1 px-1 rounded-lg text-[14px] text-muted-foreground hover:text-foreground transition-colors">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          Back
        </button>

        <header className="mt-6">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="text-[12px] font-bold uppercase tracking-[0.16em]" style={{ color: tint(ACCENT, 40) }}>{LOCKIN.name}</span>
            <span className="text-[13px] font-medium text-muted-foreground">{status}</span>
          </p>
          <h1 className="mt-2.5 text-[34px] sm:text-[46px] leading-[1.05]">Workout and diet</h1>
          <div className="mt-6 grid grid-cols-3 gap-1.5 min-[375px]:gap-2 sm:gap-3 sm:max-w-2xl">
            <Tile icon="🏋️" label="Today’s workout" value={WORKOUT[today].name} sub={WORKOUT[today].time} onClick={() => jump('workout')} />
            <Tile icon="🍽️" label="Next meal" value={next.name} sub={next.time} onClick={() => jump('meal')} />
            <Tile icon="🛒" label="Shopping" value={`${bought} of ${SHOP_TOTAL}`} onClick={toShopping} />
          </div>
        </header>

        <Section id="plan-workout" icon="🏋️" title="Workout" lead="F1-inspired athletic training · 3 strength days · 2 cardio days · 1 recovery day · 1 rest day">
          <WorkoutWeek today={today} />
          <h3 className="mt-10 mb-3 text-[18px]">Sets and reps</h3>
          <MiniTable head={['Exercise', 'Sets', 'Reps']} rows={PRESCRIPTION} />
          <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground max-w-2xl">Start light, prioritise technique and progressively increase resistance.</p>
        </Section>

        <Section id="plan-diet" icon="🍽️" title="Diet" lead="Daily cutting diet · the same four meals every day · about 1,800 kcal">
          <DailyMeals next={next} />
          <h3 className="mt-10 mb-3 text-[18px]">Daily targets</h3>
          <MiniTable head={['Target', 'Each day']} rows={TARGETS} />
          <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground max-w-2xl">
            These are estimates: calories depend on the brands, the fish and the cooking oil, so check your portions before treating this as an exact 1,800 kcal plan.
          </p>
        </Section>

        <Section id="plan-shopping" icon="🛒" title="Weekly shopping" lead="Everything for a week of the diet above.">
          <Shopping got={got} toggle={toggle} reset={resetShop} />
          <h3 className="mt-10 mb-3 text-[18px]">Meal prep</h3>
          <ul className="space-y-2 max-w-2xl">
            {MEAL_PREP.map((step) => (
              <li key={step} className="flex gap-3 text-[15px] leading-relaxed">
                <span aria-hidden="true" className="mt-[10px] w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: ACCENT }} />
                {step}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="plan-rules" icon="📌" title="Ground rules" lead={GOAL}>
          <ul className="rounded-2xl overflow-hidden sm:max-w-xl" style={CARD}>
            {RULES.map(([icon, rule], i) => (
              <li key={rule} className="flex items-center gap-3 px-4 py-3.5 text-[15px] leading-snug" style={i ? { borderTop: RULE } : undefined}>
                <span aria-hidden="true" className="w-6 text-center text-[18px] flex-shrink-0">{icon}</span>{rule}
              </li>
            ))}
          </ul>
        </Section>

        <p className="mt-16 text-[12.5px] text-muted-foreground text-center">My own plan, shared as is · not medical or nutrition advice</p>
      </div>
    </main>
  )
}
