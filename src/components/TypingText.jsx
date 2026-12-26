import React, { useState, useEffect, useMemo, useRef } from 'react'
import { prefersStill, useOnScreen } from '../lib/useOnScreen'

export default function TypingText({ phrases, typingSpeed = 100, deletingSpeed = 50, pauseDuration = 2000, className = '' }) {
  const reduced = prefersStill()
  const ref = useRef(null)
  const seen = useOnScreen(ref)
  const [text, setText] = useState(() => (reduced && phrases.length ? phrases[0] : ''))
  const [phraseIndex, setPhraseIndex] = useState(0)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (reduced || !seen || !phrases.length) return

    let timer
    const currentPhrase = phrases[phraseIndex]

    if (isPaused) {
      timer = setTimeout(() => {
        setIsPaused(false)
        setIsDeleting(true)
      }, pauseDuration)
    } else if (isDeleting) {
      if (text.length > 0) {
        timer = setTimeout(() => {
          setText(currentPhrase.substring(0, text.length - 1))
        }, deletingSpeed)
      } else {
        setIsDeleting(false)
        setPhraseIndex((prev) => (prev + 1) % phrases.length)
      }
    } else {
      if (text.length < currentPhrase.length) {
        timer = setTimeout(() => {
          setText(currentPhrase.substring(0, text.length + 1))
        }, typingSpeed)
      } else {
        setIsPaused(true)
      }
    }

    return () => clearTimeout(timer)
  }, [text, phraseIndex, isDeleting, isPaused, phrases, typingSpeed, deletingSpeed, pauseDuration, seen, reduced])

  const cursorAnimation = useMemo(() => {
    if (reduced || !seen) return 'none'
    if (!isDeleting && !isPaused && text.length < (phrases[phraseIndex]?.length || 0)) return 'none'
    return isDeleting ? 'kk-blink 0.5s infinite' : 'kk-blink 1s infinite'
  }, [isDeleting, isPaused, text, phraseIndex, phrases, seen, reduced])

  return (
    <span ref={ref} className={className} data-line={phrases[phraseIndex]}>
      <span className="kk-typing">{text}</span>
      <span className="kk-caret" style={{ animation: cursorAnimation }} />
    </span>
  )
}
