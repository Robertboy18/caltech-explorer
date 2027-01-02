/**
 * Whether a key press belongs to the browser or to a focused control, so the
 * game should not act on it. Shift is a game key and is not a shortcut.
 * @param {{code:string, target?:Element, metaKey?:boolean, ctrlKey?:boolean, altKey?:boolean}} event
 * @returns {boolean}
 */
export function leaveKey({ code, target, metaKey, ctrlKey, altKey }) {
  if (metaKey || ctrlKey || altKey) return true
  // A slider or a menu only uses the keys that move it. Focus stays there
  // after a drag, so walking keys must keep working.
  if (target?.matches?.('select, input[type="range"]')) return /^(Arrow|Home|End|Page)/.test(code)
  return code !== 'Escape' &&
    !!target?.matches?.('textarea, input:not([type="range"]):not([type="checkbox"])')
}

/** Either Shift goes faster. */
export const shiftHeld = (keys) => !!(keys.ShiftLeft || keys.ShiftRight)
