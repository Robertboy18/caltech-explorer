import { roomObjects } from '../../interiors/roomObjects'
import { cannonAngle as angle, cannonX as x, cannonZ as z, tipReach as reach, standOffset as stand } from '../../gameplay/roomRules'
import { contactShade } from '../../materials/contactShade'
import { Group, TorusGeometry } from 'three'
import {
  barrelSpan,
  carried,
  carriageSpan,
  deckHeight,
  deckReach,
  fallAt,
  fallTime,
  grip,
  hop,
  liftAt,
  liftPose,
  liftTime,
  muzzle,
  pivot,
  raisedAfter,
  releaseAngle,
  restAngle,
  stations,
  trunnion,
} from '../../gameplay/cannonTip'

// The stationary landmark outside Fleming. Positions use three B23 clusters
// on the entrance apron. The silhouette and spoke pattern are fitted to the
// January 2024 west view. The game uses a separate depot on Olive Walk.
const c = Math.cos(angle),
  s = Math.sin(angle)
export const cannonSite = [x, z]
const radius = pivot,
  track = 0.867,
  red = '#bd3c37',
  oxblood = '#872929',
  iron = '#382f2b'
const tau = Math.PI * 2
// Depth of one collision slice, how near the muzzle starts the tip and
// how far from the barrel's axis a lifter stands.
const slice = 0.3

// A turned strip (radii on either end). Profile changes share ring vertices.
// Supply the mapping for a wheel, a hub or the long copper-coloured surface.
function turn(b, point, n, bands) {
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n,
      t = (tau * (i + 1)) / n
    for (let j = 1; j < bands.length; j++) {
      const [u, r] = bands[j - 1],
        [v, R, color] = bands[j]
      b.quad(point(u, r, a), point(u, r, t), point(v, R, t), point(v, R, a), color)
    }
  }
}

function wheel(b, p, side) {
  const gray = '#87939c',
    light = '#a2aaaf',
    edge = '#495257'
  const center = track * side
  const ring = (u, r, t) => p(center + side * u, radius + Math.cos(t) * r, Math.sin(t) * r)
  turn(b, ring, 40, [
    [-0.042, 0.625],
    [-0.042, 0.692, gray],
    [-0.049, radius, edge],
    [0.049, radius, iron],
    [0.042, 0.692, edge],
    [0.042, 0.625, light],
    [-0.042, 0.625, edge],
  ])
  // The spokes fan out slightly from the raised centre casting.
  for (let i = 0; i < 16; i++) {
    const t = (tau * i) / 16 + 0.032
    const A = ring(-0.018, 0.109, t - 0.17),
      B = ring(-0.018, 0.109, t + 0.17)
    const C = ring(0.039, 0.109, t + 0.17),
      D = ring(0.039, 0.109, t - 0.17)
    const a = ring(-0.026, 0.632, t - 0.032),
      d = ring(0.023, 0.632, t - 0.032)
    const f = ring(-0.026, 0.632, t + 0.032),
      g = ring(0.023, 0.632, t + 0.032)
    b.quad(A, B, f, a, gray)
    b.quad(D, d, g, C, light)
    b.quad(A, a, d, D, edge)
    b.quad(B, C, g, f, gray)
    if (!(i % 2)) {
      const pt = ring(0.044, 0.656, t)
      b.box(...pt, 0.009, 0.012, 0.068, edge, angle, 0, t - Math.PI / 2)
    }
  }
  turn(b, ring, 20, [
    [-0.136, 0.043],
    [-0.11, 0.127, iron],
    [0.012, 0.14, edge],
    [0.037, 0.158, light],
    [0.061, 0.157, iron],
    [0.067, 0.111, edge],
    [0.113, 0.087, iron],
    [0.15, 0.084, '#6b4938'],
    [0.166, 0.014, iron],
    [0.166, 0, iron],
  ])
  for (let i = 0; i < 8; i++)
    b.box(...ring(0.071, 0.131, (tau * i) / 8), 0.024, 0.018, 0.019, '#856752', angle)
}

