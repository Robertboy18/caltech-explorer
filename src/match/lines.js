// Where the ball passed over a line, and whether that was a goal.
import { ballRadius } from '../gameplay/soccer.js'

/** Where the ball first passed wholly over a line, or null if it has not. */
export function crossing(field, before, after) {
  let first = null
  for (const [axis, half] of [['u', field.halfLength], ['v', field.halfWidth]]) {
    const end = Math.sign(after[axis]) || 1, limit = half + ballRadius
    const from = end * before[axis], to = end * after[axis]
    if (to <= limit) continue
    const t = from >= limit ? 0 : (limit - from) / (to - from)
    if (!first || t < first.t) first = { axis, end, t, inside: from <= limit }
  }
  if (!first) return null
  const at = (k) => before[k] + (after[k] - before[k]) * first.t
  return { ...first, u: at('u'), v: at('v'), h: at('h') }
}

export const isGoal = (field, out) =>
  out.axis === 'u' && out.inside && Math.abs(out.v) < field.goalHalf && out.h < field.goalHeight
