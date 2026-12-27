// Restart setup, keep-out and automatic taking.
//
// During a restart s.owner is -1 and the ball rests on the spot. CPU players
// never take one themselves: runRestart launches it (kicks.js) at the deadline,
// TIMES.autoTake away for a person. A CPU taker runs to the ball (cpu.js) and
// has TIMES.cpuTake, or longer if it is further off. Nobody is moved across the
// court by the sim: CPUs run out of the gap (cpuMove.js). Hosts move their own
// person to takerSpot(s) when a new restart names their slot as taker, and to
// players[slot] at kickoffs.
import { RESTARTS, SPEED, TIMES, ticks } from './config.js'
import { court, inBox } from './court.js'
import { emit, mayKick, release, setPlayer } from './edit.js'
import { launch } from './kicks.js'
import { spotOf } from './state.js'
import { ballRadius } from '../soccer.js'

// A person this near a goal kick is waiting to cut it out.
const lurk = 10
// How far behind the ball a taker stands.
const behind = 0.6
// A person this near the spot takes it rather than a CPU.
const personReach = 15
// How far outside the box an opponent is put at a goal kick.
const boxEdge = 0.1
const slack = 1e-6
// The slowest a CPU runs, and what starting and stopping add.
const stride = SPEED.sprint * 0.85, stopping = 0.5

// Adding zero turns -0, which JSON cannot carry, into 0.
const clamp = (x, half) => Math.max(-half, Math.min(half, Number.isFinite(x) ? x : 0)) + 0
const distance = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)

function unit(u, v, otherwise) {
  const d = Math.hypot(u, v)
  return d > slack ? [u / d + 0, v / d + 0] : otherwise
}

/** The way a taker faces: where a CPU would send the ball from there. */
function faceFor(s, field, { kind, team, u, v }) {
  const dir = s.sides[team]
  if (kind === 'kickoff' || kind === 'goalkick') return [dir, 0]
  if (kind === 'throwin') return [0, -Math.sign(v) || 1]
  const at = dir * (field.halfLength - (kind === 'corner' ? field.spot : 0))
  return unit(at - u, -v, [dir, 0])
}

function placeFor(s, field, restart) {
  const [fu, fv] = faceFor(s, field, restart)
  return { u: restart.u - fu * behind + 0, v: restart.v - fv * behind + 0, fu, fv }
}

/** Where the taker of the open restart stands: {u, v, fu, fv}, else null. */
export function takerSpot(s) {
  if (s.phase !== 'restart' || !s.restart) return null
  return placeFor(s, court(s.pitch, s.format), s.restart)
}

const nearest = (players, spot) =>
  players.reduce((best, p) => (!best || distance(p, spot) < distance(best, spot) ? p : best), null)

/** Keeper for goal kicks and in its own box, else a near person, else a CPU. */
function chooseTaker(s, field, restart) {
  const { kind, team } = restart
  const on = s.players.filter((p) => p.team === team && s.tick >= p.offUntil)
  const squad = on.length ? on : s.players.filter((p) => p.team === team)
  const keeper = squad.find((p) => p.role === 'keeper')
  const own = -s.sides[team]
  const inOwnBox = (kind === 'freekick' || kind === 'drop') && inBox(field, own, restart.u, restart.v)
  if (keeper && (kind === 'goalkick' || inOwnBox)) return keeper.slot
  // Everyone is moved for a kickoff or a penalty, so distance does not matter.
  const anywhere = kind === 'kickoff' || kind === 'penalty'
  const people = squad.filter((p) => p.human !== null && (anywhere || distance(p, restart) <= personReach))
  const outfield = squad.filter((p) => p.role === 'field')
  const cpus = outfield.filter((p) => p.human === null)
  const pick = nearest(people, restart) ?? nearest(cpus, restart) ?? nearest(outfield, restart) ?? keeper
  return pick.slot
}

