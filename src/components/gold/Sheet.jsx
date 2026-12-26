import React, { useLayoutEffect, useRef } from 'react'

// A panel over the page. The browser's own dialog keeps focus inside it,
// closes it with Escape and hands focus back afterwards.
export default function Sheet({ label, onClose, onKey, children }) {
  const ref = useRef(null)
  const outside = useRef(false)
  useLayoutEffect(() => {
    const el = ref.current
    el.showModal()
    // On a phone, putting the cursor in a field would open the keyboard.
    const first = window.matchMedia('(hover: hover)').matches && el.querySelector('[data-first]')
    if (first) first.focus()
    else el.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={label}
      className="kk-sheet gc-sheet"
      onKeyDown={onKey && ((e) => onKey(e.key))}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onPointerDown={(e) => { outside.current = e.target === ref.current }}
      onClick={(e) => { if (outside.current && e.target === ref.current) onClose() }}
    >
      <div className="gc-sheet-in">{children}</div>
    </dialog>
  )
}
