// Pure motion shared by the Worker and renderer. All timestamps use the
// active room clock, independent of frame rate, camera or graphics preset.
import {buddyAt} from '../buddy.js'
import { paceRoute, turnout } from '../stroll.js'
import { cartHalfLength, cartHalfWidth } from '../cartStops.js'

export const recoveryTime = 4000
export const immunity = 1500

export function fallenAt(hit, now) {
  if (!hit) return
  const age = Math.max(0, now - hit.time)
  if (age >= recoveryTime) return
  const t = Math.min(1, age / 680)
  const d = hit.run * t * (2 - t) * Math.min(1, (recoveryTime - age) / 850)
  return {
    x: hit.x + hit.dx * d,
    z: hit.z + hit.dz * d,
    yaw: Math.atan2(hit.dx, -hit.dz),
    tilt: Math.min(t, Math.max(0, (3150 - age) / 600)),
  }
}

export function applyFall(p, mode, motion, id, now) {
  const hit = motion?.falls[id]
  const fall = fallenAt(hit, now)
  if (fall) {
    p.x = fall.x
    p.z = fall.z
  } else if (
    p.knockdown &&
    mode === 0 &&
    !p.seat &&
    Math.hypot(p.x - p.knockdown.x, p.z - p.knockdown.z) < 0.4
  ) {
    p.x = p.knockdown.originX
    p.z = p.knockdown.originZ
  }
  p.knockdown = fall && { ...fall, originX: hit.x, originZ: hit.z }
  return !!fall
}

// Compute the very same route on the server and each client. Only exceptions
// (conversation, lifting the cannon, a collision) need to travel over the wire.
export function studentAt(person, route, moved, period, now, record) {
  const task = record?.task
  if(record?.buddy && task?.kind!=='fall'){
    const view=buddyAt(record.buddy,now)
    if(task?.kind==='talk')view.yaw=task.yaw
    return view
  }
  if (!task && !turnout(person.id, period, moved)) return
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
    const hit = fallenAt(task, now)
    if (hit) Object.assign(view, { x: hit.x, z: hit.z, yaw: hit.yaw + Math.PI, fall: hit.tilt })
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
    view.step += length
    view.helping = t === 1
    view.gait = view.helping ? 0 : 1
    view.yaw = view.helping ? task.yaw : Math.atan2(dx, dz) + (now > task.arriveAt ? Math.PI : 0)
  }
  return view
}

// Cart coordinates use local -Z as forward. Sweep the bumper over the
// distance travelled this frame, including reverse, with shoulder clearance.
export function cartImpact(player, travel, x, z, bike = false) {
  if (!travel) return null
  if (bike && Math.abs(travel) <= 6 * player.frameTime) return null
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
