import React from 'react'

// The mark: a vine in the shape of an L, with one heart-shaped leaf.
export default function Mark({ className = '' }) {
  return (
    <svg className={`lt-mark ${className}`} viewBox="0 0 32 32" aria-hidden="true">
      <path className="lt-mark-stem" d="M6 2.5C4.7 10.5 4.9 18.5 7.2 23.3S14.3 29.3 19.6 28.9s9.2-1.9 9.5-5.2c.2-2.4-2.7-3.1-3.7-1.3M5.3 14.6C7.2 9 11.8 5.4 18 7.8" />
      <path className="lt-mark-leaf" d="M0 0C-1.6-3.6-6-7-10.8-5.4-16.6-3.4-17.2 4-13.4 9-9.6 14-3.4 17.4 0 22 3.4 17.4 9.6 14 13.4 9 17.2 4 16.6-3.4 10.8-5.4 6-7 1.6-3.6 0 0z" transform="translate(18.3 8.2) rotate(5) scale(.6 .63)" />
    </svg>
  )
}
