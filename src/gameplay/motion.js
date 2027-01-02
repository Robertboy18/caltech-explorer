import { halfTrack, cartAxle } from './cartStops.js'

// Dimensions of the rendered bicycle, in metres. The middle sample covers
// the rider and handlebars. The other two track the front and rear tyres.
export const axle = .598
export const tyreRadius = .365
// Half the width of the handlebars with the rider's elbows, a little over.
export const bikeRadius = .36
export const groundStride = .12
const riser = .24, shortDrop = .65
// Small turns tried when a post or a door frame clips the bike.
const glances = [.04, -.04, .08, -.08, .12, -.12]

// Probe the leading edge of the camera on short increments. This keeps a
// late frame from carrying a flight through a canopy or an open arcade.
export function flightElevation(eye, delta, obstructed) {
  if (!delta) return eye
  const lead = delta > 0 ? .25 : -1
  const n = Math.ceil(Math.abs(delta) / groundStride)
  let clear = eye
  // A mode switch or map jump can start inside the edge of an object.
  // Let the camera leave that overlap before enforcing the next boundary.
  // A link or a sideways step above a thin overhang can put the lower
  // probe below the obstruction. Track the eye independently so either
  // probe can exit its initial overlap without masking a later contact.
  let escaping = obstructed(eye + lead)
  let eyeOverlap = obstructed(eye)
  for (let i = 1; i <= n; i++) {
    const y = eye + delta * i / n
    if (!obstructed(y + lead)) escaping = false
    else if (!escaping) break
    if (!obstructed(y)) eyeOverlap = false
    else if (!eyeOverlap) break
    clear = y
  }
  return clear
}

// Compare consecutive supports, not the terrain below a staircase. This
// permits individual treads but never lets the player climb a retaining wall.
export function passableStep(from, to) {
  return to - from <= riser && from - to <= shortDrop
}

export function startDrop(p, from, to) {
  if (from - to > riser && !p.fall) p.fall = { y: from, velocity: 0 }
}

export function supportedHeight(p, floor, dt) {
  const fall = p.fall
  if (!fall) return floor
  fall.y -= (fall.velocity + 4.905 * dt) * dt
  fall.velocity += 9.81 * dt
  if (fall.y > floor) return fall.y
  p.fall = undefined
  return floor
}

// Treads arrive as jumps in height, which looks like a run of little hops.
// Show a walker on the line through them instead: the mean over one tread
// along the way they are going. It is only what they see. Collision and falls
// keep the real floor, and anything bigger than a step is left out.
const tread = .4, taps = 25, biggestStep = .35
export function glide(state, floorAt, x, z, dx, dz, floor, dt) {
  const far = Math.hypot(dx, dz)
  if (far > 1e-4) {
    let sum = 0
    for (let i = 0; i < taps; i++) {
      const at = tread * (i / (taps - 1) - .5) / far
      const rise = floorAt(x + dx * at, z + dz * at) - floor
      if (Math.abs(rise) <= biggestStep) sum += rise
    }
    state.rise = sum / taps
  } else if (state.rise) {
    // Come to rest on the tread underfoot.
    state.rise = Math.abs(state.rise) < .001 ? 0 : state.rise * Math.exp(-14 * dt)
  }
  return floor + (state.rise || 0)
}

// Each wheel leaves a kerb at a different instant. Follow the fall of the
// actual contact patches, including if the rider stops between the edges.
function trackDrops(p, last, next) {
  if (last.front - next.front > riser || last.rear - next.rear > riser) {
    const wheels = p.wheels ??= { front: {}, rear: {} }
    startDrop(wheels.front, last.front, next.front)
    startDrop(wheels.rear, last.rear, next.rear)
  }
}

function touches(blocked, { x, z, u, v }, previous) {
  return blocked(x, z, false, previous?.x, previous?.z) ||
    blocked(x + u, z + v, true, previous?.x + previous?.u, previous?.z + previous?.v) ||
    blocked(x - u, z - v, true, previous?.x - previous?.u, previous?.z - previous?.v)
}

