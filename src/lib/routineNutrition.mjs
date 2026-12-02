// Nutrition for the routine page (#/routine): every food in the daily diet,
// per 100 g, and the sums the page charts.
//
// Sources: Indian foods come from IFCT 2017 (Indian Food Composition Tables,
// NIN Hyderabad); oats, Greek yogurt, curd, chicken breast, pumpkin seeds and
// vitamin B12 from USDA FoodData Central (SR Legacy); whey from a typical
// isolate label. Targets are ICMR-NIN 2020 RDAs for an adult man.
// Calories are counted from the macros: 4 kcal per gram of protein and carbs,
// 9 per gram of fat and 2 per gram of fibre. Carbs are available carbs, with
// fibre counted on its own, as in IFCT. Vitamin A follows ICMR-NIN 2020:
// retinol plus beta-carotene equivalents ÷ 6. Plant foods count no vitamin D
// (IFCT's plant values aren't credible) and no B12.
//
// Tests: node --test src/lib/routineNutrition.test.mjs

export const COLS = ['protein', 'fat', 'carbs', 'fibre', 'calcium', 'iron', 'zinc', 'magnesium', 'potassium', 'selenium', 'vitA', 'vitC', 'vitE', 'vitD', 'folate', 'b12', 'ala', 'epaDha']

export const UNITS = {
  kcal: 'kcal', protein: 'g', fat: 'g', carbs: 'g', fibre: 'g', calcium: 'mg', iron: 'mg', zinc: 'mg', magnesium: 'mg',
  potassium: 'mg', selenium: 'µg', vitA: 'µg', vitC: 'mg', vitE: 'mg', vitD: 'µg', folate: 'µg', b12: 'µg', ala: 'g', epaDha: 'g',
}

export const LABELS = {
  kcal: 'Calories', protein: 'Protein', fat: 'Fat', carbs: 'Carbs', fibre: 'Fibre', calcium: 'Calcium', iron: 'Iron', zinc: 'Zinc',
  magnesium: 'Magnesium', potassium: 'Potassium', selenium: 'Selenium', vitA: 'Vitamin A', vitC: 'Vitamin C', vitE: 'Vitamin E',
  vitD: 'Vitamin D', folate: 'Folate', b12: 'Vitamin B12', ala: 'Omega-3 (ALA)', epaDha: 'Omega-3 (EPA + DHA)',
}

