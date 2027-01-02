// West entrance of Gates-Thomas (044). Two return flights run along the
// wall to one raised landing. Plan and rail sizes are estimates from the
// film and B23. The risers are fitted to the gridded terrain at each foot.
export const gatesPlan = {
  west: 34.98,
  east: 36.46, // Building face. Close the last 6 cm behind the clear landing.
  landing: -0.285,
  north: 67.9,
  south: 71.5,
  run: 1.95,
  rises: 6,
  sample: 35.54,
  guard: { x: 35.012, width: 0.13, top: 0.625 },
  capHeight: 0.86,
  rail: { x: 36.32, wall: 36.45, height: 0.9 },
}

// The same clear opening and stepped lintel are drawn by oliveLabs.
export const gatesWest = {
  edge: 15,
  u: 9.03,
  floorY: gatesPlan.landing,
  clear: 2.18,
  mouth: 2.6,
  height: 2.75,
  head: 0.28,
  cap: 0.07,
}

const { west, east, landing, north, south, run, rises, sample, guard, capHeight, rail } = gatesPlan
const stone = '#d9cbb6',
  cream = '#e6d8bd',
  pale = '#f0e8d6',
  iron = '#1b1b1a'
const treads = rises - 1,
  going = run / treads,
  clearEast = 36.4,
  inner = guard.x + guard.width / 2,
  middle = (north + south) / 2,
  pier = 0.13,
  capDepth = 0.05,
  bandDepth = 0.16

// The clear stair lane lies between the metre grid lines. Aim along it
// from either foot, leaving space to turn before the first riser.
export const gatesLanding = [35.52, middle]
export const gatesFeet = [
  [gatesLanding[0], north - run - 0.55],
  [gatesLanding[0], south + run + 0.45],
]
export function onGatesStairs(x, z) {
  return x > inner && x < east && z >= north - run && z <= south + run
}

export function atGatesLanding(x, z) {
  return onGatesStairs(x, z) && z >= north && z <= south
}

// Distances along a flight start at the first riser and increase uphill.
function plan(foot, dir, ground) {
  const low = ground(sample, foot),
    rise = (landing - low) / rises
  return {
    foot,
    dir,
    low,
    rise,
    at: (v) => foot + dir * v,
    nose: (v) => low + rise + (v / going) * rise,
    pitch: Math.atan2(rise, going),
  }
}

// A straight member parallel with the noses. Offset is measured
// vertically from the nose line to the middle of the member.
function incline(b, f, x, from, to, offset, depth, width, color) {
  const v = (from + to) / 2
  b.box(
    x,
    f.nose(v) + offset,
    f.at(v),
    (to - from) / Math.cos(f.pitch),
    depth,
    width,
    color,
    (-f.dir * Math.PI) / 2,
    f.pitch,
  )
}

function steps(b, f, base) {
  const x = (west + east) / 2,
    width = east - west
  b.steps.flight(x, f.foot, 0, f.dir, run, width, false, { pave: false })
  for (let i = 0; i < treads; i++) {
    const top = f.low + (i + 1) * f.rise,
      z = f.at((i + 0.5) * going)
    b.tread(x, (top + base) / 2, z, width, top - base, going, stone)
    b.box(x, top + 0.003, f.at(i * going + 0.036), width - 0.06, 0.009, 0.065, '#887963')
    // Fill the mass behind each riser only up to the tread below it. A
    // foot or wheel on that tread must not catch on the next rise.
    if (i) core(b, z, going, base, top - f.rise)
  }
}

function core(b, z, depth, base, top) {
  b.steps.solids.box((inner + clearEast) / 2, z, clearEast - inner, depth, 0, base, top - 0.01)
}

function cheek(b, f, base) {
  const scale = 1 / Math.cos(f.pitch),
    band = capHeight - (capDepth + bandDepth / 2) * scale,
    parts = treads * 2,
    length = run / parts
  // The inclined band covers the small steps between the upright pieces.
  for (let i = 0; i < parts; i++) {
    const v = (i + 0.5) * length,
      z = f.at(v),
      top = f.nose(v) + band
    b.box(guard.x, (top + base) / 2, z, guard.width, top - base, length, cream)
    b.steps.solids.box(guard.x, z, guard.width, length, 0, base, f.nose(v) + capHeight)
  }
  incline(b, f, guard.x, 0.035, run, band, bandDepth, guard.width, cream)
  // Run the cap into the pier so there is no slot at the landing.
  incline(
    b,
    f,
    guard.x,
    0,
    run - pier / 2 + 0.03,
    capHeight - (capDepth / 2) * scale,
    capDepth,
    guard.width + 0.04,
    pale,
  )
}

function handrail(b, f) {
  incline(b, f, rail.x, 0, run, rail.height, 0.04, 0.04, iron)
  for (const v of [0.2, run / 2, run - 0.2])
    b.box(
      (rail.x + rail.wall) / 2,
      f.nose(v) + rail.height - 0.025,
      f.at(v),
      rail.wall - rail.x,
      0.02,
      0.02,
      iron,
    )
}

function landingGuard(b, base) {
  const { x, width, top } = guard,
    span = south - north - pier,
    curb = landing + 0.3
  for (const z of [north, south]) b.box(x, (top + base) / 2, z, width, top - base, pier, cream)
  b.box(x, (curb + base) / 2, middle, width, curb - base, span, cream)
  const low = curb + 0.07,
    high = top - 0.025
  b.box(x, low, middle, 0.045, 0.04, span, iron)
  b.box(x, high, middle, 0.055, 0.05, span, iron)
  for (let i = 1; i <= 17; i++)
    b.cyl(x, (low + high) / 2, middle - span / 2 + (i * span) / 18, 0.011, high - low, iron)
  // One continuous obstacle, including the narrow gaps between pickets.
  b.steps.solids.box(x, middle, width, span + 2 * pier, 0, base, top)
}

export function gatesStairs(b, ground) {
  const flights = [plan(north - run, 1, ground), plan(south + run, -1, ground)]
  const edge = guard.x - guard.width / 2
  const base =
    Math.min(
      ...[edge, sample, east].flatMap((x) =>
        [north - run, north, middle, south, south + run].map((z) => ground(x, z)),
      ),
    ) - 0.11
  b.tread(
    (west + east) / 2,
    (landing + base) / 2,
    middle,
    east - west,
    landing - base,
    south - north,
    stone,
  )
  core(b, middle, south - north, base, landing - Math.max(...flights.map((f) => f.rise)))
  landingGuard(b, base)
  const { height, head, cap } = gatesWest
  const top = landing + height
  b.steps.solids.box(east - 0.09, middle, 0.21, 2.9, 0, top, top + head)
  b.steps.solids.box(east - 0.13, middle, 0.28, 3.02, 0, top + head, top + head + cap)
  for (const f of flights) {
    steps(b, f, base)
    cheek(b, f, base)
    handrail(b, f)
  }
}
