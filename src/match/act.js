// A player's request: validation, buffering and lag compensation.
//
// Hosts call it between ticks. A kick goes through launch (kicks.js), or waits
// in players[slot].buffered for TIMES.buffer. tackle and slide set
// players[slot].lunge; call sets callUntil. Accepted actions set s.ack[slot]
// to action.n, refused ones s.nak[slot]; a waiting kick gets its answer from
// fireBuffered. Lag compensation kicks the ball where the player saw it and
// flies it on to the present; a line it crosses on the way is ruled here, on
// the path it took, never against where the ball was before the press.
import { FOULS, KINDS, TIMES, ticks } from './config.js'
import { court } from './court.js'
import { stepBall } from './ball.js'
import { emit, mayKick, setPlayer } from './edit.js'
import { inReach, launch } from './kicks.js'
import { judgedAt } from './offside.js'
import { ruleNow } from './referee.js'
import { ballRadius } from '../gameplay/soccer.js'

// How old a press may claim to be, and what the ball it saw must be. It cannot
// claim to be newer than now.
const back = ticks(0.25)
// How far back a tackle's victim is looked for (150 ms), and the furthest a
// runner gets in that: any further is a jump to a new place.
const victimBack = ticks(0.15), strayed = 2
// The furthest one gets in the time a press may be old.
const ranOn = 3
const rewindReach = 2, rewindHeight = 1.6
const strikes = ['shot', 'pass', 'lob', 'throw']

const wellFormed = (a) => Boolean(a) && KINDS.includes(a.kind) &&
  [a.fu, a.fv, a.power, a.at].every(Number.isFinite) &&
  a.power >= 0 && a.power <= 1 && Number.isInteger(a.n) && a.n > 0

const accept = (s, slot, { n }) => ({ state: { ...s, ack: { ...s.ack, [slot]: n } }, ok: true })
const refuse = (s, slot, { n }) => ({ state: { ...s, nak: { ...s.nak, [slot]: n } }, ok: false })

function call(s, slot, action) {
  if (s.phase === 'lobby' || s.phase === 'fulltime') return refuse(s, slot, action)
  const { team, u, v } = s.players[slot]
  const { callUntil } = s.players[slot]
  // Asking again at once is heard, but not announced.
  if (callUntil && s.tick < callUntil - TIMES.call + TIMES.callGap) return accept(s, slot, action)
  const calling = setPlayer(s, slot, { callUntil: s.tick + TIMES.call })
  return accept(emit(calling, 'call', { slot, team, u, v }), slot, action)
}

/**
 * How far each opponent was, when the tackler saw them, from where they are
 * now: {slot: [du, dv]}, else null. Solo has no history and needs none.
 */
function seenShift(s, slot, { at }, history) {
  const then = Math.max(s.tick - victimBack, Math.min(s.tick, Math.round(at)))
  const seen = history.findLast((frame) => frame.tick <= then)
  if (!seen?.players || seen.tick < s.tick - victimBack) return null
  const { team } = s.players[slot]
  const moved = s.players.filter((q) => q.team !== team && seen.players[q.slot])
    .map((q) => [q.slot, [seen.players[q.slot][0] - q.u, seen.players[q.slot][1] - q.v]])
    .filter(([, [du, dv]]) => (du || dv) && Math.hypot(du, dv) <= strayed)
  return moved.length ? Object.fromEntries(moved) : null
}

/** Begin a tackle. What it hits is for the referee. */
function lunge(s, slot, action, history) {
  const p = s.players[slot]
  const busy = s.tick < p.tackleCool || s.tick < p.stun || (p.lunge && s.tick < p.lunge.until)
  if (s.phase !== 'live' || s.shootout || s.owner === slot || busy) return refuse(s, slot, action)
  const length = Math.hypot(action.fu, action.fv)
  const [fu, fv] = length > 1e-6 ? [action.fu / length, action.fv / length] : [p.fu, p.fv]
  const long = action.kind === 'slide' ? TIMES.slide : TIMES.lunge
  const shift = seenShift(s, slot, action, history)
  const started = setPlayer(s, slot, {
    lunge: {
      kind: action.kind, start: s.tick, until: s.tick + long, fu, fv, hit: false,
      ...(Math.hypot(p.du, p.dv) > FOULS.sprint && { sprint: true }),
      ...(shift && { shift }),
    },
    tackleCool: s.tick + TIMES.tackleCooldown,
  })
  return accept(emit(started, action.kind, { slot, team: p.team, u: p.u, v: p.v }), slot, action)
}

