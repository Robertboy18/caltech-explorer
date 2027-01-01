// Pure motion shared by the Worker and renderer. All timestamps use the
// active room clock, independent of frame rate, camera or graphics preset.
import {buddyAt} from '../gameplay/buddy.js'
import { paceRoute, stridePhase, turnout } from '../gameplay/stroll.js'
import { cartHalfLength, cartHalfWidth } from '../gameplay/cartStops.js'

// A little over the fastest run in a match, in metres a second, and the longest
// stall in which that much ground still passes for running.
const sprinting = 9, longestStall = 1
/** Whether so much ground in so many seconds was run rather than jumped. */
export const sprinted = (distance, seconds) =>
  distance <= sprinting * Math.min(longestStall, seconds)

export const recoveryTime = 4000
export const immunity = 1500
// A walker is upright again this long before the end of a knockdown.
const stepBack = 850

// Walking and riding stop at these centre distances. Both are a little wider
// than the room's own limit, so a predicted step is never pulled back.
const reach = { foot: 0.66, bike: 0.74 }
export function crowded(from, to, others, bike = false, radius) {
  return others.some((o) => {
    const r = radius ?? (bike || o.mode === 2 ? reach.bike : reach.foot)
    const next = Math.hypot(to.x - o.x, to.z - o.z)
    return next < r && next < Math.hypot(from.x - o.x, from.z - o.z)
  })
}

// The room a walker is given. `hardStop` only catches what slips past it,
// such as one half of a step being refused by a wall.
export const elbowRoom = reach.foot, hardStop = 0.55
// How far a step on foot really goes. Refusing the whole step left a fast
// walker stopping and lurching behind a slow one. Instead the nearer the edge
// of their room, the less of the approach is allowed, and whatever carries on
// round them is kept. The easing also smooths out a teammate's figure, which
// moves in pulses as their positions arrive.
const closing = 8
export function walkUp(from, to, others, dt, radius = elbowRoom) {
  // No room asked for: a step taken at full stretch, as in a tackle.
  if (radius <= 0) return to
  const stepX = to.x - from.x, stepZ = to.z - from.z
  const share = 1 - Math.exp(-closing * dt)
  let { x, z } = to
  for (const o of others) {
    const gap = Math.hypot(from.x - o.x, from.z - o.z)
    // A rider takes more room than someone standing.
    const room = o.mode === 2 ? Math.max(radius, reach.bike) : radius
    if (gap > room + 1.5) continue
    // Exactly on top of them, any way is out.
    if (gap < 1e-6) continue
    const nx = (from.x - o.x) / gap, nz = (from.z - o.z) / gap
    const approach = -((x - from.x) * nx + (z - from.z) * nz)
    const excess = approach - Math.max(0, gap - room) * share
    if (excess <= 0) continue
    x += nx * excess
    z += nz * excess
  }
  // Several people can push different ways. Never send a step backward.
  if ((x - from.x) * stepX + (z - from.z) * stepZ < 0) return { x: from.x, z: from.z }
  return { x, z }
}

// A teammate is drawn where they were a moment ago: their trip to the room,
// ours back, and the easing. Our own delay stands in for theirs.
export const lagBehind = (oneWay = 0) => 0.1 + 2 * Math.min(oneWay, 0.3)
// Where a walking teammate may really be, from where they are drawn onward.
// Never reach further than a metre and a half, however slow the line.
export function ahead(at, { vx = 0, vz = 0 } = {}, lag = lagBehind()) {
  const speed = Math.hypot(vx, vz)
  if (speed < 0.5) return [at]
  const span = Math.min(lag, 1.5 / speed)
  const count = Math.max(1, Math.ceil((span * speed) / 0.5))
  return Array.from({ length: count + 1 }, (_, i) =>
    i ? { ...at, x: at.x + (vx * span * i) / count, z: at.z + (vz * span * i) / count } : at)
}

