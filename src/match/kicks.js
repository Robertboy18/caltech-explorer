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
import { ballRadius, post } from '../soccer.js'

const degrees = (n) => (n * Math.PI) / 180
// A loose ball below this can be struck on the volley.
const volleyHeight = 1.2
const shot = { slow: 13, fast: 26, lift: 1, arc: 4, blaze: 0.9, extra: 1.5, scatter: degrees(4) }
// Shot assist: how near the mouth the aim must be, and how far inside the post it goes.
const mouth = degrees(35), inside = ballRadius + post + 0.12
const free = 12
const cone = degrees(45)
const lob = { up: 6, over: 1.05, time: 1.22, slow: 5, fast: 18 }
const flight = (2 * lob.up) / 9.81
const thrown = { slow: 6, more: 6, up: 3, from: 1.8 }
const kicks = ['shot', 'pass', 'lob']

const clamp = (x, low, high) => Math.max(low, Math.min(high, x))
const turn = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))
const bearing = (from, to) => Math.atan2(to.v - from.v, to.u - from.u)
const apart = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)
const struck = (angle, speed, dh, receiver = -1) =>
  ({ du: Math.cos(angle) * speed, dv: Math.sin(angle) * speed, dh, receiver })
const charge = (action) => clamp(action.power || 0, 0, 1)

/** How fast a ground pass of d metres is struck. */
export const passSpeedFor = (d) => clamp(5.5 + 0.3 * d, 8, 17)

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
    const pace = Math.max(2, Math.hypot(p.du, p.dv))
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

function shotFor(s, p, aim, power) {
  let angle = p.human === null ? aim : assisted(s, p, aim)
  let dh = shot.lift + shot.arc * power * power
  if (power > shot.blaze) {
    // Drawn from the seed without moving it, so a preview matches the kick.
    angle += (draw(s)[0] * 2 - 1) * shot.scatter
    dh += shot.extra
  }
  return struck(angle, shot.slow + (shot.fast - shot.slow) * power, dh)
}

/** The team mate a pass or lob is meant for, null if none is near the aim. */
function mateFor(s, p, angle, lofted) {
  const others = s.players.filter((q) => s.tick >= q.offUntil && q !== p)
  const opponents = others.filter((q) => q.team !== p.team)
  let best = null, most = -Infinity
  for (const mate of others) {
    if (mate.team !== p.team) continue
    const off = Math.abs(turn(bearing(s.ball, mate) - angle))
    if (off > cone) continue
    const d = apart(s.ball, mate)
    // A lob goes over whoever stands in the lane.
    const safe = lofted || laneSafe(s.ball, mate, opponents, passSpeedFor(d))
    const score = 2 * (1 - off / cone) + (safe ? 2 : 0) - d / 40
    if (score > most) [best, most] = [mate, score]
  }
  return best
}

/** Where a runner will be after so many seconds. */
const ahead = (p, seconds) => ({ u: p.u + p.du * seconds, v: p.v + p.dv * seconds })

function passFor(s, p, aim) {
  const mate = mateFor(s, p, aim, false)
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
  const speed = clamp((lob.over * d) / lob.time, lob.slow, lob.fast)
  return struck(angle, speed, lob.up, mate ? mate.slot : -1)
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
  const aim = aimed(p, action), power = charge(action)
  if (throwing(s, slot)) return struck(aim, thrown.slow + thrown.more * power, thrown.up)
  if (action.kind === 'shot') return shotFor(s, p, aim, power)
  return action.kind === 'pass' ? passFor(s, p, aim) : lobFor(s, p, aim)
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
  const blazed = !byHand && kind === 'shot' && power > shot.blaze
  const released = release(addTouch(blazed ? draw(s)[1] : s, slot, kind))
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
