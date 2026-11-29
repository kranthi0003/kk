import React, { useEffect, useState } from 'react'

// The routine page (#/routine; the navbar's Lock-In button opens it, and old
// #/transformation links land here): Lock-In 2027's home workout and diet, as
// one week that repeats, and the weekly shopping list for it. Today's rows are
// highlighted. To change the plan, edit the lists below; they're written the
// way the plans were drafted ("exercise – sets; …", "item; item" and
// "item – amount; …"). The page is always dark.

const LOCKIN = { name: 'Lock-In 2027', start: new Date(2026, 10, 30) } // Monday 30 Nov 2026; months count from 0

const ACCENT = '#f97316'
const KIND = { upper: '#f43f5e', lower: '#38bdf8', recovery: '#22c55e', rest: '#94a3b8' }
const tint = (c, p = 55) => `color-mix(in oklab, ${c} ${p}%, var(--color-foreground))`
const wash = (c, p = 14) => `color-mix(in oklab, ${c} ${p}%, transparent)`
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const nb = (s) => s.replace(/([\d½]) /g, '$1\u00a0') // keeps "150 g" on one line

const WORKOUT = [
  ['Mon', 'Upper A', 'upper', 'DB floor press – 2×10; One-arm DB row – 2×10 each; DB shoulder press – 2×10; Lateral raises – 2×12; DB curls – 2×12', '10–15 min incline walk'],
  ['Tue', 'Lower A', 'lower', 'Goblet squat – 2×10; DB Romanian deadlift – 2×10; Reverse lunges – 2×8 each; Glute bridges – 2×12; Calf raises – 2×15', '10–15 min easy walk'],
  ['Wed', 'Recovery', 'recovery', 'Gentle mobility and stretching', 'Optional 15–20 min easy walk'],
  ['Thu', 'Upper B', 'upper', 'DB floor press – 2×10; One-arm DB row – 2×10 each; DB rear-delt raises – 2×12; Lateral raises – 2×12; Hammer curls – 2×12; Overhead triceps extensions – 2×10', '10–15 min incline walk'],
  ['Fri', 'Rest', 'rest', 'Full rest', 'None'],
  ['Sat', 'Lower B', 'lower', 'Goblet squat – 2×10; DB Romanian deadlift – 2×10; Reverse lunges – 2×8 each; Glute bridges – 2×12; Plank – 2×20–30 sec', '10–15 min easy walk'],
  ['Sun', 'Recovery', 'recovery', 'Rest or light stretching', 'Optional 15–20 min easy walk'],
].map(([day, name, kind, work, cardio]) => {
  // Training days are "exercise – sets" pairs; recovery and rest days are a note.
  const moves = work.includes(' – ') ? work.split(/;\s*/).map((m) => m.split(/\s+–\s+/)) : null
  return { day, name, kind, cardio, moves, note: moves ? null : work }
})

