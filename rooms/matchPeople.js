// The people in a room's match: the bodies the engine is given from their
// poses, what a knockdown does to them, arrivals and absences.
import { assign } from '../src/match/state.js'
import { step } from '../src/match/sim.js'
import { release, setPlayer } from '../src/match/edit.js'
import { court, faceFromYaw } from '../src/match/court.js'
import { TIMES, ticks } from '../src/match/config.js'
import { toPitch } from '../src/gameplay/soccer.js'
import { pitches } from '../src/world/athletics/pitches.js'
import { distanceTo, memberOf, unseat } from './matchSeats.js'

// Milliseconds: how far a pose is carried forward, and when it is too old to be
// moving. Speed is measured over at least `baseline`, to smooth out jitter.
const carried = 150, stale = 250, baseline = 100, kept = 300
// Faster than any sprint: a bunched pair of messages.
const fastest = 12
const arriveWithin = 8, arriveAfter = ticks(4)
const outside = 25, awayFor = ticks(4), idleFor = ticks(30)

const humans = (m) => m.players.filter((p) => p.human !== null)
const riding = (s, id) => s.carts.some((c) => c.driver === id || c.passenger === id)

/** Note each person's latest pose. A jump starts a new trail. */
export function observe(s, m, run, now) {
  for (const { human } of humans(m)) {
    const p = memberOf(s, human)
    const seen = run.motion.get(human)
    if (!p?.pose || seen?.pose === p.pose) continue
    const at = { x: p.pose.x, z: p.pose.z, t: p.lastMove ?? now }
    let trail = []
    if (seen && seen.jumpedAt === p.jumpedAt && !seen.pose.room) {
      const recent = seen.trail.filter((o) => at.t - o.t <= kept)
      trail = recent.length ? recent : seen.trail.slice(-1)
    }
    run.motion.set(human, { pose: p.pose, jumpedAt: p.jumpedAt, trail: [...trail, at] })
  }
}

function velocity(trail) {
  const last = trail.at(-1)
  const from = trail.findLast((o) => last.t - o.t >= baseline) ?? trail[0]
  const seconds = (last.t - from.t) / 1000
  if (seconds <= 0) return [0, 0]
  const vx = (last.x - from.x) / seconds, vz = (last.z - from.z) / seconds
  const over = Math.max(1, Math.hypot(vx, vz) / fastest)
  return [vx / over, vz / over]
}

function body(m, { pose, trail }, time) {
  const age = time - trail.at(-1).t
  const [vx, vz] = age > stale ? [0, 0] : velocity(trail)
  const lead = Math.max(0, Math.min(carried, age)) / 1000
  const [u, v] = toPitch(m.pitch, pose.x + vx * lead, pose.z + vz * lead)
  const a = pitches[m.pitch][2]
  const [fu, fv] = faceFromYaw(m.pitch, pose.yaw)
  return {
    u, v, fu, fv,
    du: vx * Math.cos(a) + vz * Math.sin(a),
    dv: vz * Math.cos(a) - vx * Math.sin(a),
  }
}

/** The engine's input at a room time. People indoors, aloft or in a cart have no body. */
export function bodiesAt(s, m, run, time) {
  const bodies = {}
  for (const { slot, human } of humans(m)) {
    const p = memberOf(s, human)
    const seen = run.motion.get(human)
    if (!seen || !p?.pose || p.pose.room || p.pose.mode === 1 || riding(s, p.id)) continue
    bodies[slot] = body(m, seen, time)
  }
  return { bodies }
}

/**
 * A jump in play gives up the ball and whatever was pressed before it, so
 * neither lands with the person. A restart's taker is put there by a jump, and
 * keeps theirs.
 */