// Two screens can still let a pair overlap. Each eases its own player out, so
// nobody is thrown. `side` splits a pair who are exactly on top of each other.
const personal = 0.56, ease = 1.1
// Where to count a teammate. Only lag can put two people inside each other, so
// while it does, hold them on the side they were on when last clear.
export function held(me, drawn, memory) {
  const dx = me.x - drawn.x, dz = me.z - drawn.z, gap = Math.hypot(dx, dz)
  if (gap >= personal) {
    memory.nx = dx / gap
    memory.nz = dz / gap
    return drawn
  }
  if (memory.nx === undefined) return drawn
  const reach = Math.max(gap, 0.1)
  return { ...drawn, x: me.x - memory.nx * reach, z: me.z - memory.nz * reach }
}
export function separation(me, others, dt, side) {
  let x = 0, z = 0
  for (const o of others) {
    let dx = me.x - o.x, dz = me.z - o.z
    let gap = Math.hypot(dx, dz)
    if (gap >= personal) continue
    if (gap < 0.01) {
      dx = o.side ?? side
      dz = 0
      gap = 0
    }
    const length = Math.hypot(dx, dz), push = Math.min(personal - gap, ease * dt)
    x += (dx / length) * push
    z += (dz / length) * push
  }
  const total = Math.hypot(x, z), most = ease * dt
  return total > most ? [(x * most) / total, (z * most) / total] : [x, z]
}

// Riding fast enough to topple someone. Backing up takes less.
export const knocks = (speed) => speed > 6 || speed < -3

// The client knows its speed this instant, the room only the average over a
// sample. In a shared world, ride into people only when both will agree.
// Rooms before rules 2 never topple anyone for backing up.
export const firmly = (speed, rules) =>
  rules === 2 ? knocks(speed / 1.15) : speed > 7

// The room's map is coarser than the screen's. If a landing it allowed is
// inside something here, step back toward where the blow came from.
export function clearLanding(at, origin, blocked) {
  for (let u = 0; u < 1; u += 0.1) {
    const x = at.x + (origin.x - at.x) * u,
      z = at.z + (origin.z - at.z) * u
    if (!blocked(x, z)) return { x, z }
  }
  return { x: origin.x, z: origin.z }
}

function walled(a, b, solid) {
  const count = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.18)
  for (let i = 1; i <= count; i++)
    if (solid(a.x + ((b.x - a.x) * i) / count, a.z + ((b.z - a.z) * i) / count)) return true
  return false
}

// The same sweep the room runs, so a rider stops at whoever they topple.
// Like the room, ignore anyone with a wall in between.
export function struck(from, to, seconds, people, solid = () => false) {
  if (to.mode !== 2) return
  const travel =
    (to.x - from.x) * Math.sin(to.yaw) - (to.z - from.z) * Math.cos(to.yaw)
  const driver = { ...to, frameTime: seconds }
  return people.find((o) => cartImpact(driver, travel, o.x, o.z, true) && !walled(to, o, solid))
}

export function fallenAt(hit, now) {
  if (!hit) return
  const age = Math.max(0, now - hit.time)
  if (age >= recoveryTime) return
  const t = Math.min(1, age / 680)
  // Slide once, then stay put. Getting up never drags anyone back.
  const d = hit.run * t * (2 - t)
  return {
    ...(hit.y === undefined ? {} : { y: hit.y }),
    x: hit.x + hit.dx * d,
    z: hit.z + hit.dz * d,
    yaw: Math.atan2(hit.dx, -hit.dz),
    tilt: Math.min(t, Math.max(0, (recoveryTime - stepBack - age) / 600)),
    age,
  }
}

// A walker keeps to their route, so once on their feet they step back to
// where they were hit, facing the way they go.
export function studentFall(hit, now) {
  const fall = fallenAt(hit, now)
  if (!fall) return
  // Facing into the blow, so they go over backwards along it.
  const yaw = Math.atan2(-hit.dx, -hit.dz)
  const u = (fall.age - (recoveryTime - stepBack)) / stepBack
  if (u <= 0) return { x: fall.x, z: fall.z, yaw, fall: fall.tilt, gait: 0, stride: 0 }
  return {
    x: fall.x + (hit.x - fall.x) * u,
    z: fall.z + (hit.z - fall.z) * u,
    yaw,
    fall: 0,
    gait: 1,
    stride: hit.run * u,
  }
}

export function applyFall(p, mode, motion, id, now) {
  const hit = motion?.falls[id]
  const fall = fallenAt(hit, now)
  if (fall) {
    p.x = fall.x
    p.z = fall.z
  }
  p.knockdown = fall && { ...fall, originX: hit.x, originZ: hit.z }
  return !!fall
}

