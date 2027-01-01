import { clearDeck, deckAt, deckFor, deckHeight, hitsGuard, supportAbove } from '../src/gameplay/northLevels.js'
import { advanceBuddy } from './buddies.js'
import { wait } from '../src/gameplay/buddy.js'
import { worldHour } from './clock.js'
import {
  ground,
  staticBlock, nearDetail, stemBlock, arrivalBlock, arrivalLevel, westLevel, westBlock,
  routes,
  cannonBase,
  indoorBlock, indoorArrival, roomExit,
  knownRoom,
  flightBlock, crossesFlightPanel,
} from './playfield.js'
import { validTurns } from '../src/together/protocol.js'
import { diningLimit, flemingExit } from '../src/world/fleming/flemingPlan.js'
import { hallLifts, techDoor } from '../src/world/hall/hallPlan.js'
import { besideAxle, cannonHeight, cannonOnSpine } from './objects.js'
import { onWalkway } from './walkways.js'
import { indoorHeight } from './indoorHeight.js'
import { spectatorHeight } from '../src/world/braun/braunSteps.js'
import { cruise } from '../src/gameplay/momentum.js'
import { cartHalfLength, cartHalfWidth } from '../src/gameplay/cartStops.js'
import { axle, bikeRadius, canRide, tyreRadius } from '../src/gameplay/motion.js'
import {
  cartImpact,
  fallenAt,
  knocks,
  studentAt,
  recoveryTime,
  immunity,
} from '../src/together/movement.js'
import { concealed, playing } from './hideView.js'

// Tells clients this room knocks down for reversing bikes and fits narrow ones.
export const rules = 2
// Students keep one of four daily schedules.
const periodAt = (hour) => hour < 6 || hour >= 20 ? 3 : hour < 12 ? 0 : hour < 16 ? 1 : 2

