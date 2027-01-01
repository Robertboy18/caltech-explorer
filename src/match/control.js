// Possession: trapping, carrying, stealing and blocking.
//
// possession() acts only while phase is 'live'. During a restart the ball rests
// on its spot with owner -1. Gain and loss go through setOwner and release in
// edit.js. A keeper holding the ball (s.hands) cannot be robbed.
import { DT, FOULS, LEVELS, REACH, SPEED, TIMES, ticks } from './config.js'
import { addTouch, emit, release, setOwner, setPlayer } from './edit.js'
import { volleying } from './kicks.js'
import { ballRadius } from '../gameplay/soccer.js'

// A carried ball: how far ahead, how hard it is drawn there, and how fast.
const walkLead = 0.5, sprintLead = 0.75, pull = 12, fastest = 14, settle = 4
// Turning back at a run leaves it behind, once it has been gathered.
const runOn = 6.5, turnCos = Math.cos((120 * Math.PI) / 180), gathering = ticks(0.2)
// A carrier this far from the ball has been moved away from it.
const adrift = 2.5
// How hard a ball is knocked away.
const knock = 3.5, poke = 6
// People move themselves: one going this fast for this long loses the ball.
const tooFast = 9.5, sustained = ticks(0.5), left = 0.3
// A ball drawing away faster than this cannot be gathered.
const escaping = 4
const cushion = 0.3, restitution = 0.35
const deadHeat = 0.05
// Kicks meant for a team mate, who takes them rather than blocks them.
const meant = ['pass', 'lob', 'throw']

const apart = (p, ball) => Math.hypot(p.u - ball.u, p.v - ball.v)

/** Keep a carried ball inside arena walls, which are open at the goal mouths. */
function walled(ball, field) {
  const side = field.halfWidth - ballRadius, end = field.halfLength - ballRadius
  const v = Math.max(-side, Math.min(side, ball.v))
  const u = Math.abs(v) < field.goalHalf ? ball.u : Math.max(-end, Math.min(end, ball.u))
  return { ...ball, u, v }
}

/** Short of the carrier's own goal line between the posts. */
function shielded(ball, field, ownEnd) {
  const line = field.halfLength - ballRadius
  if (ownEnd * ball.u <= line || Math.abs(ball.v) >= field.goalHalf) return ball
  return { ...ball, u: ownEnd * line }
}

/**
 * A carried ball one step on, ahead of its carrier.
 * @param {import('./state.js').Ball} ball
 * @param {import('./state.js').Body} body  the carrier, already moved this step
 * @param {number} dt  seconds
 * @param {import('./court.js').Court} court
 * @param {boolean} [walls]  opts.walls: hold the ball inside arena walls
 * @param {number} [ownEnd]  sign of u at the carrier's own goal: it cannot be
 *   walked in there. 0 to leave it free.
 * @returns {import('./state.js').Ball}
 */
export function ownedBall(ball, body, dt, court, walls = false, ownEnd = 0) {
  const run = Math.hypot(body.du, body.dv)
  const lead = walkLead + (sprintLead - walkLead) * Math.min(1, run / SPEED.carry)
  // Measured from where the body began the step, so that a run does not push
  // the ball further ahead than the lead.
  let du = body.du + (body.u + body.fu * lead - body.du * dt - ball.u) * pull
  let dv = body.dv + (body.v + body.fv * lead - body.dv * dt - ball.v) * pull
  const over = Math.hypot(du, dv) / fastest
  if (over > 1) {
    du /= over
    dv /= over
  }
  const h = Math.max(ballRadius, ball.h - settle * dt)
  const next = shielded({ u: ball.u + du * dt, v: ball.v + dv * dt, h, du, dv, dh: 0 }, court, ownEnd)
  return walls ? walled(next, court) : next
}

const tell = (s, kind, p) => emit(s, kind, { slot: p.slot, team: p.team })

/** Whether this is their own pass, too fresh to go after. */
export function ownPass(s, p) {
  const touch = s.touches.at(-1)
  return touch?.slot === p.slot && (touch.kind === 'pass' || touch.kind === 'lob') &&
    s.tick - touch.tick < TIMES.ownPass
}

// A CPU leaves its own pass, and its own restart, which would be a double touch.
const tookIt = (s, p) => p.human === null && (s.taken?.slot === p.slot || ownPass(s, p))

/** Whether the player is free to gain the ball. */
const able = (s, p) => s.tick >= p.offUntil && s.tick >= p.stun && s.tick >= p.noClaim && !tookIt(s, p)

/** The nearest to the ball; a person wins a dead heat. */
function nearest(players, ball) {
  return players.reduce((best, p) => {
    const by = apart(p, ball) - apart(best, ball)
    const wins = by < -deadHeat || (by <= deadHeat && p.human !== null && best.human === null)
    return wins ? p : best
  })
}

