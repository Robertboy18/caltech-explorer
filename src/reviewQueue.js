import { parseView } from './viewPose'

// A private working set in this browser profile. No account, network
// destination, filesystem path, original photo file or invitation URL.
export const reviewLimits = { count: 8, bytes: 10 * 1024 * 1024 }

export function draftDetails({ note, where, link, x, z, clock, place }) {
  note = note?.trim()
  if (!note) throw Error('Describe the problem in the report first.')
  const hash = new URL(link).hash
  if (!parseView(hash) || !Number.isFinite(x) || !Number.isFinite(z))
    throw Error('This view cannot be saved. Try moving a little and reopening the report.')
  return { note, where: where?.trim(), hash, x, z, clock, place }
}

const bytes = (image) => image?.size ?? image?.byteLength ?? 0

export function sizeOf(draft) {
  return bytes(draft.shot) + bytes(draft.photo)
}

// Convert only when displaying or exporting a selected image. The list
// and the admission check can count both formats without copying pixels.
export function reviewImage(value) {
  return value instanceof ArrayBuffer ? new Blob([value], { type: 'image/jpeg' }) : value
}

export function screenQueue(list, draft) {
  if (list.length >= reviewLimits.count)
    throw Error('Review list full. Remove a report before adding another.')
  if (
    list.some(
      (row) => row.note === draft.note && row.hash === draft.hash && row.where === draft.where,
    )
  )
    throw Error('This report is already saved here.')
  if (list.reduce((n, row) => n + sizeOf(row), sizeOf(draft)) > reviewLimits.bytes)
    throw Error('Local image storage limit reached. Remove a report or use a smaller photo.')
}

export function changeReview(draft, action) {
  if (draft) {
    if (action === 'remove') return null
    if (draft.status === 'pending' && action === 'approve') return { ...draft, status: 'approved' }
    if (draft.status === 'approved' && action === 'reopen') return { ...draft, status: 'pending' }
  }
  throw Error('This report changed in another tab. Reopen the review list.')
}

const storeName = 'reports'
// Use a fresh connection for each short interaction. A read and its
// associated write share a transaction, including the size check.
function transaction(mode, operation) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('caltech.review:' + new URL('.', location.href).pathname, 1)
    open.onupgradeneeded = () =>
      open.result.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true })
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      let tx, store
      try {
        tx = db.transaction(storeName, mode)
        store = tx.objectStore(storeName)
      } catch (error) {
        reject(error)
        return
      } finally {
        db.close()
      }
      let result, failure
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(failure || tx.error)
      const read = store.getAll()
      read.onsuccess = () => {
        try {
          result = operation(store, read.result)
        } catch (error) {
          failure = error
          tx.abort()
        }
      }
    }
  })
}

export function savedReports() {
  return transaction('readonly', (_, list) => list.reverse())
}

// Some WebKit profiles accept bytes in IndexedDB but reject a JPEG Blob at
// commit. Keep existing storage where supported for older offline clients.
// An approval rewrites the whole row and can encounter this error too.
let bytesOnly = false
async function writeReport(id, decide) {
  let retry
  function attempt(images) {
    return transaction('readwrite', (store, list) => {
      const row = decide(list)
      if (!row) {
        store.delete(id)
        return true
      }
      if (images) {
        if (id != null && row.created !== retry.created)
          throw Error('This report changed. Reopen the review list.')
        Object.assign(row, images)
      } else if (row.shot instanceof Blob || row.photo instanceof Blob) {
        retry = row
        if (bytesOnly) return
      }
      if (id == null) store.add(row)
      else store.put(row)
      // If a request fails, the transaction rejects before this result
      // reaches the caller. A skipped write above must still be retried.
      return true
    })
  }
  try {
    if (await attempt()) return
  } catch (error) {
    if (!retry || (error?.name !== 'UnknownError' && error?.name !== 'DataCloneError')) throw error
  }
  // Only redrawn JPEGs reach this layer. Read the bytes with no transaction
  // open, then recheck the size limit, duplicates or current review status.
  const bytes = (image) => (image instanceof Blob ? image.arrayBuffer() : image)
  const [shot, photo] = await Promise.all([bytes(retry.shot), bytes(retry.photo)])
  await attempt({ shot, photo })
  bytesOnly = true
}

export function keepReport(draft) {
  return writeReport(null, (list) => {
    screenQueue(list, draft)
    return { ...draft, status: 'pending', created: Date.now() }
  })
}

export function reviewReport(id, action) {
  return writeReport(id, (list) =>
    changeReview(
      list.find((entry) => entry.id === id),
      action,
    ),
  )
}
