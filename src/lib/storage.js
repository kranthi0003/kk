// A browser that blocks storage throws the moment it's read, which would take
// the whole site down with it. This puts a stand-in there that lasts as long as
// the page does. `standIn` lets a page that saves things say it can't.
for (const name of ['localStorage', 'sessionStorage']) {
  try {
    window[name].getItem('')
  } catch {
    const kept = new Map()
    const value = {
      standIn: true,
      getItem: (key) => kept.get(String(key)) ?? null,
      setItem: (key, v) => { kept.set(String(key), String(v)) },
      removeItem: (key) => { kept.delete(String(key)) },
      clear: () => kept.clear(),
      key: (i) => [...kept.keys()][i] ?? null,
      get length() { return kept.size },
    }
    try { Object.defineProperty(window, name, { configurable: true, value }) } catch {}
  }
}
