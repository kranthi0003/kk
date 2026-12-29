// A link can fill in the form on the US stocks page: #/us-stocks/add?fund=…,
// with everything readLink() in usStocks.mjs knows. What it says leaves the
// address bar here, before anything draws or reads the address, and the plain
// address of the page stays. It then waits for the password in this tab's own
// storage, because a phone may reload the tab on the way there. Nothing is
// saved until someone presses Save in the form.
//
// This loads with the site, so it has no imports.
const WAITING = 'kk_us_stocks_link'

function take() {
  const [, rest] = window.location.hash.match(/^#\/us-stocks\/add\b(.*)$/i) || []
  if (rest === undefined) return
  window.history.replaceState(window.history.state, '', '#/us-stocks')
  try { sessionStorage.setItem(WAITING, rest.replace(/^\/?\??/, '')) } catch { /* it can be typed in */ }
}
take()
window.addEventListener('hashchange', take) // added before the app's own, so that one sees the plain address

// What the link said, once. Null when there wasn't one.
export function linkTaken() {
  try {
    const said = sessionStorage.getItem(WAITING)
    sessionStorage.removeItem(WAITING)
    return said
  } catch { return null }
}
