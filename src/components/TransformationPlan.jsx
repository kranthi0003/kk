import React, { useEffect, useState } from 'react'
import {
  FOODS, MEALS, LABELS, UNITS, MACRO_TARGETS, MICRO_TARGETS, FISH_SWAPS, WHY,
  sum, nutrientsOf, dayTotals, dayFoods, topSources, richIn, nextMeal, weeklyShopping,
} from '../lib/routineNutrition.mjs'

// The routine page (#/routine; the navbar's Lock-In button opens it, and old
// #/transformation links land here): Lock-In 2027's weekly workout, the daily
// diet with its nutrition charts, and the weekly shopping list, with today's
// workout and the next meal highlighted. The workout lists below are written
// the way the plan was drafted ("activity; activity"). The diet, its food data,
// targets and shopping maths live in src/lib/routineNutrition.mjs, whose tests
// check the day stays inside the targets. The page is always dark.

const LOCKIN = { name: 'Lock-In 2027', start: new Date(2026, 10, 30) } // Monday 30 Nov 2026; months count from 0

const ACCENT = '#f97316'
const KIND = { strength: '#f43f5e', cardio: '#38bdf8', recovery: '#22c55e', rest: '#94a3b8' }
const tint = (c, p = 55) => `color-mix(in oklab, ${c} ${p}%, var(--color-foreground))`
const wash = (c, p = 14) => `color-mix(in oklab, ${c} ${p}%, transparent)`
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const nb = (s) => s.replace(/([\d½]) /g, '$1\u00a0') // keeps "150 g" on one line
// "a b · c d" wraps only after a "·", so each part stays on one line.
const keepParts = (s) => (s.includes(' · ') ? s.split(' · ').map((p) => p.replace(/ /g, '\u00a0')).join('\u00a0· ') : s)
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

const MEAL_ICON = { Breakfast: '🥣', Lunch: '🍛', Evening: '🥤', Dinner: '🌙' }
const DAY = dayTotals()

// A week of the meals above, by where it's bought (worked out in
// src/lib/routineNutrition.mjs). Ticks stay in this browser until "Reset checklist".
const SHOPPING = weeklyShopping()
const SHOP_TOTAL = SHOPPING.reduce((n, g) => n + g.items.length, 0)
const SHOP_KEY = 'lockin_shop_v1'
const SHOP_NOTES = {
  rice: 'About 260 g cooked a day.',
  whey: 'A 1 kg tub lasts about a month.',
  mackerel: 'Or one of the fish swaps above.',
  flax: 'Grind it: whole seeds pass straight through.',
  halim: 'Soak a spoonful each night.',
}

const MEAL_PREP = [
  'Portion the chicken into 7 packs of 130 g and the fish into 7 packs of 100 g, and freeze them.',
  'Cook rice in batches, but refrigerate it promptly and reheat it thoroughly.',
  'Grind the week’s flaxseed and make a jar of nuvvula podi (roasted sesame).',
  'Soak the next day’s halim seeds each night.',
  'Buy leafy vegetables twice a week, so they stay fresh.',
]

