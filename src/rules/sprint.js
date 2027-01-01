import { oval, radius, lane, sprintFinish } from '../world/athletics/athletics'

// Lane four follows the same rotated straight as the painted lines.
const [cx, cz, angle] = oval
const c = Math.cos(angle),
  s = Math.sin(angle)
const z = radius + 3.5 * lane
export function sprintPoint(distance) {
  const x = sprintFinish - 100 + distance
  return { x: cx + c * x - s * z, z: cz + s * x + c * z, yaw: Math.PI / 2 + angle, pitch: -0.06 }
}

export function sprintStart() {
  return { time: -3, distance: 0, hits: 0, speed: 0, form: 0, last: -Infinity, beat: -1 }
}
export const sprintBeat = (t) => 2 * t - Math.round(2 * t) + 0.5
export function sprintTap(r) {
  if (r.finish) return
  if (r.time < -1e-6) return 'early'
  const beat = Math.round(2 * r.time)
  if (r.beat === beat) return 'repeat'
  const hit = Math.abs(r.time - beat / 2) <= 0.12
  if (beat > r.beat + 1) r.form = 0
  r.last = r.time
  r.beat = beat
  r.form = hit ? Math.min(5, r.form + 1) : Math.max(0, r.form - 2)
  if (hit) r.hits++
  return hit ? 'on' : 'off'
}

// Solve dv/dt = (target - v)/tau on each interval of constant effort.
// Splitting at the coast boundary keeps a missing tap fair on slow phones.
function advance(r, dt, target) {
  const tau = target > r.speed ? 0.78 : 1.07
  const distance = (t) => target * t + (r.speed - target) * tau * -Math.expm1(-t / tau)
  const next = r.distance + distance(dt)
  if (next >= 100) {
    let a = 0,
      b = dt
    for (let i = 0; i < 20; i++) {
      const t = (a + b) / 2
      if (r.distance + distance(t) < 100) a = t
      else b = t
    }
    r.speed = target + (r.speed - target) * Math.exp(-b / tau)
    r.distance = 100
    r.finish = r.time + b
    r.time = r.finish
    return
  }
  r.distance = next
  r.speed = target + (r.speed - target) * Math.exp(-dt / tau)
  r.time += dt
}

export function sprintStep(r, dt) {
  if (r.finish || dt <= 0) return
  if (r.last === -Infinity) {
    r.time += dt
    return
  }
  const push = Math.min(dt, r.last + 0.78 - r.time)
  if (push > 0) advance(r, push, 6.15 + 0.72 * r.form)
  if (!r.finish && dt > Math.max(0, push)) advance(r, dt - Math.max(0, push), 5.25)
}
