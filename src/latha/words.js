import { createContext, useContext } from 'react'
import { NAME, SHORT } from './name'

// Everything the page says and shows is in payload.js, encrypted, and the lock
// hands it over once it's open. To change it, decrypt it with
// scripts/private-payload.mjs, outside the repository, and read its `notes`
// first. The rest of this folder is layout and movement, and says nothing.
export const Words = createContext(null)
export const useWords = () => useContext(Words)

// The name and the date are written once and filled in here.
export function fill(content) {
  const text = JSON.stringify(content)
  return JSON.parse(text.replaceAll('{name}', NAME).replaceAll('{short}', SHORT).replaceAll('{checked}', content.checked))
}

export const mail = (email, subject) => `mailto:${email}?subject=${encodeURIComponent(`${NAME}: ${subject}`)}`
