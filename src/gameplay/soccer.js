// The ball on each pitch. It is pure and steps on a fixed grid of times, so
// the room and every screen play the same roll from the same last touch. Only
// touches are ever sent. u runs along a pitch toward its goals, v across it.
import { pitches } from '../world/athletics/pitches.js'

// Larger than a real ball, so it can be seen from behind a player.
export const ballRadius = 0.17
export const goalHalf = 3.66, crossbar = 2.44, netDepth = 2
export const post = 0.06
const boards = 2
const step = 1000 / 60, dt = 1 / 60
const celebration = 2500
// A rider or a walker brushing the ball.
const body = 0.35
// Slower than this, a body counts as standing.
const still = 0.5
export const kickTop = 25, passSpeed = 9
// A pass on the run goes at least this fast, and this much faster than the runner.
const passFastest = 12, passLead = 7
// How far ahead a runner can still turn the ball, and how far off their line it
// has to be before they bother.
const steerReach = 2.2, straight = 0.3
// How hard a touch draws the ball back to the runner's line. A turning touch has
// further to bring it than one that runs straight into it.
const drawIn = 1.5, drawRound = 3
// How far from the room's own ball a touch is still believed.
const reach = 3.5

const spot = () => ({ u: 0, v: 0, h: ballRadius, du: 0, dv: 0, dh: 0 })
export const newMatch = () => pitches.map((_, pitch) => ({ pitch, ...spot(), t: 0, hold: 0, score: [0, 0] }))

export function toWorld(pitch, u, v) {
  const [x, z, a] = pitches[pitch]
  return [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)]
}
export function toPitch(pitch, x, z) {
  const [cx, cz, a] = pitches[pitch]
  const dx = x - cx, dz = z - cz
  return [dx * Math.cos(a) + dz * Math.sin(a), dz * Math.cos(a) - dx * Math.sin(a)]
}

export const resting = (b) => b.h <= ballRadius && !b.dh && !b.du && !b.dv
/** Whether the ball lies beyond the painted lines. */
export function outside(b) {
  const [, , , length, width] = pitches[b.pitch]
  return Math.abs(b.u) > length / 2 || Math.abs(b.v) > width / 2
}
/** The ball put back on the centre spot. The score stands. */
export const centred = (ball) => ({ ...ball, ...spot() })

// Bounce off a round bar, given the offset from its centre in two of the axes.
export function bar(b, a, c, atA, atC, da, dc) {
  const x = b[a] - atA, y = b[c] - atC, gap = x * x + y * y, clear = ballRadius + post
  if (gap >= clear * clear || !gap) return false
  const d = Math.sqrt(gap), nx = x / d, ny = y / d
  const into = b[da] * nx + b[dc] * ny
  if (into < 0) {
    b[da] -= 1.6 * into * nx
    b[dc] -= 1.6 * into * ny
  }
  b[a] = atA + nx * clear
  b[c] = atC + ny * clear
  return true
}

/** One step of flight, bounce and drag, in place. Shared with matches. */
export function fly(b, h = dt) {
  b.dh -= 9.81 * h
  b.u += b.du * h
  b.v += b.dv * h
  b.h += b.dh * h
  if (b.h <= ballRadius) {
    b.h = ballRadius
    if (b.dh < -1.2) {
      b.dh *= -0.55
      b.du *= 0.9
      b.dv *= 0.9
    } else b.dh = 0
  }
  const speed = Math.sqrt(b.du * b.du + b.dv * b.dv)
  if (speed) {
    // Turf drags a rolling ball to rest; the air barely slows a flying one.
    const drag = b.h <= ballRadius && !b.dh ? 1.1 + 0.22 * speed : 0.06 * speed
    const keep = Math.max(0, speed - drag * h) / speed
    b.du *= keep
    b.dv *= keep
  }
}

function roll(b, now) {
  if (b.hold && now >= b.hold) return void Object.assign(b, spot(), { hold: 0 })
  const [, , , length, width] = pitches[b.pitch]
  const line = length / 2, side = width / 2 + boards
  const wasU = b.u, wasV = b.v
  fly(b)
  for (const end of [-1, 1]) {
    if (b.h < crossbar + ballRadius)
      for (const at of [-goalHalf, goalHalf]) bar(b, 'u', 'v', end * line, at, 'du', 'dv')
    if (Math.abs(b.v) < goalHalf) bar(b, 'u', 'h', end * line, crossbar, 'du', 'dh')
    // Wholly over the line, between the posts and under the bar.
    const past = line + ballRadius
    if (!b.hold && end * wasU <= past && end * b.u > past &&
        Math.abs(b.v) < goalHalf && b.h < crossbar) {
      b.score = end > 0 ? [b.score[0] + 1, b.score[1]] : [b.score[0], b.score[1] + 1]
      b.hold = now + celebration
    }
  }
  if (b.hold) {
    const end = b.u < 0 ? -1 : 1, back = line + netDepth - ballRadius
    if (end * b.u > back) {
      b.u = end * back
      b.du *= -0.2
    }
    b.v = Math.max(ballRadius - goalHalf, Math.min(goalHalf - ballRadius, b.v))
    b.h = Math.min(b.h, crossbar - ballRadius)
    b.du *= 0.93
    b.dv *= 0.93
    return
  }
  // The side netting, from outside.
  if (Math.abs(b.u) > line && Math.abs(wasV) >= goalHalf && Math.abs(b.v) < goalHalf && b.h < crossbar) {
    b.v = wasV
    b.dv *= -0.4
  }
  if (Math.abs(b.u) > line + boards) {
    b.u = Math.sign(b.u) * (line + boards)
    b.du *= -0.5
  }
  if (Math.abs(b.v) > side) {
    b.v = Math.sign(b.v) * side
    b.dv *= -0.5
  }
}