// Compute the very same route on the server and each client. Only exceptions
// (conversation, lifting the cannon, a collision) need to travel over the wire.
export function studentAt(person, route, moved, period, now, record, hour) {
  const task = record?.task
  // A fall that has run out may reach this screen before the room clears it.
  if(record?.buddy && !(task?.kind==='fall' && now<task.until)){
    const view=buddyAt(record.buddy,now)
    if(task?.kind==='talk')view.yaw=task.yaw
    return view
  }
  if (!task && !turnout(person.id, period, moved, hour)) return
  const frozen = task ? Math.min(now, task.time) + Math.max(0, now - task.until) : now
  const step = (frozen - (record?.delay || 0)) * 0.001 * person.speed
  const { u, rotation, pace } = paceRoute(person, step, route.length)
  const { x, z, dx, dz } = route
  const view = {
    x: x + dx * u,
    z: z + dz * u,
    yaw: Math.atan2(dx, dz) + rotation,
    step,
    gait: pace,
    fall: 0,
  }
  if (!task || now >= task.until) return view
  view.gait = 0
  if (task.kind === 'fall') {
    const hit = studentFall(task, now)
    if (hit) {
      const { stride, ...shown } = hit
      Object.assign(view, shown, { step: view.step + stride })
    }
  } else if (task.kind === 'talk') {
    view.yaw = task.yaw
  } else if (task.kind === 'help') {
    const progress = Math.min(now - task.time, task.until - now) / (task.arriveAt - task.time)
    const t = Math.max(0, Math.min(1, progress))
    const knee = task.via
    const first = Math.hypot(knee.x - view.x, knee.z - view.z)
    const second = Math.hypot(task.x - knee.x, task.z - knee.z)
    const length = (first + second) * t
    const before = length <= first
    const a = before ? view : knee
    const b = before ? knee : task
    const weight = before ? length / (first || 1) : (length - first) / second
    const dx = b.x - a.x,
      dz = b.z - a.z
    view.x = a.x + weight * dx
    view.z = a.z + weight * dz
    // The legs cycle with the distance walked, which grows on the way back too.
    // The round trip is fitted to whole strides, so that the legs are where
    // the route has them when the task ends and the walk drops off the count.
    const trip = 2 * (first + second), stride = 2 * Math.PI / stridePhase
    const fit = trip && Math.round(trip / stride) * stride / trip
    view.step += (now > task.arriveAt ? trip - length : length) * fit
    view.helping = t === 1
    view.gait = view.helping ? 0 : 1
    view.yaw = view.helping ? task.yaw : Math.atan2(dx, dz) + (now > task.arriveAt ? Math.PI : 0)
  }
  return view
}

/** How far a point on the ground lies outside a cart's footprint. */
export function carDistance(v, c) {
  const dx = v.x - c.x,
    dz = v.z - c.z
  const a = Math.cos(c.yaw),
    b = Math.sin(c.yaw)
  return Math.hypot(
    Math.max(0, Math.abs(dx * a + dz * b) - cartHalfWidth),
    Math.max(0, Math.abs(dx * b - dz * a) - cartHalfLength),
  )
}

// A cart below knockdown speed stops short of people. The room refuses one
// that closes to within .21 m, so stop a little before that.
export function cartCrowded(from, to, people) {
  return people.some((o) => {
    const next = carDistance(o, to)
    // Driving past someone beside the cart keeps this distance, but for rounding.
    return next < 0.3 && next < carDistance(o, from) - 1e-6
  })
}

// Cart coordinates use local -Z as forward. Sweep the bumper over the
// distance travelled this frame, including reverse, with shoulder clearance.
export function cartImpact(player, travel, x, z, bike = false) {
  if (!travel) return null
  if (Math.abs(travel) <= (travel < 0 ? 3 : 6) * player.frameTime) return null
  const a = Math.sin(player.yaw),
    b = Math.cos(player.yaw)
  const side = (x - player.x) * b + (z - player.z) * a
  const along = ((x - player.x) * a - (z - player.z) * b) * Math.sign(travel)
  const nose = bike ? 1.16 : cartHalfLength + 0.18
  if (
    Math.abs(side) > (bike ? 0.54 : cartHalfWidth + 0.18) ||
    along > nose ||
    along < -nose - Math.abs(travel)
  )
    return null
  const angle =
    player.yaw + (travel < 0 ? Math.PI : 0) + Math.sign(travel) * (side < 0 ? -0.62 : 0.62)
  return { x, z, dx: Math.sin(angle), dz: -Math.cos(angle) }
}
