import * as T from 'three'
import {
  rampPoint,
  rampCoords,
  rampAngle as angle,
  rampSpan,
  rampLevel,
  portal as high,
  rampLow as low,
  bays,
  rampMarker,
  lampDiscs,
  central,
  western,
  landing,
  threshold,
  guards,
  stairRails,
  levelRail,
} from './jorgensenPlan.js'

// Path 1405 between plantings 603 and 653. The B23 survey gives the axis and
// a clear ribbon of 1.60–1.64 m. Rail and kerb details follow the 2024 walk
// at 825–839 s. Their sizes and the two end stations are estimates.
const { from, to } = rampSpan
const kerb = { inner: 0.81, width: 0.12, rise: 0.1, depth: 0.2 }
const edge = kerb.inner + kerb.width / 2
const rail = { height: 0.92, radius: 0.0225, bend: 0.1, inset: 0.06 }
const concrete = '#b9b3a6',
  white = '#eceee9',
  dark = '#2c3231'

// The level strip reaches one terrain cell beyond the kerbs, so the triangles
// under the ribbon are plane. The upper feather ends at the portal.
const strip = 1.56,
  feather = 1.48
const bounds = { left: 134.5, right: 149.5, top: -34, bottom: -22 }
export function rampGrade(x, z, h) {
  if (x < bounds.left || x > bounds.right || z < bounds.top || z > bounds.bottom) return h
  const [u, v] = rampCoords(x, z)
  const distance = Math.hypot(Math.max(from - u, u - to, 0), Math.max(Math.abs(v) - strip, 0))
  if (distance >= feather) return h
  return T.MathUtils.lerp(rampLevel(u), h, T.MathUtils.smoothstep(distance, 0, feather))
}
// The three metre terrain cells here are wider than the ramp.
export function rampGrid(xs, zs) {
  // Retain half-metre lines at the bends and either side of both ends.
  // The central stretch is a single plane with finer existing samples.
  for (const x of [
    134.5, 135, 135.5, 136.5, 137, 137.5, 138, 138.5, 140.5, 143.5, 145, 145.5, 146, 146.5, 147,
    147.5,
  ])
    if (!xs.includes(x)) xs.push(x)
  for (const z of [-32.5, -32, -30.5, -29.5, -29, -28.5, -27.5, -27, -26.5, -25.5, -24.5, -24])
    if (!zs.includes(z)) zs.push(z)
}

// Rail centreline as [u, y], including the rounded returns into the kerb.
function railLine() {
  const rise = rail.height - rail.radius
  const turn = (u, s) =>
    Array.from({ length: 5 }, (_, i) => {
      const a = (i * Math.PI) / 8
      return [
        u + s * rail.bend * (1 - Math.cos(a)),
        rampLevel(u + s * rail.bend) + rise - rail.bend * (1 - Math.sin(a)),
      ]
    })
  const start = from + rail.inset,
    end = to - rail.inset
  return [
    [start, rampLevel(start) + 0.05],
    ...turn(start, 1),
    ...turn(end, -1).reverse(),
    [end, rampLevel(end) + 0.05],
  ]
}

function roundRail(b, v) {
  const line = railLine(),
    sides = 8
  const rings = line.map(([u, y], i) => {
    const [pu, py] = line[Math.max(i - 1, 0)],
      [qu, qy] = line[Math.min(i + 1, line.length - 1)]
    const length = Math.hypot(qu - pu, qy - py)
    return Array.from({ length: sides }, (_, j) => {
      const a = (j * 2 * Math.PI) / sides
      const across = rail.radius * Math.cos(a),
        out = (rail.radius * Math.sin(a)) / length
      const [x, z] = rampPoint(u - out * (qy - py), v + across)
      return [x, y + out * (qu - pu), z]
    })
  })
  for (let i = 1; i < rings.length; i++)
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides
      b.quad(rings[i - 1][j], rings[i - 1][k], rings[i][k], rings[i][j], white)
    }
}

export function jorgensenRamp(b) {
  const length = to - from,
    middle = (from + to) / 2
  const slope = Math.atan2(low - high, length)
  const start = from + rail.inset,
    run = (length - 2 * rail.inset) / bays
  for (const side of [-1, 1]) {
    const v = side * edge
    const [x, z] = rampPoint(middle, v)
    b.box(
      x,
      rampLevel(middle) + (kerb.rise - kerb.depth) / 2,
      z,
      Math.hypot(length, low - high),
      kerb.rise + kerb.depth,
      kerb.width,
      concrete,
      angle,
      slope,
    )
    roundRail(b, v)
    // The rail returns form the two end posts.
    for (let i = 1; i < bays; i++) {
      const u = start + i * run,
        [px, pz] = rampPoint(u, v)
      const foot = 0.05,
        head = rail.height - rail.radius
      b.cyl(px, rampLevel(u) + (foot + head) / 2, pz, rail.radius, head - foot, white)
    }
  }
  // The marker faces the approach from the low end. Its lettering is unread.
  const [x, z] = rampMarker,
    y = rampLevel(rampCoords(x, z)[0])
  b.cyl(x, y + 0.425, z, 0.035, 1.05, dark)
  b.box(
    x + 0.05 * Math.cos(angle),
    y + 0.82,
    z - 0.05 * Math.sin(angle),
    0.025,
    0.18,
    0.28,
    dark,
    angle,
  )
}

