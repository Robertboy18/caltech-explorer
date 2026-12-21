// Only short, timed walking segments cross the wire. Long paths and searches
// stay with the authority (the solo game or the room Worker).
import { network, waypoint } from './wayfinding/grid.js'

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

export function wait(b, now) {
  if (!b.line.length) return false
  const { x, z, yaw, step } = buddyAt(b, now)
  Object.assign(b, { x, z, yaw, step, time: now, line: [], speed: 0 })
  plans.delete(b)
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

// Cache a path until the target moves significantly. Follow short clear
// stretches directly and never send a new search for every animation frame.
export function follow(b, goal, now, open, graph) {
  let plan = plans.get(b)
  if (plan && now < plan.next) return
  if (!plan) {
    plan = { path: [], retry: 0 }
    plans.set(b, plan)
  }
  plan.next = now + 350
  const at = buddyAt(b, now)
  const gap = dist(at, goal)
  const space = b.owner == null ? 0 : 1.85
  if (gap < space + 0.14) {
    if (!space) return 'home'
    return wait(b, now)
  }
  const direct = gap <= 12 && open(at, goal)
  if (
    !direct &&
    !plan.pending &&
    now >= plan.retry &&
    (!plan.path.length || dist(goal, plan.goal) > Math.max(4, gap * 0.24))
  ) {
    plan.goal = { x: goal.x, z: goal.z }
    plan.retry = now + (gap > 50 ? 4000 : 1600)
    const find = (g) => {
      const starts = network(g.links, [at.x, at.z], false, 3).filter((k) => open(at, point(k)))
      const ends = network(g.links, [goal.x, goal.z], false, 4)
      if (!starts.length || !ends.length) return
      return g.search(starts.slice(0, 3), ends.slice(0, 4), false, [])
    }
    const apply = (path) => {
      plan.pending = false
      if (path?.length && dist(at, buddyAt(b, b.time)) < 5) plan.path = path.map(point)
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
  let left = Math.min(speed * 0.95, gap - space)
  let from = at
  const line = []
  while (left > 0.001 && line.length < 4) {
    let to = goal
    if (!direct) {
      const path = plan.path
      while (path.length && dist(from, path[0]) < 0.08) path.shift()
      let i = Math.min(path.length, 5) - 1
      while (i >= 0 && !open(from, path[i])) i--
      if (i < 0) {
        plan.path = []
        break
      }
      path.splice(0, i)
      to = path[0]
    }
    const length = dist(from, to)
    if (!length) break
    const t = Math.min(1, left / length)
    from = { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t }
    line.push(from)
    left -= length
    if (direct) break
  }
  if (!line.length) return wait(b, now)
  const { x, z, yaw, step } = at
  Object.assign(b, { x, z, yaw, step, time: now, line, speed })
  plan.next = now + 700
  return true
}
