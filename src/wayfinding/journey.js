import { gatesFeet, onGatesStairs } from '../world/gates/gatesStairs.js'
import { groundStride, ride, canRide, passableStep } from '../gameplay/motion.js'
import { yieldTask } from '../engine/loadSlices.js'
import { network, waypoint } from './grid.js'

export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const heading = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1])
export const angle = (t) => Math.atan2(Math.sin(t), Math.cos(t))
export function lengthOf(line) {
  let sum = 0
  for (let i = 1; i < line.length; i++) sum += distance(line[i - 1], line[i])
  return sum
}

export function closest([x, z], [a, b], [u, v]) {
  const dx = u - a,
    dz = v - b
  const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
  return [a + t * dx, b + t * dz]
}

export function progress(line, point) {
  let at = 0,
    start = line[0],
    gap = Infinity
  for (let i = 1; i < line.length; i++) {
    const foot = closest(point, line[i - 1], line[i])
    const d = distance(point, foot)
    if (d < gap) {
      gap = d
      at = i
      start = foot
    }
  }
  const rest = [start, ...line.slice(at || 1)]
  return { gap, rest, metres: lengthOf(rest) }
}

export function lookAhead(rest, point, bike, indoor) {
  // Keep the turn at the foot of a return stair, going up or down.
  // After dismounting the projection can already be at the first step.
  if (!bike && !indoor) {
    for (const foot of gatesFeet) {
      const gap = distance(point, foot)
      if (gap > 1.5 || gap <= 0.12) continue
      if (distance(rest[0], foot) < 0.001 || (rest[1] && distance(rest[1], foot) < 0.001))
        return foot
    }
  }
  // Skipping a hairpin tells a cyclist to turn before the rear wheel
  // clears the obstacle. Keep pointing at the bend until they reach it.
  if (bike && rest.length > 2) {
    const [start, bend, after] = rest
    if (distance(start, bend) > 0.5 &&
        Math.abs(angle(heading(start, bend) - heading(bend, after))) > Math.PI * 2 / 3) {
      return bend
    }
  }
  return rest.find(q => distance(q, point) > (indoor ? 0.45 : 1.5)) ?? rest.at(-1)
}

// Ride the proposed centre line on a disposable pose. Clearance includes
// the wheelbase while turning and both tyres as they traverse a stair.
export function clearance({ ground, blocked, bikeBlocked }, bike) {
  return (a, b, previous) => {
    const d = distance(a, b)
    if (d < 0.0001) return true
    if (bike) {
      const yaw = heading(a, b)
      const p = { x: a[0], z: a[1], yaw: previous ?? yaw }
      if (!canRide(p.x, p.z, p.yaw, ground, bikeBlocked)) return false
      if (previous !== undefined) {
        ride(p, angle(yaw - p.yaw), 0, ground, bikeBlocked)
        if (Math.abs(angle(yaw - p.yaw)) > 1e-4) return false
      }
      ride(p, 0, d, ground, bikeBlocked)
      return Math.hypot(p.x - b[0], p.z - b[1]) < 1e-4
    }
    const n = Math.ceil(d / groundStride)
    let y = ground(...a),
      oldZ = a[1]
    for (let i = 1; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n,
        z = a[1] + ((b[1] - a[1]) * i) / n
      const h = ground(x, z)
      if (a[0] !== b[0] && a[1] !== b[1]) {
        // move() tries X first. A clear diagonal can clip a corner
        // between two stride endpoints even when both are open.
        const midway = ground(x, oldZ)
        if (!passableStep(y, midway) || blocked(x, oldZ)) return false
        y = midway
      }
      if (!passableStep(y, h) || blocked(x, z)) return false
      y = h
      oldZ = z
    }
    return true
  }
}

function follows(points, start, end) {
  const a = points[start],
    b = points[end]
  for (let j = start + 1; j < end; j++) {
    if (distance(points[j], closest(points[j], a, b)) > 0.85) return false
  }
  return true
}

export function frameBudget(signal) {
  let then = performance.now()
  return async () => {
    signal?.throwIfAborted()
    if (performance.now() - then < 4) return
    await yieldTask()
    signal?.throwIfAborted()
    then = performance.now()
  }
}

async function attach(links, point, bike, fits, pause, from = false) {
  const options = []
  for (const k of network(links, point, bike, 3.5)) {
    const p = waypoint(k)
    if (from ? fits(point, p) : fits(p, point)) options.push(k)
    if (options.length >= 4) break
    await pause()
  }
  return options
}

