// Two flights from the pond walk to the terrace east of the tower. The
// counts follow the walking footage. Dimensions are fitted estimates, in
// campus metres above the terrain datum. X decreases uphill.
const flight = {
  foot: -61.6,
  run: 0.5,
  count: 4,
  width: 2.1,
  length: 2.4,
  ground: 1.36,
  rise: 0.134,
}
const head = flight.foot - flight.run * flight.count
const floor = flight.ground + flight.rise * (flight.count + 1)
const slab = { west: -67, thickness: 0.1 }
const treadDepth = 0.09

// landing is the z extent of the raised paving. pond is the edge facing
// the water, and coping the near face of the pool rim below it.
export const poolFlights = [
  { z: 83, landing: [81.95, 84.42], pond: 84.4, lawn: 81.97, coping: 84.09 },
  { z: 101.7, landing: [100.08, 102.75], pond: 100.1, lawn: 102.73, coping: 100.4 },
]

const stone = '#d9cbb6',
  shade = '#887963',
  facing = '#c9b8a4',
  silver = '#aeabb0'
const buried = 1.24,
  rim = 1.45
// Leave hairline joints so that neighbouring solids never share a plane.
const joint = 0.002

const clamp = (v) => Math.max(0, Math.min(1, v))

// Raise the paving behind the fourth tread. Hold the pool bed, and blend
// out before the closed southeast doors, where the terrace is still low.
export function poolGrade(x, z, h) {
  if (x <= -71 || x >= -59 || z <= 78 || z >= 107) return h
  if ((z > 85 && z < 100) || (x >= -66 && z >= 84 && z <= 100)) return h
  const lawn = z >= 100 ? (107 - z) / 4 : (z - 78) / 4
  const weight = clamp((x + 71) / 4) * clamp((-59 - x) / 2) * clamp(lawn)
  // Back the treads with a uniform grade just under their open edges.
  // A single high bank at the head used to leave a .36 m drop through
  // the third step whenever only the base terrain was sampled.
  const grade = Math.max(
    flight.ground,
    Math.min(floor - 0.01, flight.ground + ((flight.foot - x) * flight.rise) / flight.run - 0.11),
  )
  return h + weight * (grade - h)
}

// Place a solid by its limits, in any order along each axis.
function block(b, [x, X], [y, Y], [z, Z], color) {
  b.box(
    (x + X) / 2,
    (y + Y) / 2,
    (z + Z) / 2,
    Math.abs(X - x),
    Math.abs(Y - y),
    Math.abs(Z - z),
    color,
  )
}

function treads(b, z) {
  for (let i = 0; i < flight.count; i++) {
    const nose = flight.foot - i * flight.run,
      top = flight.ground + (i + 1) * flight.rise
    b.tread(
      nose - flight.run / 2,
      top - treadDepth / 2,
      z,
      flight.run + 0.002,
      treadDepth,
      flight.width,
      stone,
    )
    // A recessed support keeps the edge of each thin tread exposed.
    const side = flight.width / 2 - 0.08
    block(
      b,
      [nose - flight.run, nose - 0.08],
      [buried, top - treadDepth - joint],
      [z - side, z + side],
      shade,
    )
  }
}

function landing(b, { landing: [north, south], pond, lawn, coping }) {
  b.tread(
    (head + slab.west) / 2,
    floor - slab.thickness / 2,
    (north + south) / 2,
    head - slab.west + 0.002,
    slab.thickness,
    south - north,
    stone,
  )
  const top = floor - slab.thickness - joint,
    face = head - 0.02
  // Face the end above the treads, then return along the water. The return
  // bears on the pool rim and reaches the ground beyond its west corner.
  block(b, [face - 0.28, face], [buried, top], [lawn, coping], facing)
  block(b, [-66, face], [rim + joint, top], [coping, pond], facing)
  block(b, [slab.west + 0.02, -66], [buried, top], [coping, pond], facing)
}

function rails(b, z) {
  const { foot, run, count, width, length, ground, rise } = flight
  const going = run * count,
    climb = rise * count
  b.steps.flight(foot, z, -1, 0, length, width, true, { pave: false })
  const level = (u) => ground + rise + 0.92 + climb * Math.min(1, u / going)
  for (const side of [-1, 1]) {
    const line = z + side * (width / 2 - 0.065)
    // One slim upright per tread and a fifth on the landing (1253 s).
    for (let i = 0; i <= count; i++) {
      const u = i === count ? length - 0.06 : i * run + 0.06
      const base = ground + rise * (1 + i) - 0.02
      b.box(foot - u, (base + level(u)) / 2, line, 0.042, level(u) - base, 0.042, silver)
    }
    b.box(
      foot - going / 2,
      level(going / 2),
      line,
      Math.hypot(going, climb) + 0.03,
      0.056,
      0.056,
      silver,
      0,
      -Math.atan2(climb, going),
    )
    b.box(foot - (going + length) / 2, level(length), line, length - going, 0.056, 0.056, silver)
  }
}

