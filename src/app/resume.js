import { parseView, viewLink } from './viewPose'

// The view to pick up again after a reload or a discarded tab. It stays in
// this tab and never goes into the address.
const key = 'caltech.place'

/** @typedef {{x:number, z:number, yaw:number, pitch:number}} WalkIn */
/**
 * @param {import('./viewPose').OutdoorView | (import('./viewPose').IndoorView & {returnTo?:WalkIn})} view
 * @param {Storage} [storage]
 */
export function keepPlace(view, storage) {
  try {
    // Rounding could move a visitor standing against a wall into it.
    let saved = viewLink('', view, true)
    // Store both halves together. Old saves have just the first line.
    // The outdoor return must never be part of a copied room link.
    if ('room' in view && view.returnTo) {
      const { x, z, yaw, pitch } = view.returnTo
      if ([x, z, yaw, pitch].every(Number.isFinite))
        saved += '\n' + viewLink('', { x, z, yaw, pitch, mode: 0, alt: 0 }, true)
    }
    ;(storage ?? sessionStorage).setItem(key, saved)
  } catch { /* Without storage a reload starts from the campus view. */ }
}

/**
 * The kept view, unless the address names somewhere else to go or this is a
 * new visit.
 * @param {string} hash the address fragment the page opened with
 * @param {string|undefined} navigation the navigation timing type
 * @param {boolean|undefined} discarded document.wasDiscarded
 * @param {Storage} [storage]
 */
export function keptPlace(hash, navigation, discarded, storage) {
  const again = discarded || navigation === 'reload' || navigation === 'back_forward'
  try {
    const store = storage ?? sessionStorage
    // A new visit forgets the last one, so that it is still new if a release
    // takes over and reloads the page before it has loaded.
    if (!again) store.removeItem(key)
    else if (!hash) {
      const [pose, from, extra] = (store.getItem(key) ?? '').split('\n', 3)
      const view = parseView(pose)
      if (view && 'room' in view && from && extra === undefined) {
        const door = parseView(from)
        if (door && 'mode' in door && door.mode === 0 && !door.seat && !door.deck) {
          const { x, z, yaw, pitch } = door
          return { ...view, returnTo: { x, z, yaw, pitch } }
        }
      }
      return view
    }
  } catch { /* Start from the campus view. */ }
}
