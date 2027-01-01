import { BOOKS } from '../../lib/syncBooks.mjs'

// What the pages that sync say about it.
const bookOf = (id) => BOOKS.find((b) => b.id === id)
const wordsOf = (id) => bookOf(id).words
export const pageOf = (id) => bookOf(id).page || id // the address its records are at
export const countOf = (id, n, extra = '') => `${n} ${extra}${wordsOf(id)[n === 1 ? 0 : 1]}`
export const thingsOf = (id) => wordsOf(id)[1]
export const pageNames = () => BOOKS.filter((b) => !b.page).map((b) => b.name).join(', ').replace(/, ([^,]*)$/, ' and $1') // "Gold and Bitcoin"

const time = (at) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
const day = (at) => new Date(at).toDateString()
export function whenWords(at, now = Date.now()) {
  const minutes = Math.floor((now - at) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (day(at) === day(now)) return `at ${time(at)}`
  if (day(at) === day(now - 86400000)) return `yesterday at ${time(at)}`
  return `on ${new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: day(at).slice(-4) === day(now).slice(-4) ? undefined : 'numeric' })} at ${time(at)}`
}

const TROUBLE = {
  gone: 'The synced copy was deleted. Everything is still here.',
  busy: 'Saved here. A lot changed today, so the rest syncs later.',
  big: 'Saved here. These records have grown too big to sync.',
  full: 'Saved here. The database has no room for another synced copy.',
  unset: "Saved here. The database isn't set up for syncing yet.",
  space: 'This browser has no room left, so syncing has stopped here.',
  old: 'Saved here. Reload the page to go on syncing.',
  broken: "Everything is still here, but the synced copy can't be opened.",
}

// Where the records are, in a sentence, and whether something is wrong.
export function syncWords({ at, ahead, trouble, ask, syncing, joined }) {
  if (ask) return { text: 'This device and the synced copy differ.', warn: true }
  if (TROUBLE[trouble]) return { text: TROUBLE[trouble], warn: true }
  if (trouble) return { text: ahead ? 'Saved here. Waiting for a connection to sync.' : `No connection. Last synced ${at ? whenWords(at) : 'never'}.`, warn: true }
  if (!joined || !at) return { text: syncing ? 'Syncing\u2026' : 'Waiting to sync.' }
  return { text: ahead ? 'Saved here. Syncing\u2026' : `Synced ${whenWords(at)}.` }
}

// Why a device didn't link, or syncing didn't start.
export const failWords = (why) => ({
  typo: "That's not the whole code, or it has a typo.",
  unknown: "Nothing is saved under that code. It may have been deleted.",
  unset: "The database isn't set up for syncing yet.",
  full: 'The database has no room for another synced copy.',
  space: "This browser won't let the page save, so it can't be linked.",
  broken: "That code fits, but what's saved under it can't be opened.",
  old: 'Reload the page, then try again.',
}[why] || "The database didn't answer. Check your connection and try again.")
