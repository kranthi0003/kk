// Progress photos for the skin & hair journal (#/health). They stay in this
// browser's IndexedDB, shrunk on the device first so a year of monthly photos
// fits comfortably. Nothing is uploaded anywhere.

const DB_NAME = 'kk-health'
const STORE = 'photos'
let opening = null

function db() {
  opening ||= new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('This browser can’t store photos.')); return }
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  opening.catch(() => { opening = null })
  return opening
}

async function run(mode, work) {
  const d = await db()
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode)
    const req = work(t.objectStore(STORE))
    t.oncomplete = () => resolve(req?.result)
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error || new Error('The photo could not be saved. The device may be out of space.'))
  })
}

export const allPhotos = async () => ((await run('readonly', (s) => s.getAll())) || []).sort((a, b) => a.date.localeCompare(b.date))
export const savePhoto = (p) => run('readwrite', (s) => s.put(p))
export const deletePhoto = (id) => run('readwrite', (s) => s.delete(id))
export const clearPhotos = () => run('readwrite', (s) => s.clear())

export async function savePhotos(list) {
  const d = await db()
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, 'readwrite')
    const s = t.objectStore(STORE)
    for (const p of list) s.put(p)
    t.oncomplete = () => resolve()
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error || new Error('The photos could not be saved. The device may be out of space.'))
  })
}

// Longest side 1600 px as JPEG. Drawing through an <img> applies the camera's
// rotation, so portrait shots stay upright.
export function shrinkPhoto(file, max = 1600, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('That photo could not be read.'))), 'image/jpeg', quality)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file isn’t a photo this browser can open.')) }
    img.src = url
  })
}

export const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader()
  r.onload = () => resolve(r.result)
  r.onerror = () => reject(r.error)
  r.readAsDataURL(blob)
})

export function dataUrlToBlob(dataUrl) {
  const [head, body] = dataUrl.split(',')
  const type = head.match(/^data:([^;]+)/)?.[1] || 'image/jpeg'
  const bytes = atob(body)
  const out = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++) out[i] = bytes.charCodeAt(i)
  return new Blob([out], { type })
}
