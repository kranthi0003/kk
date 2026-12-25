import React, { useEffect, useRef, useState } from 'react'
import { prefersStill, useOnScreen } from '../lib/useOnScreen'

// "Hey" said around the world — rolls through greetings in many languages
// while the rest of the line ("I'm Kranthi") stays put. A few native scripts
// are mixed in (incl. Telugu, home turf) for flavour; all left-to-right.
// The language picks the right face and size for its script (.kk-hello).
const GREETINGS = [
  ['en', 'Hey'],
  ['es', 'Hola'],
  ['fr', 'Bonjour'],
  ['de', 'Hallo'],
  ['it', 'Ciao'],
  ['pt', 'Olá'],
  ['hi', 'नमस्ते'],
  ['ja', 'こんにちは'],
  ['zh', '你好'],
  ['ru', 'Привет'],
  ['tr', 'Merhaba'],
  ['sv', 'Hej'],
  ['ko', '안녕'],
  ['te', 'నమస్కారం'],
  ['he-Latn', 'Shalom'],
  ['vi', 'Xin chào'],
]

// onRoll is called with the greeting's element each time a new one arrives.
export default function RollingGreeting({ onRoll }) {
  const [i, setI] = useState(0)
  const ref = useRef(null)
  const seen = useOnScreen(ref)

  useEffect(() => {
    if (!seen || prefersStill()) return undefined
    const id = setInterval(() => setI(n => (n + 1) % GREETINGS.length), 2100)
    return () => clearInterval(id)
  }, [seen])

  useEffect(() => { onRoll?.(ref.current) }, [i, onRoll])

  // Cyrillic is its own small file; have it ready before Привет comes up.
  useEffect(() => { document.fonts?.load('500 1em Geist', 'П').catch(() => {}) }, [])

  const [lang, word] = GREETINGS[i]
  return (
    <span ref={ref}>
      <span key={i} className="kk-hello" lang={lang}>
        <span>{word}</span>
        {/* The same word under the pen, wiped in over the plain one. */}
        <i aria-hidden="true" data-word={word} />
      </span>
    </span>
  )
}