export function initMotion(hour = 14) {
  return { students: {}, falls: {}, period: periodAt(hour), hour, rules }
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const sameLevel = (a, b) => a.room === b.room && Math.abs(a.y - b.y) < 1.2
const boarded = (s, id) => s.carts.some((c) => c.driver === id || c.passenger === id)
const running = (s, id) => s.world.activities?.sprint?.id === id

// The route manifest is produced once from the simulator's tested paths.
// Clients already have the same paths, so no walker stream is required.
export function studentPosition(motion, id, now) {
  const person = routes[id]
  if(!person)return
  const record = motion.students[id]
  const period = record?.task?.period ?? motion.period
  const path = person.paths[period]
  return studentAt(person, path, path.moved, period, now, record, motion.hour)
}

function endTask(record, now) {
  const task = record.task
  const end = Math.min(now, task.until)
  if(!record.buddy)record.delay = (record.delay ?? 0) + Math.max(0, end - task.time)
  if (task.kind === 'fall') record.recovered = end
  delete record.task
}

export function advanceMotion(s, now) {
  const m = s.world.motion
  const hour = worldHour(s.world, now),
    period = periodAt(hour)
  // How many students are about changes with the hour, not only the period.
  let changed = m.period !== period || m.hour !== hour
  m.period = period
  m.hour = hour
  for (const [id, hit] of Object.entries(m.falls)) {
    if (now < hit.time + recoveryTime) continue
    const player = s.players.find((p) => p.id === Number(id))
    if (player) player.recovered = hit.time + recoveryTime
    delete m.falls[id]
    changed = true
  }
  for (const record of Object.values(m.students)) {
    if(record.buddy && advanceBuddy(s,record,now))changed=true
    const task = record.task
    if (!task) continue
    if (task.until > now) {
      if (task.kind !== 'talk') continue
      const p = s.players.find((p) => p.id === task.owner && !p.until)
      // Visitors talk on foot or from a bike, not from the air or a cart.
      if (p?.pose && !p.pose.room && p.pose.mode !== 1 && !boarded(s, p.id) &&
          distance(p.pose, task) < 7) continue
    }
    endTask(record, now)
    changed = true
  }
  return changed
}

export function talkTo(s, p, id, now) {
  const m = s.world.motion
  if (id === null) {
    const record = Object.values(m.students).find(
      (r) => r.task?.kind === 'talk' && r.task.owner === p.id,
    )
    if (!record) return false
    endTask(record, now)
    return true
  }
  const a = p.pose
  if (
    !Number.isInteger(id) ||
    !routes[id] ||
    !a ||
    a.mode === 1 ||
    a.room ||
    m.students[id]?.task ||
    Object.values(m.students).some((r) => r.task?.kind === 'talk' && r.task.owner === p.id)
  )
    return false
  const b = studentPosition(m, id, now)
  if (!b || distance(a, b) > 6.6 || Math.abs(a.y - ground(b.x, b.z)) >= 1.2) return false
  const record = (m.students[id] ??= {})
  record.task = {
    kind: 'talk',
    owner: p.id,
    x: b.x,
    z: b.z,
    period: m.period,
    time: now,
    until: now + 20000,
    yaw: Math.atan2(a.x - b.x, a.z - b.z),
  }
  return true
}

// Sweep against the actual upper guard rectangles rather than the
// pavement. Only the stair can leave the landing for another height.
// Received x and z each have ±5 mm of rounding. The room uses the
// full envelope when it chooses a substitute pose itself.
const packedMargin = Math.SQRT2*.005
function crossesGallery(a,b,margin=0) {
  const up = westLevel(a.x,a.z,a.y), end = westLevel(b.x,b.z,b.y)
  if (up===undefined && end===undefined) return
  const n = Math.max(1, Math.ceil(distance(a,b) / .12))
  let last = a.y
  for (let i=1; i<=n; i++) {
    const x = a.x+(b.x-a.x)*i/n, z = a.z+(b.z-a.z)*i/n
    const level = westLevel(x,z,up ?? end)
    const y = level ?? arrivalLevel(x,z) ?? ground(x,z)
    if (Math.abs(y-last) > .4 || (level === undefined ? staticBlock(x,z) :
        westBlock(x,z,y,(b.mode===2 ? bikeRadius : .22)-margin, b.mode===2 ? 2.1 : 1.86))) return true
    last = y
  }
  return Math.abs(last-b.y)>.4
}

// A client sweeps before rounding x and z to centimetres. At the edge of
// a detail cell that can round a legal point into the neighbouring cell.
// Check only the half-centimetre square this sample could represent. Never
// use it for a spawn, jump, or server-chosen alternate position.
function stepBlocked(x,z) {
  if (!staticBlock(x,z) || besideAxle(x,z)) return false
  const e=.005
  if (!nearDetail(x,z,e)) return true
  return staticBlock(x-e,z-e) && staticBlock(x+e,z-e) &&
         staticBlock(x-e,z+e) && staticBlock(x+e,z+e)
}

export function obstructed(a, b) {
  const count = Math.ceil(distance(a, b) / 0.18)
  for (let i = 1; i <= count; i++)
    if (stepBlocked(a.x + ((b.x - a.x) * i) / count, a.z + ((b.z - a.z) * i) / count)) return true
  return false
}

// How far a step goes the way its end faces. A bike or cart that mostly goes
// sideways has not ridden there.
const forward = (a, b) => (b.x - a.x) * Math.sin(b.yaw) - (b.z - a.z) * Math.cos(b.yaw)
const skids = (travel, d) => Math.abs(travel) + 0.6 < d

// Rounding to centimetres can move a walker this far off an end of the gun.
const deckSlack = 0.01

// A step off the cannon starts inside the gun's footprint, so the sweep says
// nothing about it. It still has to end on open ground.
const offGunIntoSolid = (old, pose) =>
  cannonOnSpine(old) !== undefined && stepBlocked(pose.x, pose.z)

// Approach the station directly, or walk along the Mall before turning
// across the paving. Keep a deterministic return trip for late joiners.
export function reserveHelper(s, station, now, duration) {
  const m = s.world.motion
  let best
  for (const person of routes) {
    const id = person.id
    if (m.students[id]?.task || m.students[id]?.buddy) continue
    const a = studentPosition(m, id, now)
    if (!a) continue
    const b = typeof station === 'function' ? station(a.x, a.z) : station
    if (distance(a, b) > 60) continue
    for (const via of [b, { x: b.x, z: a.z }, { x: a.x, z: b.z }]) {
      const path = distance(a, via) + distance(via, b)
      if (path >= (best?.path ?? Infinity) || obstructed(a, via) || obstructed(via, b)) continue
      best = { person, via, b, path }
    }
  }
  if (!best) return null
  const {
    person: { id, name, size },
    via,
    b,
    path,
  } = best
  const travel = Math.max(50, Math.round(path * 500))
  const arriveAt = now + travel
  const record = (m.students[id] ??= {})
  record.task = {
    kind: 'help',
    period: m.period,
    x: b.x,
    z: b.z,
    via: { x: via.x, z: via.z },
    yaw: Math.atan2(...b.face),
    time: now,
    arriveAt,
    until: arriveAt + duration + travel,
  }
  return { id, name, size, arriveAt }
}

function impact(s, hit, bike, now, target) {
  const stairs=deckFor(ground,hit.x,hit.z)
  const tier = deckAt(stairs, hit.x, hit.z, target.y)
  const y = tier && deckHeight(stairs, hit.x, hit.z, tier)
  let run = 0
  for (let d = 0.25; d <= (bike ? 2.4 : 3); d += 0.25) {
    const x = hit.x + hit.dx * d,
      z = hit.z + hit.dz * d
    if (
      ((tier ? westBlock(x,z,y) : undefined) ?? staticBlock(x,z)) ||
      // On a stacked stair only slide along the current landing. A
      // change in support must stop a fall before a riser or an edge.
      (tier ? deckHeight(stairs, x, z, tier) !== y
            : Math.abs(ground(x, z) - ground(hit.x, hit.z)) > 0.45) ||
      // Nobody slides under a parked cart. Leave room to step away from it.
      s.carts.some((c) => !c.driver && carDistance({ x: x - hit.dx * 0.9, z: z - hit.dz * 0.9 }, c) < 0.3)
    )
      break
    run = d
  }
  const event = { ...hit, time: now, run: Math.max(0, run - 0.9) }
  if (tier) event.y = y
  return event
}

// Shared spawn links must not stack players. A close ring around the
// requested spot preserves doorway, cart and prompt reach. Never relocate
// a seat reservation or a rider standing on the cannon.
// Ways out that a visitor must not be nudged into while making room for them.
// The lift on Caltech Hall's reading floor is right beside its arrival point.
// Never set anyone down where walking out begins.
const exits = {
  '032': (x, z) => x > -4.35 && x < -3.8 && hallLifts.some(lift => Math.abs(z-lift) < .55),
  '032-1': (x, z) => Math.abs(x-techDoor) <= 1 && Math.abs(z) >= 6.04,
  '053': (x, z) => Math.abs(z) > 4.47 && Math.abs(x) < 1.2,
  '057': flemingExit,
}

// An old 057 client knows only the dining side of the new arches. Resolve
// a crowded arrival on its requested side, even in the wider chair search.
export function sameArrivalArea(from, z) {
  if (from.room !== '057') return true
  // 10.876 m is legal at the old wall, but rounds to 10.88 m on the
  // wire. Accept that origin without ever substituting a point on it.
  return from.z > diningLimit ? z > diningLimit : z < diningLimit
}

// Bikes need two wheel contacts as well as room for the handlebars. Use
// the same wheelbase, vertical limits and handrail sections as local play.
function fitsLanding(at, tier, substitute = false) {
  const deck = deckFor(ground,at.x,at.z)
  const y = deckHeight(deck, at.x, at.z, tier)
  if(y===undefined)return false
  const margin = !substitute && deck===ground.westDeck ? packedMargin : 0
  if (at.mode !== 2) return !hitsGuard(deck, at.x, at.z, y, .22-margin, 1.86)
  const support = (x, z) => supportAbove(deck, x, z, y, ground(x, z))
  const blocked = (x, z, wheel) => {
    const floor = support(x, z)
    if (!Number.isFinite(floor) || (westLevel(x,z,floor)===undefined && staticBlock(x, z))) return true
    return hitsGuard(deck, x, z, floor, (wheel ? tyreRadius : bikeRadius)-margin, wheel ? .74 : 2.1)
  }
  const fits = d => canRide(at.x + Math.sin(at.yaw) * d, at.z - Math.cos(at.yaw) * d,
    at.yaw, support, blocked)
  // A substitute position must leave room to roll away from the rail.
  // An exact saved pose can instead be in the middle of a tight turn.
  return fits(0) && (!substitute || fits(.12) || fits(-.12))
}

const centimetre = v => Math.round(v * 100) / 100
// Two 175 mm risers, allowing for rounding the original height in transit.
const twoSteps = .35 + .005 + 1e-6

// On the narrow upper stair, a radial search can miss every safe spot
// by a few centimetres. Try the actual lane centres before giving up.
function freeLane(pose, tier, blocked, occupied) {
  const deck = deckFor(ground,pose.x,pose.z)
  const along = Math.cos(pose.yaw) < 0 ? 3.14 : 0
  const across = Math.sin(pose.yaw) < 0 ? -1.57 : 1.57
  const headings = pose.mode === 2 ? [pose.yaw, along, across] : [pose.yaw]
  function space(t, yaw, dx = 0, dz = 0) {
    const x = centimetre(t.x + dx), z = centimetre(t.z + dz)
    const at = { ...pose, x, z, y: deck.base + t.y, yaw }
    if (deck===ground.westDeck && (distance(pose,at)>2.65 || crossesGallery(pose,at))) return
    if (!blocked(at) && !occupied(at) && fitsLanding(at, tier, true)) return at
  }
  const plate = deck.upper.find(t => t.tier === tier && t.d > .5 &&
    Math.abs(deck.base + t.y - pose.y) <= twoSteps)
  if (plate) {
    const inset = plate.d - .24
    const offsets = [[plate.w / 2, inset], [plate.w / 2, -inset], [plate.w / 4, 0]]
    for (const yaw of headings) {
      for (const side of [-1, 1]) {
        for (const [dx, dz] of offsets) {
          const at = space(plate, yaw, side * dx, dz)
          if (at) return at
        }
      }
    }
  }
  // Mid-flight there may only be room in single file. Choose another
  // tread on the same run within three risers, never across the rail.
  for (const yaw of headings) {
    for (const t of deck.upper) {
      if (t.tier !== tier || t.d > .5 || Math.abs(t.x - pose.x) > t.w) continue
      if (Math.abs(deck.base + t.y - pose.y) > .54) continue
      const at = space(t, yaw)
      if (at) return at
    }
  }
  return null
}

// Use extra clearance only for room-selected outdoor positions near
// trunks or on detailed tiles. Upper stairs have an exact deck test.
function fitsOutdoor(at) {
  if (at.mode !== 2) return !arrivalBlock(at.x, at.z)
  const fits = d => canRide(at.x + Math.sin(at.yaw) * d, at.z - Math.cos(at.yaw) * d,
    at.yaw, ground, (x, z) => arrivalBlock(x, z, true))
  return fits(0) && (fits(.12) || fits(-.12))
}

// Near a riser a few centimetres can decide whether both wheels fit.
// Search the gaps between the usual directions only when necessary.
// Try the original heading before lining the bicycle up with the flight.
function freeTread(pose, start, available) {
  const forward = Math.round(pose.yaw/(Math.PI/2))*(Math.PI/2)
  const headings = pose.mode === 2
    ? [pose.yaw,forward,forward + (pose.yaw < forward ? -1 : 1)*Math.PI/2] : [pose.yaw]
  let third = null
  for (const yaw of headings) {
    const direction = centimetre(Math.atan2(Math.sin(yaw),Math.cos(yaw)))
    for (const r of [.59,.65,.67,.76,.88,1.05]) {
      for (let i=0; i<64; i++) {
        const angle = i * Math.PI/32
        const x = centimetre(pose.x + r*Math.cos(angle))
        const z = centimetre(pose.z + r*Math.sin(angle))
        const y = arrivalLevel(x,z)
        if (y === undefined || Math.abs(y-start) > .53) continue
        const spot = {...pose,x,z,y,yaw:direction}
        if (!available(spot)) continue
        if (Math.abs(y-start) < .5) return spot
        // Three 175 mm risers may separate the only two safe wheelbases.
        third ??= spot
      }
    }
  }
  return third
}

function crowding(s, p, at) {
  return s.players.some(
    (q) =>
      // Making room around a hider would show where they are.
      q !== p && !q.until && q.pose && q.pose.mode !== 1 && !concealed(s, q.id) &&
      sameLevel(q.pose, at) && distance(q.pose, at) < 0.58,
  )
}
const exiting = at => exits[at.room]?.(at.x, at.z) || roomExit(at.room, at.x, at.z)

// A fixed ring can miss a narrow hall, especially on the last arrivals
// in a group of eight. Check reachable cell centers. Ordinary doorway
// arrivals stay within four metres. Seated jumps may span a bank of seats.
export function freeInterior(s, p, pose, radius = 4, fits) {
  const cells = Math.ceil(radius * 4)
  const x = Math.floor(pose.x * 4) / 4 + .12
  const z = Math.floor(pose.z * 4) / 4 + .12
  let best, limit = radius * radius
  for (let j = -cells; j <= cells; j++) {
    for (let i = -cells; i <= cells; i++) {
      const u = x + i / 4, v = z + j / 4
      const d = (pose.x - u) ** 2 + (pose.z - v) ** 2
      if (d > limit || !sameArrivalArea(pose, v) || !indoorArrival(pose.room, u, v)) continue
      const at = { ...pose, x: centimetre(u), z: centimetre(v) }
      at.y = indoorHeight(at.room, at.x, at.z)
      if (crowding(s, p, at) || exiting(at) || (fits && !fits(at))) continue
      limit = d
      best = at
    }
  }
  return best
}

function arrival(s, p, pose, deck, exact) {
  if (pose.sitting || pose.mode === 1 || deck != null) return pose
  const occupied = (at) => crowding(s, p, at)
  const blocked = (at) =>
    at.room
      ? indoorBlock(at.room, at.x, at.z)
      : westBlock(at.x,at.z,at.y,at===pose ? .22-packedMargin : .22) ?? (staticBlock(at.x, at.z) || s.carts.some((c) => carDistance(at, c) < 0.22))
  const stairs = deckFor(ground,pose.x,pose.z)
  const tier = !pose.room && deckAt(stairs, pose.x, pose.z, pose.y)
  if (!occupied(pose) && !blocked(pose) && !exiting(pose) && (!tier || fitsLanding(pose, tier))) return pose
  // A teammate jump already has its own search. A substitute could cross
  // a wall or take a seat the caller never selected.
  if (exact) return null
  if (p.pose && !p.exiting && !pose.room && (westBlock(pose.x,pose.z,pose.y,.22-packedMargin) ?? staticBlock(pose.x, pose.z))) return null
  const start = !tier && !pose.room ? arrivalLevel(pose.x,pose.z) : undefined
  const directions = tier ? 24 : 12
  let step = null
  for (const r of [0.65, 1.3, 1.95, 2.6]) {
    for (let n = 0; n < directions; n++) {
      const angle = pose.yaw + n * (2 * Math.PI / directions)
      const at = { ...pose, x: pose.x + r * Math.cos(angle), z: pose.z + r * Math.sin(angle) }
      // Include the next tile when a wheel or a first step can enter it.
      const detailed = !tier && !pose.room && (
        nearDetail(at.x, at.z, pose.mode === 2 ? .73 : .01) ||
        stemBlock(at.x, at.z, pose.mode === 2 ? axle + tyreRadius + .13 : .23)
      )
      if (detailed || tier || pose.room) {
        // Validate the position the next centimetre-precision sample uses.
        at.x = centimetre(at.x)
        at.z = centimetre(at.z)
        if (at.room) at.y = indoorHeight(at.room, at.x, at.z)
      }
      // Height tiles can extend beyond the detailed movement mask.
      // Keep the precise lateral position where only heights are known.
      if (!tier && !pose.room) {
        const level = arrivalLevel(at.x,at.z)
        if (level !== undefined) {
          if (start !== undefined && Math.abs(level - start) >= .5) continue
          at.y = level
        }
      }
      if (tier) {
        at.y = clearDeck(stairs, at.x, at.z, tier, pose.mode === 2 ? bikeRadius : .22)
        if (at.y === undefined || Math.abs(at.y - pose.y) > twoSteps || !fitsLanding(at, tier, true)) continue
        if (stairs===ground.westDeck && crossesGallery(pose,at)) continue
      }
      if (
        (pose.room ? sameArrivalArea(pose, at.z) && indoorArrival(pose.room, at.x, at.z) : !blocked(at)) &&
        !exiting(at) &&
        !occupied(at) &&
        (tier || pose.room || Math.abs(ground(at.x, at.z) - ground(pose.x, pose.z)) < 0.5) &&
        (!detailed || fitsOutdoor(at))
      ) {
        // Prefer a level spot on the same landing over an adjacent stair.
        if (!tier || Math.abs(at.y - pose.y) < .1) return at
        if (!step || Math.abs(at.y-pose.y)<Math.abs(step.y-pose.y)) step=at
      }
    }
  }
  if (pose.room) return freeInterior(s, p, pose)
  if (!step && tier) return freeLane(pose, tier, blocked, occupied)
  if (!step && start !== undefined)
    return freeTread(pose, start, at => !blocked(at) && !occupied(at) && fitsOutdoor(at))
  return step
}

function carDistance(v, c) {
  const dx = v.x - c.x,
    dz = v.z - c.z
  const a = Math.cos(c.yaw),
    b = Math.sin(c.yaw)
  return Math.hypot(
    Math.max(0, Math.abs(dx * a + dz * b) - cartHalfWidth),
    Math.max(0, Math.abs(dx * b - dz * a) - cartHalfLength),
  )
}

function contacts(s, p, old, pose, now, car, travel, seconds) {
  const motion = s.world.motion
  const bike = !car && pose.mode === 2
  const fast = pose.mode === 2 && knocks(travel / seconds)
  const driver = { ...pose, frameTime: seconds }
  const hitList = []
  for (const q of s.players) {
    if (
      p.id === q.id ||
      q.until ||
      !q.pose ||
      q.pose.mode === 1 ||
      q.pose.sitting ||
      !sameLevel(pose, q.pose) ||
      motion.falls[q.id] ||
      // Players in a round stay put, and a bump would show where they hide.
      playing(s, q.id) ||
      boarded(s, q.id) ||
      running(s, q.id)
    )
      continue
    hitList.push({ target: q.pose, player: q })
  }
  if (!pose.room)
    for (const person of routes) {
      const id = person.id
      const data = motion.students[id]
      if (data?.task && data.task.kind !== 'talk') continue
      const target = studentPosition(motion, id, now)
      if (
        !target ||
        distance(target, pose) > 4 + Math.abs(travel) ||
        Math.abs(ground(target.x, target.z) - pose.y) >= 1.2
      )
        continue
      hitList.push({ target, id })
    }
  let changed = false
  for (const { target, id, player } of hitList) {
    const hit = fast && cartImpact(driver, travel, target.x, target.z, bike)
    if (hit) {
      const record = player ?? motion.students[id]
      if (now < (record?.recovered ?? -Infinity) + immunity || obstructed(pose, target)) continue
      const event = impact(s, hit, bike, now, target)
      if (player) {
        motion.falls[player.id] = event
        // Hold them where they land, ready for their first step afterwards.
        const { x, z } = fallenAt(event, now + 1000)
        const y = event.y ?? ground(x, z)
        player.pose = { ...player.pose, mode: 0, x, z, y }
      } else {
        const data = (motion.students[id] ??= {})
        if (data.task) endTask(data, now)
        if (data.buddy) wait(data.buddy, now)
        data.task = { ...event, period: motion.period, kind: 'fall', until: now + recoveryTime }
      }
      changed = true
    } else if (car && !fast) {
      // On foot and on a slow bike, people are solid on the mover's own screen
      // (src/together/movement.js). Its view of them lags this room's, so
      // refusing here would snap the mover back. A cart is still held here.
      const steps = Math.ceil(distance(old, pose) / 0.18)
      let prev = carDistance(target, old)
      for (let i = 1; i <= steps; i++) {
        const v = {
          x: old.x + ((pose.x - old.x) * i) / steps,
          z: old.z + ((pose.z - old.z) * i) / steps,
          yaw: pose.yaw,
        }
        const next = carDistance(target, v)
        if (next < 0.21 && next < prev) return { blocked: true }
        prev = next
      }
    }
  }
  return { changed }
}

function blocksCar(s, p, from, to, driving) {
  // A cart can be narrower than the travel between two bike samples.
  // Allow disembarking from inside an envelope, but never crossing one.
  const d = distance(from, to)
  const steps = Math.ceil(d / 0.18)
  const clearance = driving ? cartHalfWidth : to.mode === 2 ? bikeRadius : 0.22
  return s.carts.some((c) => {
    if (c.driver === p.id || distance(c, to) > 4 + d) return false
    let gap = carDistance(from, c)
    for (let i = 1; i <= steps; i++) {
      const at = {
        x: from.x + ((to.x - from.x) * i) / steps,
        z: from.z + ((to.z - from.z) * i) / steps,
      }
      const next = carDistance(at, c)
      if (next < clearance && next < gap) return true
      gap = next
    }
    return false
  })
}

// Room interiors and flight are local coordinate spaces. Test the entire
// segment so a delayed sample cannot skip over a wall or a counter.
function crossesObstacle(a, b) {
  const flight = b.mode === 1
  const blocked = flight ? flightBlock : (at) => indoorBlock(b.room, at.x, at.z)
  if (blocked(a)) return blocked(b)
  if (flight && crossesFlightPanel(a, b)) return true
  const steps = Math.ceil(
    Math.max(distance(a, b), flight ? Math.abs(b.y - a.y) : 0) / (flight ? 0.35 : 0.12),
  )
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    if (blocked({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t }))
      return true
  }
  return false
}

