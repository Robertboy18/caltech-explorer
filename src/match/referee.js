// Rulings, phases and the clock.
//
// The referee owns phase, until, period, played, added, sides, score, goals,
// taken and advantage. Stoppages are opened with setRestart (restarts.js).
// Every whistle raises epoch. Fouls and offside are ruled in rulings.js, cards
// and the sin bin are in cards.js, and the kicks after a draw in shootout.js.
//
// A match is two halves unless s.opts.halves is 1. A draw that needs a winner
// (s.opts.decider) has two more periods of TIMES.extraTime, then the shootout.
// While someone has the ball the referee keeps the tick of their touch current,
// so 'untouched' means nobody has had it since.
import { TIMES, ticks } from './config.js'
import { court } from './court.js'
import { book, serve } from './cards.js'
import { emit, release } from './edit.js'
import { crossing, isGoal } from './lines.js'
import { challenger, dribbled, offenceBy } from './offside.js'
import { setRestart, struck } from './restarts.js'
import { award, penal, ruleAdvantage, ruleFoul, ruleOffside } from './rulings.js'
import { shootoutReferee, startShootout } from './shootout.js'
import { halt } from './stoppage.js'
import { ballRadius } from '../gameplay/soccer.js'

const minute = ticks(60)
// The restarts that may score straight into the other goal.
const direct = ['kickoff', 'corner', 'goalkick', 'freekick', 'penalty']
// A deflection by these leaves a shot the shooter's goal.
const deflections = ['save', 'block']
// Slower than this toward goal, a shot no longer holds the whistle.
const spent = 1
// How wide of a post a shot still counts as heading for goal.
const nearPost = 0.5

const clamp = (x, half) => Math.max(-half, Math.min(half, x))
const finite = (ball) => Object.values(ball).every(Number.isFinite)
/** The team whose goal is at the end with this sign of u. */
const defends = (s, end) => (s.sides[0] === end ? 1 : 0)

/**
 * Leave the lobby: phase 'countdown'.
 * @param {import('./state.js').MatchState} s
 * @returns {import('./state.js').MatchState}
 */
export function start(s) {
  if (s.phase !== 'lobby') return s
  return { ...s, phase: 'countdown', until: s.tick + TIMES.countdown, epoch: s.epoch + 1 }
}

const kickoff = (s, team) => setRestart(s, { kind: 'kickoff', team, u: 0, v: 0 })
// Team 0 starts the odd periods, team 1 the even ones.
const opening = (s) => kickoff(s, (s.period - 1) % 2)

const regulation = (s) => (s.opts.halves === 1 ? 1 : 2)

function endPeriod(s) {
  const last = regulation(s)
  const needsWinner = s.opts.decider && s.score[0] === s.score[1]
  // Both periods of extra time are played, whoever leads after the first.
  const more = s.period < last || (s.period === last && needsWinner) || s.period === last + 1
  if (!more && needsWinner) return startShootout(s)
  const phase = more ? 'halftime' : 'fulltime'
  return emit(halt(s, phase, TIMES[phase]), phase)
}

function nextPeriod(s) {
  const sides = [-s.sides[0], -s.sides[1]]
  return opening({ ...s, period: s.period + 1, sides, played: 0, added: 0 })
}

// A shot, or a penalty however it is kicked (restarts.js marks its touch).
const atGoal = (touch) => touch?.kind === 'shot' || Boolean(touch?.spot)

/** The strike a ball heading in is owed to, which a save or a block only delays. */
function strikeOf(s) {
  const [before, last] = [s.touches.at(-2), s.touches.at(-1)]
  if (deflections.includes(last?.kind) && atGoal(before) && before.team !== last.team) return before
  return atGoal(last) ? last : null
}

/** A shot still on its way into the goal its side attacks. */
function shooting(s, field) {
  const strike = strikeOf(s)
  if (s.phase !== 'live' || s.owner >= 0 || !strike) return false
  const end = s.sides[strike.team], { u, v, du, dv } = s.ball
  const toward = end * du, left = field.halfLength - end * u
  return toward > spent && left >= -ballRadius && Math.abs(v + dv * (left / toward)) <= field.goalHalf + nearPost
}

const length = (s) => (s.period > regulation(s) ? TIMES.extraTime : s.opts.minutes * minute)
const timeUp = (s) => s.played >= length(s) + s.added

