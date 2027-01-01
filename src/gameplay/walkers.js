import { companion, follow, dismiss, buddyAt, wait, resumeBuddy } from './buddy'
import { cartImpact, studentAt, studentFall, crowded, knocks, firmly } from '../together/movement'
import { cannonPose } from '../world/fleming/fleming'
import { wellBarrier } from '../world/other/labCourt'
import { courtBarrier } from '../world/athletics/athletics'
import { plazaBarrier } from '../world/grounds/plazas'
import { student, studentCount, schedule } from './students'
import { fieldBarrier } from '../world/athletics/fields'
import { walkerView } from './walkerView'
import { wardrobe } from './people'
import { outdoorSitters } from './sitters'
import { company } from './company'
import { buildingIndex } from './geo'
import { obstruction } from './navigation'
import { parkingBarrier } from '../world/grounds/parking'
import { deckBarrier } from '../world/athletics/aquatics'
import { mallBarrier } from '../world/hall/mall'
import { paceRoute, rejoinPhase, stridePhase, turnout } from './stroll'
import { complete } from '../engine/loadSlices'
import { spectatorBays } from '../world/athletics/tennis'

// Use straight stretches of footway so a walker never cuts across a bend.
export function walkingRoutes(data, ground, wet, at) {
  return complete(routeBatches(data, ground, wet, at))
}

// Whether there is room for someone walking at a point.
const footing = (ground, wet, at) => (x, z) =>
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