function carriage(b, p, yaw) {
  const box = (u, h, v, w, H, d, k, tilt = 0) => b.box(...p(u, h, v), w, H, d, k, yaw, 0, tilt)
  for (const j of [-1, 1]) {
    const u = j * 0.204
    // Side plates and tapered trail. Keep the small raised edge instead
    // of drawing dark lines across the panels in the distance.
    for (let i = 1; i < stations.length; i++) {
      const [v, h, H] = stations[i - 1],
        [V, t, T] = stations[i]
      const pts = (k) => [p(u + k, h, v), p(u + k, t, V), p(u + k, T, V), p(u + k, H, v)]
      const a = pts(j * 0.026),
        f = pts(-j * 0.026)
      b.quad(...a, i > 4 ? '#9b2921' : red, 0.77)
      b.quad(...f, oxblood)
      for (let k = 0; k < 4; k++) {
        if ((k === 1 && i < stations.length - 1) || (k === 3 && i > 1)) continue
        const l = (k + 1) % 4
        b.quad(a[k], f[k], f[l], a[l], oxblood)
      }
      box(
        u,
        (H + T) / 2,
        (v + V) / 2,
        0.079,
        0.029,
        Math.hypot(T - H, V - v),
        '#bd4436',
        Math.atan2(H - T, V - v),
      )
      for (let n = 1; n < 4; n++)
        box(u + j * 0.03, h + n * (H - h) * 0.237, v + 0.009, 0.024, 0.031, 0.031, oxblood)
    }
    box(u, 0.389, 1.642, 0.078, 0.051, 2.173, oxblood, 0.229)
    const center = (v, r, t) => p(u + j * v, 1.717 + Math.cos(t) * r, 0.217 + Math.sin(t) * r)
    turn(b, center, 16, [
      [-0.046, 0.109],
      [0.067, 0.11, oxblood],
      [0.077, 0.082, red],
      [0.091, 0.062, iron],
      [0.091, 0, '#211f21'],
    ])
    for (const v of [1.737, 2.44]) {
      const h = 0.69 - (v - 1.18) * 0.239
      box(u, h, v, 0.046, 0.134, 0.049, iron)
      if (j > 0) box(0, h + 0.072, v, 0.454, 0.045, 0.065, '#65453b')
    }
  }
  box(0, 0.694, 0.116, 0.43, 0.199, 0.43, oxblood)
  box(0, 0.144, 2.826, 0.417, 0.136, 0.293, oxblood, 0.16)
}

function bronze(b, p) {
  const hue = '#8f5440',
    brown = '#653a30',
    lip = '#b6805e'
  const a = 0.585,
    ca = Math.cos(a),
    sa = Math.sin(a)
  const outline = (v, r, t) =>
    p(Math.cos(t) * r, 1.729 - v * sa + Math.sin(t) * r * ca, 0.217 + v * ca + Math.sin(t) * r * sa)
  turn(b, outline, 40, [
    [-2.37, 0],
    [-2.37, 0.086, '#281d1d'],
    [-2.37, 0.109, lip],
    [-2.343, 0.114, brown],
    [-0.873, 0.131, hue],
    [-0.867, 0.143, lip],
    [-0.805, 0.144, brown],
    [0.009, 0.156, brown],
    [0.02, 0.162, lip],
    [0.044, 0.162, brown],
    [0.055, 0.155, brown],
    [1.111, 0.173, hue],
    [1.132, 0.179, brown],
    [1.19, 0.177, hue],
    [1.238, 0.114, brown],
    [1.25, 0, brown],
  ])
}

