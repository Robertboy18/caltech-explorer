// Where things are around a match on the campus ground.
import { pitches } from '../world/athletics/pitches.js'
import { toPitch } from '../gameplay/soccer.js'

/** A player this far off a match court has gone from it. */
export const goneBeyond = 25

// Half the thickness of a post or net side, and the walker's own width.
const solid = 0.25

/** How far a campus point is beyond a rectangle on a pitch, 0 inside it. */
function beyond(pitch, halfLength, halfWidth, x, z) {
  const [u, v] = toPitch(pitch, x, z)
  return Math.hypot(Math.max(0, Math.abs(u) - halfLength), Math.max(0, Math.abs(v) - halfWidth))
}

/** The nearest pitch whose painted lines are within so many metres, else -1. */
export function pitchNear(x, z, within) {
  let best = -1, least = within
  pitches.forEach(([, , , length, width], pitch) => {
    const d = beyond(pitch, length / 2, width / 2, x, z)
    if (d <= least) [best, least] = [pitch, d]
  })
  return best
}

/** How far a campus point is outside a match court, in metres. */
export const outsideBy = (field, x, z) => beyond(field.pitch, field.halfLength, field.halfWidth, x, z)

/**
 * Whether a walker would be in the woodwork or netting of a temporary goal.
 * The mouth is open. The painted pitch keeps its own goals.
 */
export function goalBlocks(field, x, z) {
  if (field.format === 'full') return false
  const [u, v] = toPitch(field.pitch, x, z)
  const past = Math.abs(u) - field.halfLength, aside = Math.abs(v) - field.goalHalf
  if (past < -solid || past > field.netDepth + solid || aside > solid) return false
  // A post, a side of the net, or its back.
  return aside > -solid || past > field.netDepth - solid
}
