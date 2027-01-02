// Restart setup, keep-out and automatic taking.
//
// During a restart s.owner is -1 and the ball rests on the spot. CPU players
// never take one themselves: runRestart launches it (kicks.js) at the deadline,
// TIMES.autoTake away for a person. A CPU taker runs to the ball (cpu.js) and
// has TIMES.cpuTake, or longer if it is further off. Nobody is moved across the
// court by the sim: CPUs run out of the gap (cpuMove.js). Hosts move their own
// person to takerSpot(s) when a new restart names their slot as taker, and to
// players[slot] at kickoffs.
import { LEVELS, RESTARTS, SPEED, TIMES, ticks } from './config.js'
import { court, inBox } from './court.js'
import { book } from './cards.js'
import { draw, emit, mayKick, release, setPlayer } from './edit.js'
import { launch } from './kicks.js'
import { offsideBy } from './offside.js'
import { spotOf } from './state.js'
import { ballRadius } from '../gameplay/soccer.js'

// A person this near a goal kick is waiting to cut it out.
const lurk = 10
// How far behind the ball a taker stands.
const behind = 0.6
// A person this near the spot takes it rather than a CPU.
const personReach = 15
// How far outside the box an opponent is put at a goal kick.
const boxEdge = 0.1
const slack = 1e-6
// How far behind a penalty the rest stand, and how far out of place someone
// must be for their first touch not to count.
const beyondBox = 0.1, crept = 0.5
// A free kick this near goal, as a share of the court's length, is shot at it.
const shootingRange = 0.4
// A CPU penalty is sent this far inside the post, this hard at least.
const inPost = 0.45, firm = 0.55, firmer = 0.25, penaltyNoise = 0.6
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

/** Shootout takers go round, people first; the keeper stays in goal. */
function shootoutTaker(s, { team }) {
  const order = s.players.filter((p) => p.team === team && p.role === 'field')
    .sort((a, b) => Number(a.human === null) - Number(b.human === null) || a.slot - b.slot)
  const turn = s.shootout.taken[team].length
  const round = order.map((_, i) => order[(turn + i) % order.length])
  // One who is down is passed over, if anyone else can take it.
  return (round.find((p) => s.tick >= p.offUntil) ?? round[0]).slot
}

