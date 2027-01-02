// How a CPU player runs: toward its target, apart from the others, no faster
// than it may.
import { DT, SPEED } from './config.js'
import { inBox } from './court.js'
import { keepOut, takerSpot } from './restarts.js'
import { clamp, gap, unit, paceOf, isOff } from './cpuSense.js'

const accel = 30 * DT
// Closer than this to its target a player eases off.
const arrive = 5
const apart = 0.9, shove = 4
// Bodies are never nearer than this, and are eased out this far in a tick.
const closest = 0.62, eased = 0.2, sidle = 0.6
// How far outside the lines a CPU will go.
const margin = 0.6
const beyond = 0.5, there = 0.15

/** Velocity that eases others out of a player's space. */
function separation(s, p) {
  let du = 0, dv = 0
  for (const q of s.players) {
    if (q === p || isOff(s, q)) continue
    const d = gap(p, q)
    // Challengers have to get close to the ball.
    const room = s.owner === q.slot || s.owner === p.slot ? apart / 2 : apart
    if (d >= room) continue
    const [u, v] = unit(p.u - q.u, p.v - q.v, [0, p.slot < q.slot ? -1 : 1])
    du += u * shove * (1 - d / room)
    dv += v * shove * (1 - d / room)
  }
  return [du, dv]
}

function velocity(s, p, target, speed) {
  const slow = s.tick < p.stun ? SPEED.stunned : 1
  const top = speed * paceOf(s, p.team) * slow
  const d = gap(p, target)
  const [u, v] = unit(target.u - p.u, target.v - p.v)
  const run = d < 0.05 ? 0 : Math.min(top, d * arrive)
  const [su, sv] = separation(s, p)
  const wantU = u * run + su, wantV = v * run + sv
  const over = Math.hypot(wantU, wantV)
  const keep = over > top && over > 0 ? top / over : 1
  const cu = wantU * keep - p.du, cv = wantV * keep - p.dv
  const change = Math.hypot(cu, cv)
  const step = change > accel ? accel / change : 1
  const du = p.du + cu * step, dv = p.dv + cv * step
  const now = Math.hypot(du, dv)
  // A sudden stun or a lower pace takes hold at once.
  return now > top ? [(du * top) / now, (dv * top) / now] : [du, dv]
}

const fixed = (s, p) => p.human !== null || s.restart?.taker === p.slot

/** How far p gets out of q's way this tick, [0, 0] if they are clear of each other. */
function outOf(s, p, q) {
  const d = gap(p, q)
  if (d >= closest) return [0, 0]
  const [u, v] = unit(p.u - q.u, p.v - q.v, [0, p.slot < q.slot ? -1 : 1])
  // Someone who cannot be moved is given all the room.
  const far = Math.min(eased, (closest - d) * (fixed(s, q) ? 1 : 0.5))
  // Both turn the same way, so that two meeting head on get round each other.
  return [(u - v * sidle) * far, (v + u * sidle) * far]
}

/**
 * No CPU is left standing inside another player. People and a restart taker are
 * never moved.
 */
export function spaced(s, field) {
  const players = [...s.players]
  let moved = false
  for (let i = 0; i < players.length; i++) {
    for (let j = 0; j < players.length; j++) {
      const p = players[i], q = players[j]
      if (i === j || fixed(s, p) || isOff(s, p) || isOff(s, q)) continue
      const [du, dv] = outOf(s, p, q)
      if (!du && !dv) continue
      moved = true
      players[i] = {
        ...p,
        u: clamp(p.u + du, -field.halfLength - margin, field.halfLength + margin),
        v: clamp(p.v + dv, -field.halfWidth - margin, field.halfWidth + margin),
      }
    }
  }
  return moved ? { ...s, players } : s
}

const lunging = (s, p) => Boolean(p.lunge) && s.tick < p.lunge.until

/**
 * A player one tick on. look is the point to face when standing still.
 * @returns {object} a new player
 */
export function steer(s, field, p, target, speed, look = s.ball) {
  const [du, dv] = lunging(s, p)
    ? [p.lunge.fu * SPEED.sprint * paceOf(s, p.team), p.lunge.fv * SPEED.sprint * paceOf(s, p.team)]
    : velocity(s, p, target, speed)
  const u = clamp(p.u + du * DT, -field.halfLength - margin, field.halfLength + margin)
  const v = clamp(p.v + dv * DT, -field.halfWidth - margin, field.halfWidth + margin)
  const moving = Math.hypot(du, dv) > 0.5
  const [fu, fv] = moving ? unit(du, dv) : unit(look.u - u, look.v - v, [p.fu, p.fv])
  return { ...p, u, v, du, dv, fu, fv }
}

// Just outside the box while the other side's keeper has it in his hands.
function outsideBox(s, field, p, u, v) {
  const keeper = s.hands && s.phase === 'live' ? s.players[s.owner] : null
  if (!keeper || keeper.team === p.team) return [u, v]
  const end = -s.sides[keeper.team]
  return inBox(field, end, u, v) ? [end * (field.halfLength - field.boxDepth - 0.1), v] : [u, v]
}

/** The nearest place to (u, v) a CPU may be: clear of a restart or a keeper's box. */
const allowed = (s, field, p, u, v) =>
  (s.phase === 'restart' ? keepOut(s, p.slot, u, v) : outsideBox(s, field, p, u, v))

/**
 * A tick toward a target, never into a place the player may not be. One already
 * in such a place runs out of it rather than being moved.
 */
export function approach(s, field, p, target, speed) {
  const [cu, cv] = allowed(s, field, p, p.u, p.v)
  if (cu !== p.u || cv !== p.v) {
    const [du, dv] = unit(cu - p.u, cv - p.v)
    // Aimed a little beyond, so that easing off does not stop it short.
    return steer(s, field, p, { u: cu + du * beyond, v: cv + dv * beyond }, SPEED.sprint)
  }
  const [tu, tv] = allowed(s, field, p, target.u, target.v)
  const moved = steer(s, field, p, { u: tu, v: tv }, speed)
  const open = (u, v) => {
    const [au, av] = allowed(s, field, p, u, v)
    return au === u && av === v
  }
  if (open(moved.u, moved.v)) return moved
  // Slide along the edge rather than be put somewhere else.
  const u = open(moved.u, p.v) ? moved.u : p.u
  return { ...moved, u, v: open(u, moved.v) ? moved.v : p.v }
}

/** The taker of an open restart running to the ball, then facing the way to play it. */
export function fetch(s, field, p) {
  const spot = takerSpot(s)
  if (gap(p, spot) > there) return steer(s, field, p, spot, SPEED.sprint)
  return { ...p, du: 0, dv: 0, fu: spot.fu, fv: spot.fv }
}

/** A keeper's dive: at full pace at once, whatever his legs are slowed to. */
export function dart(p, target, speed) {
  const [du, dv] = unit(target.u - p.u, target.v - p.v)
  const pace = Math.min(speed, gap(p, target) / DT)
  return { ...p, u: p.u + du * pace * DT, v: p.v + dv * pace * DT, du: du * pace, dv: dv * pace }
}

/** A player who stays exactly where he is. */
export const stand = (p) => (p.du || p.dv ? { ...p, du: 0, dv: 0 } : p)