function wheelHeights(x, z, yaw, ground, blocked, previous) {
  const u = Math.sin(yaw) * axle, v = -Math.cos(yaw) * axle
  const center = ground(x, z)
  const front = ground(x + u, z + v), rear = ground(x - u, z - v)
  if (Math.abs(front - center) > shortDrop || Math.abs(rear - center) > shortDrop ||
      // A 1.196 m wheelbase can span five 192 mm treads plus the
      // grade adjustment at the foot of Hameetman's stairs.
      Math.abs(front - rear) > 1.06) return null
  if (previous) {
    if (!passableStep(previous.center, center)) return null
    // A wheel dangling over a curb can be pulled back onto the supported
    // side. The same curb remains impassable from the lower level.
    if (!passableStep(previous.front, front) && front > center + riser) return null
    if (!passableStep(previous.rear, rear) && rear > center + riser) return null
  }
  const next = { x, z, u, v, front, rear, center }
  return touches(blocked, next, previous) ? null : next
}

// A connected rider keeps the room's wider margin from buildings. The room
// lets one who is already inside it ride out, so the client has to as well.
export const keepsRoomMargin = (connected, at, solid) =>
  !!connected && !solid(at.x, at.z, false, true)

// A cart's middle and its four tyres.
function cartContacts(ground, x, z, yaw) {
  const a = Math.sin(yaw) * cartAxle, b = Math.cos(yaw) * cartAxle
  const u = Math.cos(yaw) * halfTrack, v = Math.sin(yaw) * halfTrack
  return [ground(x, z), ground(x + a - u, z - b - v), ground(x + a + u, z - b + v),
    ground(x - a - u, z + b - v), ground(x - a + u, z + b + v)]
}

// Whether a cart can roll between two poses. Like a bike it takes a riser or
// a short drop, never a ledge. Short steps keep a long frame from jumping one.
export function cartRolls(ground, from, to) {
  const turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw))
  const far = Math.max(Math.hypot(to.x - from.x, to.z - from.z),
    Math.abs(turn) * Math.hypot(cartAxle, halfTrack))
  const count = Math.ceil(far / groundStride)
  let last = cartContacts(ground, from.x, from.z, from.yaw)
  for (let i = 1; i <= count; i++) {
    const t = i / count
    const next = cartContacts(ground, from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t,
      from.yaw + turn * t)
    if (!passableStep(last[0], next[0])) return false
    for (let w = 1; w < 5; w++) {
      // No tyre hangs over a drop, though one already there may come back.
      const hang = Math.abs(next[w] - next[0])
      if (hang > shortDrop && hang > Math.abs(last[w] - last[0])) return false
      if (!passableStep(last[w], next[w]) && next[w] > next[0] + riser) return false
    }
    last = next
  }
  return true
}

export function canRide(x, z, yaw, ground, blocked) {
  return !!wheelHeights(x, z, yaw, ground, blocked)
}

// Bound both the axle arc and the travel per trial, even during a long
// frame. An obstructed turn still permits backing straight out, and a
// blocked forward move still permits steering on the landing.
export function ride(p, turn, distance, ground, blocked, traffic) {
  const count = Math.ceil(Math.max(Math.abs(turn) * axle, Math.abs(distance)) / groundStride)
  if (!count) return true
  let complete = true
  const u = Math.sin(p.yaw) * axle, v = -Math.cos(p.yaw) * axle
  let last = {
    x: p.x, z: p.z, u, v,
    front: ground(p.x + u, p.z + v), rear: ground(p.x - u, p.z - v), center: ground(p.x, p.z)
  }
  for (let i = 0; i < count; i++) {
    let changed = false
    if (turn) {
      const yaw = p.yaw + turn / count
      const next = wheelHeights(p.x, p.z, yaw, ground, blocked, last)
      if (next && !(traffic && touches(traffic, next, last))) {
        trackDrops(p, last, next)
        p.yaw = yaw
        last = next
        changed = true
      }
    }
    if (distance) {
      let moved = false
      // Straight on first. A glancing contact steers along the edge instead.
      for (const offset of [0, ...glances]) {
        const yaw = p.yaw + offset
        const x = p.x + Math.sin(yaw) * distance / count
        const z = p.z - Math.cos(yaw) * distance / count
        const next = wheelHeights(x, z, yaw, ground, blocked, last)
        if (!next) continue
        // A glancing wall can guide a tyre along its edge. Give people
        // room to move without repeatedly turning the rider toward a wall.
        if (traffic && touches(traffic, next, last)) break
        trackDrops(p, last, next)
        Object.assign(p, { x, z, yaw })
        last = next
        moved = changed = true
        break
      }
      if (!moved) complete = false
    }
    if (!changed) break
  }
  return complete
}
