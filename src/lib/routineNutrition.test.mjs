import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COLS, FOODS, MEALS, MACRO_TARGETS, MICRO_TARGETS, FISH_SWAPS, kcalOf, dayTotals, sum, nextMeal, withFish,
  weeklyShopping, weekQty, topSources, richIn, dayFoods,
} from './routineNutrition.mjs'

const inRange = (totals) => MACRO_TARGETS.filter(([k, lo, hi]) => !(totals[k] >= lo && totals[k] <= hi)).map(([k]) => `${k} ${totals[k].toFixed(1)}`)

test('the day stays inside every macro target, and under 1,800 kcal', () => {
  const t = dayTotals()
  assert.deepEqual(inRange(t), [])
  assert.ok(t.kcal <= 1800, `kcal ${t.kcal}`)
  assert.equal(Math.round(t.kcal), Math.round(MEALS.reduce((n, m) => n + sum(m.items).kcal, 0)))
})

test('every vitamin and mineral meets its target, except the two food cannot reach', () => {
  const t = dayTotals()
  const missed = MICRO_TARGETS.filter((m) => t[m.key] < m.target).map((m) => m.key)
  assert.deepEqual(missed.sort(), MICRO_TARGETS.filter((m) => m.short).map((m) => m.key).sort())
  for (const m of MICRO_TARGETS.filter((x) => x.short)) assert.ok(m.note, `${m.key} explains why it falls short`)
  assert.ok(t.zinc >= 11, `zinc still meets the 11 mg US RDA: ${t.zinc}`)
  for (const m of MICRO_TARGETS.filter((x) => x.max)) assert.ok(t[m.key] <= m.max, `${m.key} under its upper limit`)
})

test('each fish swap keeps the day inside the macro targets', () => {
  assert.equal(FISH_SWAPS[0].key, 'mackerel')
  for (const swap of FISH_SWAPS) {
    const meals = withFish(swap)
    assert.equal(meals.find((m) => m.name === 'Dinner').items.filter(([k]) => k === swap.key).length, 1)
    assert.deepEqual(inRange(dayTotals(meals)), [], swap.key)
  }
  const sardine = withFish(FISH_SWAPS.find((s) => s.key === 'sardine'))
  assert.equal(sardine.find((m) => m.name === 'Dinner').items.find(([k]) => k === 'oil')[1], 0)
  assert.equal(MEALS.find((m) => m.name === 'Dinner').items.find(([k]) => k === 'mackerel')[1], 100, 'swaps leave the plan alone')
})

test('the next meal is the first one still to come, then tomorrow’s breakfast', () => {
  const at = (h, m) => new Date(2026, 11, 2, h, m)
  assert.deepEqual(MEALS.map((m) => m.at), [480, 780, 990, 1170])
  assert.equal(nextMeal(at(0, 5)).name, 'Breakfast')
  assert.equal(nextMeal(at(7, 59)).name, 'Breakfast')
  assert.equal(nextMeal(at(8, 0)).name, 'Lunch')
  assert.equal(nextMeal(at(16, 29)).name, 'Evening')
  assert.equal(nextMeal(at(21, 0)).name, 'Breakfast')
})

test('weekly shopping is seven days of the meals, counted where that is easier', () => {
  const groups = weeklyShopping()
  const items = groups.flatMap((g) => g.items)
  assert.equal(items.length, dayFoods().length)
  assert.equal(new Set(items.map((i) => i.key)).size, items.length)
  const qty = (food) => items.find((i) => i.food === food).qty
  assert.equal(qty('eggs'), '14 eggs')
  assert.equal(qty('chicken'), '910 g')
  assert.equal(qty('greekYogurt'), '1.05 kg')
  assert.equal(qty('whey'), '7 scoops')
  assert.equal(qty('oil'), '60 ml')
  assert.equal(weekQty('pumpkinSeeds', 70), '70 g')
  assert.deepEqual(groups.map((g) => g.id), ['market', 'dmart', 'meat'])
})

test('food data is complete and physically possible', () => {
  for (const [key, grams] of MEALS.flatMap((m) => m.items)) {
    assert.ok(FOODS[key], `${key} is a known food`)
    assert.ok(grams > 0)
  }
  for (const f of Object.values(FOODS)) {
    assert.ok(f.src && f.name, f.key)
    assert.equal(Object.keys(f.per100).length, COLS.length)
    const p = f.per100
    assert.ok(p.protein + p.fat + p.carbs + p.fibre <= 100.5, `${f.key} macros fit in 100 g`)
    assert.ok(kcalOf(p) <= 900, `${f.key} energy`)
    if (!['protein', 'dairy', 'swap'].includes(f.group)) assert.equal(p.vitD + p.b12, 0, `${f.key}: no plant vitamin D or B12`)
  }
})

test('sources and shares point at the right foods', () => {
  assert.equal(topSources('epaDha', 1)[0].key, 'mackerel')
  assert.equal(topSources('vitC', 1)[0].key, 'guava')
  const guava = richIn('guava', 50)
  assert.equal(guava[0].key, 'vitC')
  assert.ok(guava.every((r) => r.share >= 0.08))
})