/** Blow for the period once its time is gone and nothing is left to finish. */
function whistle(s, field) {
  if (!timeUp(s)) return s
  const waiting = s.restart?.kind === 'penalty' || s.advantage || shooting(s, field)
  if (waiting && s.played < length(s) + s.added + TIMES.endCap) return s
  return endPeriod(s)
}

// The clock waits for the first kickoff of a period, and runs from then on.
function tickClock(s) {
  if (s.restart?.kind === 'kickoff' && !s.played) return s
  return { ...s, played: s.played + 1 }
}

/** A carried ball cannot leave an arena, except through a goal mouth. */
function walled(s, field) {
  if (!s.opts.walls || s.owner < 0) return s
  const { u, v, h } = s.ball
  const mouth = Math.abs(v) < field.goalHalf && h < field.goalHeight
  const inU = mouth ? u : clamp(u, field.halfLength - ballRadius)
  const inV = clamp(v, field.halfWidth - ballRadius)
  return inU === u && inV === v ? s : { ...s, ball: { ...s.ball, u: inU, v: inV } }
}

function touchesUpToDate(s) {
  const touch = s.touches.at(-1)
  if (s.owner < 0 || touch?.slot !== s.owner) return s
  return dribbled({ ...s, touches: [...s.touches.slice(0, -1), { ...touch, tick: s.tick }] })
}

// An attacking free kick is not taken from on top of the goal line.
function freeKick(s, field, team, u, v) {
  const end = s.sides[team]
  const along = Math.min(end * u, field.halfLength - field.boxDepth / 3)
  return setRestart(s, { kind: 'freekick', team, u: end * along, v, indirect: true })
}

/**
 * The taker's double touch, and the end of a restart's "direct" state. Touches
 * are cleared when a restart opens, so the first one is the taking touch.
 */
function afterRestart(s, field) {
  const { taken, touches } = s
  if (!taken) return s
  if (touches.some((t) => t.slot !== taken.slot)) return { ...s, taken: null }
  if (touches.length < 2) return s
  const told = emit(s, 'double', { slot: taken.slot, team: taken.team })
  return freeKick(told, field, 1 - taken.team, s.ball.u, s.ball.v)
}

/** Who put it in: the last to have it, unless it only deflected a shot. */
function scorer(s, team) {
  const [shot, last] = [s.touches.at(-2), s.touches.at(-1)]
  if (!last) return -1
  const deflected = deflections.includes(last.kind) && last.team !== team &&
    shot?.kind === 'shot' && shot.team === team
  return (deflected ? shot : last).slot
}

/** The play before this period began. */
function earlier(s) {
  const last = regulation(s), half = s.opts.minutes * minute
  return s.period <= last ? (s.period - 1) * half : last * half + (s.period - last - 1) * TIMES.extraTime
}

function goal(s, team) {
  const slot = scorer(s, team)
  const entry = {
    team, slot, own: slot >= 0 && s.players[slot].team !== team,
    minute: Math.floor((earlier(s) + s.played) / minute) + 1,
  }
  const scored = {
    ...release(s), phase: 'goal', until: s.tick + TIMES.celebration, added: s.added + TIMES.celebration,
    score: s.score.map((n, t) => (t === team ? n + 1 : n)), goals: [...s.goals, entry], taken: null,
    offside: [], advantage: null,
  }
  return book(emit(scored, 'goal', { slot, team }))
}

/** A restart sent straight into a goal it may not score in. */
function disallowed(s, field, end, v) {
  const defender = defends(s, end), attacker = 1 - defender
  if (s.taken.team === attacker) return setRestart(s, {
    kind: 'goalkick', team: defender, u: end * (field.halfLength - field.boxDepth / 3), v: 0,
  })
  // Into the taker's own goal. An arena has no corners.
  if (s.opts.walls) return freeKick(s, field, attacker, end * (field.halfLength - field.boxDepth), 0)
  const side = Math.sign(v) || 1
  return setRestart(s, {
    kind: 'corner', team: attacker,
    u: end * (field.halfLength - ballRadius), v: side * (field.halfWidth - ballRadius),
  })
}

function intoGoal(s, field, { end, v }) {
  const team = 1 - defends(s, end), { taken } = s
  if (!taken) return goal(s, team)
  const allowed = team === taken.team && !taken.indirect && direct.includes(taken.kind)
  return allowed ? goal(s, team) : disallowed(s, field, end, v)
}