/** The nearest legal place for someone who is not taking the open restart. */
function legal(s, field, p, u, v) {
  const { restart } = s
  const dir = s.sides[p.team], opponent = p.team !== restart.team
  if (restart.kind === 'kickoff') {
    const own = dir * u > 0 ? 0 : u
    if (!opponent || Math.hypot(own, v) >= field.circle - slack) return [own, v]
    const [nu, nv] = unit(own, v, [-dir, 0])
    return [nu * field.circle, nv * field.circle]
  }
  if (!opponent) return [u, v]
  if (restart.kind === 'goalkick') {
    const end = -s.sides[restart.team]
    if (inBox(field, end, u, v)) u = end * (field.halfLength - field.boxDepth - boxEdge)
  }
  return apart(s, field, p, u, v)
}

/** At least the gap from the ball, without being sent off the court. */
function apart(s, field, p, u, v) {
  const { restart } = s, { gap, halfLength, halfWidth, goalHalf } = field
  if (distance({ u, v }, restart) >= gap - slack) return [u, v]
  // Defenders may stand on their own goal line between the posts.
  const own = -s.sides[p.team]
  if (restart.kind === 'freekick' && own * u >= halfLength - slack && Math.abs(v) <= goalHalf) return [u, v]
  const inward = unit(-restart.u, -restart.v, [-s.sides[p.team], 0])
  const [du, dv] = unit(u - restart.u, v - restart.v, inward)
  const out = [clamp(restart.u + du * gap, halfLength), clamp(restart.v + dv * gap, halfWidth)]
  if (Math.hypot(out[0] - restart.u, out[1] - restart.v) >= gap - slack) return out
  // The line cut it short: go toward the middle of the court instead.
  return [restart.u + inward[0] * gap, restart.v + inward[1] * gap]
}

/**
 * The nearest legal place to (u, v) for a slot during the open restart. Used
 * for CPU players and to hold people back on their own screen.
 * @param {import('./state.js').MatchState} s
 * @param {number} slot
 * @param {number} u
 * @param {number} v
 * @returns {[number, number]}
 */
export function keepOut(s, slot, u, v) {
  const p = s.players[slot]
  if (!p || s.phase !== 'restart' || !s.restart || s.restart.taker === slot) return [u, v]
  return legal(s, court(s.pitch, s.format), p, u, v)
}

// However often the taker changes, it is taken by latest.
const longest = TIMES.autoTake * 2

/** How long a taker is given: a CPU is waited for until it can be there. */
function timers(tick, p, spot, latest = Infinity) {
  const person = p.human !== null
  const wait = person ? TIMES.autoTake : Math.max(TIMES.cpuTake, ticks(distance(p, spot) / stride + stopping))
  return {
    readyAt: Math.min(tick + TIMES.restartReady, latest),
    deadline: Math.min(tick + wait, latest),
    person,
  }
}

/** Name a taker for the open restart and time it. A person is stood behind the ball. */
function handTo(s, field) {
  const taker = chooseTaker(s, field, s.restart)
  const p = s.players[taker]
  const spot = placeFor(s, field, s.restart)
  const restart = { ...s.restart, taker, ...timers(s.tick, p, spot, s.restart.latest) }
  const next = { ...s, restart }
  return p.human === null ? next : setPlayer(next, taker, { ...spot, du: 0, dv: 0 })
}

/** Everyone's presses and moves in progress end with the whistle. */
function settle(s, kind) {
  const players = s.players.map((p) => {
    const still = { ...p, buffered: null, lunge: null, dive: null }
    // CPUs have walked back already; people are stood on their places.
    return kind === 'kickoff' && p.human !== null ? { ...still, ...spotOf(s, p.slot), du: 0, dv: 0 } : still
  })
  return { ...s, players }
}

/**
 * Open a restart: phase 'restart', ball on the spot, taker chosen, epoch raised. Touches are cleared, so
 * the first one afterwards is the taker's.
 * @param {import('./state.js').MatchState} s
 * @param {{kind:string, team:0|1, u:number, v:number, indirect?:boolean}} restart
 * @returns {import('./state.js').MatchState}
 */
export function setRestart(s, { kind, team, u, v, indirect = false }) {
  if (!RESTARTS.includes(kind)) throw Error('Unknown restart: ' + kind)
  const field = court(s.pitch, s.format)
  const spot = { u: clamp(u, field.halfLength), v: clamp(v, field.halfWidth) }
  const open = {
    ...release(settle(s, kind)),
    phase: 'restart', until: 0, touches: [], taken: null, offside: [], advantage: null,
    ball: { ...spot, h: ballRadius, du: 0, dv: 0, dh: 0 },
    restart: {
      kind, team, ...spot, taker: -1, readyAt: 0, deadline: 0, latest: s.tick + longest,
      indirect: Boolean(indirect),
    },
  }
  const handed = handTo(open, field)
  return emit(handed, kind, { slot: handed.restart.taker, team, ...spot })
}