function ranAway(s, p) {
  const { du, dv } = s.ball
  return s.tick - s.ownedAt >= gathering && Math.hypot(p.du, p.dv) > runOn &&
    p.fu * du + p.fv * dv < turnCos * Math.hypot(du, dv)
}

/** The carrier loses it to an opponent, and the ball goes where it was sent. */
function knockedOff(s, owner, thief, kind, ball) {
  const freed = release(addTouch(s, thief.slot, kind))
  const until = s.tick + TIMES.reclaim
  const robbed = setPlayer(freed, owner.slot, { noClaim: until, noKick: until })
  return tell({ ...robbed, ball }, 'steal', thief)
}

/** Knock the ball off its carrier's foot, away from the thief. */
function steal(s, owner, thief) {
  const d = apart(thief, s.ball)
  const [u, v] = d > 1e-6 ? [(s.ball.u - thief.u) / d, (s.ball.v - thief.v) / d] : [thief.fu, thief.fv]
  const ball = { ...s.ball, du: thief.du / 2 + u * knock, dv: thief.dv / 2 + v * knock, dh: 0 }
  return knockedOff(s, owner, thief, 'steal', ball)
}

// How long a new ball cannot be taken. A CPU holds it off a person for longer.
export function protection(s, owner, thief) {
  if (owner.human !== null) return LEVELS[s.level].protect
  return thief.human === null ? TIMES.protect : LEVELS[s.level].guard
}

/** A lunge that gets a foot to an opponent's ball wins it. Fouls: fouls.js. */
function tackled(s, owner) {
  if (s.ball.h >= REACH.trapHeight) return null
  const by = s.players.find((p) => p.team !== owner.team && p.lunge && s.tick <= p.lunge.until &&
    !p.lunge.hit && s.tick >= p.stun && s.tick >= p.offUntil && apart(p, s.ball) <= FOULS.foot &&
    s.tick - s.ownedAt >= protection(s, owner, p))
  if (!by) return null
  const ball = { ...s.ball, du: by.lunge.fu * poke, dv: by.lunge.fv * poke, dh: 0 }
  return knockedOff(setPlayer(s, by.slot, { lunge: { ...by.lunge, hit: true } }), owner, by, 'tackle', ball)
}

/** A slide that ends without a touch leaves its player on the ground. */
function missed(s) {
  const down = (p) => p.lunge?.kind === 'slide' && p.lunge.until === s.tick && !p.lunge.hit &&
    !s.touches.some((t) => t.slot === p.slot && t.tick >= p.lunge.start)
  if (!s.players.some(down)) return s
  return { ...s, players: s.players.map((p) => (down(p) ? { ...p, stun: s.tick + TIMES.stun } : p)) }
}

const letGo = (s, p) => setPlayer(release(s), p.slot, { noClaim: s.tick + TIMES.reclaim })

/** Left behind, so that the runner cannot simply gather it again. */
function outrun(s, p) {
  const ball = { ...s.ball, du: s.ball.du * left, dv: s.ball.dv * left }
  return letGo({ ...s, ball, rush: null }, p)
}

/** Note how long a person has had the ball at a speed no one can run. */
function pace(s, p) {
  if (p.human === null || Math.hypot(p.du, p.dv) <= tooFast) return s.rush ? { ...s, rush: null } : s
  const going = s.rush?.slot === p.slot && s.rush.since >= s.ownedAt
  return going ? s : { ...s, rush: { slot: p.slot, since: s.tick } }
}

/** An opponent who stays at the ball long enough takes it off the carrier. */
function contested(s, owner) {
  const near = s.players.filter((q) => q.team !== owner.team && able(s, q) && apart(q, s.ball) <= REACH.steal)
  if (!near.length) return s.contest ? { ...s, contest: null } : s
  const thief = near.find((q) => q.slot === s.contest?.slot)
  if (!thief) return { ...s, contest: { slot: nearest(near, s.ball).slot, since: s.tick } }
  if (s.tick - s.contest.since < TIMES.contest || s.tick - s.ownedAt < protection(s, owner, thief)) return s
  return steal(s, owner, thief)
}

function carried(s) {
  const p = s.players[s.owner]
  if (s.tick < p.offUntil || s.tick < p.stun || apart(p, s.ball) > adrift) return release(s)
  if (ranAway(s, p)) return letGo(s, p)
  const lost = tackled(s, p)
  if (lost) return lost
  const paced = pace(s, p)
  return paced.rush && paced.tick - paced.rush.since >= sustained ? outrun(paced, p) : contested(paced, p)
}

