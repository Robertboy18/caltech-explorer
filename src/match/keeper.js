// The CPU keeper. Holds the angle, dives, catches or parries, comes for loose
// balls in its box and gets rid of the ball to the safest mate. Hands only in
// its own box, and not for a team mate's deliberate kick. Called by cpu() for
// each CPU keeper.
import { REACH, SPEED, TIMES, ticks } from './config.js'
import { court, inBox } from './court.js'
import { formation } from './state.js'
import { addTouch, draw, emit, mayKick, release, setOwner, setPlayer } from './edit.js'
import { ballRadius } from '../gameplay/soccer.js'
import { clamp, gap, unit, teamOf, openness, clearAhead, isOff, levelOf, keepingOf } from './cpuSense.js'
import { stand, approach, fetch, dart } from './cpuMove.js'
import { options, kickAt } from './cpuBall.js'
import { laneSafe, passSpeedFor } from './kicks.js'
import { threat, meets, catchable, parried } from './keeperShot.js'

const offLine = 1
// The goal the levels' reach and dive are set for, half its width. A keeper
// covers more of a wider one and less of a narrower one.
const usualGoal = 2.4

/** What a keeper's reach and dive are multiplied by in this format's goal. */
function sizeOf(s, field, p) {
  const share = field.goalHalf / usualGoal
  const manned = (mine) => s.players.some((q) => (q.team === p.team) === mine && q.human !== null)
  const own = manned(true), shotAt = manned(false) && !own
  if (share === 1) return 1
  if (share > 1) return shotAt ? share : own ? 1 + (share - 1) / 2 : 1
  // In a narrow goal only the keeper people shoot at is scaled right down.
  return shotAt ? share * 0.95 : 1.07
}
// No keeper is the same twice: how far his reach and spring vary by the shot.
const form = 0.5

/** His share of his usual reach for the shot he has read, else the whole. */
const formOn = (s, p) => (p.think?.shot === s.epoch ? p.think.form ?? 1 : 1)

// The least he stands off his line, and how far goal side of a near ball.
const onLine = 0.3, ahead = 1.2
// A ball this near the line has him covering the side it is on.
const close = 4.5, hug = 0.6
// How much nearer than any rival he must be to a loose ball to go for it.
const first = 0.5
// A roll needs nobody this near its way out to stick a foot in.
const rollRoom = 4, rollWidth = 1.2
// A ball above this is harder to get a hand to.
const high = 1.4, highLoss = 0.15
const hands = { forward: 0.4, height: 1 }
// A save made without a dive still shows him reaching for a ball this far to
// the side, for so long, already this far into the movement.
const aside = 0.4, shown = ticks(0.4), begun = ticks(0.1)
const settle = ticks(0.7)
// Where a guessing keeper goes, inside the post and how high, and for how long.
const guessInside = 0.6, guessHeight = 0.5, committed = ticks(0.6), stays = 0.3
const kicks = ['shot', 'pass', 'lob', 'throw']
// How long an attacker may have it at his feet before the keeper can have it,
// and how much further than his set reach he can throw himself at it.
const dwell = ticks(0.3), lunge = 0.35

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
  // Never out past the ball, and close in he stands on its side of the goal.
  const depth = Math.min(out, Math.max(onLine, away - ahead))
  const across = away < close ? Math.max(depth / away, hug) : depth / away
  return { u: line - end * depth, v: clamp(s.ball.v * across, -reach, reach) }
}

