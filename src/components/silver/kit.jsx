import React from 'react'
import SetArt from '../gold/SetArt'

// Small shared pieces for the silver on the Gold page.

// Whether someone is pointing. The page can also scroll or open under a mouse that's
// lying still, and that means nothing.
export const pointed = (e) => e.pointerType === 'mouse' && (e.movementX !== 0 || e.movementY !== 0)

const weight = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })
export const gramsOf = (g) => weight.format(g)
export const grams = (g) => `${gramsOf(g)} g`
export const kilos = (g) => (g < 1000 ? grams(g) : `${gramsOf(g / 1000)} kg`)
export const fineWords = (fine) => `${Number(fine.toFixed(2))}%`
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const paise = (n) => money.format(n).replace('.00', '')

// ── What it is ─────────────────────────────────────────────────────────────
// A drawing for the ornaments people have most, like the coins' engravings. What's
// typed picks one, by its name in English, Hindi or Telugu. `o` is a dot.
const ART = {
  Anklets: [/anklet|payal|patti|ghungr|kolusu|gajjel/i, [
    '....ooooo....',
    '..oo.....oo..',
    '.o.........o.',
    'o...........o',
    'o...........o',
    'o...........o',
    '.o.........o.',
    '..oo.....oo..',
    '....ooooo....',
    '..o...o...o..',
    '.ooo.ooo.ooo.',
    '..o...o...o..',
  ]],
  Bangles: [/bangle|bracelet|kada|kangan|gajul/i, [
    '...ooooo.....',
    '.oo.....oo...',
    'o.........o..',
    'o...oooo..o..',
    'o.oo...oo.o..',
    'oo.......oo..',
    'oo.......ooo.',
    'o.oo...oo.o.o',
    '.oo.ooo.oo..o',
    '..o.......o.o',
    '...oo...oo.o.',
    '.....ooo..o..',
  ]],
  Chain: [/chain|necklace|haar|mala|golusu|hara/i, [
    'oo.........oo',
    '.oo.......oo.',
    '.o.........o.',
    '.oo.......oo.',
    '..o.......o..',
    '..oo.....oo..',
    '...oo...oo...',
    '....ooooo....',
    '......o......',
    '.....ooo.....',
    '....oo.oo....',
    '.....ooo.....',
  ]],
  Earrings: [/earring|jhumk|stud|kammal|butta/i, [
    '..o.......o..',
    '.o.o.....o.o.',
    '.o.o.....o.o.',
    '..o.......o..',
    '.ooo.....ooo.',
    'ooooo...ooooo',
    'o.o.o...o.o.o',
    'ooooo...ooooo',
    '.............',
    'o.o.o...o.o.o',
  ]],
  Ring: [/\bring|toe|mettel|bichi|ungar/i, [
    '.....ooo.....',
    '....ooooo....',
    '.....ooo.....',
    '....ooooo....',
    '..ooo...ooo..',
    '.oo.......oo.',
    '.o.........o.',
    'oo.........oo',
    'oo.........oo',
    '.o.........o.',
    '.oo.......oo.',
    '..ooo...ooo..',
    '....ooooo....',
  ]],
}
// a water pot, for everything else
const POT = [
  '...ooooooo...',
  '....ooooo....',
  '....o...o....',
  '...ooooooo...',
  '..oo.....oo..',
  '.oo.......oo.',
  '.o.o.o.o.o.o.',
  '.oo.o.o.o.oo.',
  '.oo.......oo.',
  '..oo.....oo..',
  '...ooooooo...',
  '....ooooo....',
]
export const KINDS = Object.keys(ART)
const ORDER = ['Earrings', ...KINDS.filter((k) => k !== 'Earrings')] // an earring isn't a ring
export const Ornament = ({ what }) => <SetArt rows={ART[ORDER.find((k) => ART[k][0].test(what))]?.[1] || POT} />
