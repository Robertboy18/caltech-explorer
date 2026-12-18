import { wellBarrier } from './labCourt'
import { courtBarrier } from './athletics'
import { plazaBarrier } from './plazas'
import { student, studentCount, schedule } from './students'
import { fieldBarrier } from './fields'
import { figures } from './people'
import { buildingIndex } from './geo'
import { obstruction } from './navigation'
import { parkingBarrier } from './parking'
import { deckBarrier } from './aquatics'
import { mallBarrier } from './mall'

// Use straight stretches of footway so a walker never cuts across a bend.
export function walkingRoutes(
  data,
  ground,
  wet,
  at = buildingIndex(data.buildings),
) {
  const routes = []
  const clear = (x, z) =>
    !obstruction(at, wet, ground, x, z) &&
    !ground.railBlocked?.(x, z, 0.31) &&
    !plazaBarrier(x, z, 0, 0.35) &&
    !courtBarrier(x, z, 0, 0.35) &&
    !fieldBarrier(x, z, 0, 0.45) &&
    !wet(x, z, 0.55) &&
    !wellBarrier(x, z, 0, 0.45) &&
    !mallBarrier(x, z, 0, 0.55) &&
    !parkingBarrier(x, z, 0, 0.55) &&
    !deckBarrier(x, z, 0, 0.55)
  for (const [points, , kind] of data.paths) {
    if (kind !== 'footway') continue
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i]
      const length = Math.hypot(X - x, Z - z)
      if (length < 13 || Math.abs(x) > 325 || z < -350 || z > 480) continue
      const dx = (X - x) / length,
        dz = (Z - z) / length
      let y = ground(x, z),
        ok = true
      for (let t = 0; t <= length; t += 0.5) {
        const a = x + t * dx,
          c = z + t * dz,
          h = ground(a, c)
        if (
          Math.abs(h - y) > 0.17 ||
          !clear(a, c) ||
          !clear(a + dz * 0.45, c - dx * 0.45) ||
          !clear(a - dz * 0.45, c + dx * 0.45)
        ) {
          ok = false
          break
        }
        y = h
      }
      if (ok) routes.push({ x, z, dx, dz, length })
    }
  }
  return routes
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
  const nose = bike ? 1.16 : 1.66
  if (Math.abs(side) > (bike ? .54 : .91) || along > nose || along < -nose - Math.abs(travel))
    return null
  const angle =
    player.yaw +
    (travel < 0 ? Math.PI : 0) +
    Math.sign(travel) * (side < 0 ? -0.62 : 0.62)
  return { x, z, dx: Math.sin(angle), dz: -Math.cos(angle) }
}