/** Throw-in, corner or goal kick, against whoever touched it last. */
function outOfPlay(s, field, { axis, end, u, v }) {
  const last = s.owner >= 0 ? s.players[s.owner].team : s.touches.at(-1)?.team
  if (axis === 'v') return setRestart(s, {
    kind: 'throwin', team: last === 0 ? 1 : 0, u, v: end * field.halfWidth,
  })
  const defender = defends(s, end)
  if (last === defender) return setRestart(s, {
    kind: 'corner', team: 1 - defender,
    u: end * (field.halfLength - ballRadius), v: (Math.sign(v) || 1) * (field.halfWidth - ballRadius),
  })
  return setRestart(s, {
    kind: 'goalkick', team: defender, u: end * (field.halfLength - field.boxDepth / 3), v: 0,
  })
}

function lines(s, field, before) {
  const out = crossing(field, finite(before) ? before : s.ball, s.ball)
  if (!out) return s
  if (isGoal(field, out)) return intoGoal(s, field, out)
  return s.opts.walls ? s : outOfPlay(s, field, out)
}

/** A dropped ball, to the side that touched it last. */
function drop(s, at) {
  const { u, v } = Number.isFinite(at.u) && Number.isFinite(at.v) ? at : { u: 0, v: 0 }
  return setRestart(s, { kind: 'drop', team: s.touches.at(-1)?.team ?? 0, u, v })
}

function untouched(s) {
  const touch = s.touches.at(-1)
  return s.owner < 0 && Boolean(touch) && s.tick - touch.tick >= TIMES.dropped
}

/** Fouls and offside of this tick, which may stop play. */
function offences(s, field) {
  let next = s.foul ? ruleFoul(s, field, shooting(s, field)) : s
  if (next.phase !== 'live') return next
  if (!next.offence) {
    const slot = challenger(next)
    if (slot >= 0) next = { ...next, offence: offenceBy(next, slot) }
  }
  return next.offence ? ruleOffside(next, field) : next
}

/**
 * Lines, except that what goes against a side playing on is called back. A
 * penalty waiting on a shot is given unless that goes in.
 */
function bounds(s, field, before) {
  const next = lines(s, field, before)
  if (!s.advantage || next === s) return next
  const offenders = 1 - s.advantage.team
  const lost = next.phase === 'goal'
    ? next.goals.at(-1).team === offenders
    : penal(s, field, s.advantage) || next.restart?.team === offenders
  return lost ? award(s, field, s.advantage) : next
}

// What to check, in turn, for as long as play goes on.
const checks = [
  offences,
  afterRestart,
  bounds,
  (s, field) => ruleAdvantage(s, field, shooting(s, field)),
  (s) => (untouched(s) ? drop(s, s.ball) : s),
]

function live(s, field, before) {
  if (!finite(s.ball)) return drop(s, before)
  let next = touchesUpToDate(walled(s, field))
  for (const check of checks) if (next.phase === 'live') next = check(next, field, before)
  return next.phase === 'live' ? whistle(next, field) : next
}

/**
 * Rule at once on a live ball that has just flown from one point to s.ball,
 * without moving the clock. For a late kick, between ticks.
 * @param {import('./state.js').MatchState} s  phase 'live'
 * @param {{u:number, v:number, h:number}} from
 * @returns {import('./state.js').MatchState}
 */
export const ruleNow = (s, from) => live(s, court(s.pitch, s.format), from)

function celebrating(s) {
  if (s.tick < s.until) return s
  // goals.at(-1).team scored, so the other side kicks off.
  return timeUp(s) ? endPeriod(s) : kickoff(s, 1 - s.goals.at(-1).team)
}

/**
 * Rule on the tick just played, comparing the ball before it with s.ball so no
 * crossing is missed.
 * @param {import('./state.js').MatchState} s
 * @param {{u:number, v:number, h:number}} before
 * @returns {import('./state.js').MatchState}
 */
export function referee(given, before) {
  const s = serve(given)
  if (s.shootout) return shootoutReferee(s, before)
  if (s.phase === 'countdown') return s.tick < s.until ? s : opening(s)
  if (s.phase === 'halftime') return s.tick < s.until ? s : nextPeriod(s)
  if (!['restart', 'live', 'goal'].includes(s.phase)) return s
  const timed = tickClock(s)
  if (timed.phase === 'goal') return celebrating(timed)
  const field = court(s.pitch, s.format)
  if (timed.phase === 'live') return live(timed, field, before)
  const playing = struck(timed)
  return playing ? live(playing, field, before) : whistle(timed, field)
}
