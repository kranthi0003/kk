import React, { createContext, useLayoutEffect } from 'react'

// Keeps what's inside it dark, whatever the visitor picked for the site. Their
// choice stays saved and is back on the next page. ThemeToggle reads the context,
// so it doesn't offer light where that would do nothing.
export const Always = createContext(false)

export default function AlwaysDark({ children }) {
  useLayoutEffect(() => {
    const { classList } = document.documentElement
    classList.add('dark')
    return () => { classList.toggle('dark', localStorage.getItem('theme') !== 'light') }
  }, [])
  return <Always.Provider value>{children}</Always.Provider>
}
