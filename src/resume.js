import { parseView, viewLink } from './viewPose'

// The view to pick up again after a reload or a discarded tab. It stays in
// this tab and never goes into the address.
const key = 'caltech.place'

/**
 * @param {import('./viewPose').OutdoorView|import('./viewPose').IndoorView} view
 * @param {Storage} [storage]
 */
export function keepPlace(view, storage) {
  try {
    // Rounding could move a visitor standing against a wall into it.
    ;(storage ?? sessionStorage).setItem(key, viewLink('', view, true))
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
    else if (!hash) return parseView(store.getItem(key) ?? '')
  } catch { /* Start from the campus view. */ }
}
