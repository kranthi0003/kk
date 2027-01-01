// What is shared between devices, for each page that syncs: how its records
// come apart into items and go back together (see syncDoc.mjs), and where
// they're kept. Anything not named here stays on the device: sounds, the last
// price it loaded, and `oldKey`, the key to old Bitcoin records.
//
// Each book is saved under an id of its own. So a new one can be added to BOOKS
// at any time: linked devices start to share it by themselves, and one that's
// still on an older page doesn't touch it. `covers` names the items a book
// knows, so an older page leaves newer ones in its own book alone as well.
import { EPS, num } from './btcLedger.mjs'
import { STAYS, blank, loadState, saveState } from './btcStore.mjs'
import { DUTY, countCoins, emptyAlbum, entriesFor, placesOf, purchaseOf } from './goldCoins.mjs'
import { loadAlbum, saveAlbum } from './goldStore.mjs'
import { blank as noSilver } from './silver.mjs'
import * as ornaments from './silverStore.mjs'
import { redo } from './syncDoc.mjs'
import * as stocks from './usStocksStore.mjs'
import { wasThinned } from './wealth.mjs'
import * as worth from './wealthStore.mjs'

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const under = (items, start) => Object.entries(items).filter(([key]) => key.startsWith(start)).map(([key, value]) => [key.slice(start.length), value])
const middle = (key) => key.slice(2, key.lastIndexOf('/'))

// Gold goes coin by coin. A purchase is one entry until someone sets a price on
// one of its coins, and then it's two or three. If that happened on two devices
// at once, joining entries would count most of the purchase twice.
export const gold = {
  id: 'gold', name: 'Gold', words: ['coin', 'coins'],
  view(album) {
    const items = {}
    for (const e of album.entries) for (const k of placesOf(e)) items[`c/${purchaseOf(e.id)}/${k}`] = [e.paid, e.date, e.karat, e.note]
    if (album.duty !== DUTY) items['s/duty'] = album.duty
    if (album.own) items['s/own'] = [album.own.rate, album.own.karat, album.own.on]
    if (album.backupAt) items['s/backupAt'] = album.backupAt
    return { items, order: [...new Set(album.entries.map((e) => purchaseOf(e.id)))] }
  },
  from({ items, order }, album) {
    const coins = new Map(order.map((id) => [id, []]))
    for (const [key, value] of Object.entries(items)) if (key.startsWith('c/')) coins.get(middle(key))?.push([Number(key.slice(key.lastIndexOf('/') + 1)), value])
    const entries = [...coins].flatMap(([purchase, all]) => {
      const groups = []
      for (const [k, value] of all.sort((a, b) => a[0] - b[0])) {
        const group = groups.at(-1)
        if (group && same(group.value, value)) group.places.push(k)
        else groups.push({ value, places: [k] })
      }
      return groups.flatMap(({ value: [paid, date, karat, note], places }) => entriesFor(purchase, places, { id: '', n: 0, paid, date, karat, note }))
    })
    const own = items['s/own']
    return {
      ...album, entries, started: album.started || entries.length > 0, duty: items['s/duty'] ?? DUTY,
      own: own ? { rate: own[0], karat: own[1], on: own[2] } : null, backupAt: items['s/backupAt'] ?? 0,
    }
  },
  group: (key) => (key.startsWith('c/') ? middle(key) : ''),
  parts: (key) => (key.startsWith('c/') ? [[0], [1], [2], [3]] : null),
  covers: () => (key) => /^(c\/|s\/(duty|own|backupAt)$)/.test(key),
  count: (album) => countCoins(album.entries),
  blank: emptyAlbum,
  load(store) {
    const { album, trouble } = loadAlbum(store)
    return { state: album, trouble }
  },
  save: saveAlbum,
}

// Silver is on the Gold page too (`page`), in a book of its own. What someone paid
// stays with the weight it was for, and the rest of an entry can change on another
// device.
const SILVER = ['g', 'what', 'fine', 'paid', 'date']

export const silver = {
  id: 'silver', page: 'gold', name: 'Silver', words: ['silver entry', 'silver entries'],
  view: (st) => ({
    items: { ...Object.fromEntries(st.entries.map((e) => [`e/${e.id}`, SILVER.map((f) => e[f])])), ...(st.own && { 's/own': [st.own.rate, st.own.on] }) },
    order: st.entries.map((e) => e.id),
  }),
  from: ({ items, order }, st) => ({
    ...st, entries: order.map((id) => ({ id, ...Object.fromEntries(SILVER.map((f, i) => [f, items[`e/${id}`][i]])) })),
    own: items['s/own'] ? { rate: items['s/own'][0], on: items['s/own'][1] } : null,
    changedAt: Math.max(Date.now(), num(st.changedAt) + 1), // so other tabs take this one
  }),
  group: (key) => (key.startsWith('e/') ? key.slice(2) : ''),
  parts: (key) => (key.startsWith('e/') ? [[0, 3], [1], [2], [4]] : null),
  covers: () => (key) => /^(e\/|s\/own$)/.test(key),
  count: (st) => st.entries.length,
  blank: noSilver,
  load: ornaments.loadState,
  save: ornaments.saveState,
}