export function walkers(scene, data, ground, wet) {
  let seed = 3621
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const people = [],
    pick = (a) => a[Math.floor(random() * a.length)]
  const at = buildingIndex(data.buildings)
  const routes = walkingRoutes(data, ground, wet, at)
  // A short crossing on the lower mall gives new visitors someone to meet.
  routes.unshift({ x: -25, z: -26, dx: 1, dz: 0, length: 6 })
  for (const r of routes) {
    const a = r.x + (r.dx * r.length) / 2,
      c = r.z + (r.dz * r.length) / 2
    if (people.some((p) => Math.hypot(p.a - a, p.c - c) < 35)) continue
    people.push({
      ...student(people.length),
      ...r,
      a,
      c,
      phase: random() * 2,
      speed: 1.04 + random() * 0.45,
      size: 0.89 + random() * 0.2,
      skin: pick([0x633928, 0x99583e, 0xbc7951, 0xe3a675, 0xf4c5a2]),
      hair: pick([0x261b18, 0x453125, 0xc79352, 0x161619, 0x948883]),
      shirt: pick([0xf47731, 0x447e89, 0x873858, 0xe4bb54, 0x5063a3, 0xeee5d1]),
      pants: pick([0x304461, 0x3e393c, 0x706653]),
      long: random() < 0.36,
      pack: random() < 0.65,
    })
    if (people.length === studentCount) break
  }
  const crowd = figures(scene, people.length)
  const shifts = [0, 1, 2, 3].map((shift) =>
    people.map((_, i) => people[(i + shift * 11) % people.length]),
  )
  let nearby = []
  return (time, eye, low, hour, player, button, travel = 0, vehicle = 'cart', floor = ground(player.x,player.z)) => {
    const period = schedule(hour)
    const bike = vehicle === 'bike'
    const sameLevel = (x,z) => Math.abs(ground(x,z)-floor) < 1.2
    ground.peopleBlocked = (x,z,mode,oldX=player.x,oldZ=player.z) => {
      if (mode === 2 && Math.abs(player.pedalSpeed) > 6) return false
      return nearby.some(p => {
        const d = (x-p.X)**2 + (z-p.Z)**2
        return !p.fall && d < (mode === 2 ? .68 : .58)**2 &&
          d < (oldX-p.X)**2 + (oldZ-p.Z)**2 && sameLevel(p.X,p.Z)
      })
    }
    nearby = []
    const occupied = []
    let closest = 6.5,
      friend = null,
      active = false
    crowd.begin()
    for (const p of people) {
      const { x, z, dx, dz, length } = shifts[period][p.id]
      if (p.fall && time >= p.fall.time + 4000) {
        p.delay = (p.delay || 0) + 4000
        p.fall = undefined
        p.recovered = time
      }
      const step = ((p.fall?.time ?? time) - (p.delay || 0)) * 0.001 * p.speed,
        t = (step / (length - 2) + p.phase) % 2
      const u = 1 + (1 - Math.abs(1 - t)) * (length - 2)
      let X = x + dx * u,
        Z = z + dz * u
      // Leave the path temporarily to pass a stationary or approaching
      // visitor. Retain the chosen side until the visitor is behind us.
      if (p.period !== period) p.offset = 0
      const pass = vehicle === 'walk' || (bike && Math.abs(player.pedalSpeed || 0) <= 6)
      const gap = bike ? 1.31 : .74
      if (!p.fall && pass && p.period === period) {
        const along = (player.x-X)*dx + (player.z-Z)*dz
        const side = (player.x-X)*dz - (player.z-Z)*dx
        const approaching = along*(t>1 ? -1 : 1) > 0
        let goal = 0
        if (Math.abs(along)<2 && Math.abs(side)<gap && (approaching || p.offset) && sameLevel(X,Z))
          goal = Math.sign(p.offset || -side || 1) * gap
        const stride = Math.min(.12,(time-p.time)*.0016)
        const offset = p.offset + Math.max(-stride,Math.min(stride,goal-p.offset))
        if (offset || p.offset) {
          const a = X + dz*offset, c = Z - dx*offset
          if (!obstruction(at,wet,ground,a,c) && !ground.railBlocked?.(a,c,.31) &&
              Math.abs(ground(a,c)-ground(X,Z)) < .18) {
            p.offset = offset
            X = a
            Z = c
          } else p.offset = 0
        }
      } else if (!p.fall) p.offset = 0
      if (!p.fall && travel && (bike || vehicle === 'cart') &&
          time - (p.recovered ?? -Infinity) > 1500) {
        const hit = cartImpact(player, travel, X, Z, bike)
        if (hit && sameLevel(X,Z) && !obstruction(at,wet,ground,(X+player.x)/2,(Z+player.z)/2)) {
          const max = bike ? 1.8 : 3
          let run = 0
          for (let d = 0.25; d <= max; d += 0.25) {
            const a = X + hit.dx * d,
              c = Z + hit.dz * d
            if (
              wet(a, c, 0.4) ||
              obstruction(at, wet, ground, a, c) ||
              Math.abs(ground(a, c) - ground(X, Z)) > 0.45
            )
              break
            run = d
          }
          p.fall = { ...hit, time, run: Math.max(0, run - 0.9) }
        }
      }
      let yaw = Math.atan2(dx, dz) + (t > 1 ? Math.PI : 0)
      let fall = 0
      if (p.fall) {
        const f = p.fall
        const age = time-f.time
        fall = Math.min(1, age/680, Math.max(0,(3150-age)/600))
        const progress = Math.min(1,age/680)
        const d = f.run * progress * (2-progress) * Math.min(1,(4000-age)/850)
        X = f.x + f.dx * d
        Z = f.z + f.dz * d
        yaw = Math.atan2(-f.dx, -f.dz)
        if (fall < 1) active = true
      } else {
        // Pause route progress at a crossing instead of snapping past the
        // obstruction when it clears. Keep the encounter on the same floor.
        const distance = Math.hypot(X-player.x,Z-player.z)
        const yieldToPlayer = pass && distance < (bike ? 1.24 : .65) &&
          distance < Math.hypot(p.X-player.x,p.Z-player.z) && sameLevel(X,Z)
        if (p.period === period && (yieldToPlayer ||
            occupied.some(q => (q.X-X)**2+(q.Z-Z)**2 < .6**2))) {
          p.delay = (p.delay || 0) + time-p.time
          X = p.X
          Z = p.Z
        }
      }
      p.period = period
      p.time = time
      p.X = X
      p.Z = Z
      occupied.push(p)
      if (Math.hypot(eye.x - X, eye.z - Z) > (low ? 48 : 98)) continue
      const distance = Math.hypot(X - player.x, Z - player.z)
      if (distance < 16) nearby.push(p)
      if (distance < closest && sameLevel(X,Z)) {
        closest = distance
        p.hour = hour
        friend = p
      }
      if (distance < 22) active = true
      crowd.draw(
        p,
        X,
        ground(X, Z),
        Z,
        yaw,
        step * 4.6,
        Math.hypot(X - eye.x, Z - eye.z) < 20,
        fall,
      )
    }
    if (button.hidden === !!friend) button.hidden = !friend
    if (friend && button.textContent !== 'Talk to ' + friend.name + ' · T')
      button.textContent = 'Talk to ' + friend.name + ' · T'
    crowd.finish()
    return { friend, active }
  }
}