// Samples that a slow link delivers together are merged into one straight step.
// Says when that step would be turned back though the way taken may be clear:
// through a wall, a rail or a parked cart, or sideways on wheels.
export function cutsCorner(s, p, pose) {
  const old = p.pose
  if (!old || old.room !== pose.room) return false
  if (pose.room) return crossesObstacle(old, pose)
  if (pose.mode === 2 && skids(forward(old, pose), distance(old, pose))) return true
  const driving = s.carts.some((c) => c.driver === p.id)
  return crossesGallery(old, pose, packedMargin) ??
    ((!stepBlocked(old.x, old.z) && obstructed(old, pose)) || blocksCar(s, p, old, pose, driving))
}

// A hide-and-seek player's step is only ever a walk: no spawns, mounts or rooms,
// at their role's own speed. Time not used is banked for `bank` seconds, so that
// messages held up by a slow link still count when they arrive together. A step
// may be `lent` a faster speed. The metres beyond `speed` are then owed, paid
// back out of new time, and nothing more is lent until they are.
const bank = 0.6, opening = 0.5
const aloft = (at) => onWalkway(at.x, at.z, at.y)
export function walkStep(s, p, pose, now, speed, lent = speed) {
  const old = p.pose
  const elapsed = Math.max(0, (now - (p.lastMove ?? now)) * 0.001)
  const budget = Math.min(bank, (p.credit ?? opening) + elapsed)
  const d = distance(old, pose)
  const owed = p.owed ?? 0
  // The slack for rounding is a loan, paid back out of later time. Someone who
  // owes can still turn on the spot.
  const reach = (pace) => Math.max(0, budget * pace + 0.03)
  if (d > reach(owed ? speed : lent)) return false
  // The cannon's barrel is walked along, though its footprint is solid. So are
  // the Catalina flights, which the ground mask holds as walls. A step off the
  // barrel can cross its footprint, so only its landing is judged.
  if (cannonHeight(s, pose, now, deckSlack) == null && !(aloft(old) && aloft(pose)) &&
      (offGunIntoSolid(old, pose) || (cannonHeight(s, old, now, deckSlack) == null &&
        !stepBlocked(old.x, old.z) && obstructed(old, pose))))
    return false
  if (blocksCar(s, p, old, pose, false)) return false
  const borrowed = Math.max(0, d - reach(speed))
  const repaid = Math.max(0, Math.min(owed, Math.min(elapsed, budget) * speed - d))
  p.lastMove = now
  p.credit = budget - (d - borrowed + repaid) / speed
  p.owed = owed + borrowed - repaid
  return true
}