// A Bitcoin entry travels whole, apart from its place and note: mixing the
// amounts of two edits would make one nobody typed. Settings carry the version
// of the plan they were typed under, so an old one can't get into a new plan.
const FIELDS = ['k', 'd', 'u', 'c', 'a', 'f', 'x', 'r', 't', 'nf', 'v', 'n']
const AMOUNTS = FIELDS.slice(0, -2).map((_, i) => i)
const planOf = (st) => num(st.planFor, 1)

export const bitcoin = {
  id: 'bitcoin', name: 'Bitcoin', words: ['entry', 'entries'],
  view(st) {
    const items = {}
    const order = []
    for (const e of st.entries) {
      let id = e.id
      for (let k = 2; `e/${id}` in items; k++) id = `${e.id}~${k}`
      items[`e/${id}`] = FIELDS.map((f) => e[f])
      order.push(id)
    }
    const put = (start, all) => { for (const [key, value] of Object.entries(all || {})) if (value !== null && value !== undefined) items[start + key] = value }
    put('t/', st.ticks)
    put(`p/${planOf(st)}/`, st.plan)
    put(`j/${planOf(st)}/`, st.proj)
    if (planOf(st) > 1) items[`v/${planOf(st)}`] = 1
    if (st.cycle) for (const [i, day] of Object.entries(st.cycle.used)) items[`y/${i}`] = [day, st.cycle.high]
    if (st.manual) items['s/manual'] = [num(st.manual.price), num(st.manual.fx), num(st.manual.at)]
    if (st.feedOff) items['s/feedOff'] = 1
    if (st.backupAt) items['s/backupAt'] = st.backupAt
    return { items, order }
  },
  from({ items, order }, st) {
    const plan = Math.max(planOf(st), ...under(items, 'v/').map(([n]) => Number(n)))
    // The steps already bought belong to one price high, and a higher one starts
    // over. Only the price says which: each device can have its own date for it.
    const marks = under(items, 'y/')
    const high = Math.max(num(st.cycle?.high), ...marks.map(([, m]) => m[1]))
    const now = marks.filter(([, m]) => m[1] >= high - EPS)
    const manual = items['s/manual']
    return {
      ...st, entries: order.map((id) => ({ id, ...Object.fromEntries(FIELDS.map((f, i) => [f, items[`e/${id}`][i]])) })),
      ticks: Object.fromEntries(under(items, 't/')), plan: Object.fromEntries(under(items, `p/${plan}/`)), proj: Object.fromEntries(under(items, `j/${plan}/`)),
      planFor: plan > 1 ? plan : st.planFor,
      cycle: st.cycle || now.length ? {
        high, at: num(st.cycle?.high) >= high - EPS ? st.cycle.at : '', used: Object.fromEntries(now.map(([i, m]) => [i, m[0]])),
      } : null,
      manual: manual ? { price: manual[0], fx: manual[1], at: manual[2] } : null,
      feedOff: 's/feedOff' in items, backupAt: items['s/backupAt'],
      changedAt: Math.max(Date.now(), num(st.changedAt) + 1), // so other tabs take this one
    }
  },
  group: (key) => (key.startsWith('e/') ? key.slice(2) : ''),
  parts: (key) => (key.startsWith('e/') ? [AMOUNTS, [10], [11]] : null),
  covers: (st) => (key) => (/^[pjv]\//.test(key) ? Number(key.split('/')[1]) === planOf(st) : /^([ety]\/|s\/(manual|feedOff|backupAt)$)/.test(key)),
  // A new plan starts with some of the last one's settings (forPlan). They come
  // over with the first save under it, and after that everything is typed.
  came(key, items) {
    const [, kind, plan, name] = key.match(/^([pj])\/(\d+)\/(.*)$/) || []
    if (!kind || `v/${plan}` in items || !(kind === 'p' ? STAYS : ['log']).includes(name)) return ''
    const older = Object.keys(items).filter((k) => k.startsWith(`${kind}/`) && k.endsWith(`/${name}`)).map((k) => Number(k.split('/')[1])).filter((n) => n < plan)
    return older.length ? `${kind}/${Math.max(...older)}/${name}` : ''
  },
  count: (st) => st.entries.length,
  blank,
  load(store) {
    const { st, trouble, found } = loadState(store)
    return { state: found ? st : null, trouble }
  },
  save: saveState,
}

// A US stocks entry travels like a Bitcoin one: whole, apart from its note. A
// monthly amount takes the currency it was typed in along.
const STOCK = ['k', 's', 'd', 'u', 'a', 'f', 'l', 'n']

export const usStocks = {
  id: 'us-stocks', name: 'US stocks', words: ['entry', 'entries'],
  view(st) {
    const items = Object.fromEntries(st.entries.map((e) => [`e/${e.id}`, STOCK.map((f) => e[f])]))
    const { monthly, unit, raise, years } = st.pace
    if (monthly !== undefined) items['p/monthly'] = [monthly, unit]
    if (raise !== undefined) items['p/raise'] = raise
    if (years !== undefined) items['p/years'] = years
    if (st.backupAt) items['s/backupAt'] = st.backupAt
    return { items, order: st.entries.map((e) => e.id) }
  },
  from({ items, order }, st) {
    const [monthly, unit] = items['p/monthly'] || []
    const pace = { monthly, raise: items['p/raise'], years: items['p/years'], unit }
    return {
      ...st, entries: order.map((id) => ({ id, ...Object.fromEntries(STOCK.map((f, i) => [f, items[`e/${id}`][i]])) })),
      pace: Object.fromEntries(Object.entries(pace).filter(([, value]) => value !== undefined)), backupAt: items['s/backupAt'] ?? 0,
      changedAt: Math.max(Date.now(), num(st.changedAt) + 1), // so other tabs take this one
    }
  },
  group: (key) => (key.startsWith('e/') ? key.slice(2) : ''),
  parts: (key) => (key.startsWith('e/') ? [[0, 1, 2, 3, 4, 5, 6], [7]] : null),
  covers: () => (key) => /^(e\/|p\/(monthly|raise|years)$|s\/backupAt$)/.test(key),
  count: (st) => st.entries.length,
  blank: stocks.blank,
  load: stocks.loadState,
  save: stocks.saveState,
}

// An entry on the Wealth page is taken apart further: an amount stays with its
// currency, its day and its fund, but its name, its category, whether it's for
// emergencies and its note can each be changed on another device meanwhile. Every
// day's total is an item too. One that's missing here only counts as deleted if it
// was thinned out: an older backup doesn't know the days since, and they stay. So is
// every entry that isn't the silver from the Gold page (`apart`). Records an older page
// saved don't have that, and then nothing is known about them here.
const WORTH = ['k', 'n', 'c', 'a', 'd', 's', 'u', 'r', 'm', 'e', 't']

export const wealth = {
  id: 'wealth', name: 'Wealth', words: ['entry', 'entries'],
  view(st) {
    const items = Object.fromEntries(st.entries.map((e) => [`e/${e.id}`, WORTH.map((f) => e[f])]))
    for (const [day, figure] of Object.entries(st.days)) items[`h/${day}`] = figure
    for (const id of st.apart || []) items[`a/${id}`] = 1
    if (st.backupAt) items['s/backupAt'] = st.backupAt
    return { items, order: st.entries.map((e) => e.id) }
  },
  from: ({ items, order }, st, apart = order.filter((id) => `a/${id}` in items)) => ({
    ...st, entries: order.map((id) => ({ id, ...Object.fromEntries(WORTH.map((f, i) => [f, items[`e/${id}`][i]])) })),
    days: Object.fromEntries(under(items, 'h/').sort((a, b) => (a[0] < b[0] ? -1 : 1))), apart: st.apart || apart.length ? apart : undefined, backupAt: items['s/backupAt'] ?? 0,
    changedAt: Math.max(Date.now(), num(st.changedAt) + 1), // so other tabs take this one
  }),
  group: (key) => (key.startsWith('e/') ? key.slice(2) : ''),
  parts: (key) => (key.startsWith('e/') ? [[0], [1], [2, 3, 4, 5, 6, 7, 8], [9], [10]] : null),
  covers: (st) => (key) => (key.startsWith('h/') ? wasThinned(st.days, key.slice(2)) : key.startsWith('a/') ? !!st.apart : /^(e\/|s\/backupAt$)/.test(key)),
  lacks: (st) => !st.apart,
  count: (st) => st.entries.length,
  blank: worth.blank,
  load: worth.loadState,
  save: worth.saveState,
}

export const BOOKS = [gold, silver, bitcoin, usStocks, wealth]

// Makes the change from one state to another on a third. What else happened
// there, in another tab or on another device, stays. With `undo`, so does
// anything changed since on the same coin or entry.
export const carry = (book, from, to, onto, undo) => book.from(redo(book.view(from), book.view(to), book.view(onto), book, undo), onto)
