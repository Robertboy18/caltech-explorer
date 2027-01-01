import { paceRoute, stridePhase, turnout } from './stroll'
import { wardrobe } from './people'

// Walking friends and a few runners. Like the seated figures they are
// scenery: they block nothing, cannot be spoken to or knocked down, and a
// shared room has none of them, so its students stay the ones it knows about.

const abreast = 0.62,
  file = 0.85,
  // Half the room a figure needs either side of where it walks.
  edge = 0.26,
  swerve = 0.8,
  runStride = 2.9,
  mostRunners = 8
const frac = (v) => v - Math.floor(v)
const golden = 0.6180339887
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

// Most students still walk alone. The one met on the Mall always does.
export const groupSize = (id) => (id % 10 === 7 ? 3 : id && (id % 5 === 2 || id % 8 === 3) ? 2 : 1)

function look(i) {
  const pick = (list, k) => list[Math.floor(frac(i * k + 0.17) * list.length)]
  return {
    id: i,
    size: 0.92 + 0.12 * frac(i * golden),
    long: frac(i * 0.754877) < 0.36,
    pack: frac(i * 0.569840) < 0.55,
    skin: pick(wardrobe.skin, golden),
    hair: pick(wardrobe.hair, 0.754877),
    shirt: pick(wardrobe.shirt, 0.569840),
    pants: pick(wardrobe.pants, 0.438579),
  }
}

// A shirt that none of the others in the group has on.
function unlike(figure, others) {
  const { shirt } = wardrobe
  let i = shirt.indexOf(figure.shirt)
  while (others.some((o) => o.shirt === shirt[i % shirt.length])) i++
  return { ...figure, shirt: shirt[i % shirt.length] }
}

const middle = (r) => ({ x: r.x + (r.dx * r.length) / 2, z: r.z + (r.dz * r.length) / 2 })

// Whether two stretches of footway keep this far apart all the way.
function apart(a, b, gap) {
  const m = middle(a),
    n = middle(b)
  if (Math.hypot(m.x - n.x, m.z - n.z) > (a.length + b.length) / 2 + gap) return true
  for (let t = 0; t <= a.length; t += 1) {
    const x = a.x + a.dx * t,
      z = a.z + a.dz * t
    const u = clamp((x - b.x) * b.dx + (z - b.z) * b.dz, 0, b.length)
    if (Math.hypot(x - b.x - b.dx * u, z - b.z - b.dz * u) < gap) return false
  }
  return true
}

// Long footways that no walker uses at any hour, well apart from each other.
function runningRoutes(routes, walked) {
  const used = [...new Set(walked)]
  const chosen = []
  for (const route of routes.filter((r) => r.length >= 30).sort((a, b) => b.length - a.length)) {
    const m = middle(route)
    if (chosen.some((o) => Math.hypot(middle(o).x - m.x, middle(o).z - m.z) < 90)) continue
    if (!used.every((u) => apart(route, u, 3))) continue
    chosen.push(route)
    if (chosen.length === mostRunners) break
  }
  return chosen
}