// Healthy Indian swaps and extras, per day. Ticks here don't count towards the
// weekly list.
const OPTIONAL = [
  ['Hung curd (chakka dahi)', '150 g', 'In place of Greek yogurt; easy to make at home.'],
  ['Moong or masoor dal', '15 g', 'In place of horse gram.'],
  ['Methi or drumstick leaves (moringa)', '65 g', 'In place of amaranth; both are rich in iron and calcium.'],
  ['Ragi flour', '30 g', 'In place of atta for the roti, for more calcium.'],
  ['Papaya', '100 g', 'In place of banana: more vitamin A, fewer calories.'],
  ['Prawns', '130 g', 'In place of chicken now and then.'],
  ['Chicken liver', '50 g', 'Once a week: very rich in iron, B12, zinc and vitamin A.'],
  ['Buttermilk (chaas)', '1 glass', 'A light drink with lunch.'],
  ['Morning juice', '1 glass', 'Carrot 100 g, beetroot 50 g, cucumber 100 g, 1 amla, ginger 5 g and ½ lemon. An extra with breakfast.'],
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
      const wake = [...MEALS.map((m) => at(m.at, 1)), at(24 * 60, 5)].find((t) => t > d)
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

// Chart colours: one per macro, plus met, short and sunlight for the
// vitamin and mineral bars.
const MACRO_COLOR = { kcal: ACCENT, protein: ACCENT, carbs: '#38bdf8', fat: '#fbbf24', fibre: '#22c55e' }
const GOOD = '#22c55e'
const LOW = '#fbbf24'
const SUN = '#94a3b8'
const TRACK = 'color-mix(in oklab, var(--color-foreground) 9%, transparent)'
const GROUPS = [
  ['veg', 'Greens and vegetables'], ['fruit', 'Fruit'], ['protein', 'Chicken, fish, eggs and whey'], ['dairy', 'Yogurt and curd'],
  ['grains', 'Grains and pulses'], ['seeds', 'Seeds and nuts'], ['flavour', 'Flavour and oil'],
]

const num = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
// kcal whole, macros to 0.1 g, everything else by size.
const digits = (k, v) => (k === 'kcal' ? 0 : ['protein', 'fat', 'carbs', 'fibre'].includes(k) ? 1 : v >= 100 ? 0 : v >= 1 ? 1 : 2)
const fmt = (k, v) => `${num(v, digits(k, v))}\u00a0${UNITS[k]}`
const fmtTarget = (k, v) => (Number.isInteger(v) ? `${num(v)}\u00a0${UNITS[k]}` : fmt(k, v))
const pair = (k, v) => `${LABELS[k]}\u00a0${fmt(k, v)}` // keeps "Fat 2.3 g" on one line
const short = (food) => food.name.split(/,| or /)[0]

function Figure({ title, sub, children }) {
  return (
    <figure className="m-0 rounded-2xl p-4 sm:p-5" style={CARD}>
      <figcaption className="mb-4">
        <span className="block text-[16px] font-bold tracking-[-0.02em]">{title}</span>
        {sub && <span className="block mt-0.5 text-[13px] leading-snug text-muted-foreground">{sub}</span>}
      </figcaption>
      {children}
    </figure>
  )
}

function Bar({ value, max, color, height = 'h-2.5' }) {
  return (
    <span aria-hidden="true" className={`block ${height} rounded-full overflow-hidden`} style={{ background: TRACK }}>
      <span className="block h-full rounded-full" style={{ width: `${Math.max(Math.min(value / max, 1), 0) * 100}%`, background: color }} />
    </span>
  )
}

// Each macro against its target band: the fill is today, the outlined band the target.
function TargetBars() {
  return (
    <ul className="space-y-4">
      {MACRO_TARGETS.map(([k, lo, hi, label]) => {
        const v = DAY[k]
        const ok = v >= lo && v <= hi
        const at = (x) => `${Math.min(x / (hi * 1.2), 1) * 100}%`
        return (
          <li key={k}>
            <p className="flex items-baseline justify-between gap-3 text-[14px]">
              <span className="font-semibold">{LABELS[k]}</span>
              <span className="tabular-nums text-right"><b className="font-bold">{fmt(k, v)}</b> <span className="text-muted-foreground">· {label}</span><span className="sr-only">{ok ? ', within target' : ', outside target'}</span></span>
            </p>
            <span aria-hidden="true" className="relative mt-2 block h-2.5 rounded-full overflow-hidden" style={{ background: TRACK }}>
              <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: at(v), background: MACRO_COLOR[k] }} />
              <span className="absolute inset-y-0" style={{ left: at(lo), width: `calc(${at(hi)} - ${at(lo)})`, background: wash(ok ? GOOD : LOW, 22), boxShadow: `inset 0 0 0 1.5px ${ok ? GOOD : LOW}` }} />
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function MacroDonut() {
  const parts = [['protein', 4], ['carbs', 4], ['fat', 9], ['fibre', 2]].map(([k, f]) => ({ k, kcal: DAY[k] * f }))
  const total = parts.reduce((n, p) => n + p.kcal, 0)
  const r = 46
  const c = 2 * Math.PI * r
  let off = 0
  const label = parts.map((p) => `${LABELS[p.k]} ${Math.round((p.kcal / total) * 100)}%`).join(', ')
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <svg viewBox="0 0 120 120" className="w-[132px] h-[132px] flex-shrink-0" role="img" aria-label={`Calories by source: ${label}`}>
        <circle cx="60" cy="60" r={r} fill="none" stroke={TRACK} strokeWidth="14" />
        {parts.map((p) => {
          const len = (p.kcal / total) * c
          const seg = <circle key={p.k} cx="60" cy="60" r={r} fill="none" stroke={MACRO_COLOR[p.k]} strokeWidth="14" strokeDasharray={`${Math.max(len - 1.5, 0)} ${c}`} strokeDashoffset={-off} transform="rotate(-90 60 60)" />
          off += len
          return seg
        })}
        <text x="60" y="60" textAnchor="middle" fill="currentColor" style={{ fontSize: 18, fontWeight: 800 }}>{num(DAY.kcal)}</text>
        <text x="60" y="76" textAnchor="middle" style={{ fontSize: 10.5, fill: 'var(--color-muted-foreground)' }}>kcal a day</text>
      </svg>
      <ul className="space-y-2 text-[14px] min-w-0">
        {parts.map((p) => (
          <li key={p.k} className="flex items-center gap-2.5">
            <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: MACRO_COLOR[p.k] }} />
            <span className="font-semibold w-[3.75rem]">{LABELS[p.k]}</span>
            <span className="tabular-nums text-muted-foreground">{fmt(p.k, DAY[p.k])} · {Math.round((p.kcal / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function MealBars({ next }) {
  const rows = MEALS.map((m) => ({ m, kcal: sum(m.items).kcal }))
  const max = Math.max(...rows.map((r) => r.kcal))
  return (
    <ul className="space-y-3.5">
      {rows.map(({ m, kcal }) => (
        <li key={m.name}>
          <p className="flex items-baseline justify-between gap-3 text-[14px]">
            <span className="font-semibold"><span aria-hidden="true" className="mr-2">{MEAL_ICON[m.name]}</span>{m.name} <span className="ml-1 text-[13px] font-medium text-muted-foreground">{nb(m.time)}</span></span>
            <span className="tabular-nums"><b className="font-bold">{fmt('kcal', kcal)}</b> <span className="text-muted-foreground">· {Math.round((kcal / DAY.kcal) * 100)}%</span></span>
          </p>
          <span className="mt-2 block"><Bar value={kcal} max={max} color={m === next ? ACCENT : tint(ACCENT, 55)} /></span>
        </li>
      ))}
    </ul>
  )
}

function SourceBars({ nutrient, n = 6 }) {
  const rows = topSources(nutrient, n)
  return (
    <ul className="space-y-2.5">
      {rows.map(({ key, food, amount }) => (
        <li key={key} className="grid grid-cols-[7.25rem_1fr_3.6rem] items-center gap-3 text-[13.5px]">
          <span className="leading-tight">{short(food)}</span>
          <Bar value={amount} max={rows[0].amount} color={MACRO_COLOR[nutrient]} height="h-2" />
          <span className="tabular-nums font-semibold text-right">{fmt(nutrient, amount)}</span>
        </li>
      ))}
    </ul>
  )
}

function DayGlance({ next }) {
  return (
    <div className="grid md:grid-cols-2 gap-3">
      <Figure title="Daily targets" sub="The fill is today; the outlined band is the target">
        <TargetBars />
      </Figure>
      <Figure title="Where the calories come from" sub="Share of the day’s calories">
        <MacroDonut />
      </Figure>
      <Figure title="Calories by meal" sub="Lunch is the biggest meal">
        <MealBars next={next} />
      </Figure>
      <Figure title="Where the protein comes from" sub="The six biggest sources">
        <SourceBars nutrient="protein" />
      </Figure>
    </div>
  )
}

const MACRO_COLS = ['protein', 'carbs', 'fat', 'fibre']

function MealTables({ next }) {
  return (
    <div className="space-y-3">
      {MEALS.map((meal) => {
        const on = meal === next
        const t = sum(meal.items)
        return (
          <section key={meal.name} aria-labelledby={`meal-${meal.at}`} {...(on ? { 'data-today': 'meal', tabIndex: -1 } : null)}
            className="rounded-2xl overflow-hidden" style={{ ...CARD, ...(on ? { background: TODAY_BG, borderColor: wash(ACCENT, 60) } : null) }}>
            <div className="flex items-start justify-between gap-3 px-4 sm:px-5 pt-4">
              <div className="min-w-0">
                <h3 id={`meal-${meal.at}`} className="flex items-center gap-2.5 text-[17px]">
                  <span aria-hidden="true">{MEAL_ICON[meal.name]}</span>
                  <span>{meal.name} <span className="ml-1 text-[14px] font-medium tracking-normal text-muted-foreground">{nb(meal.time)}</span></span>
                </h3>
                <p className="mt-1 text-[13.5px] leading-snug text-muted-foreground">{meal.dish}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                {on && <Chip>Next</Chip>}
                <span className="text-[15px] font-bold tabular-nums whitespace-nowrap">{fmt('kcal', t.kcal)}</span>
              </div>
            </div>
            <table className="w-full mt-3 text-[14px]">
              <thead>
                <tr style={{ background: HEAD_BG }}>
                  <th scope="col" className="tp-label text-left pl-4 sm:pl-5 pr-2 py-2.5">Food</th>
                  <th scope="col" className="tp-label text-right px-2 py-2.5">Amount</th>
                  <th scope="col" className="tp-label text-right px-2 py-2.5">kcal</th>
                  {MACRO_COLS.map((k, i) => <th key={k} scope="col" className={`hidden md:table-cell tp-label text-right py-2.5 ${i === 3 ? 'pl-2 pr-5' : 'px-2'}`}>{LABELS[k]}</th>)}
                </tr>
              </thead>
              <tbody>
                {meal.items.map(([key, grams, how], i) => {
                  const n = nutrientsOf(key, grams)
                  const food = FOODS[key]
                  return (
                    <tr key={`${key}-${i}`} style={{ borderTop: RULE }}>
                      <th scope="row" className="pl-4 sm:pl-5 pr-2 py-2.5 text-left align-top font-normal">
                        <span className="block font-medium leading-snug">{food.name}</span>
                        <span className="block text-[12.5px] leading-snug text-muted-foreground">{[food.local, how].filter(Boolean).join(' · ')}</span>
                        <span className="md:hidden block mt-1 text-[12.5px] tabular-nums text-muted-foreground">{MACRO_COLS.map((k) => pair(k, n[k])).join(' · ')}</span>
                      </th>
                      <td className="px-2 py-2.5 text-right align-top tabular-nums whitespace-nowrap">{grams}&nbsp;g</td>
                      <td className="px-2 py-2.5 text-right align-top tabular-nums font-semibold">{num(n.kcal)}</td>
                      {MACRO_COLS.map((k, j) => <td key={k} className={`hidden md:table-cell py-2.5 text-right align-top tabular-nums text-muted-foreground ${j === 3 ? 'pl-2 pr-5' : 'px-2'}`}>{num(n[k], 1)}</td>)}
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: RULE, background: HEAD_BG }}>
                  <th scope="row" className="pl-4 sm:pl-5 pr-2 py-2.5 text-left font-semibold">
                    Total
                    <span className="md:hidden block mt-0.5 text-[12.5px] font-normal tabular-nums text-muted-foreground">{MACRO_COLS.map((k) => pair(k, t[k])).join(' · ')}</span>
                  </th>
                  <td className="px-2 py-2.5" />
                  <td className="px-2 py-2.5 text-right align-top tabular-nums font-bold">{num(t.kcal)}</td>
                  {MACRO_COLS.map((k, j) => <td key={k} className={`hidden md:table-cell py-2.5 text-right align-top tabular-nums font-semibold ${j === 3 ? 'pl-2 pr-5' : 'px-2'}`}>{num(t[k], 1)}</td>)}
                </tr>
              </tfoot>
            </table>
          </section>
        )
      })}
    </div>
  )
}

function NutrientList() {
  return (
    <ul className="grid md:grid-cols-2 gap-3">
      {MICRO_TARGETS.map((m) => {
        const v = DAY[m.key]
        const pct = (v / m.target) * 100
        const color = m.key === 'vitD' ? SUN : pct >= 100 ? GOOD : LOW
        return (
          <li key={m.key} className="rounded-2xl p-4" style={CARD}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-[16px]">{LABELS[m.key]}</h3>
              <p className="text-[13.5px] tabular-nums text-right"><b className="font-bold">{fmt(m.key, v)}</b> <span className="text-muted-foreground">of {fmtTarget(m.key, m.target)}</span></p>
            </div>
            <span aria-hidden="true" className="relative mt-2.5 block h-2.5 rounded-full overflow-hidden" style={{ background: TRACK }}>
              <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(pct, 200) / 2}%`, background: color }} />
              <span className="absolute inset-y-0 left-1/2 w-0.5 -ml-px" style={{ background: 'var(--color-background)' }} />
            </span>
            <p className="mt-1.5 text-[12.5px] font-semibold tabular-nums" style={{ color: m.key === 'vitD' ? 'var(--color-muted-foreground)' : color }}>
              {num(pct)}% of the {m.ref || 'ICMR'} target{m.key === 'vitD' ? ' from food' : ''}
            </p>
            <p className="mt-2.5 text-[14px] leading-snug">{m.why}</p>
            <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground">Main sources here: {topSources(m.key).map((s) => short(s.food)).join(', ')}</p>
            {m.note && <p className="mt-2.5 pt-2.5 text-[13px] leading-snug text-muted-foreground" style={{ borderTop: RULE }}>{m.note}</p>}
          </li>
        )
      })}
    </ul>
  )
}

function FoodGuide() {
  const foods = dayFoods()
  return (
    <div className="space-y-3">
      {GROUPS.map(([g, title]) => (
        <section key={g} aria-labelledby={`food-${g}`} className="rounded-2xl overflow-hidden" style={CARD}>
          <h4 id={`food-${g}`} className="px-4 sm:px-5 py-3 text-[15px] font-bold tracking-[-0.02em]" style={{ background: HEAD_BG }}>{title}</h4>
          <ul>
            {foods.filter(({ food }) => food.group === g).map(({ key, grams, food }) => (
              <li key={key} className="grid md:grid-cols-[14rem_4.5rem_1fr] gap-x-4 gap-y-1.5 px-4 sm:px-5 py-3" style={{ borderTop: RULE }}>
                <p className="leading-snug">
                  <span className="font-semibold">{food.name}</span>
                  {food.local && <span className="block text-[12.5px] text-muted-foreground">{food.local}</span>}
                </p>
                <p className="text-[14px] tabular-nums text-muted-foreground md:text-right"><span className="md:hidden">A day: </span>{grams}&nbsp;g</p>
                <div className="min-w-0">
                  {richIn(key, grams).length > 0 && (
                    <p className="flex flex-wrap gap-1.5 mb-1.5">
                      {richIn(key, grams).map((r) => (
                        <span key={r.key} className="text-[12px] font-semibold px-2 py-0.5 rounded-full tabular-nums" style={{ background: wash(ACCENT, 14), color: tint(ACCENT, 40) }}>
                          {LABELS[r.key]} {fmt(r.key, r.amount)}
                        </span>
                      ))}
                    </p>
                  )}
                  <p className="text-[14px] leading-snug">{WHY[key]}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function FishSwaps() {
  const cols = [['kcal', 'kcal'], ['protein', 'Protein'], ['epaDha', 'Omega-3'], ['vitD', 'Vitamin D']]
  return (
    <div className="rounded-2xl overflow-hidden" style={CARD}>
      <table className="w-full text-[14px]">
        <thead>
          <tr style={{ background: HEAD_BG }}>
            <th scope="col" className="tp-label text-left pl-4 sm:pl-5 pr-2 py-2.5">Fish</th>
            <th scope="col" className="tp-label text-right px-2 py-2.5">Portion</th>
            {cols.map(([k, label], i) => <th key={k} scope="col" className={`tp-label text-right py-2.5 ${i > 1 ? 'hidden sm:table-cell' : ''} ${i === cols.length - 1 ? 'pl-2 pr-4 sm:pr-5' : 'px-2'}`}>{label}</th>)}
          </tr>
        </thead>
        <tbody>
          {FISH_SWAPS.map((s) => {
            const n = nutrientsOf(s.key, s.grams)
            const food = FOODS[s.key]
            return (
              <tr key={s.key} style={{ borderTop: RULE }}>
                <th scope="row" className="pl-4 sm:pl-5 pr-2 py-2.5 text-left align-top font-normal">
                  <span className="block font-semibold">{food.name}</span>
                  <span className="block text-[12.5px] leading-snug text-muted-foreground">{[food.local, s.note].filter(Boolean).join(' · ')}</span>
                  <span className="sm:hidden block mt-1 text-[12.5px] tabular-nums text-muted-foreground">{`Omega-3\u00a0${fmt('epaDha', n.epaDha)}`} · {pair('vitD', n.vitD)}</span>
                </th>
                <td className="px-2 py-2.5 text-right align-top tabular-nums whitespace-nowrap">{s.grams}&nbsp;g</td>
                {cols.map(([k], i) => <td key={k} className={`py-2.5 text-right align-top tabular-nums whitespace-nowrap ${i > 1 ? 'hidden sm:table-cell' : ''} ${i === cols.length - 1 ? 'pl-2 pr-4 sm:pr-5' : 'px-2'}`}>{k === 'kcal' ? num(n.kcal) : fmt(k, n[k])}</td>)}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Sources() {
  return (
    <p className="mt-8 text-[13px] leading-relaxed text-muted-foreground max-w-3xl">
      How this is worked out: nutrients per 100 g come from <a className="underline underline-offset-2 hover:text-foreground" href="https://www.nin.res.in/ifct_book.html" target="_blank" rel="noreferrer">IFCT 2017</a> (NIN Hyderabad) for Indian foods, and <a className="underline underline-offset-2 hover:text-foreground" href="https://fdc.nal.usda.gov/" target="_blank" rel="noreferrer">USDA FoodData Central</a> for oats, Greek yogurt, curd, chicken breast, pumpkin seeds and vitamin B12; whey is a typical isolate label. Targets are the <a className="underline underline-offset-2 hover:text-foreground" href="https://www.nin.res.in/RDA_short_Report_2024.html" target="_blank" rel="noreferrer">ICMR-NIN 2020</a> daily allowances for an adult man. Calories are 4 per gram of protein and carbs, 9 per gram of fat and 2 per gram of fibre. Brands and cooking change the real numbers a little.
    </p>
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
                  <CheckRow item={it} on={got.has(it.key)} onToggle={() => toggle(it.key)} note={SHOP_NOTES[it.food]} />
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
            <span className="block mt-0.5 text-[13px] text-muted-foreground">Hung curd, ragi, moringa, liver and the morning juice, all easy to find in India</span>
          </span>
          <span className="flex items-center gap-2 flex-shrink-0">
            {picked > 0 && <span className="text-[12.5px] font-semibold tabular-nums px-2 py-0.5 rounded-full" style={{ background: ACCENT, color: INK }}>{picked} picked</span>}
            <Chevron />
          </span>
        </summary>
        <p className="px-4 pt-3 pb-2 text-[13px] text-muted-foreground" style={{ borderTop: RULE }}>Swaps keep you close to the same numbers; extras add to them. Amounts are for a day, and none count towards the weekly list.</p>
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
            <Tile icon="🍽️" label="Next meal" value={next.name} sub={nb(next.time)} onClick={() => jump('meal')} />
            <Tile icon="🛒" label="Shopping" value={`${bought} of ${SHOP_TOTAL}`} onClick={toShopping} />
          </div>
        </header>

        <Section id="plan-workout" icon="🏋️" title="Workout" lead="F1-inspired athletic training · 3 strength days · 2 cardio days · 1 recovery day · 1 rest day">
          <WorkoutWeek today={today} />
          <h3 className="mt-10 mb-3 text-[18px]">Sets and reps</h3>
          <MiniTable head={['Exercise', 'Sets', 'Reps']} rows={PRESCRIPTION} />
          <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground max-w-2xl">Start light, prioritise technique and progressively increase resistance.</p>
        </Section>

        <Section id="plan-diet" icon="🍽️" title="Diet" lead={`The same four meals every day · ${num(DAY.kcal)} kcal · Indian foods`}>
          <DayGlance next={next} />
          <h3 className="mt-10 mb-3 text-[18px]">Meals</h3>
          <MealTables next={next} />
        </Section>

        <Section id="plan-nutrients" icon="🌿" title="Skin, hair and health" lead="Each vitamin and mineral against the ICMR-NIN 2020 daily target for an adult man, and what it does.">
          <NutrientList />
          <h3 className="mt-10 mb-1.5 text-[18px]">What each food brings</h3>
          <p className="mb-3 text-[14px] text-muted-foreground">Chips show what a food gives the most of today.</p>
          <FoodGuide />
          <h3 className="mt-10 mb-1.5 text-[18px]">Fish swaps</h3>
          <p className="mb-3 text-[14px] text-muted-foreground">Any of these can replace the mackerel at the portion shown and keep the day on target.</p>
          <FishSwaps />
          <Sources />
        </Section>

        <Section id="plan-shopping" icon="🛒" title="Weekly shopping" lead="Seven days of the meals above, worked out from the plan.">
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
