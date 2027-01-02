// Kicks, throws and their aim assist.
//
// A slot may kick when mayKick (edit.js) allows it and it owns the ball, is the
// restart taker, or meets a loose ball in reach. The referee, not this module,
// ends a restart: it sees a touch by restart.taker since restart.readyAt. When
// phase is 'restart' and restart.kind is 'throwin', every kick is a throw.
//
// Assist steers people. CPU players aim for themselves, with their own noise;
// for them a receiver only sets the pace of a pass or lob.
import { LEVELS, REACH, TIMES } from './config.js'
import { court } from './court.js'
import { addTouch, draw, emit, mayKick, release, setPlayer } from './edit.js'
import { ballRadius, post } from '../gameplay/soccer.js'

const degrees = (n) => (n * Math.PI) / 180
// A loose ball below this can be struck on the volley.
const volleyHeight = 1.2
const shot = { slow: 13, fast: 26, lift: 1, arc: 4, blaze: 0.9, extra: 1.5, scatter: degrees(4), snatch: degrees(12) }
// Shot assist: how near the mouth the aim must be, and how far inside the post it goes.
const mouth = degrees(35), inside = ballRadius + post + 0.12
const free = 12
const cone = degrees(45)
const lob = { up: 6, over: 1.05, time: 1.22, slow: 5, fast: 18, thrown: 0.6 }
const flight = (2 * lob.up) / 9.81
// A CPU loops a throw over the near feet and weighs it by its distance: the
// ball is down again after air seconds.
const thrown = { slow: 6, more: 6, up: 3, from: 1.8, loop: 4.5, air: 1.15, least: 4, most: 15 }
// A restart spot this near a line is on it, and the least a ball from there heads in.
const onLineBy = 0.5, inwardLeast = Math.sin(degrees(12))
// A penalty must go forward: this far either side of straight at the goal line.
const forwardMost = degrees(65)
const kicks = ['shot', 'pass', 'lob']

const clamp = (x, low, high) => Math.max(low, Math.min(high, x))
const turn = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))
const bearing = (from, to) => Math.atan2(to.v - from.v, to.u - from.u)
const apart = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)
const struck = (angle, speed, dh, receiver = -1) =>
  ({ du: Math.cos(angle) * speed, dv: Math.sin(angle) * speed, dh, receiver })
const charge = (action) => clamp(action.power || 0, 0, 1)

/** How fast a ground pass of d metres is struck: it arrives at about 8 m/s. */
export const passSpeedFor = (d) => clamp(8.6 + 0.3 * d, 9.5, 17)

/**
 * Whether no opponent can cut out a ball sent from one point to another: each
 * one ahead must be further from its line than he can run while it travels.
 */
export function laneSafe(from, to, opponents, speed) {
  const length = apart(from, to)
  if (!length) return true
  const u = (to.u - from.u) / length, v = (to.v - from.v) / length
  return opponents.every((p) => {
    const along = (p.u - from.u) * u + (p.v - from.v) * v
    if (along < 0 || along > length + 0.5) return true
    const aside = Math.abs((p.u - from.u) * v - (p.v - from.v) * u)
    // A person can spring at it from standing.
    const pace = Math.max(p.human ? 5 : 2, Math.hypot(p.du, p.dv))
    return aside > (pace * along) / speed + 0.6
  })
}

/** Whether the ball is at this slot's feet, or theirs already. */
export function inReach(s, slot) {
  if (s.owner === slot) return true
  return s.owner < 0 && s.ball.h < volleyHeight && apart(s.players[slot], s.ball) <= REACH.trap
}

/** Whether this player has a press waiting that could meet the ball as it is. */
export const volleying = (s, p) => Boolean(p.buffered) && s.tick <= p.buffered.until &&
  s.ball.h < volleyHeight && mayKick(s, p.slot)

const throwing = (s, slot) =>
  s.phase === 'restart' && s.restart?.kind === 'throwin' && s.restart.taker === slot

/** The way a kick is aimed, or the way the player faces if the aim has no length. */
function aimed(p, { fu, fv }) {
  return Math.hypot(fu, fv) > 1e-6 ? Math.atan2(fv, fu) : Math.atan2(p.fv, p.fu)
}