export function* routeBatches(
  data,
  ground,
  wet,
  at = buildingIndex(data.buildings),
) {
  const routes = []
  const clear = footing(ground, wet, at)
  let checked = 0
  for (const [points, , kind] of data.paths) {
    if (kind !== 'footway') continue
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i]
      const length = Math.hypot(X - x, Z - z)
      if (length < 13 || Math.abs(x) > 325 || z < -350 || z > 480) continue
      if (++checked % 8 === 0) yield
      const dx = (X - x) / length,
        dz = (Z - z) / length
      let y = ground(x, z),
        ok = true
      for (let t = 0; t <= length; t += 0.5) {
        const a = x + t * dx,
          c = z + t * dz,
          h = ground(a, c)
        // The west shoulder narrows at the two 5.79 m spectator bays.
        // Keep a second walking radius there and full clearance to the east.
        const court = a > -35 && a < -34 &&
          spectatorBays.some(([bx,bz]) => a > bx && a < bx+1.2 && Math.abs(c-bz)<3.5)
        const left = court && dz < -.99 ? .22 : .45
        const right = court && dz > .99 ? .22 : .45
        if (
          Math.abs(h - y) > 0.17 ||
          !clear(a, c) ||
          !clear(a + dz * left, c - dx * left) ||
          !clear(a - dz * right, c + dx * right)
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

export { cartImpact }

// Move a small share of the population toward the Mall, lunch, athletics
// and housing on already checked footways. Preserve the Mall crossing.
export function campusShifts(people, routes) {
  return [[-22, -65], [132, 34], [-120, 310], [205, 100]].map(([x, z]) => {
    const assigned = people.slice()
    const distance = r => Math.hypot(r.x + r.dx * r.length / 2 - x, r.z + r.dz * r.length / 2 - z)
    const candidates = routes.filter(r => distance(r) < 90).sort((a,b) => distance(a) - distance(b))
    const slots = people.map((_, i) => i).filter(i => i && distance(people[i]) > 150)
      .sort((a, b) => distance(people[b]) - distance(people[a]))
    let moved = 0
    for (const route of candidates) {
      if (moved >= Math.floor(people.length / 8) || moved >= slots.length) break
      if (assigned.some(r => Math.hypot(r.x - route.x + (r.dx*r.length-route.dx*route.length)/2,
        r.z - route.z + (r.dz*r.length-route.dz*route.length)/2) < 14)) continue
      assigned[slots[moved++]] = route
    }
    return assigned
  })
}

export function walkers(
  scene,
  data,
  ground,
  wet,
  at = buildingIndex(data.buildings),
  routes = walkingRoutes(data, ground, wet, at),
) {
  let seed = 3621
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const people = [],
    pick = (a) => a[Math.floor(random() * a.length)]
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
      stride: {},
      speed: 1.04 + random() * 0.45,
      size: 0.89 + random() * 0.2,
      skin: pick(wardrobe.skin),
      hair: pick(wardrobe.hair),
      shirt: pick(wardrobe.shirt),
      pants: pick(wardrobe.pants),
      long: random() < 0.36,
      pack: random() < 0.65,
    })
    if (people.length === studentCount) break
  }
  const shifts = campusShifts(people, routes)
  const others = company(people, routes, shifts, ground, footing(ground, wet, at))
  const peopleView = walkerView(scene, people.length + others.capacity)
  const sitters = outdoorSitters(scene, ground)
  const phases = people.map(p => p.phase)
  let nearby = []
  // One walker at a time can be called off the path to a spot nearby. They
  // hurry along their own route until they are abreast of it, cross over,
  // hold whatever pose the caller sets and go back the way they came.
  let errand
  const hurry = 2.5,
    stroll = 1.5
  const open = (a, b, spacing = 0.25, rise = 0.18) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / spacing)
    let y = ground(a.x, a.z)
    for (let i = 1; i <= n; i++) {
      const u = a.x + ((b.x - a.x) * i) / n,
        v = a.z + ((b.z - a.z) * i) / n,
        h = ground(u, v)
      if (Math.abs(h - y) > rise || obstruction(at, wet, ground, u, v) || wet(u, v, 0.4)) return false
      y = h
    }
    return true
  }
  // A companion climbs the same risers as one in a room (rooms/buddies.js).
  const climbable = (a, b) => open(a, b, 0.125, 0.32)
  // station(x, z) returns where to stand and the direction to face when
  // coming from that point. Returns a handle, or nothing if nobody can
  // reach the spot on level ground within a short walk of their route.
  function summon(station, range = 30) {
    if (errand) return
    let best
    for (const p of people) {
      if (p.buddy || p.fall || p.period === undefined || p.offstage) continue
      const r = shifts[p.period][p.id],
        aim = station(p.X, p.Z)
      const along = (x, z) => Math.max(1, Math.min(r.length - 1, (x - r.x) * r.dx + (z - r.z) * r.dz))
      // Stand on the side that faces the route and leave it abreast of there.
      const first = along(aim.x, aim.z),
        S = station(r.x + r.dx * first, r.z + r.dz * first),
        uD = along(S.x, S.z),
        D = { x: r.x + r.dx * uD, z: r.z + r.dz * uD },
        cross = Math.hypot(S.x - D.x, S.z - D.z)
      if (cross > range) continue
      const cost = Math.abs(along(p.X, p.Z) - uD) / hurry + cross / stroll
      if ((!best || cost < best.cost) && open(D, S)) best = { p, r, uD, D, S, cost }
    }
    if (!best) return
    const { p, r, uD, D, S } = best
    errand = {
      p,
      r,
      uD,
      D,
      S,
      station,
      stage: 'path',
      x: p.X,
      z: p.Z,
      yaw: Math.atan2(r.dx, r.dz),
      walked: 0,
      ready: false,
      pose: null,
      name: p.name,
      size: p.size,
      // Turn back at once, from wherever they are.
      leave() {
        if (this.stage === 'path') {
          this.D = { x: this.x, z: this.z }
          this.uD = Math.max(1, Math.min(r.length - 1, (this.x - r.x) * r.dx + (this.z - r.z) * r.dz))
        }
        this.stage = 'back'
        this.ready = false
        this.pose = null
      },
    }
    return errand
  }
  function run(e, time, step, length) {
    const p = e.p,
      dt = Math.min(0.1, Math.max(0, (time - p.time) * 0.001 || 0))
    // Hold the place on the route until the walker returns to it.
    p.delay = (p.delay || 0) + (time - p.time || 0)
    const turn = (yaw) => {
      const gap = Math.atan2(Math.sin(yaw - e.yaw), Math.cos(yaw - e.yaw))
      e.yaw += gap * Math.min(1, dt * 9)
    }
    const head = (to, speed) => {
      const d = Math.hypot(to.x - e.x, to.z - e.z),
        move = Math.min(d, speed * dt)
      if (d > 0.001) {
        turn(Math.atan2(to.x - e.x, to.z - e.z))
        e.x += ((to.x - e.x) / d) * move
        e.z += ((to.z - e.z) / d) * move
        e.walked += move
      }
      return d - move < 0.02
    }
    if (e.stage === 'path') {
      if (head(e.D, hurry)) {
        // Whoever was in the way at the start may have moved since.
        const S = e.station(e.x, e.z)
        if (open(e, S)) e.S = S
        e.stage = 'cross'
      }
    } else if (e.stage === 'cross') {
      if (head(e.S, stroll)) e.stage = 'ready'
    } else if (e.stage === 'ready') {
      turn(Math.atan2(e.S.face[0], e.S.face[1]))
      e.ready = true
    } else if (head(e.D, stroll)) {
      // Rejoin the route at this point, outbound.
      if (shifts[p.period]?.[p.id] === e.r)
        p.phase = rejoinPhase(p, step - (time - p.time) * .001 * p.speed, length, e.uD)
      p.pose = undefined
      errand = undefined
      return
    }
    p.pose = e.stage === 'ready' ? e.pose ?? { crouch: 0, hold: 0 } : undefined
  }
  let motion,
    sharedPeople,
    routing,
    retimed = false,
    clock = 0
  function graph() {
    if (!routing)
      routing = import('../wayfinding/engine')
        .then(({ engine }) => engine(data.paths))
        .catch(() => {
          routing = null
        })
    return routing
  }
  function releaseGraph() {
    const old = routing
    routing = null
    old?.then((g) => g?.stop())
  }
  const probes = new Set()
  let extras = []
  const tick = (time, eye, low, hour, player, button, travel = 0, vehicle = 'cart', floor = ground(player.x,player.z), indoors = false) => {
    clock=time
    const shift = schedule(hour)
    const bike = vehicle === 'bike'
    const sameLevel = (x,z) => Math.abs(ground(x,z)-floor) < 1.2
    ground.peopleBlocked = (x,z,mode,oldX=player.x,oldZ=player.z,wheel=false,radius) => {
      const riding = mode === 2
      const fast = motion ? firmly(player.pedalSpeed, motion.rules) : knocks(player.pedalSpeed)
      if (riding && fast) return false
      const from = {x:oldX,z:oldZ}, to = {x,z}
      return nearby.some(p => {
        // Feet can step over to someone lying down. A bike goes around.
        if (p.fall && !riding) return false
        const hit = crowded(from, to, [{x:p.X,z:p.Z}], riding, wheel ? .45 : radius) &&
          sameLevel(p.X,p.Z)
        if (hit) probes.add(p)
        return hit
      })
    }
    ground.peopleNear = (from, to) => {
      const dx = to.x - from.x, dz = to.z - from.z, length = Math.hypot(dx, dz)
      if (!length) return []
      const near = nearby.filter(p => !p.fall && sameLevel(p.X,p.Z))
      // Whoever is just ahead starts to step aside before being reached.
      for (const p of near) {
        const along = ((p.X-from.x)*dx + (p.Z-from.z)*dz) / length
        const across = Math.abs((p.X-from.x)*dz - (p.Z-from.z)*dx) / length
        if (along > 0 && along < 1.6 && across < .74) probes.add(p)
      }
      return near.map(p => ({x:p.X,z:p.Z}))
    }
    // Seats are scenery: no route, no contact and nothing to tell a room.
    sitters.update(eye, low, hour, { retimed })
    nearby = []
    const occupied = []
    let closest = 6.5,
      friend = null,
      active = false,
      bumped = false
    peopleView.begin()
    // Queue one figure, unless it is too far off to be seen.
    function show(p,X,Z,yaw,phase,fall,gait) {
      const horizontal = Math.hypot(eye.x - X, eye.z - Z)
      if (horizontal > (low ? 48 : 98)) return
      // Keep the same poses and colors. Only simplify the curves once
      // they are small on screen, including directly below a flight.
      const y = ground(X, Z)
      const range = Math.hypot(horizontal, (eye.y ?? y) - y - 1)
      p.distant = scene.userData.graphics !== 'maximum' && range > (p.distant ? 20 : 24)
      peopleView.queue(p, y, yaw, phase, range < 20, fall, gait)
      return true
    }
    function render(p,X,Z,yaw,step,fall,gait) {
      if (!show(p, X, Z, yaw, step * stridePhase, fall, gait)) return
      const distance = Math.hypot(X - player.x, Z - player.z)
      if (distance < 16) nearby.push(p)
      if ((!motion || (!p.fall && !p.pose)) && distance < closest && sameLevel(X,Z)) {
        closest = distance
        p.hour = hour
        friend = p
      }
      if (distance < 22) active = true
    }
    // Multiplayer never runs the solo encounter, sidestep or summon logic.
    // Keep its route phase, fall timers and active shift separate so a
    // hidden tab can join mid-animation without fast-forwarding the scene.
    if (motion) {
      sharedPeople ??= people.map(p => ({ ...p, phase: phases[p.id] }))
      for (const p of sharedPeople) {
        const record = motion.students[p.id]
        const period = record?.task?.period ?? motion.period
        const route = shifts[period][p.id]
        const state = studentAt(p,route,route!==people[p.id],period,time,record,motion.hour)
        p.offstage = !state
        if (!state) continue
        const {x,z,yaw,step,fall,gait,helping} = state
        p.X = x
        p.Z = z
        p.fall = record?.task?.kind === 'fall'
        p.pose = helping ? cannonPose() : undefined
        if (fall || helping) active = true
        render(p,x,z,yaw,step,fall,gait)
      }
    } else for (const p of people) {
      let period = shift
      // A first look, or a time set by hand, takes effect at once.
      const settled = p.period !== undefined && !retimed
      if (p.period !== undefined && p.period !== shift) {
        const next = shifts[shift][p.id]
        // Finish errands and recover in place. Wait until both routes are
        // out of sight before changing destinations.
        if (p.fall || errand?.p === p || (settled &&
            ((!p.offstage && Math.hypot(eye.x - p.X, eye.z - p.Z) < 100) ||
              Math.hypot(eye.x - next.x, eye.z - next.z) < 100 + next.length)))
          period = p.period
      }
      if(p.buddy)period=p.period
      const route = shifts[period][p.id]
      let outdoors = p.buddy || errand?.p === p || p.fall ||
        turnout(p.id, period, route !== p, hour)
      // Nobody vanishes or appears in front of a visitor as the hours pass.
      if (settled && !outdoors !== !!p.offstage && (p.offstage
        ? Math.hypot(eye.x - route.x, eye.z - route.z) < 100 + route.length
        : Math.hypot(eye.x - p.X, eye.z - p.Z) < 100))
        outdoors = !p.offstage
      p.offstage = !outdoors
      if (p.offstage) {
        p.period = period
        // Whoever comes out again starts afresh where their walk has got to.
        p.time = undefined
        p.offset = 0
        continue
      }
      const { x, z, dx, dz, length } = route
      if (p.fall && time >= p.fall.time + 4000) {
        if(!p.buddy)p.delay = (p.delay || 0) + 4000
        p.fall = undefined
        p.recovered = time
      }
      let step = ((p.fall?.time ?? time) - (p.delay || 0)) * 0.001 * p.speed
      const { u, reverse, rotation, pace } = paceRoute(p, step, length, p.stride)
      let X = x + dx * u,
        Z = z + dz * u
      let walking
      if (p.buddy) {
        const b = p.buddy
        if (!indoors || Number.isFinite(indoors.x)) {
          const { x, z } = indoors || player
          b.goal = { x, z }
        }
        const goal = b.owner === null ? b.home : b.goal
        if (p.fall) wait(b, time)
        else if (goal && follow(b, goal, time, climbable, graph) === 'home') {
          p.delay = (p.delay || 0) + time - b.start
          p.buddy = null
          if (!people.some((q) => q.buddy)) releaseGraph()
        }
        walking = buddyAt(b, time)
        X = walking.x
        Z = walking.z
        step = walking.step
      }
      const away = errand?.p === p ? errand : undefined
      if (away) {
        // Knocked down, they give up the errand and go back once they are up.
        if (!p.fall) run(away, time, step, length)
        else if (away.stage !== 'back') {
          away.leave()
          p.pose = undefined
        }
        X = away.x
        Z = away.z
      }
      // Leave the path temporarily to pass a stationary or approaching
      // visitor, including one catching up from behind. Keep the same side.
      if (p.period !== period) p.offset = 0
      const pass = vehicle === 'walk' || (bike && Math.abs(player.pedalSpeed || 0) <= 6)
      const gap = bike ? 1.31 : .74
      let waiting = false
      if (!walking && !p.fall && pass && p.period === period && !away) {
        const along = (player.x-X)*dx + (player.z-Z)*dz
        const side = (player.x-X)*dz - (player.z-Z)*dx
        const approaching = along*(reverse ? -1 : 1) > 0
        let goal = 0
        if (Math.abs(along)<2 && Math.abs(side)<gap && (approaching || p.offset || probes.has(p)) && sameLevel(X,Z))
          goal = Math.sign(p.offset || -side || 1) * gap
        const stride = Math.min(.12,(time-p.time)*.0016)
        const offset = p.offset + Math.max(-stride,Math.min(stride,goal-p.offset))
        if (offset || p.offset) {
          // Whether there is room this far aside of a point on the footway.
          const fits = (lx, lz, aside) => {
            const a = lx + dz*aside, c = lz - dx*aside
            return !obstruction(at,wet,ground,a,c) && !ground.railBlocked?.(a,c,.31) &&
              Math.abs(ground(a,c)-ground(lx,lz)) < .18
          }
          // Beside a post or a rail, don't jump back onto the footway. Walk
          // on at the same distance, a stride nearer, or a stride further out
          // if that is still within passing distance.
          const hand = Math.sign(p.offset), reach = Math.abs(p.offset)
          const back = hand * Math.max(0, reach - stride)
          const out = hand * Math.max(reach, Math.min(gap, reach + stride))
          let next = [offset, p.offset, back, out].find(v => fits(X, Z, v))
          if (next === undefined && p.offset) {
            // No way on yet, so stop where they got to and edge back there.
            const { u } = paceRoute(p, step - (time-p.time)*.001*p.speed, length)
            const a = x + dx*u, c = z + dz*u
            if (fits(a, c, back)) {
              waiting = true
              next = back
              X = a
              Z = c
            }
          }
          p.offset = next ?? 0
          X += dz*p.offset
          Z -= dx*p.offset
        }
      } else if (!p.fall) p.offset = 0
      if (!p.fall && travel && (bike || vehicle === 'cart') &&
          time - (p.recovered ?? -Infinity) > 1500) {
        const hit = cartImpact(player, travel, X, Z, bike)
        if (hit && sameLevel(X,Z) && !obstruction(at,wet,ground,(X+player.x)/2,(Z+player.z)/2)) {
          const max = bike ? 2.4 : 3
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
          if (bike) bumped = true
        }
      }
      let yaw = walking ? walking.yaw : away ? away.yaw : Math.atan2(dx, dz) + rotation
      let fall = 0
      let gait = walking ? walking.gait : away ? 1 : pace
      if (p.fall) {
        const down = studentFall(p.fall, time)
        ;({ x: X, z: Z, yaw, fall, gait } = down)
        step += down.stride
        if (fall < 1) active = true
      } else {
        // Pause route progress at a crossing instead of snapping past the
        // obstruction when it clears. Keep the encounter on the same floor.
        const distance = Math.hypot(X-player.x,Z-player.z)
        const yieldToPlayer = pass && distance < (bike ? 1.24 : .65) &&
          distance < Math.hypot(p.X-player.x,p.Z-player.z) && sameLevel(X,Z)
        if (!walking && p.time !== undefined && p.period === period && !away && (yieldToPlayer ||
            occupied.some(q => (q.X-X)**2+(q.Z-Z)**2 < .6**2))) {
          p.delay = (p.delay || 0) + time-p.time
          gait = 0
          X = p.X
          Z = p.Z
        } else if (!walking && p.period === period && !away && time > p.time) {
          if (waiting) p.delay = (p.delay || 0) + time-p.time
          // A person can sidestep to let a visitor pass while waiting at
          // the end of a route. Animate feet even when forward pace is zero.
          const lateral = Math.abs((X - p.X) * dz - (Z - p.Z) * dx)
          gait = Math.min(1, Math.max(waiting ? 0 : pace, lateral * 1000 / ((time - p.time) * p.speed)))
        }
      }
      p.period = period
      p.time = time
      p.X = X
      p.Z = Z
      p.heading = yaw
      occupied.push(p)
      render(p,X,Z,yaw,step+(away?.walked ?? 0),fall,gait)
    }
    // Company and runners are drawn only. They are never in `nearby`.
    extras = motion ? [] : others.step(time, eye, player, hour, {
      vehicle, retimed, busy: (p) => !!p.buddy || errand?.p === p,
    })
    for (const m of extras) {
      if (show(m.figure, m.X, m.Z, m.yaw, m.phase, 0, m.gait) && m.gait &&
          Math.hypot(m.X - player.x, m.Z - player.z) < 22) active = true
    }
    if (button.hidden === !!friend) button.hidden = !friend
    if (friend && button.textContent !== 'Talk to ' + friend.name + ' · T')
      button.textContent = 'Talk to ' + friend.name + ' · T'
    probes.clear()
    retimed = false
    return { friend, active: active || !!errand, bumped }
  }
  // Who is close enough to bump into, for a rider in a shared world.
  tick.near = () => nearby
  // Who walks or runs with the students, as drawn at the last step.
  tick.company = () => extras.map(({ leader, figure, X, Z, yaw, phase, gait }) =>
    ({ runner: !leader, leader, figure, X, Z, yaw, phase, gait }))
  tick.buddy = () => people.find((p) => p.buddy?.owner === 1)?.id
  // Where a student is on campus now, for the friend pins on the maps.
  tick.where = (id) => {
    const p = (motion ? sharedPeople : people)?.[id]
    if (p && !p.offstage && p.X !== undefined) return { x: p.X, z: p.Z }
  }
  tick.follow = (id) => {
    const next = people[id]
    if (id !== null && (!next || next.fall || next.pose || next.offstage || errand?.p === next))
      return false
    const prev = people[tick.buddy()]
    if (prev) dismiss(prev.buddy, clock)
    if (next) {
      if (next.buddy) resumeBuddy(next.buddy, 1, clock)
      else {
        const step = (clock - (next.delay || 0)) * 0.001 * next.speed
        next.buddy = companion(1, { x: next.X, z: next.Z, yaw: next.heading, step }, clock)
        // Home is their place on the footway, not where they stepped aside to.
        const { x, z, dx, dz, length } = shifts[next.period][next.id]
        const { u } = paceRoute(next, step, length)
        next.buddy.home = { x: x + dx * u, z: z + dz * u }
      }
    }
    return true
  }
  tick.multiplayer = next => {
    if(!motion && next){
      tick.follow(null)
      releaseGraph()
    }
    if (!!motion !== !!next) {
      others.reset()
      extras = []
      nearby = []
      sharedPeople = undefined
      retimed = true
    }
    motion = next
  }
  tick.draw = peopleView.draw
  tick.summon = summon
  // The visitor set the time, so the next step shows that hour's crowd.
  tick.retime = () => {
    retimed = true
  }
  return tick
}
