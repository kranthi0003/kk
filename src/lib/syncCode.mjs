// The code that links someone's devices, and the encryption that comes from it.
// It's 30 random letters, about 150 bits, and two more that catch a typo. It
// stays on the linked devices. The database only gets an id and sealed records,
// each worked out from the code in a way that can't be turned back.
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ' // no I, L, O or U, which read like others
const LONG = 30
const enc = new TextEncoder()

function typoLetters(letters) {
  let sum = 0x811c9dc5
  for (const c of letters) sum = Math.imul(sum ^ c.charCodeAt(0), 0x01000193) >>> 0
  sum ^= sum >>> 15
  return LETTERS[sum & 31] + LETTERS[(sum >>> 5) & 31]
}

export function newCode() {
  const letters = Array.from(crypto.getRandomValues(new Uint8Array(LONG)), (n) => LETTERS[n & 31]).join('')
  return letters + typoLetters(letters)
}

// In fours, the way it's shown and written down.
export const inFours = (code) => code.match(/.{4}/g).join('-')

// The code in whatever was typed or pasted, a whole link included. '' if there's none.
export function readCode(typed) {
  const text = String(typed || '').trim()
  const code = (text.match(/\/link\/([^/?#\s]+)/)?.[1] ?? text).toUpperCase().replace(/[\s-]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0')
  if (code.length !== LONG + 2 || [...code].some((c) => !LETTERS.includes(c))) return ''
  return code.slice(LONG) === typoLetters(code.slice(0, LONG)) ? code : ''
}

// Links look like #/gold/link/ABCD-…; the page they open comes first, and
// syncLink.js takes them apart.
export const linkFor = (page, code, from = window.location) => `${from.origin}${from.pathname}#/${page}/link/${inFours(code)}`

const hex = (bytes) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
function toText(bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const toBytes = (body) => Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())

// For one page's records: the id they're saved under, and how to seal and open
// them. The id and the key come from the code separately, so the database
// can't work out the key from the id.
export async function keysFor(code, book) {
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'HKDF', false, ['deriveBits', 'deriveKey'])
  const use = (what) => ({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('kranthikiran.com sync 1'), info: enc.encode(`${what} ${book}`) })
  const [id, key] = await Promise.all([
    crypto.subtle.deriveBits(use('id'), base, 256),
    crypto.subtle.deriveKey(use('contents'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
  ])
  const lock = (iv, small) => ({ name: 'AES-GCM', iv, additionalData: enc.encode(`${book} ${small}`) })
  return {
    id: hex(id),
    async seal(value) {
      const plain = enc.encode(JSON.stringify(value))
      const small = typeof CompressionStream === 'function' ? 1 : 0
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const sealed = new Uint8Array(await crypto.subtle.encrypt(lock(iv, small), key, small ? await through(plain, new CompressionStream('deflate-raw')) : plain))
      const body = new Uint8Array(13 + sealed.length)
      body[0] = small
      body.set(iv, 1)
      body.set(sealed, 13)
      return toText(body)
    },
    // Throws if it wasn't sealed with this code, or was changed since.
    async open(body) {
      const all = toBytes(body)
      const plain = new Uint8Array(await crypto.subtle.decrypt(lock(all.slice(1, 13), all[0]), key, all.slice(13)))
      return JSON.parse(new TextDecoder().decode(all[0] ? await through(plain, new DecompressionStream('deflate-raw')) : plain))
    },
  }
}