/** A restart from a line cannot be played out over it: the aim is turned in. */
function infield(s, angle) {
  if (s.phase !== 'restart' || !s.restart) return angle
  const field = court(s.pitch, s.format)
  const turned = (part, at, half) => {
    if (Math.abs(at) < half - onLineBy) return part
    const inward = -Math.sign(at)
    return inward * Math.max(inwardLeast, inward * part)
  }
  const u = turned(Math.cos(angle), s.restart.u, field.halfLength)
  const v = turned(Math.sin(angle), s.restart.v, field.halfWidth)
  return Math.atan2(v, u)
}

/** A shot near the goal mouth bends toward the corner farther from the keeper. */
function assisted(s, p, angle) {
  const field = court(s.pitch, s.format), dir = s.sides[p.team]
  const line = dir * field.halfLength
  if (dir * (line - s.ball.u) <= 0) return angle
  const off = (v) => turn(bearing(s.ball, { u: line, v }) - angle)
  const a = off(-field.goalHalf), b = off(field.goalHalf)
  const between = a * b <= 0 && Math.abs(a - b) < Math.PI
  if (!between && Math.min(Math.abs(a), Math.abs(b)) > mouth) return angle
  const keeper = s.players.find((q) => q.team !== p.team && q.role === 'keeper')
  const corners = [inside - field.goalHalf, field.goalHalf - inside]
  const [low, high] = corners.map((v) => apart(keeper, { u: line, v }))
  // With the keeper in the middle it goes to the side they lean toward.
  const level = Math.abs(high - low) < 0.1
  const pick = level ? Math.abs(off(corners[1])) < Math.abs(off(corners[0])) : high > low
  return angle + LEVELS[s.level].assist * off(corners[pick ? 1 : 0])
}

/** A person striking a ball they have not brought under control. */
const firstTime = (s, p) => p.human !== null && s.owner !== p.slot && s.phase === 'live'

/** How far off its aim a shot may go. */
const wildness = (s, p, power) =>
  (power > shot.blaze ? shot.scatter : 0) + (firstTime(s, p) ? shot.snatch * power : 0)

function shotFor(s, p, aim, power) {
  let angle = p.human === null ? aim : assisted(s, p, aim)
  let dh = shot.lift + shot.arc * power * power
  const spread = wildness(s, p, power)
  // Drawn from the seed without moving it, so a preview matches the kick.
  if (spread) angle += (draw(s)[0] * 2 - 1) * spread
  if (power > shot.blaze) dh += shot.extra
  return struck(angle, shot.slow + (shot.fast - shot.slow) * power, dh)
}

/** The team mate a pass or lob is meant for, null if none is within reach of the aim. */
function mateFor(s, p, angle, lofted, within = cone) {
  const others = s.players.filter((q) => s.tick >= q.offUntil && q !== p)
  const opponents = others.filter((q) => q.team !== p.team)
  let best = null, most = -Infinity
  for (const mate of others) {
    if (mate.team !== p.team) continue
    const off = Math.abs(turn(bearing(s.ball, mate) - angle))
    if (off > within) continue
    const d = apart(s.ball, mate)
    // A lob goes over whoever stands in the lane.
    const safe = lofted || laneSafe(s.ball, mate, opponents, passSpeedFor(d))
    // Looking all round, the keeper is the last resort.
    const back = within > cone && mate.role === 'keeper' ? 1 : 0
    const score = 2 * (1 - off / within) + (safe ? 2 : 0) - d / 40 - back
    if (score > most) [best, most] = [mate, score]
  }
  return best
}

/** Where a runner will be after so many seconds. */
const ahead = (p, seconds) => ({ u: p.u + p.du * seconds, v: p.v + p.dv * seconds })

// At their own restart a person's pass goes to someone even with their back to
// all, except at a penalty, where the rest are behind the ball.
const anyMate = (s, p, aim) =>
  (s.phase === 'restart' && s.restart?.kind !== 'penalty' && p.human !== null
    ? mateFor(s, p, aim, false, Math.PI) : null)

function passFor(s, p, aim) {
  const mate = mateFor(s, p, aim, false) ?? anyMate(s, p, aim)
  if (!mate) return struck(aim, free, 0)
  const d = apart(s.ball, mate), speed = passSpeedFor(d)
  const angle = p.human === null ? aim : bearing(s.ball, ahead(mate, d / speed))
  return struck(angle, speed, 0, mate.slot)
}

