import { diningStair } from './diningStair'
import { courtHedge, guardFootprint, hedgeHeight } from './courtGuard'
import { phoneColumn } from './oliveWalk'
import { westPond, eastPond } from './lilyEntry'
import { pathLamps, poolLamps, studyPosts } from './pathLamps'
import { hedge, lamp, poolLamp, studyLamp } from './walkDetails'
import * as T from 'three'
import { tabletop } from './commons'
import { patioFurniture } from './terrace'

// The northern flight is an estimate. The south end is documented
// separately in diningStair. Preserve the northern route and profile.
const northFlight=[4.05,2.78]
// Tables, orange fabric and the clipped bank are visible in the May 2024
// courtyard view. The umbrella count changes between stills and the walk.
const tables = [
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
const stone = '#d8c5a8',
  edge = '#f1e1c9',
  iron = '#34413f'
export function plazaGrade(x, z, h) {
  if (x < 133 || x > 160 || z < -2 || z > 28) return h
  const w = Math.min(
    1,
    (x - 133) / 4,
    (160 - x) / 1.5,
    (z + 2) / 4,
    (28 - z) / 5,
  )
  const slope = Math.max(0, Math.min(1, (x - 149.5) / 3.96))
  const y = -1.39 + 1.36 * slope
  return h + w * (y - h)
}
export function plazaBarrier(x, z, height, pad) {
  if (x < 135 || x > 160 || z < 0 || z > 26 || height > hedgeHeight) return false
  if ((x - 150.4) ** 2 + (z - 7.8) ** 2 < (0.46 + pad) ** 2) return true
  if (courtHedge(x, z, pad)) return true
  if (tables.some(([a, c]) => (x - a) ** 2 + (z - c) ** 2 < (1.16 + pad) ** 2))
    return true
  const [a,w] = northFlight
  return (!height && guardFootprint(x,z,pad)) || (x > 149.5 - pad &&
      x < 153.46 + pad &&
      Math.abs(Math.abs(z-a)-w/2) < pad + .06)
}
function northStair(b, ground) {
  const [z, width] = northFlight
  for (let i = 0; i < 9; i++) {
    const x = 149.5 + 0.44 * (i + 0.5),
      y = ground(x + 0.22, z)
    b.tread(x, y - 0.176, z, 0.445, 0.406, width, stone)
    b.box(x - 0.204, y + 0.015, z, 0.042, 0.035, width, '#977f66')
  }
  for (const s of [-1, 1]) {
    const v = z + (s * width) / 2
    for (let i = 0; i < 4; i++) {
      const x = 149.5 + 1.32 * i
      b.cyl(x, ground(x, z) + 0.47, v, 0.027, 1.02, iron)
    }
    for (const h of [0.5, 0.97])
      b.box(151.48, h - 0.71, v, 4.21, 0.055, 0.055, iron, 0, Math.atan2(1.36, 3.96))
  }
}

// Cast recycling roundel on the side facing the walk, visible at 21:26.
// A shallow reveal and three arrows catch the light without a decal.
function recyclingMark(b, x, y, z, c, s) {
  const point = (v, h, u) => [x + c * u + s * v, y + 0.468 + h, z - s * u + c * v]
  const polar = (i, r, u) =>
    point(r * Math.cos((i * Math.PI) / 8), -r * Math.sin((i * Math.PI) / 8), u)
  for (let i = 0; i < 16; i++) {
    b.quad(
      polar(i, 0.17, 0.29),
      polar(i + 1, 0.17, 0.29),
      polar(i + 1, 0.152, 0.298),
      polar(i, 0.152, 0.298),
      '#b89e81',
    )
    if (i % 2 === 0)
      b.quad(
        point(0, 0, 0.298),
        polar(i, 0.152, 0.298),
        polar(i + 1, 0.152, 0.298),
        polar(i + 2, 0.152, 0.298),
        '#deccb1',
      )
  }
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3
    const arrow = (v, h) =>
      point(v * Math.cos(a) - h * Math.sin(a), v * Math.sin(a) + h * Math.cos(a), 0.304)
    b.quad(
      arrow(-0.064, 0.069),
      arrow(0.017, 0.069),
      arrow(0.017, 0.036),
      arrow(-0.047, 0.036),
      '#b8a286',
    )
    b.quad(
      arrow(0.065, 0.053),
      arrow(0.017, 0.012),
      arrow(0.017, 0.053),
      arrow(0.017, 0.097),
      '#b8a286',
    )
  }
}