// A short run of the chain lies on the bricks in both west views.
// It follows the grade and is low enough to step or roll over.
function chain(b, p, ground) {
  const link = new TorusGeometry(1, 0.218, 4, 8)
  const curve = (t) =>
    p(
      -0.04 - 0.943 * t + 0.095 * Math.sin(t * 13.2),
      0,
      2.939 + 1.512 * t + 0.068 * Math.sin(8 * t),
    )
  for (let i = 0; i < 23; i++) {
    const t = i / 22,
      [a, , d] = curve(t),
      [u, , v] = curve(t + 0.01)
    const yaw = Math.atan2(d - v, u - a)
    b.shape(
      link,
      a,
      ground(a, d) + (i % 2 ? 0.041 : 0.02),
      d,
      0.066,
      0.035,
      0.043,
      iron,
      yaw,
      0,
      i % 2 ? 0.21 : 1.31,
    )
  }
  link.dispose()
}

// Marks every collision shape of the gun, so a view can pass through it.
export const cannonMetal = 'fleming-cannon'

function outline(contacts, p) {
  function box(u, v, w, d, lo, hi) {
    const [a, b, c] = p(u, lo, v)
    contacts.box(a, c, w, d, angle, b, b + hi - lo, cannonMetal)
  }
  for (const j of [-1, 1]) {
    box(track * j, 0, 0.112, 1.39, 0.183, 1.222)
    box(track * j, 0, 0.11, 0.878, -0.045, 1.43)
  }
  box(0, 0, 1.991, 0.204, 0.584, 0.811)
  // Fixed slices of the carriage and trail, then narrow ones that take
  // the height of the barrel above them as it turns. The raised muzzle
  // projects over open air, which keeps the view clear underneath.
  const slabs = []
  for (let v = -3.15; v < 3.1; v += slice) {
    const [a, b, c] = p(0, 0, v + slice / 2),
      fixed = carriageSpan(v, v + slice)
    if (fixed) contacts.box(a, c, 0.49, slice, angle, b + fixed[0], b + fixed[1], cannonMetal)
    if (v > -2.5 && v < 1.5)
      slabs.push({ v, base: b, shape: contacts.box(a, c, 0.2, slice, angle, 0, 0, cannonMetal) })
  }
  return slabs
}

function settle(slabs, tilt) {
  for (const { v, base, shape } of slabs) {
    const span = barrelSpan(v, v + slice, tilt)
    shape.bottom = span ? base + span[0] : Infinity
    shape.top = span ? base + span[1] : -Infinity
  }
}

// The barrel is up, falling, down on the paving or rising in someone's
// hands. waited counts the seconds it has lain there, and carry is set
// while it moves with a rider on it.
const site = {
  y: 0,
  drop: 1.36,
  slabs: [],
  tilt: 0,
  state: 'up',
  clock: 0,
  waited: 0,
  armed: true,
  carry: false,
  lift: null,
  body: null,
}
const world = (u, v) => [x + c * u + s * v, z - s * u + c * v]

// The wheels, carriage, trail and chain stay with the paving. Given a
// separate batch and scene, the barrel is built about its trunnions so
// it can tip. Otherwise it is drawn in place.
export function flemingCannon(b, ground, scene, batch) {
  const y = ground(x, z)
  const p = (u, h, v) => [x + c * u + s * v, y + h, z - s * u + c * v]
  for (const j of [-1, 1]) {
    const [a, , d] = p(j * track, 0, 0),
      offset = ground(a, d) - y
    wheel(b, (u, h, v) => p(u, h + offset, v), j)
  }
  b.box(...p(0, radius, 0), 2.006, 0.11, 0.128, iron, angle)
  carriage(b, p, angle)
  const part = batch?.()
  if (part) {
    site.body?.parent.removeFromParent()
    const [tv, th] = trunnion
    bronze(part, (u, h, v) => [u, h - th, v - tv])
    const mount = new Group()
    mount.position.set(...p(0, th, tv))
    mount.rotation.y = angle
    site.body = part.mesh()
    mount.add(site.body)
    mount.userData.prepareShader = true
    scene.add(mount)
  } else bronze(b, p)
  chain(b, p, ground)
  // The muzzle comes to rest on the sloping bricks in front of the axle.
  const drop = restAngle((v) => ground(...world(0, v)) - y)
  Object.assign(site, {
    y,
    drop,
    slabs: outline(b.contacts, p),
    tilt: 0,
    state: 'up',
    clock: 0,
    waited: 0,
    armed: true,
    carry: false,
    lift: null,
  })
  settle(site.slabs, 0)
}

