// The link behind the QR code (#/gold/link/…) brings a code to this device. It
// leaves the address bar here, before anything draws or reads the address, and
// the plain address of the page stays. The code then waits for the password in
// this tab's own storage, because a phone may reload the tab on the way there.
const WAITING = 'kk_sync_link'

function take() {
  const [, page, code] = window.location.hash.match(/^#\/([\w-]+)\/link\/(.*)$/i) || []
  if (!page) return
  window.history.replaceState(window.history.state, '', `#/${page.toLowerCase()}`)
  try { sessionStorage.setItem(WAITING, code) } catch { /* it can still be pasted */ }
}
take()
window.addEventListener('hashchange', take) // added before the app's own, so that one sees the plain address

export const codeWaiting = () => { try { return sessionStorage.getItem(WAITING) || '' } catch { return '' } }
export const codeTaken = () => { try { sessionStorage.removeItem(WAITING) } catch { /* nothing there */ } }