/** Where to stand or run, and how fast. */
function goal(s, field, p) {
  // Ends swap after the break, and the other goal is a long run.
  if (s.phase === 'halftime' || s.restart?.kind === 'kickoff') {
    const dir = s.phase === 'halftime' ? -s.sides[p.team] : s.sides[p.team]
    return [formation(field, dir)[0], SPEED.sprint]
  }
  const end = endOf(s, p)
  if (s.restart?.kind === 'penalty' && s.restart.team !== p.team)
    return [{ u: end * field.halfLength, v: 0 }, SPEED.jog]
  if (s.phase !== 'live') return [angle(s, field, p), SPEED.jog]
  const spring = keepingOf(s, p.team).dive * sizeOf(s, field, p) * formOn(s, p)
  if (p.dive && p.think?.save === s.epoch) return [p.dive, Math.min(SPEED.dive, spring)]
  const owner = s.players[s.owner]
  const inside = inBox(field, end, s.ball.u, s.ball.v)
  // Narrow the angle on an opponent coming through.
  if (owner && owner.team !== p.team && inside)
    return [angle(s, field, p, clamp(Math.abs(end * field.halfLength - s.ball.u) * 0.3, offLine, 1.8)), SPEED.sprint]
  const rivals = teamOf(s, 1 - p.team)
  // Only for a ball he is sure to reach first: beaten to it, he is stranded.
  if (!owner && inside && !ownKick(s, p) && s.ball.h < 2.4 && gap(p, s.ball) < openness(s.ball, rivals) - first)
    return [{ u: s.ball.u + s.ball.du * 0.2, v: s.ball.v + s.ball.dv * 0.2 }, SPEED.sprint]
  return [angle(s, field, p), SPEED.jog]
}

/** A person's shot struck from under control is harder to read than any other. */
function unread(s, p) {
  const before = s.touches.at(-2), shot = s.touches.at(-1)
  const placed = shot?.kind === 'shot' && shot.team !== p.team && s.players[shot.slot].human !== null &&
    (!before || (before.slot === shot.slot && before.kind === 'trap'))
  return placed ? levelOf(s, p.team).fooled : 1
}

/**
 * A penalty is too quick to read: as it is struck he goes the right way as
 * often as his level allows, and else stands his ground or goes the other.
 */
function guess(s, field, slot) {
  const p = s.players[slot]
  const [luck, next] = draw(s)
  const right = keepingOf(s, p.team).guess
  const way = luck < right ? 1 : luck < right + stays ? 0 : -1
  const v = (Math.sign(s.ball.dv) || 1) * way * (field.goalHalf - guessInside)
  return setPlayer(next, slot, {
    think: { ...p.think, shot: s.epoch, save: s.epoch, form: 1 },
    dive: { start: s.tick, until: s.tick + committed, u: p.u, v, h: guessHeight },
  })
}

// Struck from the spot, and nobody else has touched it yet.
const fromSpot = (s) => s.taken?.kind === 'penalty' && s.touches.length === 1

/** Look once at each new kick, and dive when the reaction time is up. */
function watch(s, field, slot) {
  const p = s.players[slot]
  const dive = p.dive && s.tick >= p.dive.until ? null : p.dive
  const tidy = dive === p.dive ? s : setPlayer(s, slot, { dive })
  if (s.owner >= 0 || p.think?.shot === s.epoch) return tidy
  if (fromSpot(s)) return guess(tidy, field, slot)
  const struck = s.touches.at(-1)?.tick ?? 0
  if (s.tick < struck + keepingOf(s, p.team).sight) return tidy
  const end = endOf(s, p)
  const coming = threat(s.ball, field, end, p.u)
  if (!coming) return setPlayer(tidy, slot, { think: { ...p.think, shot: s.epoch, form: 1 } })
  const [luck, once] = draw(tidy)
  const think = { ...p.think, shot: s.epoch, form: (1 + (luck - 0.5) * form) * unread(s, p) }
  const [chance, next] = draw(once)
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
  const reacted = s.tick >= (s.touches.at(-1)?.tick ?? 0) + keepingOf(s, p.team).sight
  const arm = keepingOf(s, p.team).reach * sizeOf(s, field, p) * formOn(s, p) - (s.ball.h > high ? highLoss : 0)
  // Set and facing it, he is bigger than a passing body.
  const set = keepingOf(s, p.team).set * sizeOf(s, field, p)
  if (!meets(p, s.ball, reacted ? arm : set)) return s
  const seen = reaching(s, slot)
  return catchable(s.ball, keepingOf(s, p.team).hold) ? caught(seen, slot) : parry(seen, field, slot)
}

/** So that a ball is never pushed away by nothing, he is seen reaching for it. */
function reaching(s, slot) {
  const p = s.players[slot]
  if (p.dive || Math.abs(s.ball.v - p.v) < aside) return s
  const dive = { start: s.tick - begun, until: s.tick + shown, u: p.u, v: s.ball.v, h: s.ball.h }
  return setPlayer(s, slot, { dive })
}