export function diningCourt(b, ground) {
  diningStair(b, ground)
  northStair(b, ground)
  b.box(153.35, -0.69, 12.74, 0.26, 1.68, 14.35, stone)
  b.box(153.35, 0.16, 12.74, 0.37, 0.09, 14.42, edge)
  for (const [x, start, end, h] of [
    [149.67, 6.39, 18.97, 0.98],
    [152.78, 6.24, 19.03, 0.96],
  ])
    hedge(b, ground, x, start, 0, end - start, h)
  for (const z of [6.26, 18.96]) hedge(b, ground, 149.78, z, 2.98, 0, 0.9)
  patioFurniture(b, ground, tables)
  for (const [x, z] of tables) if (z === 10.7) tabletop(b, x, ground(x, z) + 0.026, z)
  const grade = ground(146.33, 13.95)
  b.cyl(146.33, grade + 0.012, 13.95, 1.249, 0.109, '#96856e')
  b.cyl(146.33, grade + 0.061, 13.95, 1.163, 0.048, '#5f4c3b')
  // Walking Through Caltech at 21:25. A three-opening sorting unit
  // follows the curved planter edge outside the two principal approaches.
  const x = 137.48,
    z = 17.76,
    y = ground(x, z),
    a = -0.423
  const c = Math.cos(a),
    s = Math.sin(a)
  b.contacts?.box(x, z, 0.58, 1.59, a, y - 0.1, y + 0.86)
  // Oblong aggregate shell with two semicircular ends and a single lid.
  const rim = []
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 10; i++) {
      const angle = (i * Math.PI) / 10
      const u = side * 0.287 * Math.cos(angle),
        v = side * (0.503 + 0.287 * Math.sin(angle))
      rim.push([x + c * u + s * v, y + 0.804, z - s * u + c * v])
    }
    // A green rim distinguishes the northern opening.
    const X = x + s * 0.46 * side,
      Z = z + c * 0.46 * side
    b.cyl(X, y + 0.808, Z, 0.12, 0.012, side < 0 ? '#649238' : '#39332c')
    b.cyl(X, y + 0.815, Z, 0.092, 0.004, '#181a19')
  }
  b.box(x, y + 0.809, z, 0.11, 0.012, 0.28, '#181a19', a)
  recyclingMark(b,x,y,z,c,s)
  const base = ([X, , Z]) => [X, y - 0.057, Z]
  for (const [i, p] of rim.entries()) {
    const q = rim[(i + 1) % rim.length]
    b.quad(base(p), base(q), q, p, '#ceba9f', 0.74)
    if (i % 2 === 0) b.quad([x, y + 0.804, z], p, q, rim[(i + 2) % rim.length], '#dac3a5')
  }
  planter(b, ground)
}

function planter(b, ground) {
  // Shared vertices keep the rim and soil continuous as the lawn rises.
  // Bury the fan's hub so the raised soil falls back to grade within
  // a shoe's length of the rim, before the lawn can be walked on.
  const center = [133.26, ground(133.26, 16.13) - 4.7, 16.13]
  const profile = (x, z, u, v) => {
    const outer = ground(x, z),
      inner = ground(u, v)
    return [[x, outer - 0.055, z], [x, outer + 0.318, z], [u, inner + 0.318, v], [u, inner + 0.255, v]]
  }
  const section = (t) => {
    const c = Math.cos(t),
      s = Math.sin(t)
    return profile(133.26 + 4.1 * c, 16.13 + 4.1 * s, 133.26 + 3.84 * c, 16.13 + 3.84 * s)
  }
  const rim = (p, q) => {
    b.quad(p[0], q[0], q[1], p[1], '#a8917e', 0.74)
    b.quad(p[1], q[1], q[2], p[2], '#c6ac93')
    b.quad(p[2], q[2], q[3], p[3], '#958073')
  }
  let prev = section(-0.544)
  planterReturn(b, ground, { center, joint: prev, profile, rim })
  for (let i = 0; i < 11; i++) {
    const t = -0.457 + i * 0.174,
      u = 133.26 + 3.97 * Math.cos(t),
      v = 16.13 + 3.97 * Math.sin(t)
    const g = ground(u, v),
      next = section(t + 0.087)
    b.contacts?.box(u, v, 0.27, 0.7, -t, g - 0.09, g + 0.318)
    rim(prev, next)
    b.quad(center, prev[3], section(t)[3], next[3], '#796045')
    if (i === 10) closeRim(b, center, next)
    prev = next
  }
}