export function company(people, routes, shifts, ground, clear) {
  const mates = people.flatMap((leader, n) => {
    const group = [leader]
    return Array.from({ length: groupSize(leader.id) - 1 }, (_, k) => {
      const figure = unlike(look(101 + n * 2 + k), group)
      group.push(figure)
      return { leader, k, figure, offset: frac((n * 2 + k) * golden) * 2, stride: 0, tuck: 0 }
    })
  })
  const runners = runningRoutes(routes, [...people, ...shifts.flat()]).map((route, i) => ({
    route,
    n: i + 1,
    // An id that does not pause long at either end.
    pace: { id: 4 * i + 2, speed: 2.8 + 0.12 * (i % 4), phase: frac(i * golden) * 2 },
    figure: {
      ...look(4 * i + 2),
      run: true,
      lean: 0.16,
      pack: false,
      pants: 0x2b2f3a,
    },
    stride: {},
    aside: 0,
  }))
  const level = (x, z, y) => Math.abs(ground(x, z) - y) < 1.2

  // Which sides of a footway have room to walk two abreast, found once.
  const rooms = new WeakMap()
  function sides(route) {
    let found = rooms.get(route)
    if (found) return found
    const { x, z, dx, dz, length } = route
    found = [1, -1].filter((side) => {
      for (let t = 0; t <= length; t += 0.5) {
        const a = x + dx * t,
          c = z + dz * t,
          y = ground(a, c)
        for (const out of [abreast, abreast + edge]) {
          const u = a + dz * side * out,
            v = c - dx * side * out
          if (!clear(u, v) || Math.abs(ground(u, v) - y) > 0.17) return false
        }
      }
      return true
    })
    rooms.set(route, found)
    return found
  }

  function turn(m, yaw, dt) {
    const gap = Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw))
    m.yaw += gap * Math.min(1, dt * 9)
  }

  function follow(m, time, player, vehicle, busy) {
    const p = m.leader
    const route = !p.offstage && p.X !== undefined ? shifts[p.period][p.id] : undefined
    const open = route && sides(route)
    // The first takes one side, a third the other.
    const first = p.id % 2 ? 1 : -1
    const side = open && (open.includes(first) ? [first, -first] : [-first, first]).filter((s) => open.includes(s))[m.k]
    if (!side) {
      m.X = undefined
      return
    }
    const dt = m.time === undefined ? 0 : clamp((time - m.time) * 0.001, 0, 0.1)
    m.time = time
    // While the leader is down or called away, wait where they are.
    const waiting = m.X !== undefined && (p.fall || busy(p))
    let x = m.X,
      z = m.Z
    if (!waiting) {
      const way = p.stride.reverse ? -1 : 1
      const wx = route.dx * way,
        wz = route.dz * way
      const gx = player.x - p.X,
        gz = player.z - p.Z
      const near =
        vehicle !== 'none' &&
        Math.hypot(gx, gz) < (vehicle === 'walk' ? 3.2 : 8) &&
        level(player.x, player.z, ground(p.X, p.Z))
      // Step ahead of a visitor who comes from behind, else drop behind.
      if (near && !m.tuck) m.front = gx * wx + gz * wz < 0
      m.tuck = clamp(m.tuck + (near ? 2.5 : -2.5) * dt, 0, 1)
      const t = m.tuck * m.tuck * (3 - 2 * m.tuck)
      const out = side * abreast * (1 - t),
        along = (m.front ? 1 : -1) * file * (m.k + 1) * t
      x = p.X + route.dz * out + wx * along
      z = p.Z - route.dx * out + wz * along
    }
    let dx = 0,
      dz = 0
    if (m.X === undefined || Math.hypot(x - m.X, z - m.Z) > 8) {
      m.X = x
      m.Z = z
      m.yaw = p.heading
    } else {
      const far = Math.hypot(x - m.X, z - m.Z),
        most = dt * Math.max(2.4, p.speed * 2),
        share = far > most ? most / far : 1
      dx = (x - m.X) * share
      dz = (z - m.Z) * share
      m.X += dx
      m.Z += dz
    }
    const moved = Math.hypot(dx, dz)
    m.stride += moved
    // Face the way of any catching up, else as the leader does.
    const catching = Math.hypot(x - m.X, z - m.Z) > 0.2 && moved > 0
    turn(m, catching ? Math.atan2(dx, dz) : waiting ? Math.atan2(p.X - m.X, p.Z - m.Z) : p.heading, dt)
    m.phase = (m.stride + m.offset) * stridePhase
    m.gait = dt ? Math.min(1, moved / (dt * p.speed)) : 0
    return m
  }

  function jog(r, time, eye, player, vehicle, hour, retimed) {
    const { x, z, dx, dz, length } = r.route
    const wanted = turnout(r.n, 0, false, hour)
    // As with walkers, nobody comes or goes in front of a visitor.
    if (r.here === undefined || retimed || Math.hypot(eye.x - x, eye.z - z) > 100 + length) r.here = wanted
    if (!r.here) return
    const dt = r.time === undefined ? 0 : clamp((time - r.time) * 0.001, 0, 0.1)
    r.time = time
    const step = time * 0.001 * r.pace.speed
    const { u, rotation, reverse, pace } = paceRoute(r.pace, step, length, r.stride)
    const bx = x + dx * u,
      bz = z + dz * u
    const way = reverse ? -1 : 1
    const along = ((player.x - bx) * dx + (player.z - bz) * dz) * way
    const across = (player.x - bx) * dz - (player.z - bz) * dx
    const y = ground(bx, bz)
    const fits = (out) => {
      const a = bx + dz * out,
        c = bz - dx * out
      return clear(a, c) && Math.abs(ground(a, c) - y) < 0.18
    }
    let goal = 0
    if (
      vehicle !== 'none' &&
      along > -1.5 &&
      along < (vehicle === 'walk' ? 6 : 14) &&
      Math.abs(across) < swerve &&
      level(player.x, player.z, y)
    ) {
      // Keep to the side already taken, else the one away from the visitor.
      const hand = Math.sign(r.aside) || (across > 0 ? -1 : 1)
      goal = [hand * swerve, -hand * swerve].find(fits) ?? 0
    }
    r.aside += clamp(goal - r.aside, -2.2 * dt, 2.2 * dt)
    r.X = bx + dz * r.aside
    r.Z = bz - dx * r.aside
    r.yaw = Math.atan2(dx, dz) + rotation
    r.phase = step * runStride
    r.gait = pace
    return r
  }

  return {
    // The most figures that can be drawn at once.
    capacity: mates.length + runners.length,
    step(time, eye, player, hour, { vehicle, busy, retimed }) {
      const out = []
      for (const m of mates) if (follow(m, time, player, vehicle, busy)) out.push(m)
      for (const r of runners) if (jog(r, time, eye, player, vehicle, hour, retimed)) out.push(r)
      for (const m of out) {
        m.figure.X = m.X
        m.figure.Z = m.Z
      }
      return out
    },
    // Start afresh after a spell in a shared room.
    reset() {
      for (const m of mates) Object.assign(m, { X: undefined, time: undefined, tuck: 0 })
      for (const r of runners) Object.assign(r, { here: undefined, time: undefined, aside: 0 })
    },
  }
}