/** Go down on the ball at the feet of someone who has brought it too close. */
function smother(s, field, slot) {
  const p = s.players[slot], owner = s.players[s.owner]
  if (!owner || owner.team === p.team || s.hands || s.tick < p.stun) return s
  if (s.tick - s.ownedAt < dwell || s.ball.h > high) return s
  if (!inBox(field, endOf(s, p), s.ball.u, s.ball.v)) return s
  return gap(p, s.ball) <= keepingOf(s, p.team).set * sizeOf(s, field, p) + lunge ? caught(s, slot) : s
}

/** A person on his side asking for it. */
const caller = (s, p) =>
  teamOf(s, p.team).find((m) => m !== p && m.human !== null && s.tick < m.callUntil)

const rollable = (s, p, to) =>
  clearAhead(s, p, unit(to.u - p.u, to.v - p.v), rollRoom, rollWidth)

/** Whether no person on the other side could sprint across a roll to there. */
function beyondReach(s, p, to) {
  const d = gap(p, to), [u, v] = unit(to.u - p.u, to.v - p.v)
  return teamOf(s, 1 - p.team).every((q) => {
    if (q.human === null) return true
    const along = (q.u - p.u) * u + (q.v - p.v) * v
    // A roll runs on past the one it was meant for.
    if (along < 0 || along > d + 4) return true
    return Math.abs((q.u - p.u) * v - (q.v - p.v) * u) > (SPEED.sprint * along) / passSpeedFor(d) + 1
  })
}

/** The first of these kicks he will make, else s. */
const firstOf = (s, p, tries) =>
  tries.reduce((out, [kind, to]) => (out === s && to ? kickAt(s, p.slot, kind, to, 0.6) : out), s)

// A clearance rises over a head only after a couple of metres.
const riseRoom = 3.5, riseWidth = 1.1, clearance = 11
// A thrown ball runs on after it lands, so it is aimed short.
const short = 0.65, longest = 10

/** Where to aim a throw so that its run ends about there. */
function shortOf(p, to) {
  const d = gap(p, to), share = Math.min(d * short, longest) / (d || 1)
  return { u: p.u + (to.u - p.u) * share, v: p.v + (to.v - p.v) * share }
}
// Turns from straight upfield to try for a clearance, straightest first.
const fan = [0, 0.45, -0.45, 0.9, -0.9, 1.25, -1.25]

const liftable = (s, p, to) =>
  clearAhead(s, p, unit(to.u - p.u, to.v - p.v), riseRoom, riseWidth)

/** The straightest way upfield with nobody in front of it, else straight. */
function away(s, p) {
  const at = (turn) => ({
    u: p.u + s.sides[p.team] * Math.cos(turn) * clearance, v: p.v * 0.5 + Math.sin(turn) * clearance,
  })
  return at(fan.find((turn) => liftable(s, p, at(turn))) ?? 0)
}

/** Nothing safe and no more waiting: over them to a mate, else clear it. */
function clearOut(s, field, p, best) {
  const mate = best?.mate
  const upfield = away(s, p)
  return firstOf(s, p, [
    ['pass', mate && rollable(s, p, mate) && beyondReach(s, p, mate) ? mate : null],
    ['lob', mate && liftable(s, p, mate) && openness(mate, teamOf(s, 1 - p.team)) > 3 ? shortOf(p, mate) : null],
    ['lob', shortOf(p, upfield)], ['pass', upfield], ['pass', mate],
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
  const choices = options(s, field, p)
  const best = choices.find((c) => c.safe && rollable(s, p, c.mate) && beyondReach(s, p, c.mate)) ?? choices[0]
  // kickAt returns s for a ball it will not play toward its own goal.
  const open = best?.safe && best.d < 20 && rollable(s, p, best.mate) && beyondReach(s, p, best.mate)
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
  const moved = target === now.dive ? dart(now, target, speed) : approach(seen, field, now, target, speed)
  const { u, v } = moved
  // Diving or waiting, he keeps his eyes on the ball.
  const [fu, fv] = unit(seen.ball.u - u, seen.ball.v - v, [moved.fu, moved.fv])
  const next = setPlayer(seen, slot, { ...moved, fu, fv })
  return next.phase === 'live' ? stop(smother(next, field, slot), field, slot) : next
}