/** Whether someone else struck this ball after the player last saw it. */
function beaten(s, slot, seen, at) {
  const touch = s.touches.at(-1)
  return Boolean(seen) && seen.epoch !== s.epoch &&
    touch !== undefined && touch.slot !== slot && touch.tick >= at && strikes.includes(touch.kind)
}

/** Whether the loose ball the player saw can still be given to them. */
function rewindable(s, slot, seen) {
  if (!seen || seen.tick >= s.tick || seen.epoch !== s.epoch) return false
  if (s.owner >= 0 || seen.owner >= 0 || seen.ball.h >= rewindHeight) return false
  const p = s.players[slot]
  return Math.hypot(p.u - seen.ball.u, p.v - seen.ball.v) <= rewindReach
}

const beyond = (field, ball) => Math.abs(ball.u) > field.halfLength + ballRadius ||
  Math.abs(ball.v) > field.halfWidth + ballRadius

/** A kick just made, its offside judged as the kicker saw the others. */
function asSeen(s, kicked, slot, seen) {
  if (!seen?.players) return kicked
  const players = s.players.map((p, i) => {
    const was = seen.players[i]
    return was && Math.hypot(was[0] - p.u, was[1] - p.v) <= ranOn ? { ...p, u: was[0], v: was[1] } : p
  })
  return judgedAt(kicked, slot, { ...s, players, ball: seen.ball })
}

/** Kick the ball where it was, then fly it forward to the present. */
function rewound(s, slot, action, seen) {
  const field = court(s.pitch, s.format)
  const kicked = asSeen(s, launch({ ...s, ball: { ...seen.ball } }, slot, action), slot, seen)
  let ball = kicked.ball
  for (let tick = seen.tick; tick < s.tick; tick++) {
    const on = stepBall(ball, field, s.opts.walls).ball
    if (beyond(field, on)) return ruleNow({ ...kicked, ball: on }, ball)
    ball = on
  }
  return { ...kicked, ball }
}

/** Hold the press until the ball arrives. */
function wait(s, slot, { kind, fu, fv, power, n, at }) {
  const buffered = { action: { kind, fu, fv, power, n, at }, until: s.tick + TIMES.buffer }
  return { state: setPlayer(s, slot, { buffered }), ok: true }
}

function kick(s, slot, action, history) {
  if (s.phase !== 'live' && s.phase !== 'restart') return refuse(s, slot, action)
  if (!mayKick(s, slot)) return wait(s, slot, action)
  const at = Math.max(s.tick - back, Math.min(s.tick, Math.round(action.at)))
  const seen = history.findLast((frame) => frame.tick <= at) ?? history[0]
  const struck = () => accept(asSeen(s, launch(s, slot, action), slot, seen), slot, action)
  // With the ball, or taking the restart, there is no ball to compare.
  if (s.owner === slot || s.phase === 'restart') return struck()
  if (inReach(s, slot)) return beaten(s, slot, seen, at) ? refuse(s, slot, action) : struck()
  if (rewindable(s, slot, seen)) return accept(rewound(s, slot, action, seen), slot, action)
  return wait(s, slot, action)
}

/**
 * @param {import('./state.js').MatchState} s
 * @param {number} slot
 * @param {import('./state.js').Action} action
 * @param {import('./state.js').Frame[]} [history]  may be empty (solo)
 * @returns {{state:import('./state.js').MatchState, ok:boolean}} ok also for a
 *   buffered kick
 */
export function act(s, slot, action, history = []) {
  if (!Number.isInteger(slot) || !s.players[slot] || !wellFormed(action)) return { state: s, ok: false }
  if (s.tick < s.players[slot].offUntil) return refuse(s, slot, action)
  if (action.kind === 'call') return call(s, slot, action)
  if (action.kind === 'tackle' || action.kind === 'slide') return lunge(s, slot, action, history)
  return kick(s, slot, action, history)
}