export function forfeit(m, id) {
  if (m.phase !== 'live' && m.phase !== 'restart') return m
  const slot = m.players.findIndex((p) => p.human === id)
  if (slot < 0 || (m.phase === 'restart' && m.restart.taker === slot)) return m
  const { buffered, lunge } = m.players[slot]
  const carrying = m.owner === slot
  if (!buffered && !lunge && !carrying) return m
  const next = setPlayer(carrying ? release(m) : m, slot, {
    ...(carrying && { noClaim: m.tick + TIMES.reclaim }),
    buffered: null,
    // Used up: it can touch nothing where they land.
    lunge: lunge && { ...lunge, hit: true },
  })
  return buffered ? { ...next, nak: { ...next.nak, [slot]: buffered.action.n } } : next
}

/**
 * One engine tick. A knocked down person is stunned and drops the ball. While a
 * restart is open every one of them counts as off, for this tick only, so none
 * of them is its taker.
 */
export function stepRoom(s, m, input) {
  const down = humans(m).filter((p) => s.world.motion.falls[p.human])
  if (!down.length) return step(m, input)
  let before = m
  const until = m.tick + 2
  for (const { slot, offUntil } of down) {
    const off = m.phase === 'restart' ? Math.max(offUntil, until) : offUntil
    before = setPlayer(before, slot, { stun: until, offUntil: off })
    if (before.owner === slot) before = release(before)
  }
  let after = step(before, input)
  for (const { slot, offUntil } of down) after = setPlayer(after, slot, { offUntil })
  return after
}

/**
 * Hand slots over to people on their way: once within reach of the CPU playing
 * it, or after 4 s, but not while that CPU has the ball or is taking.
 */
export function arrivals(s, m) {
  let next = m
  for (const coming of m.joining) {
    const { slot, id, since } = coming
    const taken = next.players[slot].human !== null
    const busy = next.owner === slot || next.restart?.taker === slot
    const due = next.tick - since >= arriveAfter ||
      distanceTo(next, memberOf(s, id)?.pose, slot) <= arriveWithin
    if (!taken && (busy || !due)) continue
    next = { ...(taken ? next : assign(next, slot, id)), joining: next.joining.filter((j) => j !== coming) }
  }
  return next
}

/** Whether a person is somewhere they cannot play from. */
function elsewhere(s, m, p) {
  const { pose } = p
  if (!pose || pose.room || pose.mode === 1 || riding(s, p.id)) return true
  const field = court(m.pitch, m.format)
  const [u, v] = toPitch(m.pitch, pose.x, pose.z)
  return Math.abs(u) > field.halfLength + outside || Math.abs(v) > field.halfWidth + outside
}

/** Whether to hand this person's slot to the CPU: gone 4 s, or idle 30 s. */
function lapsed(s, m, run, id) {
  const p = memberOf(s, id)
  if (!p) return true
  const stance = p.pose ? [p.pose.x, p.pose.z, p.pose.yaw].join() : ''
  // Nothing is asked of those sitting out a card or waiting through a shootout.
  const waiting = Boolean(m.shootout) || m.players.some((q) => q.human === id && q.bin > 0)
  if (waiting || run.idle.get(id)?.stance !== stance) run.idle.set(id, { stance, tick: m.tick })
  if (!elsewhere(s, m, p)) run.away.delete(id)
  else if (!run.away.has(id)) run.away.set(id, m.tick)
  return (
    m.tick - (run.away.get(id) ?? m.tick) >= awayFor || m.tick - run.idle.get(id).tick >= idleFor
  )
}

/** The match without those who have wandered off; they may join again. */
export function absences(s, m, run) {
  if (m.phase === 'lobby' || m.phase === 'fulltime') {
    run.away.clear()
    run.idle.clear()
    return m
  }
  // Whoever has left starts afresh if they come back.
  const playing = new Set(humans(m).map((p) => p.human))
  for (const timers of [run.away, run.idle])
    for (const id of timers.keys()) if (!playing.has(id)) timers.delete(id)
  let next = m
  for (const id of playing) if (lapsed(s, m, run, id)) next = unseat(next, id)
  return next
}
