// Only short, timed walking segments cross the wire. Long paths and searches
// stay with the authority (the solo game or the room Worker).
import { driveStairs } from '../world/athenaeum/athenaeumPlan.js'
import { network, tile, waypoint } from '../wayfinding/grid.js'

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const point = (k) => {
  const [x, z] = waypoint(k)
  return { x, z }
}
const plans = new WeakMap()
export function companion(owner, at, now) {
  const { x, z, yaw = 0, step = 0 } = at
  return { owner, home: { x, z }, x, z, yaw, step, time: now, start: now, line: [], speed: 0 }
}

export function buddyAt(b, now) {
  let d = (Math.max(0, now - b.time) * b.speed) / 1000
  let { x, z, yaw, step } = b
  for (const q of b.line) {
    const length = Math.hypot(q.x - x, q.z - z)
    if (length < 0.00001) continue
    yaw = Math.atan2(q.x - x, q.z - z)
    if (d < length)
      return {
        x: x + ((q.x - x) * d) / length,
        z: z + ((q.z - z) * d) / length,
        yaw,
        step: step + d,
        gait: 1,
        fall: 0,
      }
    x = q.x
    z = q.z
    step += length
    d -= length
  }
  return { x, z, yaw, step, gait: 0, fall: 0 }
}

// A pause during asynchronous routing keeps the exclusions and pending
// result. Explicitly waiting for the owner cancels that route instead.
export function wait(b, now) {
  plans.delete(b)
  return pause(b, now)
}
function pause(b, now) {
  if (!b.line.length) return false
  const { x, z, yaw, step } = buddyAt(b, now)
  Object.assign(b, { x, z, yaw, step, time: now, line: [], speed: 0 })
  return true
}
// Rejoining a returning walker must preserve their original place and
// clock on the scheduled path, even after several invitations.
export function resumeBuddy(b, owner, now) {
  wait(b, now)
  b.owner = owner
  plans.delete(b)
}
export function dismiss(b, now) {
  wait(b, now)
  b.owner = null
  plans.delete(b)
}

// Connect the actual start and end, in the direction the companion
// will walk. A close waypoint can be on the other side of a railing.
function attach(links, at, open, outward, space = 0) {
  const count = outward ? 3 : 4
  const clear = outward ? open : (a, b) => open(b, a)
  function visible(from) {
    const keys = []
    for (const k of network(links, [from.x, from.z], false, count)) {
      if (clear(from, point(k))) keys.push(k)
      if (keys.length === count) break
    }
    return keys
  }
  function join(p) {
    const keys = visible(p)
    if (keys.length) return { keys, via: [] }
    // At the Athenaeum the grid has no point on either narrow flight.
    const stairs = driveStairs(p)
    if (!stairs) return
    const [top, foot] = stairs
    if (clear(p, foot)) return { keys: visible(foot), via: [foot] }
    if (!clear(top, foot)) return
    if (!clear(p, top)) {
      // At a porch corner the diagonal from the stair catches the end
      // of the parapet. Turn at the top before coming toward the wall.
      const turn = { x: p.x, z: top.z }
      if (!clear(p, turn) || !clear(turn, top)) return
      stairs.unshift(turn)
    }
    return { keys: visible(foot), via: outward ? stairs : stairs.reverse() }
  }
  const route = join(at)
  if (route?.keys.length) return route
  // Someone already standing on the free side of a 12.5 cm arrival cell
  // may step off it. When approaching that person, stop on the clear side.
  // Probe just one ring and check the actual segments in walking order.
  const offsets = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ]
  for (const [dx, dz] of offsets) {
    const near = { x: at.x + dx / 8, z: at.z + dz / 8 }
    // A returning student can resume the schedule within 14 cm of home.
    // When the exact point is a mixed cell, use a cardinal neighbour.
    const within = !dx || !dz
    if (!(outward || space || within ? open(at, near) : open(near, at))) continue
    const path = join(near)
    if (!path?.keys.length) continue
    if (outward) path.via.unshift(near)
    else path.via.push(near)
    return path
  }
  return { keys: [], via: [] }
}

