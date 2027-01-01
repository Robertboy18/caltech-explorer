// Reading a shot: where it will go, whether the keeper gets to it, and what a
// touch does to it.
import { fly, ballRadius } from '../gameplay/soccer.js'
import { DT, ticks } from './config.js'
import { clamp } from './cpuSense.js'

// No shot takes longer than this to arrive.
const horizon = ticks(2)
const reachUp = 2.4

/**
 * Follow a ball toward one goal line. end is the sign of u there, plane the u
 * the keeper covers.
 * @returns {null|{v:number, h:number, ticks:number}} where it passes the
 *   keeper, if it is heading inside or just wide of the goal
 */
export function threat(ball, field, end, plane) {
  if (end * ball.du < 3) return null
  const b = { ...ball }
  let met = null
  for (let k = 1; k <= horizon; k++) {
    fly(b, DT)
    if (!met && end * b.u >= end * plane) met = { v: b.v, h: b.h, ticks: k }
    if (end * b.u < field.halfLength) continue
    const wide = Math.abs(b.v) > field.goalHalf + 0.5 || b.h > field.goalHeight + 0.4
    return wide ? null : (met ?? { v: b.v, h: b.h, ticks: k })
  }
  return null
}

/**
 * Whether the ball passes within reach of a player during the last tick or the
 * next, so that a fast shot cannot jump past him.
 */
export function meets(p, ball, reach) {
  if (ball.h > reachUp) return false
  const du = ball.du * DT * 2, dv = ball.dv * DT * 2
  const u = ball.u - du / 2, v = ball.v - dv / 2
  const run = du * du + dv * dv
  const t = run ? clamp(((p.u - u) * du + (p.v - v) * dv) / run, 0, 1) : 0
  return Math.hypot(u + du * t - p.u, v + dv * t - p.v) <= reach
}

export const catchable = (ball, limit) => Math.hypot(ball.du, ball.dv, ball.dh) < limit

/**
 * The ball pushed away from the goal at end and out toward a side. chance is
 * a value in [0, 1).
 */
export function parried(ball, p, field, end, chance) {
  const speed = Math.hypot(ball.du, ball.dv)
  const side = Math.sign(ball.v - p.v || ball.v || chance - 0.5) || 1
  const front = field.halfLength - ballRadius
  return {
    u: end * Math.min(end * ball.u, front),
    v: ball.v,
    h: ball.h,
    du: -end * (1 + speed * 0.08),
    dv: side * (2.5 + speed * (0.1 + chance * 0.1)),
    dh: 1 + chance * 1.5,
  }
}