/** Seconds until the ball's path touches a body, Infinity if it never does. */
function meets(ball, p) {
  const u = ball.u - p.u, v = ball.v - p.v
  const toward = u * ball.du + v * ball.dv
  if (toward >= 0) return Infinity
  const gap = u * u + v * v - REACH.body ** 2
  if (gap <= 0) return 0
  const run = ball.du ** 2 + ball.dv ** 2
  const root = toward * toward - run * gap
  return root < 0 ? Infinity : (-toward - Math.sqrt(root)) / run
}

/** Whether a team mate meant it for them, not counting their own first touches. */
const forMate = (s, p) => {
  const touch = s.touches.findLast((t) => !(t.slot === p.slot && t.kind === 'trap'))
  return touch?.team === p.team && meant.includes(touch.kind)
}

// A keeper's throw or roll out of his hands cannot be charged down.
const released = ticks(0.35)

function thrownOut(s, p) {
  const [held, out] = [s.touches.at(-2), s.touches.at(-1)]
  return held?.kind === 'catch' && out.slot === held.slot && meant.includes(out.kind) &&
    out.team !== p.team && s.tick - out.tick < released
}

/** Whether the ball is coming too hard for this player to do anything but block. */
const blocks = (s, p) => Math.hypot(s.ball.du, s.ball.dv) > REACH.bodySpeed &&
  s.ball.h < REACH.bodyHeight && s.tick >= p.offUntil && s.tick >= p.cool && !thrownOut(s, p) &&
  !forMate(s, p) && !volleying(s, p)

/** A ball touched but not held: it changes course and anyone's claim is late. */
const deflected = (s, p, ball, kind = 'block') =>
  tell({ ...release(addTouch(s, p.slot, kind)), ball }, kind, p)

/** The ball as it comes off a body it reaches after t seconds, null if it does not. */
function rebound(ball, p, t) {
  const u = ball.u + ball.du * t, v = ball.v + ball.dv * t
  const d = Math.hypot(u - p.u, v - p.v), pace = Math.hypot(ball.du, ball.dv)
  const [nu, nv] = d > 1e-6 ? [(u - p.u) / d, (v - p.v) / d] : [-ball.du / pace, -ball.dv / pace]
  const into = (ball.du - p.du) * nu + (ball.dv - p.dv) * nv
  if (into >= 0) return null
  const off = (1 + restitution) * into
  return { ...ball, u, v, du: ball.du - off * nu, dv: ball.dv - off * nv }
}

/** A hard ball off the first body in its way during the coming tick, else null. */
function blocked(s) {
  let first = null, soonest = Infinity
  for (const p of s.players) {
    if (!blocks(s, p)) continue
    const t = meets(s.ball, p)
    if (t <= DT && t < soonest) [first, soonest] = [p, t]
  }
  const ball = first && rebound(s.ball, first, soonest)
  return ball ? deflected(s, first, ball) : null
}

const gettingAway = (ball, p) => {
  const d = apart(p, ball)
  return d > 1e-6 && ((ball.du - p.du) * (ball.u - p.u) + (ball.dv - p.dv) * (ball.v - p.v)) / d > escaping
}

/** A ball too fast to take loses most of its pace against a foot. */
function cushioned(s, p) {
  const b = s.ball
  const closing = (b.du - p.du) * (b.u - p.u) + (b.dv - p.dv) * (b.v - p.v) < 0
  // Left alone: a volley they are waiting for, and a ball about to hit them.
  if (!closing || volleying(s, p) || (blocks(s, p) && meets(b, p) < Infinity)) return s
  const slowed = { ...b, du: b.du * cushion, dv: b.dv * cushion, dh: b.dh * cushion }
  return deflected(s, p, slowed, forMate(s, p) ? 'trap' : 'block')
}

/** The nearest player with a foot to a low loose ball takes or slows it. */
function touched(s) {
  const b = s.ball
  if (b.h >= REACH.trapHeight) return s
  const near = s.players.filter((p) =>
    able(s, p) && s.tick >= p.cool && apart(p, b) <= REACH.trap && !gettingAway(b, p) && !thrownOut(s, p))
  if (!near.length) return s
  const p = nearest(near, b)
  if (Math.hypot(b.du - p.du, b.dv - p.dv) > REACH.trapSpeed) return cushioned(s, p)
  return tell(setOwner(s, p.slot, 'trap'), 'trap', p)
}

/**
 * Trap, contest and body block for one tick.
 * @param {import('./state.js').MatchState} s
 * @returns {import('./state.js').MatchState}
 */
export function possession(s) {
  // A shootout kick is only the keeper's to touch.
  if (s.phase !== 'live' || s.shootout) return s
  const up = missed(s)
  if (up.owner >= 0) return up.hands ? up : carried(up)
  return blocked(up) ?? touched(up)
}
