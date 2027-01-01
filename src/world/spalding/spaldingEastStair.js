// Spalding's east landing and lateral flights, from D26 at 252.2s, C17 at
// 319.0s and a matched LiDAR trial. Bar sizes and post spacing are estimates.
const stone = '#e6dccb',
  iron = '#363636'
const sides = [-1, 1]
export const eastLanding = { west: 100.69, east: 103.435, north: 5.82, south: 9.87, top: -0.319 }
const flights = [
  { side: -1, edge: eastLanding.north, end: 4.03, treads: 4, foot: 4.01 },
  { side: 1, edge: eastLanding.south, end: 11.78, treads: 6, foot: 11.8 },
]
const footX = 102.08
const guard = {
  x: 103.515,
  width: 0.16,
  north: 4.03,
  south: 11.78,
  below: 1.44,
  above: 1,
  bar: 0.05,
  posts: 5,
}
const handrail = {
  x: 100.84,
  width: 0.18,
  north: 4.45,
  south: 11.45,
  above: 0.9,
  bar: 0.05,
  post: 0.04,
}

/**
 * Landing first, then each flight from the landing down. One extra rise at the
 * foot of each flight reaches the grade.
 * @param {(x: number, z: number) => number} ground
 * @returns {{side: number, x: number, z: number, w: number, d: number, top: number, bottom: number}[]}
 */
export function spaldingEastSteps(ground) {
  const landing = eastLanding
  const x = (landing.west + landing.east) / 2,
    w = landing.east - landing.west
  function step(side, z, d, top) {
    const levels = [-0.5, 0, 0.5].flatMap((u) =>
      [-0.5, 0, 0.5].map((v) => ground(x + u * w, z + v * d)),
    )
    return { side, x, z, w, d, top, bottom: Math.min(top - 0.15, ...levels) - 0.11 }
  }
  return [
    step(0, (landing.north + landing.south) / 2, landing.south - landing.north, landing.top),
    ...flights.flatMap(({ side, edge, end, treads, foot }) => {
      const run = Math.abs(end - edge) / treads
      const rise = (landing.top - ground(footX, foot)) / (treads + 1)
      return Array.from({ length: treads }, (_, j) =>
        step(side, edge + side * (j + 0.5) * run, run, landing.top - (j + 1) * rise),
      )
    }),
  ]
}

// The level guard stands on the cheek, and both share one contact.
function outerGuard(b) {
  const { x, width, north, south, below, above, bar, posts } = guard
  const y = eastLanding.top,
    z = (north + south) / 2,
    length = south - north
  b.box(x, y - below / 2, z, width, below, length, stone)
  for (const h of [above / 2, above - bar / 2]) b.box(x, y + h, z, bar, bar, length, iron)
  const tall = above - bar / 2
  for (let j = 0; j < posts; j++)
    b.box(
      x,
      y + tall / 2,
      north + bar / 2 + (j * (length - bar)) / (posts - 1),
      bar,
      tall,
      bar,
      iron,
    )
  b.steps.solids.box(x, z, width, length, 0, y - below, y + above)
}

// Each handrail stops at the landing, so the doorway stays open.
function innerHandrail(b, side, steps) {
  const landing = eastLanding
  const { x, width, above, bar, post } = handrail
  const edge = side < 0 ? landing.north : landing.south
  const end = side < 0 ? handrail.north : handrail.south
  const span = Math.abs(end - edge),
    mid = (edge + end) / 2
  const slope = (landing.top - steps[0].top) / steps[0].d,
    angle = Math.atan(slope)
  const line = (z) => landing.top + above - Math.abs(z - edge) * slope
  // Shorten the tilted bar so its square ends stay inside the span.
  const length = (span - bar * Math.sin(angle)) / Math.cos(angle)
  b.box(x, line(mid), mid, bar, bar, length, iron, 0, 0, side * angle)
  const held = steps.filter((s) => Math.abs(s.z - edge) < span)
  for (const s of [held[0], held.at(-1)]) {
    const tall = line(s.z) - s.top
    b.box(x, s.top + tall / 2, s.z, post, tall, post, iron)
    b.box(x, s.top + 0.006, s.z, width, 0.012, 0.1, iron)
  }
  // The flat tops of the contact boxes stay within 4 cm of the bar.
  for (const s of steps) {
    const z0 = Math.max(s.z - s.d / 2, Math.min(edge, end))
    const z1 = Math.min(s.z + s.d / 2, Math.max(edge, end))
    if (z1 - z0 < 1e-6) continue
    const count = Math.max(1, Math.ceil(((z1 - z0) * slope) / 0.04))
    const run = (z1 - z0) / count
    for (let j = 0; j < count; j++) {
      const start = z0 + run * j
      const top = Math.max(line(start), line(start + run)) + bar / 2 / Math.cos(angle)
      b.steps.solids.box(x, start + run / 2, width, run, 0, s.top, top)
    }
  }
}

export function spaldingEastStair(b, ground) {
  const steps = spaldingEastSteps(ground)
  for (const { x, z, w, d, top, bottom } of steps)
    b.tread(x, (top + bottom) / 2, z, w, top - bottom, d, stone)
  outerGuard(b)
  for (const side of sides)
    innerHandrail(
      b,
      side,
      steps.filter((s) => s.side === side),
    )
}
