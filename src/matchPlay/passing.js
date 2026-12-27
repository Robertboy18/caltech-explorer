// Someone else's match, near enough to see: drawn, with no part in it.

/**
 * @param {object} options
 * @param {object} options.shared  sharedMatch
 * @param {(view:object, dt:number)=>void} options.draw  the court and figures
 * @param {()=>void} options.hide  take them down again
 */
export function passerBy({ shared, draw, hide }) {
  let view = null

  function drop() {
    if (!view) return
    view = null
    hide()
  }

  return {
    /** What is being drawn, else null. */
    get view() {
      return view
    },
    /** @returns {boolean} whether the picture changed */
    tick(now, dt) {
      const next = shared.ambient(now)
      if (!next) {
        const changed = view !== null
        drop()
        return changed
      }
      draw(next, dt)
      view = next
      return true
    },
    drop,
    /** A match of my own has taken the screen over. */
    forget() {
      view = null
    },
  }
}