function along(X, Z) {
  const dx = X - x,
    dz = Z - z
  if (Math.abs(dx) > 4 || Math.abs(dz) > 4) return
  const v = s * dx + c * dz
  if (Math.abs(c * dx - s * dz) <= deckReach(v)) return v
}

// Scene height of the walkable spine below a point, at the current tilt.
export function cannonDeck(X, Z) {
  const v = along(X, Z),
    h = v === undefined ? v : deckHeight(v, site.tilt, site.state === 'down')
  if (h !== undefined) return site.y + h
}

// True for a visitor standing up on the gun. The bricks at the foot of
// the trail, where the way on begins, do not count.
export function cannonAboard(X, Z) {
  const v = along(X, Z)
  return v !== undefined && deckHeight(v, site.tilt, site.state === 'down') > 0.16
}

// A visitor walking along the spine is drawn toward its centre line, by
// more the further they walk. Returns where a step from one point to
// another leaves them.
const centring = 1.6
export function cannonSpine(fromX, fromZ, X, Z) {
  const before = along(fromX, fromZ),
    v = along(X, Z)
  if (before === undefined || v === undefined || v === before) return [X, Z]
  const u = c * (X - x) - s * (Z - z)
  return world(u * Math.exp(-centring * Math.abs(v - before)), v)
}

// Places beside the gun for a visitor caught under it: level with them
// and clear of its widest collision slab, nearer side first. Empty for a
// visitor who is not under the gun.
export function cannonAside(X, Z) {
  const dx = X - x,
    dz = Z - z,
    u = c * dx - s * dz,
    v = s * dx + c * dz,
    side = u < 0 ? -1 : 1
  if (Math.abs(u) > 0.5 || Math.abs(v) > 3.6) return []
  return [0.5, -0.5, 0.75, -0.75].map((gap) => world(side * gap, v))
}

// Keep a rider's place on the barrel as it turns from one angle to
// another. False for anyone standing elsewhere.
function carry(rider, from, to) {
  const v = along(rider.x, rider.z),
    next = v === undefined ? v : carried(v, from, to)
  if (next === undefined) return false
  const [a, d] = world(c * (rider.x - x) - s * (rider.z - z), next)
  rider.x = a
  rider.z = d
  return true
}

// True while the turning barrel has the visitor on it. They ride it and
// cannot take a step until it stops.
export const cannonCarries = () => site.carry

// A visitor stays on the spine while the barrel is moving, and wherever
// the fall to the paving would be too high.
export function cannonHolds(from, to) {
  return site.state === 'falling' || site.state === 'rising' || from - to > hop
}

// Seconds the barrel has lain on the paving, or undefined otherwise.
export function cannonDown() {
  if (site.state === 'down') return site.waited
}

// Where a lifter stands beside the fallen barrel, and the direction they
// face across it. They take the side nearer the given point unless
// someone to avoid is already standing there.
export function cannonStation(X, Z, avoid) {
  let side = c * (X - x) - s * (Z - z) < 0 ? -1 : 1
  if (avoid) {
    const [a, d] = world(side * stand, grip)
    if (Math.hypot(avoid.x - a, avoid.z - d) < 0.8) side = -side
  }
  const [a, d] = world(side * stand, grip)
  return { x: a, z: d, face: [-side * c, side * s], side }
}

// Start raising the fallen barrel with hands that reach a given height
// above the bricks.
export function cannonLift(reach) {
  if (site.state !== 'down') return false
  site.state = 'rising'
  site.lift = { clock: 0, reach, release: releaseAngle(reach, site.drop) }
  return true
}

