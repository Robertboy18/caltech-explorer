// Offside. At each touch the toucher's mates are looked at: in the other half,
// nearer the goal line than the ball and the second last opponent. One of them
// who then gains the ball or goes for it has offended. There is none straight
// from a goal kick, throw-in or corner. It is cleared by a stoppage, a new
// touch by the same side or the other side taking control, not by their block
// or save. A carrier touches the ball with every stride, so while he has it the
// flags are looked at afresh: a ball that runs loose is judged from the last of
// those.
//
//   state.offside    slots flagged at the last team touch
//   state.offsideAt  u of the line that touch was judged by
//   state.offence    {slot, u, v, at} for the referee to rule on (rulings.js)
import { REACH, ticks } from './config.js'
import { court } from './court.js'

// Level is onside, and so is a whisker past it.
const tolerance = 0.15
const exempt = ['goalkick', 'throwin', 'corner']
const deflections = ['block', 'save']
// How near a loose ball counts as going for it, sliding or on foot, and how
// long after the touch before anyone can be said to.
const lunged = REACH.tackle + 0.6, near = 1.5, gone = ticks(0.15)

const apart = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)

/**
 * How far up its attacking way a team may stand: level with halfway, the ball
 * or the second last opponent, whichever is furthest.
 */
export function offsideLimit(s, team) {
  const dir = s.sides[team]
  const depths = s.players.filter((p) => p.team !== team && s.tick >= p.offUntil)
    .map((p) => p.u * dir).sort((a, b) => b - a)
  const secondLast = depths[1] ?? court(s.pitch, s.format).halfLength
  return Math.max(0, s.ball.u * dir, secondLast)
}

/** How far past that line a player stands, negative when behind it. */
export const offsideBy = (s, p) => p.u * s.sides[p.team] - offsideLimit(s, p.team)

/** The record of a flagged player's offence. */
export const offenceBy = (s, slot) =>
  ({ slot, u: s.players[slot].u, v: s.players[slot].v, at: s.offsideAt })

/** The mates of a slot who are offside as things stand, and the line judged by. */
function snapshot(s, slot) {
  const { team } = s.players[slot]
  const limit = offsideLimit(s, team), dir = s.sides[team]
  const offside = s.players
    .filter((p) => p.team === team && p.slot !== slot && s.tick >= p.offUntil && p.u * dir - limit > tolerance)
    .map((p) => p.slot)
  return { offside, offsideAt: dir * limit + 0 }
}

/** Keep the flags of a carried ball up to date. */
export function dribbled(s) {
  if (!s.opts.offside || s.owner < 0 || s.offence) return s
  const next = snapshot(s, s.owner)
  const same = next.offsideAt === s.offsideAt && String(next.offside) === String(s.offside)
  return same ? s : { ...s, ...next }
}

/**
 * Judge a touch just made from where everyone stood when it was asked for,
 * which in a room is a moment earlier. `then` is the state with them there.
 */
export function judgedAt(s, slot, then) {
  // Not an offence already, nor a restart there is no offside from.
  if (!s.opts.offside || s.offence || s.offsideAt === null) return s
  return { ...s, ...snapshot(then, slot) }
}

/**
 * Look at a touch that has just been made. Called for every one of them.
 * @param {import('./state.js').MatchState} s  with the touch added
 * @returns {import('./state.js').MatchState}
 */
export function noteTouch(s, slot, kind) {
  if (!s.opts.offside || (s.phase !== 'live' && s.phase !== 'restart')) return s
  const flagged = s.offside ?? []
  if (s.phase === 'live' && flagged.includes(slot))
    return { ...s, offside: [], offence: s.offence ?? offenceBy(s, slot) }
  const { team } = s.players[slot]
  if (deflections.includes(kind) && flagged.length && s.players[flagged[0]].team !== team) return s
  if (s.phase === 'restart' && exempt.includes(s.restart?.kind)) return { ...s, offside: [], offsideAt: null }
  return { ...s, ...snapshot(s, slot) }
}

/** A flagged player going for a loose ball, else -1. */
export function challenger(s) {
  const touch = s.touches.at(-1)
  if (!s.offside?.length || s.owner >= 0 || s.phase !== 'live' || !touch || s.tick - touch.tick < gone) return -1
  // Over everyone's head, it is nobody's to go for.
  if (s.ball.h >= REACH.bodyHeight) return -1
  const contested = (p) => s.players.some((q) => q.team !== p.team && apart(q, s.ball) <= near)
  const going = (p) => s.tick >= p.offUntil && s.tick >= p.stun &&
    ((p.lunge && s.tick <= p.lunge.until && apart(p, s.ball) <= lunged) ||
      (apart(p, s.ball) <= near && contested(p)))
  return s.offside.find((slot) => going(s.players[slot])) ?? -1
}