// Near a kerb or pond the rear wheel may have room for a shallow turn
// but not a pivot. Ease away from the edge and rejoin a nearby node.
// Both turns and both legs must pass the usual wheel and grade checks.
async function easeAway(points, i, yaw, fits, pause) {
  const a = points[i]
  let k = i + 1
  while (k < points.length - 1 && distance(a, points[k]) < 5) k++
  if (distance(a, points[k]) > 8 || distance(a, points[k]) < 2) return
  const target = heading(a, points[k])
  const side = yaw === undefined ? 1 : Math.sign(angle(target - yaw)) || 1
  const turns = yaw === undefined
    ? [target + Math.PI / 2 - .18, target - Math.PI / 2 + .18]
    : [yaw + .18 * side, yaw - .18 * side, yaw + .35 * side, yaw - .35 * side]
  for (const d of [3.5, 5]) {
    for (const turn of turns) {
      await pause()
      const bend = [a[0] + d * Math.sin(turn), a[1] - d * Math.cos(turn)]
      if (fits(a, bend, yaw) && fits(bend, points[k], turn))
        return { bend, k }
    }
  }
}

// Fit long chords to the path while keeping its shape at turns. Recheck
// every shortcut against the live world. Fall back to individual links at
// tight bends. A bad link sends the search back around the obstruction.
async function follow(keys, from, to, fits, pause, yaw, bike) {
  const points = [from, ...keys.map((k) => waypoint(k)), to]
  const initialYaw = yaw
  let beforeObstruction, triedDeparture = false
  const line = [from],
    failures = []
  for (let i = 0; i < points.length - 1; ) {
    const a = points[i]
    if (distance(a, points[i + 1]) < 0.0001) {
      i++
      continue
    }
    let j = Math.min(i + 24, points.length - 1)
    for (; j > i; j--) {
      if (!follows(points, i, j) || distance(a, points[j]) < 0.0001) continue
      await pause()
      if (fits(a, points[j], yaw)) break
    }
    if (j === i && bike && !triedDeparture && distance(a, from) < 8) {
      triedDeparture = true
      const turn = await easeAway(points, i, yaw, fits, pause)
      if (turn) {
        // Remove a redundant metre-long launch leg only when the smoother
        // departure also clears the obstacle from the original heading.
        if (line.length === 2 && distance(from, a) < 1.5 &&
            fits(from, turn.bend, initialYaw) &&
            fits(turn.bend, points[turn.k], heading(from, turn.bend))) line.pop()
        line.push(turn.bend, points[turn.k])
        yaw = heading(turn.bend, points[turn.k])
        i = turn.k
        continue
      }
    }
    if (j === i) {
      beforeObstruction ??= line.slice()
      failures.push(i)
      // A distant arrival cannot repair an impossible departure. Avoid
      // simulating the entire campus beyond a blocked first turn.
      if (bike && distance(from, a) < 8 && distance(from, to) > 34) break
      if (failures.length >= 10) break
      j = i + 1
      yaw = undefined
    } else yaw = heading(a, points[j])
    line.push(points[j])
    i = j
  }
  return { line, failures, beforeObstruction }
}

const blockedDeparture = Symbol('blocked departure')

// A walk-in connects the last accessible grid point to a narrow doorway.
// The last leg stays out of the ride line until the rider dismounts.
function complete(line, goal, bike) {
  if (goal.walkIns) {
    if (bike) {
      const finish = [line.at(-1), goal.position]
      return { line, goal, bike, finish, metres: lengthOf(line) + lengthOf(finish) }
    }
    line.push(goal.position)
  }
  return { line, goal, bike, metres: lengthOf(line) }
}

