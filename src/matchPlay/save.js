// A solo match kept in the tab, so that a reload (the update button) can carry
// on with it.
import { FORMATS, PHASES, V } from '../match/config.js'
import { court } from '../match/court.js'

export const SAVE_KEY = 'caltech.match'
export const SAVE_FOR = 5 * 60 * 1000

/** @param {Storage|undefined} storage  @param {number} at  wall clock, ms */
export function saveMatch(storage, state, at) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify({ v: V, state, at }))
  } catch { /* Without storage a reload ends the match. */ }
}

export function clearMatch(storage) {
  try {
    storage.removeItem(SAVE_KEY)
  } catch { /* Nothing was kept. */ }
}

const finite = (o, keys) => Boolean(o) && keys.every((k) => Number.isFinite(o[k]))
// A match not yet begun or already over is not worth coming back to.
const worth = (phase) => PHASES.includes(phase) && phase !== 'lobby' && phase !== 'fulltime'

// Storage is outside the program: check what the screens and the sim rely on.
function usable(s) {
  if (s?.v !== V || !Object.hasOwn(FORMATS, s.format) || !worth(s.phase)) return false
  const { side } = court(s.pitch, s.format)
  return Number.isInteger(s.tick) && Boolean(s.opts) && Array.isArray(s.score) &&
    Array.isArray(s.events) && finite(s.ball, ['u', 'v', 'h', 'du', 'dv', 'dh']) &&
    Array.isArray(s.players) && s.players.length === side * 2 &&
    s.players.every((p) => finite(p, ['u', 'v', 'du', 'dv', 'fu', 'fv']))
}

/**
 * The saved match state if it was kept within SAVE_FOR and this version can
 * play it, else null.
 * @param {Storage|undefined} storage  @param {number} now  wall clock, ms
 */
export function loadMatch(storage, now) {
  try {
    const kept = JSON.parse(storage.getItem(SAVE_KEY))
    if (kept?.v !== V || !(now - kept.at <= SAVE_FOR)) return null
    return usable(kept.state) ? kept.state : null
  } catch {
    // No storage, or not a match: there is nothing to resume.
    return null
  }
}