// The teleport search owns its candidates. Reject corrections without
// consuming movement credit or cancelling an unfinished doorway exit.
export function acceptLanding(s, p, pose, now) {
  return acceptMove(s, p, pose, now, true, undefined, true).pose === pose
}

export function acceptMove(s, p, pose, now, jump = false, via, exact = false) {
  const old = p.pose
  const requested = pose
  const motion = s.world.motion
  const driving = s.carts.some((c) => c.driver === p.id)
  const reject = () => ({ pose: null })
  const seat = s.world.objects.seats[p.id]
  if (
    pose.sitting &&
    (!seat || seat.room !== pose.room || distance(seat, pose) > 0.05 || pose.mode !== 0)
  )
    return reject()
  if (motion.falls[p.id] && fallenAt(motion.falls[p.id], now)) return reject()
  if (driving && (pose.mode !== 2 || pose.room || jump)) return reject()
  if (!pose.room && (Math.abs(pose.x) > 495 || pose.z > 561 || pose.z < -575)) return reject()
  if (pose.room && (!knownRoom(pose.room) || pose.mode !== 0 || Math.abs(pose.y) > 12))
    return reject()
  if (pose.mode === 1 && flightBlock(pose)) return reject()
  if (pose.room === '003') {
    const y = spectatorHeight(pose.x, pose.z, pose.sitting)
    if (pose.y !== y) pose = { ...pose, y }
  }
  const deck = cannonHeight(s, pose, now)
  const base = ground(pose.x, pose.z)
  if (deck != null) pose = { ...pose, y: cannonBase + deck }
  if (!pose.room && !pose.sitting && pose.mode !== 1 && (pose.y < base - 2 || pose.y > base + 12))
    return reject()
  // Spawn, explicit travel and indoor transitions never sweep through
  // intermediate objects. Reject impossible ordinary travel instead of
  // treating a packet with an excessive delta as a fast vehicle impact.
  const d = old ? distance(old, pose) : 0
  // Both occupants may choose the same door on the same frame. Resolve
  // each exit like a spawn, including the 2.46m front/rear fallback.
  if (p.exiting && !jump && !pose.room && d > 3) return reject()
  const discontinuity = jump || !old || old.room !== pose.room || !!p.exiting
  const transition = discontinuity || old.mode !== pose.mode || old.sitting !== pose.sitting
  if (discontinuity) {
    if (exact && pose !== requested) return reject()
    const target = arrival(s, p, pose, deck, exact)
    if (!target) return reject()
    delete p.exiting
    p.lastMove = now
    p.credit = 0.15
    return { pose: target, correct: target !== pose, jump: true }
  }
  const maxSpeed = pose.mode === 1 ? 64 : pose.mode === 2 ? 2 * cruise : 14.2
  const elapsed = Math.max(0, (now - (p.lastMove ?? now)) * 0.001)
  const budget = Math.min(0.6, (p.credit ?? 0.15) + elapsed)
  const stand = old.sitting && !pose.sitting
  if (d > (stand || pose.sitting ? 1.8 : Math.min(12, budget * maxSpeed + 0.03))) return reject()
  let timeUsed = d / maxSpeed
  if (pose.mode === 1 && old.mode === 1) {
    // Flight follows the ground, so limit changes in altitude, not elevation.
    if (via!==undefined && !validTurns(via)) return reject()
    const n=via?.length ?? 0
    let from=old, altitude=old.y-ground(old.x,old.z), length=0, climb=0
    for (let i=0;i<=n;i++) {
      const to = i===n ? pose :
        { x:via[i][0]/100, y:via[i][1]/100, z:via[i][2]/100, mode:1 }
      const next = to.y - (i===n ? base : ground(to.x,to.z))
      length += distance(from,to)
      climb += Math.abs(next-altitude)
      if (length>Math.min(12,budget*maxSpeed+.03) || climb>45*budget+2 ||
          crossesObstacle(from,to)) return reject()
      from=to
      altitude=next
    }
    timeUsed = Math.max(length / maxSpeed, climb / 45)
  }
  if (pose.room && !stand && !pose.sitting && crossesObstacle(old, pose)) return reject()
  if (pose.mode !== 1 && !pose.room && !stand && !pose.sitting) {
    const gallery = old.mode !== 1 && deck == null && !driving ? crossesGallery(old,pose,packedMargin) : undefined
    const aboard = cannonHeight(s, pose, now, deckSlack) != null
    // A step off the barrel can cross its footprint, so only the landing counts.
    const leaving = cannonHeight(s, old, now, deckSlack) != null
    if (gallery ?? (!aboard && !leaving && !stepBlocked(old.x, old.z) && obstructed(old, pose)))
      return reject()
    // A landing from flight, like a step off the cannon, may start over
    // something solid. Wherever it began, it must not end inside.
    if (!aboard && (offGunIntoSolid(old, pose) || (old.mode === 1 &&
        (westBlock(pose.x,pose.z,pose.y,.22-packedMargin) ?? stepBlocked(pose.x,pose.z))))) return reject()
    if (gallery === undefined && blocksCar(s, p, old, pose, driving)) return reject()
  }
  const travel = forward(old, pose)
  if (!transition && pose.mode === 2 && skids(travel, d)) return reject()
  const result =
    !transition && pose.mode !== 1 && d > 0.001
      ? contacts(s, p, old, pose, now, driving, travel, Math.max(0.045, elapsed))
      : {}
  if (result.blocked) return reject()
  p.lastMove = now
  p.credit = Math.min(0.2, Math.max(0, budget - timeUsed))
  return { pose, changed: !!result.changed, jump: transition }
}