/** Keeper for goal kicks and in its own box, else a near person, else a CPU. */
function chooseTaker(s, field, restart) {
  const { kind, team } = restart
  if (restart.shootout) return shootoutTaker(s, restart)
  const on = s.players.filter((p) => p.team === team && s.tick >= p.offUntil)
  const squad = on.length ? on : s.players.filter((p) => p.team === team)
  // A penalty is for the person fouled, else another of theirs.
  const fouled = kind === 'penalty' && squad.find((p) => p.slot === restart.fouled && p.human !== null)
  if (fouled) return fouled.slot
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

/** Outside the box, behind the ball and the gap from it. */
function behindBall(s, field, u, v) {
  const { restart } = s, end = s.sides[restart.team]
  const outsideBox = Math.abs(v) > field.boxHalf ? 0 : field.boxDepth + beyondBox
  const aside = Math.abs(v - restart.v)
  const off = aside < field.gap ? Math.sqrt(field.gap ** 2 - aside ** 2) : 0
  // Distances from the goal line.
  const least = Math.max(outsideBox, field.halfLength - end * restart.u + off)
  return field.halfLength - end * u >= least - slack ? [u, v] : [end * (field.halfLength - least) + 0, v]
}

/** During a shootout the rest wait in the centre circle. */
function inCircle(field, u, v) {
  const d = Math.hypot(u, v)
  return d <= field.circle + slack ? [u, v] : [(u / d) * field.circle + 0, (v / d) * field.circle + 0]
}

/** The nearest legal place for someone who is not taking the open restart. */
function legal(s, field, p, u, v) {
  const { restart } = s
  const dir = s.sides[p.team], opponent = p.team !== restart.team
  // Keepers see to themselves: one is on his line.
  if (restart.kind === 'penalty') {
    if (p.role === 'keeper') return [u, v]
    return restart.shootout ? inCircle(field, u, v) : behindBall(s, field, u, v)
  }
  if (restart.kind === 'kickoff') {
    const own = dir * u > 0 ? 0 : u
    if (!opponent || Math.hypot(own, v) >= field.circle - slack) return [own, v]
    const [nu, nv] = unit(own, v, [-dir, 0])
    return [nu * field.circle, nv * field.circle]
  }
  if (!opponent) return [u, v]
  // At a goal kick, or a free kick from inside the box, they are out of it.
  const end = -s.sides[restart.team]
  const fromBox = restart.kind === 'goalkick' ||
    (restart.kind === 'freekick' && inBox(field, end, restart.u, restart.v))
  if (fromBox && inBox(field, end, u, v)) u = end * (field.halfLength - field.boxDepth - boxEdge)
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

/** Whether this is a free kick a CPU would shoot from. */
function shootable(s, field, { kind, team, u, v, indirect }) {
  const goal = s.sides[team] * field.halfLength
  return kind === 'freekick' && !indirect && Math.hypot(goal - u, v) < shootingRange * field.length
}

/** How long a taker is given: a CPU is waited for until it can be there. */
function timers(s, field, p, spot) {
  const { tick, restart } = s, { latest } = restart
  const person = p.human !== null
  // A penalty waits for the box to clear and the keeper to reach his line.
  const ready = restart.kind === 'penalty' ? TIMES.penaltyReady : TIMES.restartReady
  const settle = restart.kind === 'penalty' ? ready + ticks(0.5) : shootable(s, field, restart) ? TIMES.wall : 0
  const run = ticks(distance(p, spot) / stride + stopping)
  const wait = person ? TIMES.autoTake : Math.max(TIMES.cpuTake, run, settle)
  return {
    readyAt: Math.min(tick + ready, latest),
    deadline: Math.min(tick + wait, latest),
    person,
  }
}

/** Name a taker for the open restart and time it. A person is stood behind the ball. */
function handTo(s, field) {
  const taker = chooseTaker(s, field, s.restart)
  const p = s.players[taker]
  const spot = placeFor(s, field, s.restart)
  const restart = { ...s.restart, taker, ...timers(s, field, p, spot) }
  const next = { ...s, restart }
  return p.human === null ? next : setPlayer(next, taker, { ...spot, du: 0, dv: 0 })
}

/** Everyone's presses and moves in progress end with the whistle. */
function settle(s, kind) {
  const players = s.players.map((p) => {
    const still = { ...p, buffered: null, lunge: null, dive: null }
    // CPUs have walked back already; people are stood on their places.
    const lines = kind === 'kickoff' && p.human !== null && s.tick >= p.offUntil
    return lines ? { ...still, ...spotOf(s, p.slot), du: 0, dv: 0 } : still
  })
  return { ...s, players }
}

/**
 * Open a restart: phase 'restart', ball on the spot, taker chosen, epoch raised.
 * Touches are cleared, so the first one afterwards is the taker's, and waiting
 * cards are shown. A penalty may name the player fouled, or be a shootout kick.
 * @param {import('./state.js').MatchState} s
 * @param {{kind:string, team:0|1, u:number, v:number, indirect?:boolean,
 *   fouled?:number, shootout?:boolean}} restart
 * @returns {import('./state.js').MatchState}
 */
export function setRestart(s, { kind, team, u, v, indirect = false, fouled, shootout }) {
  if (!RESTARTS.includes(kind)) throw Error('Unknown restart: ' + kind)
  const field = court(s.pitch, s.format)
  const spot = { u: clamp(u, field.halfLength), v: clamp(v, field.halfWidth) }
  const open = {
    ...release(settle(book(s), kind)),
    phase: 'restart', until: 0, touches: [], taken: null, offside: [], advantage: null,
    foul: null, offence: null,
    ball: { ...spot, h: ballRadius, du: 0, dv: 0, dh: 0 },
    restart: {
      kind, team, ...spot, taker: -1, readyAt: 0, deadline: 0, latest: s.tick + longest,
      indirect: Boolean(indirect),
      ...(fouled >= 0 && { fouled }), ...(shootout && { shootout: true }),
    },
  }
  const handed = handTo(open, field)
  return emit(handed, kind, { slot: handed.restart.taker, team, ...spot })
}

/** Those who crept in before a set piece was struck may not play it at once. */
function encroachers(s) {
  if (s.restart.kind !== 'penalty' && s.restart.kind !== 'freekick') return s.players
  return s.players.map((p) => {
    if (p.role === 'keeper') return p
    const [u, v] = keepOut(s, p.slot, p.u, p.v)
    if (Math.hypot(u - p.u, v - p.v) <= crept) return p
    const until = s.tick + TIMES.encroach
    return { ...p, noClaim: until, noKick: until }
  })
}

/** The state with the ball in play if the taker has struck it, else null. */
export function struck(s) {
  const { kind, team, taker, readyAt, indirect } = s.restart
  if (!s.touches.some((t) => t.slot === taker && t.tick >= readyAt)) return null
  const taken = { kind, team, slot: taker, indirect }
  // A penalty's own touch is marked: the whistle waits for it like a shot.
  const touches = kind === 'penalty'
    ? s.touches.map((t) => (t.slot === taker ? { ...t, spot: true } : t))
    : s.touches
  return { ...s, players: encroachers(s), touches, phase: 'live', restart: null, taken }
}

/** The taker is gone, or a person has taken over or left the slot. */
function lost(s) {
  const { taker, person } = s.restart
  const p = s.players[taker]
  const off = (q) => s.tick < q.offUntil
  // With nobody else on who may take it there is nobody better to hand it to.
  const another = (q) => q.team === p.team && !off(q) && (!s.restart.shootout || q.role === 'field')
  if (!p || (off(p) && s.players.some(another))) return true
  return (p.human !== null) !== person
}

// A CPU does not play a free kick to someone who would be offside.
const onside = (s, p) => !s.opts.offside || s.restart.kind !== 'freekick' || offsideBy(s, p) <= 0

/** The nearest outfield team mate, else the keeper: a taker may not touch it twice. */
function teammate(s, taker) {
  const mates = s.players.filter((p) =>
    p.team === taker.team && p !== taker && s.tick >= p.offUntil && onside(s, p))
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

/** A penalty picks a corner and a pace. @returns {[object, object]} */
function penaltyAction(s, field) {
  const { team, u, v } = s.restart, dir = s.sides[team]
  const [side, one] = draw(s)
  const [wide, two] = draw(one)
  const [pace, next] = draw(two)
  const corner = (side < 0.5 ? -1 : 1) * (field.goalHalf - inPost)
  const aim = Math.atan2(corner - v, dir * field.halfLength - u) + (wide * 2 - 1) * LEVELS[s.level].noise * penaltyNoise
  const action = {
    kind: 'shot', fu: Math.cos(aim), fv: Math.sin(aim), power: firm + pace * firmer, n: 0, at: s.tick,
  }
  return [action, next]
}

/** What an automatic take plays: toward a team mate, the box or the goal. */
function autoAction(s, field) {
  const { kind, team, u, v, taker } = s.restart
  const dir = s.sides[team], goal = dir * field.halfLength
  let [fu, fv] = faceFor(s, field, s.restart)
  let play = 'pass', power = 0.5
  if (shootable(s, field, s.restart)) {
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
  if (held.restart.kind !== 'penalty') return launch(held, taker, autoAction(held, field))
  const [action, drawn] = penaltyAction(held, field)
  return launch(drawn, taker, action)
}
