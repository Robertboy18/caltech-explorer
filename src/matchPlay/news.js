// What has just happened in a match, for things that animate once.

/**
 * @returns {(view:import('./viewState.js').ViewState) =>
 *   import('./viewState.js').ViewEvent[]} the events not seen before. The first
 *   view of a match, new or resumed, only holds old ones, so it gives none.
 */
export function newsReader() {
  let id = null, heard = 0
  return (view) => {
    const newest = view.events.at(-1)?.n ?? 0
    if (view.id !== id) {
      id = view.id
      heard = newest
      return []
    }
    const fresh = view.events.filter((e) => e.n > heard)
    heard = Math.max(heard, newest)
    return fresh
  }
}