async function direct(engine, world, from, goals, bike, signal) {
  const pause = frameBudget(signal)
  const fits = clearance(world, bike)
  for (const goal of goals) {
    const d = distance(from, goal.position)
    // A whole flight is slightly longer than the usual local shortcut.
    if (d < (goal.walkIns && !bike ? 5 : 4) && fits(from, goal.position, world.yaw))
      return { line: [from, goal.position], goal, bike, metres: d }
  }
  // Starting beside the stairs should not send a walker back out to
  // a grid point and then through the very same approach.
  for (const goal of goals) {
    for (const foot of goal.walkIns ?? []) {
      if (distance(from, foot) >= 3 || !fits(from, foot, world.yaw) ||
          !clearance(world, false)(foot, goal.position)) continue
      return complete([from, foot], goal, bike)
    }
  }
  const { links, search } = engine
  const starts = await attach(links, from, bike, fits, pause, true)
  if (bike && !starts.length) return blockedDeparture
  // From inside a narrow stair enclosure the nearest graph nodes can
  // all be behind a rail. Leave by an open foot before joining the grid.
  const departures = new Map()
  if (!bike && !starts.length && onGatesStairs(...from)) {
    for (const foot of gatesFeet) {
      if (!fits(from, foot)) continue
      for (const k of await attach(links, foot, false, fits, pause, true)) {
        starts.push(k)
        departures.set(k, foot)
      }
    }
  }
  // Walking the last 26 m cannot help when every attempt stops
  // within the first 8 m and the destination is farther than both.
  let stalled = bike && goals.every((goal) => distance(from, goal.position) > 34)
  const ends = new Map()
  for (const goal of goals) {
    for (const point of goal.walkIns ?? [goal.position]) {
      if (goal.walkIns && !clearance(world, false)(point, goal.position)) continue
      for (const k of await attach(links, point, bike, fits, pause)) ends.set(k, { goal, point })
    }
  }
  const excluded = []
  for (let attempt = 0; attempt < 7 && starts.length && ends.size; attempt++) {
    await pause()
    const keys = await search(starts, [...ends.keys()], bike, excluded, signal)
    signal?.throwIfAborted()
    if (!keys) return stalled && attempt ? blockedDeparture : null
    const { goal, point } = ends.get(keys.at(-1))
    const departure = departures.get(keys[0])
    const { line, failures, beforeObstruction } = await follow(
      keys,
      departure ?? from,
      point,
      fits,
      pause,
      world.yaw,
      bike,
    )
    if (!failures.length) {
      if (departure) line.unshift(from)
      return complete(line, goal, bike)
    }
    stalled &&= lengthOf(beforeObstruction) < 8
    if (bike && attempt >= 1 && beforeObstruction.length > 1) {
      const end = beforeObstruction.at(-1)
      const travelled = lengthOf(beforeObstruction)
      if (distance(end, goal.position) < 22) {
        const walk = await direct(engine, world, end, [goal], false, signal)
        if (walk && walk.metres < Math.min(26, travelled)) {
          return {
            line: beforeObstruction,
            bike,
            goal,
            finish: walk.line,
            metres: travelled + walk.metres,
          }
        }
      }
    }
    for (const i of failures) {
      if (i === 0) starts.splice(starts.indexOf(keys[0]), 1)
      else if (i === keys.length) ends.delete(keys.at(-1))
      else excluded.push([keys[i - 1], keys[i]])
    }
  }
  return stalled && ends.size ? blockedDeparture : null
}

// A rider alongside a table or wall can have enough width to roll forward
// but no room to pivot either way. The first usable turn may connect to
// different graph nodes. Try only one fresh search, with the same yaw.
async function leaveNarrowLane(engine, world, from, goals, signal) {
  const { yaw } = world
  const fits = clearance(world, true)
  const dx = Math.sin(yaw),
    dz = -Math.cos(yaw)
  function turnable(point) {
    const [x, z] = point
    return [-0.12, 0.12].some((d) => fits(point, [x + d * dz, z - d * dx], yaw))
  }
  if (turnable(from)) return
  for (let d = 1; d <= 4; d++) {
    signal?.throwIfAborted()
    const next = [from[0] + dx * d, from[1] + dz * d]
    if (!fits(from, next, yaw)) break
    if (!turnable(next)) continue
    const route = await direct(engine, world, next, goals, true, signal)
    if (route && route !== blockedDeparture)
      return { ...route, line: [from, ...route.line], metres: route.metres + d }
    break
  }
}

// Some covered entries admit a walker but leave no room to turn the
// handlebars. Offer a verified short walking leg instead of a line through
// the obstruction. Never replace an entire bicycle trip with a walk.
export async function journey(engine, world, from, goals, bike, signal) {
  const path = await direct(engine, world, from, goals, bike, signal)
  if (bike && goals.length && Number.isFinite(world.yaw) && (!path || path === blockedDeparture)) {
    const route = await leaveNarrowLane(engine, world, from, goals, signal)
    if (route) return route
  }
  if (path === blockedDeparture) return null
  if (path || !bike || !goals.length) return path
  const walk = await direct(engine, world, from, goals, false, signal)
  if (!walk) return null
  let tail = 0
  for (let j = walk.line.length - 1; j > 0; j--) {
    const a = walk.line[j - 1],
      b = walk.line[j]
    const d = distance(a, b)
    for (let s = 0; s < d; s += 1) {
      if (tail + s > 26 || tail + s > walk.metres * 0.5) return null
      if (tail + s < Math.min(20, walk.metres * 0.46)) continue
      const position = [b[0] + ((a[0] - b[0]) * s) / d, b[1] + ((a[1] - b[1]) * s) / d]
      if (world.bikeBlocked(...position, false)) continue
      const first = await direct(
        engine,
        world,
        from,
        [{ position, name: 'Dismount' }],
        true,
        signal,
      )
      if (first === blockedDeparture) return null
      if (!first || first.finish) continue
      const finish = [position, ...walk.line.slice(j)]
      return { ...first, finish, goal: walk.goal, metres: first.metres + lengthOf(finish) }
    }
    tail += d
  }
  return null
}