function lobFor(s, p, aim) {
  const mate = mateFor(s, p, aim, true)
  const spot = mate && ahead(mate, flight)
  const d = spot ? apart(s.ball, spot) : free
  const angle = !spot || p.human === null ? aim : bearing(s.ball, spot)
  // Thrown from the hands it flies from higher up and runs on, so it goes softer.
  const softer = s.hands && s.owner === p.slot ? lob.thrown : 1
  const speed = clamp((lob.over * d * softer) / lob.time, lob.slow, lob.fast)
  return struck(angle, speed, lob.up, mate ? mate.slot : -1)
}

/** A person throws as hard as they charge; a CPU as far as its mate is. */
function throwFor(s, p, aim, power) {
  const mate = p.human === null ? mateFor(s, p, aim, true) : null
  const speed = mate
    ? clamp(apart(s.ball, mate) / thrown.air, thrown.least, thrown.most)
    : thrown.slow + thrown.more * power
  return struck(aim, speed, mate ? thrown.loop : thrown.up, mate ? mate.slot : -1)
}

/**
 * The velocity a kick would give the ball, without doing it. Also drives the
 * receiver ring.
 * @param {import('./state.js').MatchState} s
 * @param {number} slot
 * @param {import('./state.js').Action} action  kind shot, pass or lob
 * @returns {{du:number, dv:number, dh:number, receiver:number}} receiver is a
 *   slot, -1 for none
 */
export function kickFor(s, slot, action) {
  if (!kicks.includes(action.kind)) throw Error('Not a kick: ' + action.kind)
  const p = s.players[slot]
  const aim = infield(s, aimed(p, action)), power = charge(action)
  if (throwing(s, slot)) return throwFor(s, p, aim, power)
  const kick = action.kind === 'shot' ? shotFor(s, p, aim, power)
    : action.kind === 'pass' ? passFor(s, p, aim) : lobFor(s, p, aim)
  return s.phase === 'restart' && s.restart?.kind === 'penalty' ? forwards(s, kick) : kick
}

/** A penalty must go forward, whatever it was aimed or passed at. */
function forwards(s, kick) {
  const goalward = s.sides[s.restart.team] > 0 ? 0 : Math.PI
  const off = turn(Math.atan2(kick.dv, kick.du) - goalward)
  if (Math.abs(off) <= forwardMost) return kick
  const speed = Math.hypot(kick.du, kick.dv)
  return struck(goalward + clamp(off, -forwardMost, forwardMost), speed, kick.dh, -1)
}

/**
 * Strike the ball now: velocity, release, cooldown, touch and event. The caller
 * has checked that the slot may. Used by act, buffered kicks, CPU players and
 * automatic restarts.
 * @param {import('./state.js').MatchState} s
 * @param {number} slot
 * @param {import('./state.js').Action} action
 * @returns {import('./state.js').MatchState}
 */
export function launch(s, slot, action) {
  const { du, dv, dh } = kickFor(s, slot, action)
  const byHand = throwing(s, slot)
  const kind = byHand ? 'throw' : action.kind
  const power = charge(action)
  const scattered = !byHand && kind === 'shot' && wildness(s, s.players[slot], power) > 0
  const released = release(addTouch(scattered ? draw(s)[1] : s, slot, kind))
  const cooled = setPlayer(released, slot, { cool: s.tick + TIMES.cooldown, buffered: null })
  const ball = { ...s.ball, h: byHand ? thrown.from : s.ball.h, du, dv, dh }
  return emit({ ...cooled, ball }, kind, { slot, team: s.players[slot].team, power })
}

// CPU players are not told: ack and nak are what people wait on.
const answer = (s, key, p, n) => (p.human === null ? s : { ...s, [key]: { ...s[key], [p.slot]: n } })

/**
 * Fire presses whose ball has arrived, the nearest first. One that runs out
 * moves to s.nak.
 * @param {import('./state.js').MatchState} s
 * @returns {import('./state.js').MatchState}
 */
export function fireBuffered(s) {
  const waiting = s.players.filter((p) => p.buffered)
    .sort((a, b) => apart(a, s.ball) - apart(b, s.ball))
  let out = s, fired = false
  for (const p of waiting) {
    const { action, until } = p.buffered
    // In a restart mayKick passes only the taker, who is beside the ball.
    if (!fired && s.tick <= until && mayKick(out, p.slot) && (out.phase === 'restart' || inReach(out, p.slot))) {
      out = answer(launch(out, p.slot, action), 'ack', p, action.n)
      fired = true
    } else if (s.tick >= until)
      out = answer(setPlayer(out, p.slot, { buffered: null }), 'nak', p, action.n)
  }
  return out
}
