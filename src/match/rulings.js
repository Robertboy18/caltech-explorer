// What the referee gives for a foul or an offside: a penalty, a free kick, or
// advantage, which is 2 s to see whether the fouled side keeps the ball.
//
//   state.advantage  {team, u, v, offender, fouled, since, until}, team being
//                    the fouled side and u, v where it happened
import { TIMES } from './config.js'
import { inBox } from './court.js'
import { emit } from './edit.js'
import { setRestart } from './restarts.js'

const apart = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)

/**
 * Whether a side still has the ball to play with: one of them on their feet has
 * it, or it is loose off their last touch and they are nearest to it.
 */
export function keeps(s, team) {
  const up = (p) => s.tick >= p.offUntil && s.tick >= p.stun
  const owner = s.players[s.owner]
  if (owner) return owner.team === team && up(owner)
  if (s.touches.at(-1)?.team !== team) return false
  const nearest = (side) => s.players.filter((p) => p.team === side && up(p))
    .reduce((least, p) => Math.min(least, apart(p, s.ball)), Infinity)
  return nearest(team) < nearest(1 - team)
}

/** Whether a foul there is a penalty: in the box of the side that did it. */
export function penal(s, field, { team, u, v }) {
  const end = -s.sides[1 - team]
  // Just past the goal line counts as on it.
  return inBox(field, end, end * Math.min(end * u, field.halfLength), v)
}

/** Stop play for a foul: all tackle fouls are direct. */
export function award(s, field, foul) {
  const { team, fouled } = foul
  if (!penal(s, field, foul)) return setRestart(s, { kind: 'freekick', team, u: foul.u, v: foul.v })
  const u = s.sides[team] * (field.halfLength - field.spot)
  return setRestart(s, { kind: 'penalty', team, u, v: 0, fouled })
}

/**
 * Rule on the foul of this tick.
 * @param {boolean} goingIn  whether a shot of the fouled side is on its way in,
 *   the only thing that holds a penalty back
 */
export function ruleFoul(s, field, goingIn) {
  const { offender, fouled, team, u, v } = s.foul
  const next = { ...s, foul: null }
  const foul = { offender, fouled, team, u, v }
  // A shot on its way in is always let go.
  const on = goingIn || (keeps(next, team) && !penal(next, field, foul))
  if (!on) return award({ ...next, advantage: null }, field, foul)
  const advantage = { ...foul, since: s.tick, until: s.tick + TIMES.advantage }
  return emit({ ...next, advantage }, 'advantage', { slot: fouled, team, u, v })
}

/**
 * See how an advantage is going: called back, over, or still open. Only a goal
 * makes up for a penalty.
 * @param {boolean} goingIn  whether a shot is still on its way in
 */
export function ruleAdvantage(s, field, goingIn) {
  const a = s.advantage
  if (!a) return s
  const owner = s.players[s.owner]
  if (owner && owner.team !== a.team) return award(s, field, a)
  // A shot since is the advantage taken, except where a penalty was due.
  const shot = s.touches.some((t) => t.team === a.team && t.kind === 'shot' && t.tick > a.since)
  if (shot && !penal(s, field, a)) return { ...s, advantage: null }
  const due = penal(s, field, a)
  if (s.tick < a.until || (due && goingIn)) return s
  return !due && keeps(s, a.team) ? { ...s, advantage: null } : award(s, field, a)
}

/** An indirect free kick where the offside player was. */
export function ruleOffside(s, field) {
  const { slot, u, v, at } = s.offence
  const { team } = s.players[slot]
  const next = { ...s, offence: null, offside: [] }
  // Losing it that way brings back a foul still being played on.
  if (next.advantage?.team === team) return award(next, field, next.advantage)
  // The event is on the line, for a screen to draw it there.
  const told = emit(next, 'offside', { slot, team, u: at ?? u, v })
  return setRestart(told, { kind: 'freekick', team: 1 - team, u, v, indirect: true })
}
