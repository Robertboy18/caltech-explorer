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

export function sizeOf(draft) {
  return (draft.shot?.size || 0) + (draft.photo?.size || 0)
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

export function keepReport(draft) {
  return transaction('readwrite', (store, list) => {
    screenQueue(list, draft)
    store.add({ ...draft, status: 'pending', created: Date.now() })
  })
}

export function reviewReport(id, action) {
  return transaction('readwrite', (store, list) => {
    const row = changeReview(
      list.find((entry) => entry.id === id),
      action,
    )
    if (row) store.put(row)
    else store.delete(id)
  })
}