// Close the edge behind the water-facing rail. The cheek sits flush with
// the landing and the lower ledge returns to the existing pool rim.
function southCheek(b) {
  block(b, [head + 0.01, flight.foot], [buried, 2.05], [100.632, 100.648], silver)
  block(b, [head + 0.01, flight.foot], [buried, rim - 0.01], [100.39, 100.628], facing)
  // End the raised edge at the last tread. Only the landing slab
  // blocks the rest of the way to the post at the end of the guard.
  b.steps.solids.box(head - 0.2, 100.45, 0.4, 0.5, 0, buried, floor - joint)
  b.steps.solids.box((head + flight.foot) / 2, 100.45, flight.foot - head, 0.5, 0, 1.26, 2.05)
}

// Short ramps from the paving to either end of the pool bridge.
const bridge = { x: -32.5, width: 3.16, left: -34.08, right: -30.92, curb: 0.073, lip: 0.012 }
const aggregate = '#c4b8a9'
export const bridgeAprons = [
  { z: 83.75, slope: 0.18 },
  { z: 100.75, slope: -0.18 },
]
const apron = { length: 0.5, center: 1.33, thickness: 0.1 }
// The rim used to cross the deck, above the paving at both ends.
export const copingRuns = [
  [-66, bridge.left],
  [bridge.right, -12],
]

// Contacts only. The sloping surface is drawn with the bridge.
function apronContacts(b) {
  for (const { z, slope } of bridgeAprons)
    b.steps.add(
      bridge.x,
      apron.center - apron.thickness / 2,
      z,
      apron.length,
      apron.thickness,
      bridge.width,
      stone,
      -Math.PI / 2,
      slope,
    )
}

export function drawBridgeAprons(b) {
  const { left, right, curb, lip } = bridge
  for (const { z, slope } of bridgeAprons) {
    const near = z - apron.length / 2,
      far = z + apron.length / 2
    const top = (x, v) => [x, apron.center + slope * (v - z), v]
    const base = (x, v) => [x, buried, v]
    b.quad(top(left, near), top(left, far), top(right, far), top(right, near), aggregate)
    b.quad(base(left, near), base(left, far), top(left, far), top(left, near), '#ab9882')
    b.quad(base(right, far), base(right, near), top(right, near), top(right, far), '#ab9882')
    // Close the hollow curb ends, no longer backed by the pool rim.
    const end = slope > 0 ? far : near,
      deck = top(left, end)[1]
    for (const x of [left, right - curb]) {
      const [a, c] = slope > 0 ? [x + curb, x] : [x, x + curb]
      b.quad([a, deck, end], [c, deck, end], [c, deck + lip, end], [a, deck + lip, end], '#ab9882')
    }
  }
}

// The aggregate continues over the entire arch. Twenty-four spans
// keep the rendered crown within a millimetre of the walking surface.
export function drawBridgeSpan(b, elevation) {
  const { left, right, curb, lip } = bridge
  const point = (x, z, h = 0) => [x, elevation(z) + h, z]
  for (let i = 0; i < 24; i++) {
    const z = 84 + (16.5 * i) / 24,
      end = 84 + (16.5 * (i + 1)) / 24
    b.quad(point(left, z), point(left, end), point(right, end), point(right, z), aggregate)
    for (const x of [left, right]) {
      // Reverse the span on the east edge to keep both tops facing up.
      const [a, c, inside] = x === left ? [z, end, x + curb] : [end, z, x - curb]
      b.quad(point(x, a, -0.23), point(x, c, -0.23), point(x, c, lip), point(x, a, lip), '#ab9882')
      b.quad(
        point(x, a, lip),
        point(x, c, lip),
        point(inside, c, lip),
        point(inside, a, lip),
        '#decfba',
      )
      b.quad(
        point(inside, c),
        point(inside, a),
        point(inside, a, lip),
        point(inside, c, lip),
        '#a69886',
      )
    }
  }
}

export function poolSteps(b) {
  for (const f of poolFlights) {
    treads(b, f.z)
    landing(b, f)
    rails(b, f.z)
  }
  // Below the north landing a walking center could otherwise squeeze
  // into a blind slot between the coping and rail.
  b.steps.solids.box(-62.6, 84.29, 2, 0.37, 0, 1.27, rim)
  southCheek(b)
  apronContacts(b)
}

// Low perennial bed around the lamp along the south guard, 1253 s.
// These use the existing instanced leaves and never obstruct the path.
export function poolHerbs(ground) {
  const plants = []
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 5; j++) {
      const x = -63.67 + 0.302 * i + 0.059 * Math.sin(i * 13 + j * 7)
      const z = 103.09 + 0.271 * j + 0.073 * Math.cos(i * 2 + j * 7)
      if (Math.hypot(x + 61.25, z - 102.94) < 0.33) continue
      const h = 0.347 + 0.101 * Math.sin(x * 11 + z * 9)
      plants.push([x, ground(x, z), z, h])
    }
  return plants
}