// The lifter's pose, from the first look until their hands are dusted.
export function cannonPose() {
  const lift = site.lift
  return lift ? liftPose(lift.clock, site.drop, lift.release, lift.reach) : null
}

// Store only the local interaction state. The same carriage, collision
// slabs and material instances are reused when visiting another world.
export function saveCannon() {
  const { state, tilt, lift, clock, carry, armed, waited } = site
  return { state, tilt, lift, clock, carry, armed, waited }
}
function rotateBarrel(tilt) {
  site.tilt = tilt
  settle(site.slabs, tilt)
  if (site.body) site.body.rotation.x = -tilt
}
export function restoreCannon(saved) {
  Object.assign(site, saved)
  rotateBarrel(saved.tilt)
}
function sharedTick(world, rider) {
  const { phase, start, reach: palms } = world.cannon
  const elapsed = Math.max(0,(world.now()-start)*0.001)
  const prior = site.state
  site.state = phase
  site.waited = phase === 'down' ? elapsed : 0
  site.lift = phase === 'rising'
    ? {clock:elapsed, reach:palms, release:releaseAngle(palms,site.drop)}
    : null
  if (phase === 'up') {
    const v = rider && along(rider.x, rider.z)
    if (!rider || v === undefined || v > 0) site.armed = true
    else if (site.armed && v < muzzle + reach) world.tip()
  } else site.armed = false
  const tilt = phase === 'falling' ? fallAt(elapsed,site.drop)
    : phase === 'rising' ? liftAt(elapsed,site.drop,site.lift.release)
    : phase === 'down' ? site.drop : 0
  const moving = phase === 'falling' || phase === 'rising'
  if (tilt !== site.tilt) {
    site.carry = !!rider && carry(rider,site.tilt,tilt)
    rotateBarrel(tilt)
  }
  if (!moving) site.carry = false
  return moving ? 1 : prior !== phase ? 2 : 0
}

// Advance the barrel. A rider is the visitor's position while standing
// on the spine. Reaching the muzzle tips it, and the turning barrel moves
// the rider with it. Returns 1 while the barrel moves and 2 on the frame
// it comes to rest, when its shadow should be redrawn.
export function cannonTick(dt, rider) {
  if (roomObjects) return sharedTick(roomObjects, rider)
  const lift = site.lift
  if (lift && (lift.clock += dt) >= liftTime) site.lift = null
  if (site.state === 'up') {
    const v = rider ? along(rider.x, rider.z) : undefined
    if (v === undefined || v > 0) site.armed = true
    else if (site.armed && v < muzzle + reach) {
      site.armed = false
      site.state = 'falling'
      site.clock = 0
      site.carry = true
    }
    return 0
  }
  if (site.state === 'down') {
    site.waited += dt
    return 0
  }
  let tilt,
    rest = false
  if (site.state === 'falling') {
    site.clock += dt
    tilt = fallAt(site.clock, site.drop)
    if (site.clock >= fallTime) {
      site.state = 'down'
      site.waited = 0
      rest = true
    }
  } else if (lift && lift.clock < raisedAfter) tilt = liftAt(lift.clock, site.drop, lift.release)
  else {
    // A visitor still on the muzzle must step back before it tips again.
    tilt = 0
    site.state = 'up'
    site.armed = false
    rest = true
  }
  if (tilt !== site.tilt) {
    site.carry = !!rider && carry(rider, site.tilt, tilt)
    rotateBarrel(tilt)
  }
  if (rest) site.carry = false
  return rest ? 2 : 1
}

// Ground contact stays beneath the wheels even at noon and on Low.
export function carriageShade(ctx) {
  ctx.save()
  ctx.translate(x, z)
  ctx.rotate(-angle)
  contactShade(ctx, 0, 0.822, 1.14, 2.6, 0.38)
  for (const j of [-1, 1]) contactShade(ctx, j * track, 0, 0.237, 0.62, 0.78)
  contactShade(ctx, 0, 2.824, 0.64, 0.532, 0.67)
  ctx.restore()
}
