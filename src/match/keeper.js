// The CPU keeper. Holds the angle, dives, catches or parries, comes for loose
// balls in its box and gets rid of the ball to the safest mate. Hands only in
// its own box, and not for a team mate's deliberate kick. Called by cpu() for
// each CPU keeper.
import { REACH, SPEED, TIMES, ticks } from './config.js'
import { court, inBox } from './court.js'
import { addTouch, draw, emit, mayKick, release, setOwner, setPlayer } from './edit.js'
import { ballRadius } from '../soccer.js'
import { clamp, gap, unit, teamOf, openness, clearAhead, isOff, levelOf } from './cpuSense.js'
import { stand, approach, fetch } from './cpuMove.js'
import { options, kickAt } from './cpuBall.js'
import { laneSafe, passSpeedFor } from './kicks.js'
import { threat, meets, catchable, parried } from './keeperShot.js'

const offLine = 1
// A roll needs nobody this near its way out to stick a foot in.
const rollRoom = 4, rollWidth = 1.2
// A ball above this is harder to get a hand to.
const high = 1.4, highLoss = 0.15
const hands = { forward: 0.4, height: 1 }
const settle = ticks(0.7)
const kicks = ['shot', 'pass', 'lob', 'throw']

// The sign of u at the goal a keeper guards.
const endOf = (s, p) => -s.sides[p.team]

// The last touch, not counting his own stopping it with his feet.
const sent = (s, p) => s.touches.findLast((t) => !(t.slot === p.slot && t.kind === 'trap'))

/** A team mate kicked or threw it to him. */
function backPass(s, p) {
  const touch = sent(s, p)
  return Boolean(touch) && touch.team === p.team && kicks.includes(touch.kind)
}

// He leaves his own kick for others: after a goal kick it would be a foul.
const ownKick = (s, p) => {
  const touch = s.touches.at(-1)
  return touch?.slot === p.slot && kicks.includes(touch.kind)
}

const mayHandle = (s, field, p) =>
  inBox(field, endOf(s, p), s.ball.u, s.ball.v) && !backPass(s, p)

/** Between the ball and the middle of the goal. */
function angle(s, field, p, out = offLine) {
  const end = endOf(s, p), line = end * field.halfLength
  const away = Math.max(1, Math.abs(line - s.ball.u))
  const reach = field.goalHalf * 0.8
  return { u: line - end * out, v: clamp((s.ball.v * out) / away, -reach, reach) }
}

/** Where to stand or run, and how fast. */
function goal(s, field, p) {
  const end = endOf(s, p)
  if (s.restart?.kind === 'penalty' && s.restart.team !== p.team)
    return [{ u: end * field.halfLength, v: 0 }, SPEED.jog]
  if (s.phase !== 'live') return [angle(s, field, p), SPEED.jog]
  if (p.dive && p.think?.save === s.epoch) return [p.dive, SPEED.dive]
  const owner = s.players[s.owner]
  const inside = inBox(field, end, s.ball.u, s.ball.v)
  // Narrow the angle on an opponent coming through.
  if (owner && owner.team !== p.team && inside)
    return [angle(s, field, p, Math.min(4, Math.abs(end * field.halfLength - s.ball.u) / 2)), SPEED.sprint]
  const rivals = teamOf(s, 1 - p.team)
  if (!owner && inside && !ownKick(s, p) && s.ball.h < 2.4 && gap(p, s.ball) < openness(s.ball, rivals) + 1)
    return [{ u: s.ball.u + s.ball.du * 0.2, v: s.ball.v + s.ball.dv * 0.2 }, SPEED.sprint]
  return [angle(s, field, p), SPEED.jog]
}

/** Look once at each new kick, and dive when the reaction time is up. */
function watch(s, field, slot) {
  const p = s.players[slot]
  const dive = p.dive && s.tick >= p.dive.until ? null : p.dive
  const tidy = dive === p.dive ? s : setPlayer(s, slot, { dive })
  if (s.owner >= 0 || p.think?.shot === s.epoch) return tidy
  const struck = s.touches.at(-1)?.tick ?? 0
  if (s.tick < struck + levelOf(s, p.team).sight) return tidy
  const end = endOf(s, p)
  const coming = threat(s.ball, field, end, p.u)
  const think = { ...p.think, shot: s.epoch }
  if (!coming) return setPlayer(tidy, slot, { think })
  const [chance, next] = draw(tidy)
  const v = clamp(coming.v + (chance * 2 - 1) * levelOf(s, p.team).noise * 2, -field.goalHalf, field.goalHalf)
  const needed = Math.abs(v - p.v) > 0.5 || coming.h > 1.4
  return setPlayer(next, slot, {
    think: needed ? { ...think, save: s.epoch } : think,
    dive: needed
      ? { start: s.tick, until: s.tick + coming.ticks + ticks(0.3), u: p.u, v, h: coming.h }
      : dive,
  })
}

/** The ball as it sits in the hands, never carried over a line. */
function held(field, p) {
  const inside = (x, half) => clamp(x, ballRadius - half, half - ballRadius)
  return {
    u: inside(p.u + p.fu * hands.forward, field.halfLength),
    v: inside(p.v + p.fv * hands.forward, field.halfWidth),
    h: hands.height, du: p.du, dv: p.dv, dh: 0,
  }
}

