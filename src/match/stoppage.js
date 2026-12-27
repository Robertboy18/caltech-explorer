// Stopping play for a timed phase, or for good.
import { book } from './cards.js'
import { release } from './edit.js'

/** Everything in progress ends, and any cards waiting are shown. */
export function halt(given, phase, length) {
  const s = book(given)
  const players = s.players.map((p) => ({ ...p, buffered: null, lunge: null, dive: null }))
  return {
    ...release(s), players, phase, until: s.tick + length,
    restart: null, taken: null, touches: [], offside: [], advantage: null, foul: null, offence: null,
  }
}