/** The taker is gone, or a person has taken over or left the slot. */
function lost(s) {
  const { taker, person } = s.restart
  const p = s.players[taker]
  const off = (q) => s.tick < q.offUntil
  // With the whole side off there is nobody better to hand it to.
  if (!p || (off(p) && s.players.some((q) => q.team === p.team && !off(q)))) return true
  return (p.human !== null) !== person
}

/** The nearest outfield team mate, else the keeper: a taker may not touch it twice. */
function teammate(s, taker) {
  const mates = s.players.filter((p) => p.team === taker.team && p !== taker && s.tick >= p.offUntil)
  return nearest(mates.filter((p) => p.role === 'field'), s.restart) ?? nearest(mates, s.restart)
}

// A throw wants room to take it in, is worth more to a person, and costs for
// every metre, steeply past an arm's range.
const roomy = 6, favour = 0.5, perMetre = 0.25, armRange = 12

/** The team mate with the best chance of keeping a throw, else null. */
function throwTarget(s, taker) {
  const on = s.players.filter((p) => p !== taker && s.tick >= p.offUntil)
  const foes = on.filter((p) => p.team !== taker.team)
  const score = (mate) => {
    const d = distance(mate, s.restart)
    const room = Math.min(roomy, ...foes.map((foe) => distance(foe, mate)))
    return room + (mate.human === null ? 0 : favour) - d * perMetre - Math.max(0, d - armRange)
  }
  const mates = on.filter((p) => p.team === taker.team)
  return mates.reduce((best, m) => (!best || score(m) > score(best) ? m : best), null)
}

/** Whether a person is waiting somewhere on the way of a goal kick along the grass. */
function lurking(s, team, from, mate) {
  const [u, v] = unit(mate.u - from.u, mate.v - from.v, [s.sides[team], 0])
  return s.players.some((p) => p.team !== team && p.human !== null && s.tick >= p.offUntil &&
    (p.u - from.u) * u + (p.v - from.v) * v > 0 && distance(from, p) < lurk)
}

/** What an automatic take plays: toward a team mate, the box or the goal. */
function autoAction(s, field) {
  const { kind, team, u, v, indirect, taker } = s.restart
  const dir = s.sides[team], goal = dir * field.halfLength
  let [fu, fv] = faceFor(s, field, s.restart)
  let play = 'pass', power = 0.5
  const inRange = kind === 'freekick' && !indirect && Math.hypot(goal - u, v) < 0.4 * field.length
  if (kind === 'penalty' || inRange) {
    play = 'shot'
    power = 0.7
    ;[fu, fv] = unit(goal - u, field.goalHalf * 0.6 - v, [dir, 0])
  } else if (kind === 'corner') {
    play = 'lob'
  } else {
    const taking = s.players[taker]
    const mate = (kind === 'throwin' && throwTarget(s, taking)) || teammate(s, taking)
    if (mate) [fu, fv] = unit(mate.u - u, mate.v - v, [fu, fv])
    if (mate && kind === 'goalkick' && lurking(s, team, s.restart, mate)) play = 'lob'
  }
  return { kind: play, fu, fv, power, n: 0, at: s.tick }
}

/**
 * One tick of an open restart: readiness, a taker who has left, and the
 * automatic take. Returns s when no restart is open.
 * @param {import('./state.js').MatchState} s
 * @returns {import('./state.js').MatchState}
 */
export function runRestart(s) {
  if (s.phase !== 'restart' || !s.restart) return s
  const field = court(s.pitch, s.format)
  // Raising the epoch sends the change of taker to everyone at once.
  const held = lost(s) ? handTo({ ...s, epoch: s.epoch + 1 }, field) : s
  const { taker, deadline } = held.restart
  if (held.tick < deadline || !mayKick(held, taker)) return held
  return launch(held, taker, autoAction(held, field))
}