function closeRim(b, center, section) {
  b.quad(...section, '#98795f')
  const [x, y, z] = section[3]
  b.quad(section[3], center, [x, y - 0.31, z], section[3], '#705840')
}

// Reel C19 at 361–367 shows a straight concrete return leading into the
// arc. Its northwest end is an estimate. The last section is the arc's own
// first section, so the two lengths meet without a seam or an inner cap.
function planterReturn(b, ground, { center, joint, profile, rim }) {
  const x = 132.11,
    z = 10.13,
    spans = 6
  const [[u, , v], , [innerU, , innerV]] = joint
  const length = Math.hypot(u - x, v - z),
    c = (u - x) / length,
    s = (v - z) / length
  const lerp = T.MathUtils.lerp
  const sections = Array.from({ length: spans + 1 }, (_, i) => {
    if (i === spans) return joint
    const t = i / spans
    return profile(
      lerp(x, u, t),
      lerp(z, v, t),
      lerp(x - 0.26 * s, innerU, t),
      lerp(z + 0.26 * c, innerV, t),
    )
  })
  closeRim(b, center, sections[0])
  for (let i = 0; i < spans; i++) {
    const along = (length * (i + 0.5)) / spans,
      X = x + c * along - 0.13 * s,
      Z = z + s * along + 0.13 * c,
      g = ground(X, Z)
    b.contacts?.box(X, Z, length / spans, 0.27, Math.atan2(-s, c), g - 0.09, g + 0.318)
    rim(sections[i], sections[i + 1])
    // One soil quad covers two spans of the inner lip.
    if (i % 2 === 0)
      b.quad(center, sections[i][3], sections[i + 1][3], sections[i + 2][3], '#796045')
  }
}

// On the south side of the cycleway, beside the lamp at the western
// corner of bed 550. On approach from the west the button faces the viewer.
export function schlingerPhone(b, ground) {
  const x = -107.53, z = -10.86, y = ground(x,z)
  phoneColumn(b, x, y, z, -1, 0)
  b.contacts.circle(x, z, .206, y - .08, y + 2.74)
}

export function mallFurniture(b, ground) {
  for (const point of pathLamps)
    (studyPosts.includes(point) ? studyLamp : poolLamps.includes(point) ? poolLamp : lamp)(b, ground, ...point)
  // Path-side furniture in the supplied southbound walk, 7:04–7:25.
  // Keep the two crossings free and the seats clear of splayed trunks.
  for (const s of [-1, 1]) {
    const x = s > 0 ? -6.828 : -38.68
    for (const z of [-72.06, -83.049, -106.99, -114.21]) {
      const y = ground(x, z)
      b.bench?.(x, z, y + 0.457, 3.076, 0.519, (-s * Math.PI) / 2)
      for (const j of [-1, 0, 1]) {
        b.box(x, y + 0.147, z + j * 1.374, 0.438, 0.541, 0.092, '#b5b1a6')
        b.box(x, y + 0.387, z + j * 1.374, 0.477, 0.07, 0.123, '#aaa69b')
      }
      b.box(x, y + 0.421, z, 0.519, 0.072, 3.076, '#e2dfd2')
    }
  }
  // The three receptacles face the side walk. The two outer apertures
  // are distinct and the colours are small accents on the front plates.
  const x = -6.871,
    z = -79.724,
    y = ground(x, z)
  b.contacts?.box(x, z, 0.64, 1.844, 0, y - 0.094, y + 1.13)
  for (let i = 0; i < 3; i++) {
    const u = z + (i - 1) * 0.619
    b.box(x, y + 0.519, u, 0.615, 1.127, 0.606, '#222e36')
    b.box(x, y + 1.077, u, 0.638, 0.079, 0.612, '#36414a')
    b.box(x - 0.314, y + 0.565, u, 0.031, 0.967, 0.533, '#4f575d')
    b.box(x - 0.333, y + 0.889, u, 0.024, 0.19, 0.481, ['#3392ba', '#24303a', '#87a64a'][i])
    b.box(x - 0.352, y + 0.886, u, 0.028, 0.12, i === 1 ? 0.36 : 0.218, '#111819')
    b.box(x - 0.347, y + 0.705, u, 0.024, 0.072, 0.252, '#dddcd4')
    b.box(x - 0.348, y + 0.51, u - 0.186, 0.033, 0.068, 0.039, '#22272a')
  }
}