// Chicken and fish are weighed raw; rice, dal and rajma cooked; atta dry.
const MEALS = ['Breakfast', 'Lunch', 'Evening snack', 'Dinner']
// One glass with every breakfast.
const JUICE = 'carrot 100 g, beetroot 50 g, cucumber 100 g, 1 amla, ginger 5 g and ½ lemon'
const DIET = [
  ['Monday', 'Morning juice 1 glass; 3 eggs; oats 40 g; chia 5 g; guava 100 g', 'Chicken 150 g; rice 100 g; dal 100 g; spinach 75 g; carrot 75 g; cucumber 100 g', 'Protein shake 1 scoop; roasted chana 25 g; orange 100 g; pumpkin seeds 5 g', 'Tofu 200 g; 2 rotis (60 g atta); curd 100 g; beans 100 g; capsicum 50 g'],
  ['Tuesday', 'Morning juice 1 glass; 3-egg omelette; onion 30 g; tomato 50 g; spinach 50 g; bread 2 slices', 'Chicken 150 g; rice 100 g; moong dal 100 g; broccoli 100 g; carrot 50 g', 'Protein shake 1 scoop; 3 boiled egg whites; guava 100 g', 'Soya chunks 40 g dry; 2 rotis (60 g atta); curd 100 g; tomato 75 g; capsicum 75 g'],
  ['Wednesday', 'Morning juice 1 glass; 3 eggs; oats 40 g; flaxseed 5 g; banana 100 g', 'Chicken 150 g; rice 100 g; masoor dal 100 g; spinach 75 g; beans 75 g', 'Protein shake 1 scoop; roasted chana 25 g; amla 50 g; pumpkin seeds 5 g', 'Tofu 200 g; 2 rotis (60 g atta); curd 100 g; mixed vegetables 150 g'],
  ['Thursday', 'Morning juice 1 glass; 3 eggs; oats 30 g; chia 5 g; guava 100 g', 'Chicken 150 g; rice 100 g; dal 100 g; beetroot 75 g; carrot 75 g', 'Protein shake 1 scoop; 3 boiled egg whites; orange 100 g', 'Soya chunks 40 g dry; 2 rotis (60 g atta); curd 100 g; spinach 75 g; tomato 75 g'],
  ['Friday', 'Morning juice 1 glass; 3 eggs; oats 40 g; walnuts 5 g; papaya 150 g', 'Chicken 150 g; rice 100 g; dal 100 g; capsicum 75 g; beans 75 g', 'Protein shake 1 scoop; roasted chana 25 g; guava 100 g; pumpkin seeds 5 g', 'Chicken 150 g; 2 rotis (60 g atta); curd 100 g; broccoli 100 g; carrot 50 g'],
  ['Saturday', 'Morning juice 1 glass; 3 eggs; bread 2 slices; banana 100 g; flaxseed 5 g', 'Sardines or mackerel 180 g; rice 100 g; dal 100 g; spinach 75 g; cucumber 100 g', 'Protein shake 1 scoop; roasted chana 25 g; orange 100 g; walnuts 5 g', 'Tofu 200 g; 2 rotis (60 g atta); curd 100 g; mixed vegetables 150 g'],
  ['Sunday', 'Morning juice 1 glass; 3 eggs; oats 40 g; chia 5 g; almonds 10 g', 'Chicken 150 g; rice 100 g; rajma 100 g; spinach 75 g; carrot 75 g', 'Protein shake 1 scoop; 3 boiled egg whites; guava 100 g', 'Chicken 150 g; 2 rotis (60 g atta); curd 100 g; beans 100 g; capsicum 50 g'],
].map(([day, ...meals]) => ({ day, meals: meals.map((m) => m.split(/;\s*/).map((s) => nb(cap(s)))) }))

const TARGETS = [
  ['Calories', '1,700–1,800 kcal'],
  ['Protein', '112–140 g'],
  ['Fibre', '25–35 g'],
  ['Cooking oil', '10–15 g'],
].map(([what, amount]) => [what, nb(amount)])

// The week's shopping for the plan above, by where it's bought.
// Ticks stay in this browser until "Reset checklist".
const SHOPPING = [
  ['market', 'Vegetable market', '🥬', 'Spinach – 500 g; Carrots – 1 kg; Cucumber – 1 kg; Green beans – 400 g; Capsicum – 300 g; Tomatoes – 250 g; Onions – 2 small; Broccoli – 200 g; Beetroot – 500 g; Mixed vegetables – 300 g; Lemons – 6; Ginger – 50 g; Guava – 400–500 g; Oranges – 3; Bananas – 2; Papaya – 200 g; Amla – 300 g'],
  ['dmart', 'DMart', '🛒', 'Oats – 200 g; Whole-wheat bread – 4 slices; Rice – 250 g raw; Atta – 420 g; Regular dal – 160 g dry; Moong dal – 40 g dry; Masoor dal – 40 g dry; Rajma – 40 g dry; Roasted chana – 100 g; Soya chunks – 80 g dry; Tofu – 600 g; Curd – 700 g; Chia seeds – 15 g; Flaxseeds – 10 g; Almonds – 10 g; Walnuts – 10 g; Pumpkin seeds – 15 g; Protein powder – 7 scoops; Cooking oil – 70–105 ml; Cinnamon – a little'],
  ['meat', 'Chicken, egg and fish shop', '🍗', 'Chicken breast – 1.25 kg; Eggs – 30; Sardines or mackerel – 180 g'],
].map(([id, name, icon, list]) => ({
  id, name, icon,
  items: list.split(/;\s*/).map((item) => {
    const [label, qty = ''] = item.split(/\s+–\s+/)
    return { key: `${id}:${label.toLowerCase()}`, label, qty: nb(qty) }
  }),
}))
const SHOP_TOTAL = SHOPPING.reduce((n, g) => n + g.items.length, 0)
const SHOP_KEY = 'lockin_shop_v1'
const SHOP_NOTES = {
  Rice: 'Makes about 700 g cooked.',
  'Chicken breast': 'The week needs 1.2 kg.',
  Eggs: 'The week needs 30: 21 whole, 9 for the whites.',
  'Protein powder': 'A 1 kg tub lasts about a month.',
}