// Cache a path until the target moves significantly. Follow short clear
// stretches directly and never send a new search for every animation frame.
export function follow(b, goal, now, open, graph) {
  let plan = plans.get(b)
  if (plan && now < plan.next) return
  if (!plan) {
    plan = { path: [], retry: 0, excluded: [] }
    plans.set(b, plan)
  }
  plan.next = now + 350
  const at = buddyAt(b, now)
  const gap = dist(at, goal)
  const space = b.owner == null ? 0 : 1.85
  if (!space && gap < 0.14) return 'home'
  const direct = gap <= 12 && open(at, goal)
  // The landing above the drive is less than two metres away on the map.
  // Stay on the detour around the wall until the owner is actually in reach.
  const close = space && gap < space + 0.14
  const stop = plan.stop
  if (close && (direct || open(goal, at) || (stop && dist(goal, stop) < 0.2 && open(at, stop)))) {
    if (plan.path.length || plan.pending)
      plans.set(b, { next: plan.next, path: [], retry: 0, excluded: [], stop })
    return pause(b, now)
  }
  if (
    !direct &&
    !plan.pending &&
    now >= plan.retry &&
    (!plan.path.length || dist(goal, plan.goal) > Math.max(4, gap * 0.24))
  ) {
    if (plan.goal && dist(goal, plan.goal) > 4) plan.excluded = []
    plan.goal = { x: goal.x, z: goal.z }
    plan.retry = now + (gap > 50 ? 4000 : 1600)
    let starts, ends
    const find = (g) => {
      starts = attach(g.links, at, open, true)
      if (!starts.keys.length) return
      ends = attach(g.links, goal, open, false, space)
      if (!ends.keys.length) return
      return g.search(starts.keys, ends.keys, false, plan.excluded)
    }
    const apply = (path) => {
      plan.pending = false
      if (path?.length && dist(at, buddyAt(b, b.time)) < 5) {
        plan.stop = ends.via.at(-1)
        plan.path = starts.via.concat(path.map(point), ends.via)
      }
    }
    const g = graph()
    const path = g?.then ? g.then(find) : g && find(g)
    if (path?.then) {
      plan.pending = true
      path.then(apply, () => {
        plan.pending = false
      })
    } else apply(path)
  }
  if (direct) plan.path = []
  const speed = gap > 7 ? 2.32 : 1.53
  // A close detour can curve toward the owner as the wall ends. Reserve
  // room for both people even when the next target is a turning point.
  let left = close ? speed * 0.95 : Math.min(speed * 0.95, gap - space)
  let from = at
  const line = []
  while (left > 0.001 && line.length < 4) {
    let to = goal
    if (!direct) {
      const path = plan.path
      // Even the last centimetre can be the turn around a solid corner.
      while (path.length && dist(from, path[0]) < 0.00001) path.shift()
      let i = Math.min(path.length, 5) - 1
      while (i >= 0 && !open(from, path[i])) i--
      if (i < 0) {
        // A live sweep can invalidate a baked link. Retry around the
        // exact rejected edge without affecting any other visitor.
        if (path.length) {
          const a = tile(from.x, from.z),
            b = tile(path[0].x, path[0].z)
          if (
            a >= 0 &&
            b >= 0 &&
            a !== b &&
            dist(from, point(a)) < 0.00001 &&
            dist(path[0], point(b)) < 0.00001 &&
            dist(from, path[0]) < 1.42
          ) {
            if (plan.excluded.length === 12) plan.excluded.shift()
            plan.excluded.push([a, b])
          }
        }
        plan.path = []
        break
      }
      path.splice(0, i)
      to = path[0]
    }
    const length = dist(from, to)
    if (!length) break
    if (close && (to.x - from.x) * (goal.x - from.x) + (to.z - from.z) * (goal.z - from.z) > 0) {
      // Still allow a companion on the far side of a rail to back away.
      left = Math.min(left, dist(from, goal) - 0.85)
      if (left <= 0.001) break
    }
    const t = Math.min(1, left / length)
    from = { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t }
    line.push(from)
    left -= length
    if (direct) break
  }
  if (!line.length) return pause(b, now)
  const { x, z, yaw, step } = at
  Object.assign(b, { x, z, yaw, step, time: now, line, speed })
  plan.next = now + 700
  return true
}