function caught(s, slot) {
  const p = s.players[slot]
  const owned = setOwner(s, slot, 'catch', true)
  const ball = held(court(s.pitch, s.format), p)
  return emit({ ...owned, ball }, 'catch', { slot, team: p.team, u: p.u, v: p.v })
}

function parry(s, field, slot) {
  const p = s.players[slot]
  const [chance, next] = draw(s)
  const ball = parried(s.ball, p, field, endOf(s, p), chance)
  const touched = addTouch(release({ ...next, ball }), slot, 'save')
  const cooled = setPlayer(touched, slot, { cool: s.tick + TIMES.cooldown })
  return emit(cooled, 'save', { slot, team: p.team, u: ball.u, v: ball.v })
}

/** Get hands to a loose ball in reach. */
function stop(s, field, slot) {
  const p = s.players[slot]
  if (s.owner >= 0 || s.tick < p.cool || s.tick < p.stun || !mayHandle(s, field, p)) return s
  // Nor catch his own goal kick.
  if (s.taken?.slot === slot) return s
  // Already wholly over the line is too late.
  if (endOf(s, p) * s.ball.u > field.halfLength + ballRadius) return s
  // Until he has reacted he stops only what hits him.
  const reacted = s.tick >= (s.touches.at(-1)?.tick ?? 0) + levelOf(s, p.team).sight
  const arm = levelOf(s, p.team).reach - (s.ball.h > high ? highLoss : 0)
  if (!meets(p, s.ball, reacted ? arm : REACH.body)) return s
  return catchable(s.ball, levelOf(s, p.team).hold) ? caught(s, slot) : parry(s, field, slot)
}

/** A person on his side asking for it. */
const caller = (s, p) =>
  teamOf(s, p.team).find((m) => m !== p && m.human !== null && s.tick < m.callUntil)

const rollable = (s, p, to) =>
  clearAhead(s, p, unit(to.u - p.u, to.v - p.v), rollRoom, rollWidth)

/** The first of these kicks he will make, else s. */
const firstOf = (s, p, tries) =>
  tries.reduce((out, [kind, to]) => (out === s && to ? kickAt(s, p.slot, kind, to, 0.6) : out), s)

/** Nothing safe and no more waiting: roll it if the way out is open, else over them. */
function clearOut(s, field, p, best) {
  const mate = best?.mate
  const upfield = { u: p.u + s.sides[p.team] * field.halfLength, v: p.v * 0.5 }
  return firstOf(s, p, [
    ['pass', mate && rollable(s, p, mate) ? mate : null], ['lob', mate], ['lob', upfield], ['pass', upfield],
  ])
}

/** Roll or throw it to a caller, else to the safest mate. */
function distribute(s, field, slot) {
  const p = s.players[slot]
  const waited = s.tick - s.ownedAt
  const { reaction } = levelOf(s, p.team)
  if (!mayKick(s, slot) || waited < (s.hands ? settle : reaction)) return s
  const overdue = waited >= TIMES.keeperHold - TIMES.think
  const called = caller(s, p)
  if (called) {
    const safe = rollable(s, p, called) &&
      laneSafe(p, called, teamOf(s, 1 - p.team), passSpeedFor(gap(p, called)))
    if (safe) return kickAt(s, slot, 'pass', called)
    if (!overdue) return s
  }
  const best = options(s, field, p)[0]
  // kickAt returns s for a ball it will not play toward its own goal.
  const open = best?.safe && best.d < 20 && rollable(s, p, best.mate)
  const passed = open ? kickAt(s, slot, 'pass', best.mate) : s
  // Wait a moment for someone to get free.
  if (passed !== s || (s.hands && !overdue)) return passed
  return clearOut(s, field, p, best)
}

/** The keeper with the ball: in the hands, at the feet, or picking it up. */
function carry(s, field, slot) {
  const p = s.players[slot]
  if (!s.hands && s.phase === 'live' && mayHandle(s, field, p)) return caught(s, slot)
  const [fu, fv] = unit(s.sides[p.team], -p.v / field.halfWidth)
  const turned = { ...stand(p), fu, fv, dive: null }
  const next = setPlayer(s, slot, turned)
  return distribute(s.hands ? { ...next, ball: held(field, turned) } : next, field, slot)
}

/**
 * @param {import('./state.js').MatchState} s
 * @param {number} slot
 * @returns {import('./state.js').MatchState}
 */
export function keeper(s, slot) {
  const p = s.players[slot]
  if (p.human !== null || isOff(s, p)) return s
  if (s.phase === 'lobby' || s.phase === 'fulltime') return s
  const field = court(s.pitch, s.format)
  if (s.restart?.taker === slot) return setPlayer(s, slot, fetch(s, field, p))
  if (s.owner === slot) return carry(s, field, slot)
  const seen = s.phase === 'live' ? watch(s, field, slot) : s
  const now = seen.players[slot]
  const [target, speed] = goal(seen, field, now)
  const moved = approach(seen, field, now, target, speed)
  const { u, v } = moved
  // Diving or waiting, he keeps his eyes on the ball.
  const [fu, fv] = unit(seen.ball.u - u, seen.ball.v - v, [moved.fu, moved.fv])
  const next = setPlayer(seen, slot, { ...moved, fu, fv })
  return next.phase === 'live' ? stop(next, field, slot) : next
}
