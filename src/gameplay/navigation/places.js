// Listed places, shared between visitors and kept across a reload by their key
// in the stop table. Nothing else about a place is stored or sent.
import stops from '../tours/stops.json' with { type: 'json' }
import { stops as linked } from '../../routes.js'
import { tourKey } from '../../tourProgress.js'

/** The key of a place the stop table lists, else null. */
export function listed(place) {
  const key = place?.stop ?? tourKey(place)
  return key && Object.hasOwn(stops, key) ? key : null
}

/** A place the route planner understands, at the doors the room counts. */
export function placeFor(key) {
  if (!Object.hasOwn(stops, key)) return
  const stop = stops[key]
  const [x, z] = stop.at[0]
  const i = linked.indexOf(key)
  return {
    stop: key,
    name: stop.name,
    short: stop.name.slice(0, 21).trim(),
    code: stop.code,
    x,
    z,
    ...(i >= 0 && { i }),
  }
}

const kept = 'caltech.destination'
// A new visit forgets at once: a waiting update can reload the page before
// anything else has run.
if (!reopened())
  try {
    sessionStorage.removeItem(kept)
  } catch { /* No storage, so nothing was kept. */ }

/**
 * The chosen destination, for this tab only. A tour or a race keeps its own, so
 * their places (marked `passing`) are left out.
 * @param {Storage} [storage]
 * @param {boolean} [again]  the page was reloaded or restored, not newly opened
 */
export function destinationMemory(storage, again = reopened()) {
  const store = () => storage ?? sessionStorage
  return {
    keep(place) {
      // A tour or race passing by leaves the visitor's own as it was.
      if (place?.passing) return
      try {
        const key = listed(place)
        if (key) store().setItem(kept, key)
        else store().removeItem(kept)
      } catch { /* Without storage a reload starts without a destination. */ }
    },
    recall() {
      try {
        if (again) return placeFor(store().getItem(kept))
        store().removeItem(kept)
      } catch { /* As above. */ }
    },
  }
}

function reopened() {
  const type = globalThis.performance?.getEntriesByType('navigation')[0]?.type
  return !!globalThis.document?.wasDiscarded || type === 'reload' || type === 'back_forward'
}
