// The eastern approach to the Hameetman dining court, 6:18–6:26 in the walk.
// Heights are absolute and follow the fitted treads rather than the terrain.
const concrete = '#b5b1a6',
  crown = '#aaa69b',
  tie = '#878277',
  iron = '#39332c',
  glow = '#aed3ce'
// Local height above the rising ground includes the planted crown.
export const hedgeHeight = 1.15
export function courtHedge(x, z, pad) {
  return x > 149.12 - pad && x < 153.52 + pad && z > 5.76 - pad && z < 19.95 + pad
}
const wall = { x: [148.3, 153.7], y: [-1.72, 0.18], z: [22.48, 22.72] }
const cap = 0.15,
  recess = 22.51
// Centre of each light, 0.29 m above the tread beside it.
const lights = [
  [149.9, -0.76],
  [152, -0.25],
]
const ties = [
  [148.85, -0.2],
  [148.85, -0.65],
  [150.95, -0.2],
  [150.95, -0.65],
]

const bar = 0.04,
  reach = 0.85,
  slope = 0.17 / 0.375,
  tilt = Math.atan(slope),
  // Extra length that closes the outside corner where two bars bend.
  miter = (bar / 2) * Math.tan(tilt / 2)
// First and last tread fronts, then the feet of the two end posts.
const lower = {
  fronts: [
    [149.5, -1.22],
    [150.25, -0.88],
  ],
  feet: [
    [149.19, -1.39],
    [150.86, -0.88],
  ],
}
const upper = {
  fronts: [
    [151.625, -0.71],
    [153.125, -0.03],
  ],
  feet: [
    [151.18, -0.88],
    [153.52, -0.03],
  ],
  middle: [152.5625, -0.37],
}

function fill(b, [left, right], [low, high], [north, south], color) {
  b.box(
    (left + right) / 2,
    (low + high) / 2,
    (north + south) / 2,
    right - left,
    high - low,
    south - north,
    color,
  )
}

function guardWall(b) {
  const [west, east] = wall.x,
    [foot, top] = wall.y,
    [face, back] = wall.z
  const skin = [face, recess]
  fill(b, wall.x, [foot, cap], [recess, back], concrete)
  fill(b, wall.x, [cap, top], wall.z, crown)
  // Panels around the lights leave real openings in the north face.
  let from = west
  for (const [x, y] of lights) {
    const opening = [x - 0.21, x + 0.21],
      height = [y - 0.115, y + 0.115]
    fill(b, [from, opening[0]], [foot, cap], skin, concrete)
    fill(b, opening, [foot, height[0]], skin, concrete)
    fill(b, opening, [height[1], cap], skin, concrete)
    fill(b, opening, height, [22.5, recess], iron)
    fill(b, [x - 0.19, x + 0.19], [y - 0.095, y + 0.095], [22.486, 22.5], glow)
    from = opening[1]
  }
  fill(b, [from, east], [foot, cap], skin, concrete)
  for (const [x, y] of ties) b.box(x, y, face - 0.002, 0.03, 0.03, 0.004, tie)
}

function post(b, x, foot, top, z) {
  b.box(x, (foot + top) / 2, z, bar, top - foot, bar, iron)
}

function tail(b, from, to, y, z) {
  b.box((from + to) / 2, y, z, to - from, bar, bar, iron)
}

function handrail(b, z, { fronts, feet, middle }) {
  const [[x0, y0], [x1, y1]] = fronts.map(([x, y]) => [x, y + reach - bar / 2])
  const [[start, low], [end, high]] = feet
  const length = Math.hypot(x1 - x0, y1 - y0) + 2 * miter
  tail(b, start - bar / 2, x0 + miter, y0, z)
  b.box((x0 + x1) / 2, (y0 + y1) / 2, z, length, bar, bar, iron, 0, tilt)
  tail(b, x1 - miter, end + bar / 2, y1, z)
  post(b, start, low, y0 - bar / 2, z)
  post(b, end, high, y1 - bar / 2, z)
  if (middle) {
    // Reach the underside at the uphill edge so the square top leaves no gap.
    const [x, foot] = middle
    const underside = y0 + slope * (x + bar / 2 - x0) - bar / 2 / Math.cos(tilt)
    post(b, x, foot, underside, z)
  }
}

const guards = [
  [22.396, lower],
  [22.396, upper],
  [20.07, upper],
]

// Keep the handgrip solid to its posts. Split the sloped stretch
// at the treads so a low flight near the foot clears the upper rail.
export function courtPanels(solid) {
  // The island wall and its overhanging coping end at the last hedge.
  solid(153.22, 153.48, 5.565, 19.915, 0.15, -1.53, true)
  solid(153.165, 153.535, 5.53, 19.95, 0.205, 0.115, true)
  solid(...wall.x, ...wall.z, wall.y[1], wall.y[0], true)
  for (const [z, { fronts, feet }] of guards) {
    const [[x0, y0], [x1, y1]] = fronts
    const [[start, base], [end]] = feet
    const panel = (a, c, h) => solid(a, c, z - bar / 2, z + bar / 2, h + reach, base)
    panel(start - bar / 2, x0, y0)
    for (let x = x0; x < x1; x += 0.375) panel(x, x + 0.375, y0 + (x + 0.375 - x0) * slope)
    panel(x1, end + bar / 2, y1)
  }
}

export function guardFootprint(x, z, pad) {
  if (x >= wall.x[0] - pad && x <= wall.x[1] + pad && z >= wall.z[0] - pad && z <= wall.z[1] + pad)
    return true
  return guards.some(
    ([v, { feet }]) =>
      Math.abs(z - v) < bar / 2 + pad &&
      x > feet[0][0] - bar / 2 - pad &&
      x < feet[1][0] + bar / 2 + pad,
  )
}

// The northern flight is an estimate. The south end is documented
// separately in diningStair. Preserve the northern route and profile.
export const northFlight = [4.05, 2.78]
// Tables, orange fabric and the clipped bank are visible in the May 2024
// courtyard view. The umbrella count changes between stills and the walk.
export const courtTables = [
  [139.2, 6.2, 1, .23],
  [139.2, 10.7, 0, .07],
  [139.2, 15.2, 1, -.14],
  [143.7, 18.5, 1, .32],
  [143.7, 7.2, 1, .18],
  [143.7, 10.7, 0, -.03],
  [154.95, 6.4, 1, -.13],
  [154.95, 10.55, 1, .11],
  [154.95, 14.7, 1, -.11],
  [154.95, 18.2, 0, .14],
]

export function plazaBarrier(x, z, height, pad) {
  if (x < 135 || x > 160 || z < 0 || z > 26 || height > hedgeHeight) return false
  if ((x - 150.4) ** 2 + (z - 7.8) ** 2 < (0.46 + pad) ** 2) return true
  if (courtHedge(x, z, pad)) return true
  if (courtTables.some(([a, c]) => (x - a) ** 2 + (z - c) ** 2 < (1.16 + pad) ** 2))
    return true
  const [a, w] = northFlight
  return (!height && guardFootprint(x,z,pad)) || (x > 149.5 - pad &&
      x < 153.46 + pad &&
      Math.abs(Math.abs(z-a)-w/2) < pad + .06)
}

export function courtGuard(b) {
  guardWall(b)
  for (const [z, rail] of guards) handrail(b, z, rail)
  if (b.contacts)
    courtPanels((l, r, t, d, cap, base, opaque) => {
      const block = opaque ? b.contacts.wall : b.contacts.box
      block((l + r) / 2, (t + d) / 2, r - l, d - t, 0, base, cap)
    })
}