const MEAL_PREP = [
  'Portion the chicken into 8 packs of 150 g and freeze them.',
  'Cook rice in batches, but refrigerate it promptly and reheat it thoroughly.',
  'Make the dal in 2–3 batches.',
  'Portion seeds and nuts into small containers.',
  'Keep tofu refrigerated, as its pack says.',
  'Buy leafy vegetables twice a week, so they stay fresh.',
]

// Healthy swaps and extras that are easy to find in India. Ticks here don't
// count towards the weekly list.
const OPTIONAL = [
  ['Lean fish: seer fish, pomfret or rohu', '150 g a meal', 'In place of chicken.'],
  ['Prawns', '150 g a meal', 'In place of chicken.'],
  ['Low-fat paneer', '100 g', 'In place of chicken now and then. Less protein.'],
  ['Hung curd or Greek yogurt', '100 g', 'In place of curd, for more protein.'],
  ['Moong sprouts', '100 g', 'Add to a salad.'],
  ['Ragi or jowar atta', '420 g', 'In place of wheat atta for rotis.'],
  ['Seasonal vegetables: lauki, cabbage, cauliflower, methi', '300 g', 'In place of any vegetable, for variety.'],
  ['Buttermilk (chaas)', '1 glass a day', 'A light drink with lunch.'],
].map(([label, qty, note]) => ({ key: `extra:${label.toLowerCase()}`, label, qty: nb(qty), note }))

// Monday is 0, like the plan.
const weekday = (d) => (d.getDay() + 6) % 7
const FULL_DAY = DIET.map((d) => d.day)
const MEAL_ICON = { Breakfast: '🍳', Lunch: '🍛', 'Evening snack': '🍎', Dinner: '🌙' }
const cardioText = (c) => (c === 'None' ? 'No cardio' : c)

