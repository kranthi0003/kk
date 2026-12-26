// The password shared by the pages behind src/components/Lock.jsx. What they
// hold is encrypted (scripts/private-payload.mjs), so there's nothing here to
// check a password against: the right one decrypts it, any other fails.

// The password that has opened a page in this tab. It's never written anywhere,
// so a reload asks again.
let known = ''
export const unlocked = () => known !== ''

// Phones start with a capital letter and can leave a space at the end, so
// neither counts. Encrypt with the password in lower case and without spaces.
const tidy = (typed) => typed.toLowerCase().replace(/\s/g, '')
const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

// What's inside a payload. The wrong password throws an OperationError.
export async function open(box, typed = known) {
  const pass = tidy(typed)
  if (!pass) throw new DOMException('No password', 'OperationError')
  const { subtle } = window.crypto
  const base = await subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey'])
  const key = await subtle.deriveKey(
    { name: 'PBKDF2', salt: bytes(box.salt), iterations: box.iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
  )
  const plain = await subtle.decrypt({ name: 'AES-GCM', iv: bytes(box.iv) }, key, bytes(box.ct))
  known = pass
  return JSON.parse(new TextDecoder().decode(plain))
}
