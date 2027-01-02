// The loose match ball: one tick of flight, goals, netting and arena walls.
// Flight, drag and bounce are shared with the free kickaround.
import { fly, bar, ballRadius } from '../gameplay/soccer.js'
import { DT } from './config.js'

// Short enough that a 26 m/s shot cannot skip past a post between looks.
const substeps = 2
const sub = DT / substeps
const netDrag = 0.93 ** (1 / substeps)
const wallKeep = 0.7
// Nudges a ball off the roof of the net so it cannot settle up there.
const roofRoll = 0.03
// How far from a post's or the bar's centre bar() holds the ball.
const clear = ballRadius + 0.06

/**
 * bar(), swept from where the substep began. A graze first seen past the middle
 * of the woodwork would look like it was leaving, and slip by undeflected.
 */
function strikeBar(b, was, a, c, atA, atC, da, dc) {
  const x = was[a] - atA, y = was[c] - atC, dx = b[a] - was[a], dy = b[c] - was[c]
  const gap = x * x + y * y - clear * clear, toward = x * dx + y * dy, run = dx * dx + dy * dy
  const root = toward * toward - run * gap
  if (gap >= 0 && toward < 0 && root > 0) {
    // A hair past first contact, so bar() sees them touching.
    const t = (-toward - Math.sqrt(root)) / run + 1e-6
    if (t <= 1) {
      b[a] = was[a] + dx * t
      b[c] = was[c] + dy * t
    }
  }
  bar(b, a, c, atA, atC, da, dc)
}

/** Posts and crossbar at one end. Returns the speed of a strike, else 0. */
function woodwork(b, was, court, end) {
  const line = end * court.halfLength
  const { du, dv, dh } = b
  if (b.h < court.goalHeight + ballRadius)
    for (const at of [-court.goalHalf, court.goalHalf]) strikeBar(b, was, 'u', 'v', line, at, 'du', 'dv')
  if (Math.abs(b.v) < court.goalHalf) strikeBar(b, was, 'u', 'h', line, court.goalHeight, 'du', 'dh')
  return du === b.du && dv === b.dv && dh === b.dh ? 0 : Math.hypot(du, dv, dh)
}

const framed = (p, court) => Math.abs(p.v) < court.goalHalf && p.h < court.goalHeight

/** Inside the netting: keep it there and soak up the shot. */
function hold(b, court, end) {
  const back = court.halfLength + court.netDepth - ballRadius
  const side = court.goalHalf - ballRadius, top = court.goalHeight - ballRadius
  if (end * b.u > back) {
    b.u = end * back
    b.du *= -0.2
  }
  if (Math.abs(b.v) > side) {
    b.v = Math.sign(b.v) * side
    b.dv *= -0.2
  }
  if (b.h > top) {
    b.h = top
    b.dh = Math.min(0, b.dh)
  }
  b.du *= netDrag
  b.dv *= netDrag
}

/** Met the netting from outside: turn it back at the face it came to. */
function keepOut(b, was, court, end) {
  if (Math.abs(was.v) >= court.goalHalf) {
    b.v = was.v
    b.dv *= -0.4
  } else if (was.h >= court.goalHeight) {
    b.h = court.goalHeight
    b.dh = Math.max(0, -0.3 * b.dh)
    b.du += end * roofRoll
  } else {
    b.u = was.u
    b.du *= -0.4
  }
}

function netting(b, was, court, end) {
  const line = court.halfLength, rear = line + court.netDepth
  if (end * b.u <= line) return
  // Already in the netting, or on the way in through the mouth.
  if (framed(was, court) && end * was.u <= rear) hold(b, court, end)
  else if (end * b.u < rear && framed(b, court)) keepOut(b, was, court, end)
}

/** Arena walls on the lines, open at the goal mouths. Returns the hit speed. */
function walls(b, court) {
  const side = court.halfWidth - ballRadius, end = court.halfLength - ballRadius
  let hit = 0
  if (Math.abs(b.v) > side) {
    const s = Math.sign(b.v)
    b.v = s * side
    if (s * b.dv > 0) {
      hit = s * b.dv
      b.dv *= -wallKeep
    }
  }
  if (!framed(b, court) && Math.abs(b.u) > end) {
    const s = Math.sign(b.u)
    b.u = s * end
    if (s * b.du > 0) {
      hit = Math.max(hit, s * b.du)
      b.du *= -wallKeep
    }
  }
  return hit
}

/**
 * One tick of a loose ball.
 * @param {{u,v,h,du,dv,dh}} ball  not changed
 * @param {import('./court.js').Court} court
 * @param {boolean} arena  rebound off walls on the lines
 * @returns {{ball, bounce:number, post:number}} bounce and post are the speed
 *   of the hardest turf or wall bounce and woodwork strike, 0 for none
 */
export function stepBall(ball, court, arena = false) {
  const b = { u: ball.u, v: ball.v, h: ball.h, du: ball.du, dv: ball.dv, dh: ball.dh }
  let bounce = 0, post = 0
  for (let i = 0; i < substeps; i++) {
    const was = { ...b }
    fly(b, sub)
    if (b.h <= ballRadius && b.dh > 0) bounce = Math.max(bounce, 9.81 * sub - was.dh)
    for (const end of [-1, 1]) {
      post = Math.max(post, woodwork(b, was, court, end))
      netting(b, was, court, end)
    }
    if (arena) bounce = Math.max(bounce, walls(b, court))
  }
  return { ball: b, bounce, post }
}