// The current date, refreshed after midnight and when the tab comes back.
function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer = 0
    const arm = () => {
      clearTimeout(timer)
      const next = new Date()
      next.setHours(24, 0, 5, 0)
      timer = setTimeout(sync, next - Date.now())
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

function TodayChip() {
  return (
    <span className="inline-flex items-center h-[22px] px-2 rounded-full text-[11px] font-bold uppercase tracking-[0.06em]" style={{ background: ACCENT, color: INK }}>
      Today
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
  if (!w.moves) return <p className="text-[15px] leading-relaxed text-muted-foreground">{w.note}</p>
  return (
    <ul className="space-y-1.5">
      {w.moves.map(([name, sets]) => (
        <li key={name} className="flex items-baseline justify-between gap-4 text-[15px] leading-snug">
          <span>{name}</span>
          <span className="text-[14px] font-semibold tabular-nums whitespace-nowrap" style={{ color: tint(ACCENT, 42) }}>{sets}</span>
        </li>
      ))}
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
              <th scope="col" className="tp-label text-left px-5 py-3 w-[9.5rem]">Workout</th>
              <th scope="col" className="tp-label text-left px-5 py-3">Exercises</th>
              <th scope="col" className="tp-label text-left px-5 py-3 w-[14rem]">Cardio</th>
            </tr>
          </thead>
          <tbody>
            {WORKOUT.map((w, i) => {
              const on = i === today
              return (
                <tr key={w.day} {...todayAttrs(on, 'workout')} style={{ borderTop: RULE, ...(on ? { background: TODAY_BG } : null) }}>
                  <th scope="row" className="px-5 py-4 text-left align-top font-normal" style={on ? { boxShadow: `inset 3px 0 0 ${ACCENT}` } : undefined}>
                    <span className="block text-[15px] font-semibold">{FULL_DAY[i]}</span>
                    {on && <span className="inline-block mt-1.5"><TodayChip /></span>}
                  </th>
                  <td className="px-5 py-4 align-top"><KindChip w={w} /></td>
                  <td className="px-5 py-4 align-top"><div className="max-w-[24rem]"><Moves w={w} /></div></td>
                  <td className="px-5 py-4 align-top text-[14px] leading-relaxed text-muted-foreground">{cardioText(w.cardio)}</td>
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
                {on && <TodayChip />}
              </div>
              <Moves w={w} />
              <p className="mt-3.5 pt-3 flex items-start gap-2 text-[14px] leading-snug text-muted-foreground" style={{ borderTop: RULE }}>
                <span aria-hidden="true">🚶</span>{cardioText(w.cardio)}
              </p>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function DietWeek({ today }) {
  return (
    <>
      <div className="hidden lg:block rounded-3xl overflow-hidden" style={CARD}>
        <table className="w-full table-fixed">
          <colgroup>
            <col className="w-[8.5rem]" />
            {MEALS.map((m) => <col key={m} />)}
          </colgroup>
          <thead>
            <tr style={{ background: HEAD_BG }}>
              <th scope="col" className="tp-label text-left px-5 py-3">Day</th>
              {MEALS.map((m) => (
                <th key={m} scope="col" className="tp-label text-left px-5 py-3"><span aria-hidden="true" className="mr-1.5">{MEAL_ICON[m]}</span>{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DIET.map((d, i) => {
              const on = i === today
              return (
                <tr key={d.day} {...todayAttrs(on, 'diet')} style={{ borderTop: RULE, ...(on ? { background: TODAY_BG } : null) }}>
                  <th scope="row" className="px-5 py-4 text-left align-top font-normal" style={on ? { boxShadow: `inset 3px 0 0 ${ACCENT}` } : undefined}>
                    <span className="block text-[15px] font-semibold">{d.day}</span>
                    {on && <span className="inline-block mt-1.5"><TodayChip /></span>}
                  </th>
                  {d.meals.map((items, m) => (
                    <td key={MEALS[m]} className="px-5 py-4 align-top">
                      <ul className="space-y-1 text-[14.5px] leading-snug">
                        {items.map((it, k) => <li key={k}>{it}</li>)}
                      </ul>
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <ul className="lg:hidden grid md:grid-cols-2 gap-3">
        {DIET.map((d, i) => {
          const on = i === today
          return (
            <li key={d.day} {...todayAttrs(on, 'diet')} className="rounded-2xl p-4"
              style={{ ...CARD, ...(on ? { background: TODAY_BG, borderColor: wash(ACCENT, 60) } : null) }}>
              <div className="flex items-center justify-between gap-3 mb-3">
                <h3 className="text-[17px]">{d.day}</h3>
                {on && <TodayChip />}
              </div>
              <dl className="space-y-3">
                {MEALS.map((label, m) => (
                  <div key={label}>
                    <dt className="tp-label mb-1"><span aria-hidden="true" className="mr-1.5">{MEAL_ICON[label]}</span>{label}</dt>
                    <dd className="text-[15px] leading-relaxed">{d.meals[m].join(' · ')}</dd>
                  </div>
                ))}
              </dl>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Targets() {
  return (
    <div className="rounded-2xl overflow-hidden sm:max-w-md" style={CARD}>
      <table className="w-full">
        <thead>
          <tr style={{ background: HEAD_BG }}>
            <th scope="col" className="tp-label text-left px-4 py-3">Target</th>
            <th scope="col" className="tp-label text-right px-4 py-3">Each day</th>
          </tr>
        </thead>
        <tbody>
          {TARGETS.map(([food, amount]) => (
            <tr key={food} style={{ borderTop: RULE }}>
              <th scope="row" className="px-4 py-3 text-left text-[15px] font-medium">{food}</th>
              <td className="px-4 py-3 text-right text-[15px] font-semibold tabular-nums">{amount}</td>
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
            <span className="block mt-0.5 text-[13px] text-muted-foreground">Fish, prawns, paneer, millets and more, all easy to find in India</span>
          </span>
          <span className="flex items-center gap-2 flex-shrink-0">
            {picked > 0 && <span className="text-[12.5px] font-semibold tabular-nums px-2 py-0.5 rounded-full" style={{ background: ACCENT, color: INK }}>{picked} picked</span>}
            <Chevron />
          </span>
        </summary>
        <p className="px-4 pt-3 pb-2 text-[13px] text-muted-foreground" style={{ borderTop: RULE }}>Swaps keep you near 1,700–1,800 kcal; extras add to it. These don’t count towards the weekly list.</p>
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
      {lead && <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted-foreground">{lead}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Tile({ icon, label, value, onClick }) {
  return (
    <button type="button" onClick={onClick} className="tp-tile text-left rounded-2xl p-3 sm:p-4 min-w-0" style={CARD}>
      <span aria-hidden="true" className="block text-[18px] sm:text-[20px] leading-none">{icon}</span>
      <span className="block mt-2 text-[11.5px] sm:text-[12.5px] leading-tight text-muted-foreground">{label}</span>
      <span className="block mt-0.5 text-[15px] sm:text-[17px] font-bold leading-tight tracking-[-0.02em]">{value}</span>
    </button>
  )
}

export default function TransformationPlan({ onBack }) {
  const now = useNow()
  const today = weekday(now)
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

  // Each day is drawn twice (a table row on wide screens, a card on phones),
  // so jump to whichever one is showing.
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
          <h1 className="mt-2.5 text-[34px] sm:text-[46px] leading-[1.05]">Home workout and diet</h1>
          <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3 sm:max-w-2xl">
            <Tile icon="🏋️" label="Today’s workout" value={WORKOUT[today].name} onClick={() => jump('workout')} />
            <Tile icon="🍽️" label="Today’s meals" value={`${MEALS.length} meals`} onClick={() => jump('diet')} />
            <Tile icon="🛒" label="Shopping" value={`${bought} of ${SHOP_TOTAL}`} onClick={toShopping} />
          </div>
        </header>

        <Section id="plan-workout" icon="🏋️" title="Workout" lead="4 training days · 2 recovery days · 1 full rest day">
          <WorkoutWeek today={today} />
        </Section>

        <Section id="plan-diet" icon="🍽️" title="Diet" lead="1,700–1,800 kcal a day · four meals · high protein">
          <p className="mb-4 flex items-start gap-3 rounded-2xl px-4 py-3 text-[14.5px] leading-relaxed" style={CARD}>
            <span aria-hidden="true" className="text-[18px] leading-6">🥤</span>
            <span><b className="font-semibold">Morning juice</b>, 1 glass with breakfast every day: {nb(JUICE)}.</span>
          </p>
          <DietWeek today={today} />
          <h3 className="mt-10 mb-3 text-[18px]">Daily targets</h3>
          <Targets />
          <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground max-w-2xl">
            Weigh chicken and fish raw; rice, dal and rajma cooked; atta dry. Measure the oil, omelettes included. The targets are estimates, so check labels, follow the plan for 2–3 weeks, then adjust portions by your average morning weight.
          </p>
        </Section>

        <Section id="plan-shopping" icon="🛒" title="Weekly shopping" lead="Everything for the week above. Dal and rajma are dry estimates, as cooking yield varies.">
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

        <p className="mt-16 text-[12.5px] text-muted-foreground text-center">My own plan, shared as is · not medical or nutrition advice</p>
      </div>
    </main>
  )
}