// The two rectangular ponds flank San Pasqual Walk. Keep their water
// horizontal even where the elevation survey picks up the concrete rims.
export const lilyPonds = [westPond, eastPond]
export function lilyGrade(x, z, h) {
  // The canopy hides the apron from much of the elevation survey.
  // Follow the open crossing eastward until it meets the pond coping.
  if (x > -8.9 && x < 24 && z > -42 && z < -27) {
    const edge = Math.min(x + 8.9, 24 - x, z + 42, -27 - z)
    const crossing = 0.652 - 0.0106 * x - 0.016 * (z + 32)
    h = T.MathUtils.lerp(h, crossing, T.MathUtils.smoothstep(edge, 0, 5))
  }
  if (x > -10 && x < 14 && z > -26 && z < -9) {
    // Fit the diagonal walk from the pond to the low court. Leave
    // the pool level, including its southern retaining wall.
    const edge = Math.min(x + 10, 14 - x, z + 26, -9 - z)
    const low = -0.038 - 0.023 * x
    const slope = T.MathUtils.clamp((-z - 13) / 10, 0, 1)
    h = T.MathUtils.lerp(h, low + (0.556 - low) * slope, T.MathUtils.smoothstep(edge, 0, 5))
  }
  // The bike path descends past the east retaining wall. The surface
  // stays level and the coping stands roughly 1.4 m above the low end.
  if (x > 26 && x < 39 && z > -37 && z < -15) {
    const edge = Math.min(x - 26, 39 - x, z + 37, -15 - z)
    const lane = T.MathUtils.clamp(-0.022 - 0.066 * (z + 32), -0.59, 0.16)
    h = T.MathUtils.lerp(h, lane, T.MathUtils.smoothstep(edge, 0, 5))
  }
  if (z < -34 || z > -20) return h
  for (const [l, r, t, d, y] of lilyPonds) {
    const weight = Math.min(
      1,
      (x - l + 3) / 2.5,
      (r - x + 3) / 2.5,
      (z - t + 3) / 2.5,
      (d - z + 3) / 2.5,
    )
    if (weight > 0) {
      const apron = r < 0 ? y - 0.07 : y - 0.07 + 0.073 * T.MathUtils.smoothstep(-z, 24, 30)
      const bed = T.MathUtils.lerp(apron, Math.min(h, apron), T.MathUtils.smoothstep(x, 16, 31))
      return T.MathUtils.lerp(h, bed, weight)
    }
  }
  return h
}

export function lilyPools(b) {
  for (const [l, r, t, d, y] of lilyPonds) {
    const x = (l + r) / 2,
      z = (t + d) / 2
    if (r > 0) {
      // Ground travel checks the water polygon. A camera may also hit
      // the exposed side of the basin before it reaches the water.
      for (const a of [l, r]) {
        b.box(a, y - 0.91, z, 0.238, 1.61, d - t + 0.23, '#878277')
        b.contacts.box(a, z, 0.28, d - t + 0.28, 0, y - 1.715, y + 0.195)
      }
      for (const a of [t, d]) {
        b.box(x, y - 0.91, a, r - l, 1.61, 0.238, '#888273')
        b.contacts.box(x, a, r - l, 0.28, 0, y - 1.715, y + 0.195)
      }
    }
    for (const a of [l, r]) b.box(a, y, z, 0.28, 0.39, d - t + 0.28, stone)
    for (const a of [t, d]) b.box(x, y, a, r - l, 0.39, 0.28, stone)
  }
}