/** The ball as it is at `time`, without changing the one given. */
export function advance(ball, time) {
  const from = Math.round(ball.t / step), to = Math.floor(time / step)
  if (to <= from) return ball
  const next = { ...ball }
  for (let k = from + 1; k <= to; k++) {
    if (!next.hold && resting(next)) break
    roll(next, k * step)
  }
  next.t = to * step
  return next
}

/** The ball sent off with a velocity in campus metres per second. */
export function strike(ball, { vx = 0, vz = 0, vy = 0 }) {
  const a = pitches[ball.pitch][2]
  return {
    ...ball,
    du: vx * Math.cos(a) + vz * Math.sin(a),
    dv: vz * Math.cos(a) - vx * Math.sin(a),
    dh: vy,
  }
}

// Send the ball on ahead of a runner and back toward the line they are running,
// so that an off-centre touch does not push it further off with every step.
function carry(dx, dz, velocity, draw) {
  const pace = Math.hypot(velocity.x, velocity.z)
  const hx = velocity.x / pace, hz = velocity.z / pace
  const aside = dz * hx - dx * hz
  const on = pace * 1.1 + 0.5
  return { vx: hx * on + hz * aside * draw, vz: hz * on - hx * aside * draw, vy: 0 }
}

/** The touch a body moving at `velocity` gives a ball it runs into. */
export function contact(ball, at, velocity, trap = false) {
  if (ball.hold || ball.h > 1) return
  const [x, z] = toWorld(ball.pitch, ball.u, ball.v)
  const gap = Math.hypot(x - at.x, z - at.z)
  if (gap >= body + ballRadius || !gap) return
  const nx = (x - at.x) / gap, nz = (z - at.z) / gap
  const a = pitches[ball.pitch][2]
  const vx = ball.du * Math.cos(a) - ball.dv * Math.sin(a)
  const vz = ball.du * Math.sin(a) + ball.dv * Math.cos(a)
  // How fast the two are closing. Already leaving: nothing more to give.
  const parting = (vx - velocity.x) * nx + (vz - velocity.z) * nz
  // Waiting to kick, the ball is stopped at the feet instead of knocked on.
  if (trap) return parting < -0.2 ? { vx: velocity.x, vz: velocity.z, vy: 0 } : undefined
  if (parting > 0.2) return
  if (Math.hypot(velocity.x, velocity.z) >= still) return carry(x - at.x, z - at.z, velocity, drawIn)
  const out = Math.max(1.2, -0.4 * parting)
  return { vx: velocity.x * 1.08 + nx * out, vz: velocity.z * 1.08 + nz * out, vy: 0 }
}

/** A touch from just beyond the body, which takes a dribbled ball round a turn. */
export function steer(ball, at, velocity) {
  const pace = Math.hypot(velocity.x, velocity.z)
  if (ball.hold || ball.h > 0.5 || pace < still) return
  const [x, z] = toWorld(ball.pitch, ball.u, ball.v)
  const dx = x - at.x, dz = z - at.z
  if (Math.hypot(dx, dz) > steerReach || dx * velocity.x + dz * velocity.z <= 0) return
  if (Math.abs(dz * velocity.x - dx * velocity.z) / pace <= straight) return
  return carry(dx, dz, velocity, drawRound)
}

/** A shot the way the player faces. Looking up lifts it. `charge` runs 0 to 1. */
export function kickVelocity(yaw, pitch, sprint, charge = 0) {
  const base = sprint ? 19 : 14
  const power = base + (kickTop - base) * Math.max(0, Math.min(1, charge))
  return {
    vx: Math.sin(yaw) * power,
    vz: -Math.cos(yaw) * power,
    vy: Math.max(0.4, Math.min(7, 2.5 + pitch * 8)),
  }
}

/**
 * A soft ball along the ground, the way the player faces. `forward` is how fast
 * they are moving that way: a runner's pass has to get away from them.
 */
export function passVelocity(yaw, forward = 0) {
  const power = forward > still ? Math.max(passFastest, forward + passLead) : passSpeed
  return { vx: Math.sin(yaw) * power, vz: -Math.cos(yaw) * power, vy: 0 }
}

/** The room's ruling on one touch: only someone beside the ball may move it. */
export function touchBall(world, pose, touch, now) {
  if (!pose || pose.room || pose.mode === 1) return false
  const match = world.soccer ?? newMatch()
  const ball = advance(match[touch.pitch], now)
  if (ball.hold || ball.h > 2.2) return false
  const [x, z] = toWorld(touch.pitch, ball.u, ball.v)
  if (Math.hypot(x - pose.x, z - pose.z) > reach) return false
  world.soccer = match.map((b, i) => (i === touch.pitch ? strike(ball, touch) : b))
  return true
}