// The western approach climbs from the path by the name board onto the
// lower apron. The main flight then climbs to the east ramp and the doors.
// Leave the original site datum and the independent sunken stair untouched.
const smooth = T.MathUtils.smoothstep
const mix = T.MathUtils.lerp
const line = (v, a, b) => T.MathUtils.clamp((v - a) / (b - a), 0, 1)
function approachGrade(x, z, base) {
  let h = base(x, z)
  if (x > 109 && x < 124 && z > -28 && z < -15) {
    const toe = -0.94,
      crest = -0.52
    const apron =
      z > -24.42
        ? toe - 0.075 * smooth(z, -24, -18)
        : mix(toe, crest, line(z, -24.42, -25.54)) + 0.05 * smooth(-z, 25.54, 27)
    const side = smooth(x, 110, 117) * (1 - smooth(x, 121.74, 124))
    h = mix(h, apron, side * smooth(z, -28, -27) * (1 - smooth(z, -18, -15)))
  }
  if (x < 124 || x > 151 || z < -35 || z > -21) return h
  if (x > 124 && x < 139 && z >= -34 && z < -28) {
    // Just below the top of each tread. Set the turn flush with the
    // door sill on the outside of the raised terrace.
    const p = line(-z, 29.44, 30.94)
    const top = mix(0.047, high, smooth(x, 135, 135.66))
    const weight =
      smooth(x, 124, 126.68) *
      (1 - smooth(x, 136.48, 139)) *
      smooth(z, -34, -32.8) *
      (1 - smooth(z, -29, -28.45))
    h = mix(h, mix(-0.47, top, p), weight)
  }
  if (x > 134.5 && x < 139.5 && z > -33.5 && z < -29.1) {
    // Carry the landing across the flat turn between the two portal
    // piers and the upper ends of the diagonal rails.
    const w =
      smooth(x, 134.5, 135.68) *
      (1 - smooth(x, 138.2, 139.5)) *
      smooth(z, -33.5, -32.2) *
      (1 - smooth(z, -29.55, -29.1))
    h = mix(h, high, w)
  }
  h = rampGrade(x, z, h)
  // Recess the substrate beneath the two coplanar slabs. Include
  // the vertices immediately outside each end to keep seams clear.
  if (z <= -30.93 && x >= 125.4 && x <= 137.5 && z >= -33.5 && (z <= -31.61 || x <= 136.1))
    h = Math.min(0.05, h)
  return h
}
export const westPatch = {
  height: approachGrade,
  left: 109,
  right: 124,
  north: -28,
  south: -15,
  xs: [116, 117.6, 121.74, 122.47, 123],
  zs: [-25.54, -24.42],
}
export const entryPatch = {
  height: approachGrade,
  left: 124,
  right: 151,
  north: -35,
  south: -21,
  xs: [125.4, 126.68, 135.68],
  zs: [-31.63, -30.94, -29.44],
}
rampGrid(entryPatch.xs, entryPatch.zs)

function stairTube(b, [x, z, y], [u, v, h]) {
  const length = Math.hypot(u - x, v - z)
  b.box(
    (x + u) / 2,
    (y + h) / 2 + 0.915,
    (z + v) / 2,
    Math.hypot(length, h - y) + 0.025,
    0.046,
    0.046,
    '#bbb9b1',
    Math.atan2(z - v, u - x),
    Math.atan2(h - y, length),
  )
}
function anchor(b, [x, z, y]) {
  b.cyl(x, y + 0.382, z, 0.025, 1.066, '#bbb9b1')
}
// b.tread emits the slab once and registers it for the walking surface.
export function labSteps(b) {
  const trim = '#595756'
  for (const [l, r, t, d, h] of [...western, ...central, landing, threshold]) {
    const x = (l + r) / 2,
      bottom = h - 0.24
    b.tread(x, (bottom + h) / 2, (t + d) / 2, r - l, h - bottom, d - t, '#c9c4b9')
    if (t > -31) b.box(x, h + 0.002, d - 0.049, r - l - 0.024, 0.005, 0.039, trim)
  }
  for (const { x, z, w, d, angle, bottom, top } of guards)
    b.steps.solids.box(x, z, w, d, angle, bottom, top)
  for (const { x, z, bottom, top, r } of lampDiscs) b.steps.solids.circle(x, z, r, bottom, top)
}
export function labMetal(b) {
  for (const [a, c] of stairRails) {
    stairTube(b, a, c)
    anchor(b, a)
    anchor(b, c)
  }
  stairTube(b, levelRail[0], levelRail[1])
  stairTube(b, levelRail[1], levelRail[2])
  anchor(b, levelRail[1])
  jorgensenRamp(b)
  for (const { x, z, top, r } of lampDiscs.slice(0, 3)) {
    b.cyl(x, top - 0.655, z, r, 0.96, dark)
    b.cyl(x, top - 0.117, z, r - 0.011, 0.126, '#ffe0a4')
    b.cyl(x, top - 0.03, z, r, 0.06, dark)
    for (const h of [0.095, 0.14]) b.cyl(x, top - h, z, r, 0.013, dark)
  }
}

// The low name board in the planted island, facing south.
export function jorgensenSign(b, ground, sign, contacts) {
  const x = 123.65,
    z = -18.7,
    width = 4.15,
    height = 0.29,
    depth = 0.14
  const middle = ground(x, z) + 0.51
  const bottom = middle - height / 2
  sign(x, z, 0.51, width, 'EARLE M. JORGENSEN LABORATORY', 0, '#363536', '#efece2', height)
  const feet = [121.84, 125.46].map((u) => {
    const foot = ground(u, z)
    b.box(u, (foot + bottom) / 2, z, 0.08, bottom - foot, 0.08, '#363738')
    return foot
  })
  contacts.box(x, z, width, depth, 0, Math.min(...feet), middle + height / 2)
}