// key: [name, local names, group, source, per 100 g edible portion in COLS order]
const RAW = {
  oats: ['Rolled oats', 'jai', 'grains', 'USDA 173904', [13.2, 6.52, 57.6, 10.1, 52, 4.25, 3.64, 138, 362, 28.9, 0, 0, 0.42, 0, 32, 0, 0.1, 0]],
  rice: ['Rice', 'chawal', 'grains', 'IFCT A015', [7.94, 0.52, 78.2, 2.81, 7.49, 0.65, 1.21, 19.3, 108, 1.01, 0, 0, 0.04, 0, 9.32, 0, 0.009, 0]],
  atta: ['Whole-wheat atta', 'gehun ka atta', 'grains', 'IFCT A019', [10.6, 1.53, 64.2, 11.4, 30.9, 4.1, 2.85, 125, 311, 53.1, 0.445, 0, 0.21, 0, 29.2, 0, 0.045, 0]],
  horseGram: ['Horse gram', 'kulthi, ulavalu', 'grains', 'IFCT B012', [21.7, 0.62, 57.2, 7.88, 269, 8.76, 2.71, 152, 1065, 29.5, 9.76, 0, 0.06, 0, 163, 0, 0.052, 0]],
  chicken: ['Chicken breast, skinless', 'murgi', 'protein', 'USDA 171077', [22.5, 2.62, 0, 0, 5, 0.37, 0.68, 28, 334, 22.8, 9, 0, 0.56, 0, 9, 0.21, 0.013, 0.007]],
  mackerel: ['Indian mackerel', 'bangda', 'protein', 'IFCT P034 + USDA B12', [21.5, 1.53, 0, 0, 31.3, 1.46, 0.67, 37.5, 309, 64.1, 16.3, 0, 0.71, 0.45, 0, 8.71, 0, 0.332]],
  eggs: ['Whole eggs', 'anda', 'protein', 'IFCT M001 + USDA B12', [13.3, 9.15, 0, 0, 49.4, 1.82, 1.23, 12, 138, 40.4, 200, 0, 1.47, 0.84, 49.3, 0.89, 0.028, 0.076]],
  whey: ['Whey isolate', '', 'protein', 'typical isolate label', [85, 1.5, 3.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  greekYogurt: ['Greek yogurt or hung curd', 'low-fat', 'dairy', 'USDA 170903', [9.95, 1.92, 3.94, 0, 115, 0.04, 0.6, 11, 141, 12.4, 91, 0.8, 0.04, 0, 12, 0.52, 0.007, 0]],
  curd: ['Curd', 'dahi', 'dairy', 'USDA 171284', [3.47, 3.25, 4.66, 0, 121, 0.05, 0.59, 12, 155, 2.2, 27.8, 0.5, 0.06, 0.1, 7, 0.37, 0.027, 0]],
  spinach: ['Spinach', 'palak, palakura', 'veg', 'IFCT C033', [2.14, 0.64, 2.05, 2.38, 82.3, 2.95, 0.46, 87, 625, 2.09, 434, 30.3, 1.27, 0, 142, 0, 0.22, 0]],
  amaranth: ['Amaranth leaves', 'chaulai, thotakura', 'veg', 'IFCT C002', [3.29, 0.65, 2.28, 4.41, 330, 4.64, 0.86, 194, 572, 21, 1426, 83.5, 0.41, 0, 70.3, 0, 0.247, 0]],
  carrot: ['Carrot', 'gajar', 'veg', 'IFCT F002', [0.95, 0.47, 5.55, 4.18, 35.1, 0.6, 0.25, 16.7, 273, 0.22, 1346, 6.22, 0.19, 0, 24, 0, 0.024, 0]],
  beans: ['French beans', 'phaliyan', 'veg', 'IFCT D049', [2.49, 0.26, 2.68, 4.38, 56, 1.25, 0.5, 43, 324, 0, 69.4, 15.8, 0.06, 0, 47.5, 0, 0.068, 0]],
  capsicum: ['Green capsicum', 'shimla mirch', 'veg', 'IFCT D033', [1.11, 0.34, 1.84, 2.06, 14.8, 0.48, 0.15, 11.8, 154, 0.18, 54.7, 123, 0.07, 0, 51.9, 0, 0.037, 0]],
  tomato: ['Tomato', 'tamatar', 'veg', 'IFCT D076', [0.9, 0.47, 2.71, 1.77, 10.2, 0.3, 0.12, 13.7, 204, 0, 152, 27.5, 0.19, 0, 19.5, 0, 0.024, 0]],
  cucumber: ['Cucumber', 'kheera', 'veg', 'IFCT D043', [0.71, 0.16, 3.48, 2.14, 16.4, 0.46, 0.17, 20.4, 183, 0.17, 0.888, 6.11, 0.02, 0, 16.8, 0, 0.009, 0]],
  onion: ['Onion', 'pyaaz', 'veg', 'IFCT G017', [1.5, 0.24, 9.56, 2.45, 21, 0.43, 0.35, 18, 171, 0.35, 0.18, 6.69, 0.05, 0, 28.9, 0, 0.007, 0]],
  guava: ['Guava, pink', 'amrood', 'fruit', 'IFCT E029', [1.19, 0.25, 9.14, 7.39, 14.2, 0.4, 0.21, 13.3, 270, 2.1, 44.5, 222, 0.07, 0, 32.2, 0, 0.007, 0]],
  amla: ['Amla', 'Indian gooseberry', 'fruit', 'IFCT E021', [0.34, 0.16, 4.39, 7.75, 20.1, 1.25, 0.05, 6.5, 223, 0, 0.263, 252, 0.11, 0, 7.86, 0, 0.028, 0]],
  banana: ['Banana', 'kela', 'fruit', 'IFCT E012', [1.23, 0.33, 23.6, 1.94, 5.07, 0.28, 0.14, 35, 306, 0, 10.1, 4.76, 0.08, 0, 16.8, 0, 0.073, 0]],
  lemon: ['Lemon juice', 'nimbu', 'fruit', 'IFCT E033', [0.41, 0.75, 0, 0, 22.7, 0.12, 0.08, 8.9, 113, 0, 0.437, 48.2, 0.06, 0, 12.4, 0, 0.084, 0]],
  pumpkinSeeds: ['Pumpkin seeds', 'kaddu ke beej', 'seeds', 'USDA 170556', [30.2, 49, 4.71, 6, 46, 8.82, 7.81, 592, 809, 9.4, 1.67, 1.9, 2.18, 0, 58, 0, 0.12, 0]],
  flax: ['Flaxseed, ground', 'alsi', 'seeds', 'IFCT H014', [18.6, 35.7, 11, 26.2, 257, 5.44, 4.86, 349, 655, 46.9, 0.175, 0, 7.79, 0, 86.5, 0, 13, 0]],
  almonds: ['Almonds', 'badam', 'seeds', 'IFCT H001', [18.4, 58.5, 3.04, 13.1, 228, 4.59, 3.5, 318, 699, 3.61, 0, 0.74, 24.9, 0, 36.5, 0, 0.032, 0]],
  sesame: ['Sesame seeds', 'til, nuvvulu', 'seeds', 'IFCT H011', [21.7, 43, 10.8, 17, 1283, 15, 7.77, 372, 460, 26.7, 2.16, 0, 1.24, 0, 131, 0, 0.12, 0]],
  halim: ['Garden cress seeds', 'halim, aliv', 'seeds', 'IFCT H008', [23.4, 23.7, 33.7, 8.27, 318, 17.2, 4.83, 307, 952, 54.4, 0, 0, 1.07, 0, 30.9, 0, 7.48, 0]],
  curryLeaves: ['Curry leaves', 'kadi patta', 'flavour', 'IFCT G010', [7.41, 1.06, 4.51, 16.8, 659, 8.67, 1.18, 182, 584, 17.2, 1301, 6.04, 1.71, 0, 117, 0, 0.417, 0]],
  garlic: ['Garlic', 'lahsun', 'flavour', 'IFCT G011', [6.92, 0.16, 21.9, 5.22, 20.1, 1.05, 0.89, 27.1, 430, 0, 0, 12.6, 0.07, 0, 85.8, 0, 0.006, 0]],
  ginger: ['Ginger', 'adrak', 'flavour', 'IFCT G014', [2.22, 0.85, 8.97, 5.36, 18.9, 1.9, 0.39, 54.7, 407, 0, 14.8, 5.43, 0.28, 0, 10.8, 0, 0.079, 0]],
  oil: ['Groundnut oil', 'moongphali tel', 'flavour', 'IFCT T005', [0, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  rohu: ['Rohu', '', 'swap', 'IFCT S006 + USDA B12', [19.7, 2.39, 0, 0, 39.4, 1.04, 0.8, 26.5, 303, 51.5, 3.87, 0, 2.4, 1.01, 0, 1.53, 0, 0.07]],
  pomfret: ['White pomfret', 'paplet', 'swap', 'IFCT P057 + USDA B12', [19, 5.12, 0, 0, 13.6, 0.31, 0.53, 32.2, 255, 29.3, 30.3, 0, 1.26, 0.71, 0, 1.2, 0, 0.59]],
  seerFish: ['Seer fish', 'surmai, vanjaram', 'swap', 'IFCT P087 + USDA B12', [22.3, 5.18, 0, 0, 9.85, 0.41, 0.74, 36.7, 473, 32.6, 81.9, 0, 0.67, 1.64, 0, 15.6, 0, 1.05]],
  sardine: ['Oil sardine', 'mathi', 'swap', 'IFCT P071 + USDA B12', [17.9, 8.99, 0, 0, 42.3, 0.83, 0.89, 24.4, 228, 50.2, 12.7, 0, 0.38, 3.51, 0, 8.94, 0, 0.614]],
}

export const FOODS = Object.fromEntries(Object.entries(RAW).map(([key, [name, local, group, src, v]]) => [
  key, { key, name, local, group, src, per100: Object.fromEntries(COLS.map((c, i) => [c, v[i]])) },
]))

// What each food brings, in a line.
export const WHY = {
  oats: 'Soluble fibre (beta-glucan), magnesium and zinc.',
  rice: 'Easy carbs to fuel training.',
  atta: 'Whole-grain fibre, iron, magnesium and selenium.',
  horseGram: 'Iron, calcium and protein. Ulavacharu is an easy way to have it.',
  chicken: 'Lean protein. Hair is mostly keratin, a protein, so steady protein matters.',
  mackerel: 'Protein, omega-3 fats, selenium and vitamin B12.',
  eggs: 'Protein, biotin, B12, selenium and a little vitamin D.',
  whey: 'Quick, light protein to reach the daily target.',
  greekYogurt: 'Protein and calcium, with live cultures.',
  curd: 'Calcium, B12 and live cultures for digestion.',
  spinach: 'Folate, iron, magnesium and beta-carotene.',
  amaranth: 'One of the richest greens for calcium, plus iron and vitamins A and C.',
  carrot: 'Beta-carotene, which the body turns into vitamin A for skin.',
  beans: 'Fibre, folate and potassium.',
  capsicum: 'Vitamin C, which skin needs to make collagen.',
  tomato: 'Vitamin C and lycopene, an antioxidant.',
  cucumber: 'Mostly water: crunch and volume for very few calories.',
  onion: 'Flavour, plus prebiotic fibre.',
  guava: 'Vitamin C and fibre. The vitamin C helps you absorb iron from greens and dal.',
  amla: 'Very high in vitamin C.',
  banana: 'Potassium and easy carbs at breakfast.',
  lemon: 'Vitamin C. Squeeze it over dal and greens to absorb more iron.',
  pumpkinSeeds: 'The best zinc source here, with magnesium and iron.',
  flax: 'Plant omega-3. Grind it: whole seeds pass straight through.',
  almonds: 'Vitamin E, an antioxidant for skin.',
  sesame: 'Calcium, iron and zinc. Nuvvula podi is an easy way to have it.',
  halim: 'A spoonful adds a lot of iron. Soak it overnight.',
  curryLeaves: 'Calcium, iron and vitamin A in the tadka.',
  garlic: 'Flavour for almost no calories.',
  ginger: 'Flavour for almost no calories.',
  oil: 'Measured: 1 tsp per cooked meal.',
}

// The same four meals every day: [food, grams, how to measure it].
// Weigh chicken and fish raw, and rice, dal and atta dry.
export const MEALS = [
  {
    name: 'Breakfast', time: '8 AM', dish: 'Oats cooked in water, topped with yogurt, banana, seeds and almonds',
    items: [['oats', 35, 'dry'], ['greekYogurt', 150, ''], ['banana', 80, '1 small'], ['pumpkinSeeds', 10, '1 tbsp'], ['almonds', 8, 'about 6'], ['flax', 5, '2 tsp'], ['halim', 5, '1 tsp, soaked overnight']],
  },
  {
    name: 'Lunch', time: '1 PM', dish: 'Chicken curry or fry, rice, ulavacharu, carrot, beans and capsicum sabzi, salad and curd',
    items: [['chicken', 130, 'raw'], ['rice', 90, 'raw, about 260 g cooked'], ['horseGram', 15, 'raw, as ulavacharu or dal'], ['carrot', 30, ''], ['beans', 30, ''], ['capsicum', 40, ''], ['cucumber', 30, ''], ['tomato', 50, ''], ['onion', 25, ''], ['lemon', 10, 'half a lemon'], ['curd', 100, ''], ['oil', 4, '1 tsp']],
  },
  {
    name: 'Evening', time: '4:30 PM', dish: 'Whey shake in water, with guava and amla',
    items: [['whey', 30, '1 scoop'], ['guava', 50, 'half a small one'], ['amla', 20, '1 small']],
  },
  {
    name: 'Dinner', time: '7:30 PM', dish: 'Eggs, mackerel fry or curry, 1 roti, and palak and thotakura curry with til podi',
    items: [['eggs', 100, '2 eggs'], ['mackerel', 100, 'raw'], ['atta', 30, '1 roti'], ['spinach', 100, ''], ['amaranth', 65, ''], ['sesame', 10, '1 tbsp, as podi'], ['curryLeaves', 5, 'a sprig'], ['garlic', 5, '2 cloves'], ['ginger', 5, 'a small piece'], ['oil', 4, '1 tsp']],
  },
].map((meal) => {
  const [, h, m = '0', half] = meal.time.match(/^(\d+)(?::(\d+))? ([AP])M$/)
  return { ...meal, at: ((Number(h) % 12) + (half === 'P' ? 12 : 0)) * 60 + Number(m) } // minutes after midnight
})

// The daily limits the plan is built to: [nutrient, low, high, how the page shows the target].
export const MACRO_TARGETS = [
  ['kcal', 1700, 1800, 'up to 1,800 kcal'],
  ['protein', 135, 145, '135–145 g'],
  ['carbs', 170, 185, '170–185 g'],
  ['fat', 50, 55, '50–55 g'],
  ['fibre', 30, 35, '30–35 g'],
]

// ICMR-NIN 2020 RDAs for an adult man (omega-3s: FAO/WHO and the US adequate
// intake, as ICMR sets none). `short` marks the two that food alone can't reach.
export const MICRO_TARGETS = [
  { key: 'iron', target: 19, why: 'Carries oxygen to hair roots. Low iron is linked to hair shedding.' },
  { key: 'zinc', target: 17, short: true, why: 'Needed for hair growth and skin repair.', note: 'Food tops out near 12 mg on 1,800 kcal. ICMR sets 17 mg because Indian diets are high in phytate, which blocks zinc; with chicken, fish and eggs more of it is absorbed. Gram for gram, pumpkin seeds and sesame are the richest zinc foods here.' },
  { key: 'vitA', target: 1000, why: 'Helps skin cells renew. Here it comes from greens and carrots as beta-carotene.' },
  { key: 'vitC', target: 80, why: 'Builds collagen and helps the body absorb iron from plants.' },
  { key: 'vitE', target: 7.5, why: 'An antioxidant that protects skin cells.' },
  { key: 'folate', target: 300, why: 'Needed by fast-dividing cells, like those at the hair root.' },
  { key: 'b12', target: 2.2, why: 'Makes red blood cells. Only animal foods have it.' },
  { key: 'selenium', target: 40, max: 400, why: 'Part of the body’s antioxidant enzymes. The plan stays under the 400 µg upper limit.' },
  { key: 'epaDha', target: 0.25, ref: 'FAO/WHO', why: 'Fish fats that support the skin barrier and calm inflammation.' },
  { key: 'ala', target: 1.6, ref: 'US adequate intake', why: 'The plant omega-3, from flax, seeds and greens.' },
  { key: 'vitD', target: 15, short: true, why: 'Linked to healthy hair follicles.', note: 'Food gives very little. Most vitamin D is made in the skin from sunlight.' },
  { key: 'calcium', target: 1000, why: 'Bones, muscles and nerves.' },
  { key: 'magnesium', target: 440, why: 'Muscles, sleep and energy.' },
  { key: 'potassium', target: 3510, why: 'Balances salt and supports healthy blood pressure.' },
]

export const kcalOf = (n) => 4 * n.protein + 4 * n.carbs + 9 * n.fat + 2 * n.fibre

// The next meal still to come today, or else tomorrow's breakfast.
export const nextMeal = (d, meals = MEALS) => meals.find((m) => m.at > d.getHours() * 60 + d.getMinutes()) || meals[0]

export function nutrientsOf(key, grams) {
  const p = FOODS[key].per100
  const out = Object.fromEntries(COLS.map((c) => [c, (p[c] * grams) / 100]))
  out.kcal = kcalOf(out)
  return out
}

export function sum(items) {
  const t = Object.fromEntries(['kcal', ...COLS].map((c) => [c, 0]))
  for (const [key, grams] of items) {
    const n = nutrientsOf(key, grams)
    for (const c of Object.keys(t)) t[c] += n[c]
  }
  return t
}

export const dayItems = (meals = MEALS) => meals.flatMap((m) => m.items)
export const dayTotals = (meals = MEALS) => sum(dayItems(meals))

// Each food's grams for the whole day (oil shows up at two meals).
export function dayFoods(meals = MEALS) {
  const grams = new Map()
  for (const [key, g] of dayItems(meals)) grams.set(key, (grams.get(key) || 0) + g)
  return [...grams].map(([key, g]) => ({ key, grams: g, food: FOODS[key] }))
}

// The foods that give the most of a nutrient today.
export function topSources(nutrient, n = 3, meals = MEALS) {
  return dayFoods(meals)
    .map(({ key, grams, food }) => ({ key, food, amount: nutrientsOf(key, grams)[nutrient] }))
    .filter((s) => s.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, n)
}

// What a food brings: the nutrients it gives the biggest share of today's total.
export function richIn(key, grams, n = 3, meals = MEALS) {
  const day = dayTotals(meals)
  const mine = nutrientsOf(key, grams)
  return ['protein', 'fibre', ...MICRO_TARGETS.map((t) => t.key)]
    .map((k) => ({ key: k, amount: mine[k], share: day[k] ? mine[k] / day[k] : 0 }))
    .filter((r) => r.share >= 0.08)
    .sort((a, b) => b.share - a.share)
    .slice(0, n)
}

// Fish swaps for the 100 g of mackerel at dinner, at portions that keep the
// day inside the macro targets. Sardine is oily, so it's cooked without the
// dinner oil.
export const FISH_SWAPS = [
  { key: 'mackerel', grams: 100, note: 'What the plan uses.' },
  { key: 'seerFish', grams: 70, note: 'The most omega-3.' },
  { key: 'pomfret', grams: 80, note: '' },
  { key: 'sardine', grams: 75, dinnerOil: 0, note: 'Oily: cook it without the dinner oil. The most vitamin D.' },
  { key: 'rohu', grams: 100, note: 'Lean, but has little omega-3.' },
]

export function withFish(swap, meals = MEALS) {
  return meals.map((meal) => (meal.name !== 'Dinner' ? meal : {
    ...meal,
    items: meal.items.map(([key, grams, how]) => {
      if (key === 'mackerel') return [swap.key, swap.grams, 'raw']
      if (key === 'oil' && swap.dinnerOil != null) return [key, swap.dinnerOil, how]
      return [key, grams, how]
    }),
  }))
}

// Weekly shopping: seven days of the meals above, by where each thing is bought.
const SHOPS = [
  ['market', 'Vegetable market', '🥬', ['veg', 'fruit', 'flavour']],
  ['dmart', 'DMart', '🛒', ['grains', 'dairy', 'seeds', 'oil', 'whey']],
  ['meat', 'Chicken, egg and fish shop', '🍗', ['protein']],
]
const shopOf = (key) => {
  const g = key === 'oil' ? 'oil' : key === 'whey' ? 'whey' : FOODS[key].group
  return SHOPS.find((s) => s[3].includes(g))[0]
}
// Shopping names, where the food's own name reads oddly on a list.
const SHOP_LABEL = {
  lemon: 'Lemons', guava: 'Guava', eggs: 'Eggs', chicken: 'Chicken breast', flax: 'Flaxseed', atta: 'Atta',
  mackerel: 'Indian mackerel (bangda)', horseGram: 'Horse gram (ulavalu)', amaranth: 'Amaranth leaves (thotakura)',
  halim: 'Garden cress seeds (halim)', sesame: 'Sesame seeds (til)', greekYogurt: 'Greek yogurt or hung curd',
}
const GROUP_ORDER = ['veg', 'fruit', 'flavour', 'grains', 'dairy', 'seeds', 'protein']
// Things easier to count than weigh: [grams each, one, many].
const PIECES = {
  eggs: [50, 'egg', 'eggs'], banana: [80, 'small banana', 'small bananas'], amla: [20, 'amla', 'amla'],
  lemon: [20, 'lemon', 'lemons'], guava: [100, 'small guava', 'small guavas'], whey: [30, 'scoop', 'scoops'],
}
export function weekQty(key, grams) {
  const piece = PIECES[key]
  if (piece) {
    const n = Math.ceil(grams / piece[0] - 0.01)
    return `${n} ${n === 1 ? piece[1] : piece[2]}`
  }
  if (key === 'oil') return `${Math.round(grams / 0.92 / 5) * 5} ml`
  if (grams >= 1000) return `${+(grams / 1000).toFixed(2)} kg`
  return `${grams >= 100 ? Math.round(grams / 5) * 5 : Math.round(grams)} g`
}
export function weeklyShopping(meals = MEALS) {
  const foods = dayFoods(meals)
  return SHOPS.map(([id, name, icon]) => ({
    id, name, icon,
    items: foods.filter(({ key }) => shopOf(key) === id)
      .sort((a, b) => GROUP_ORDER.indexOf(a.food.group) - GROUP_ORDER.indexOf(b.food.group))
      .map(({ key, grams, food }) => ({ key: `${id}:${key}`, food: key, label: SHOP_LABEL[key] || food.name, qty: weekQty(key, grams * 7) })),
  }))
}
