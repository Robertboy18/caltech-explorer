import {
  blackerRoof, connector, connectorHeight, connectorLines, connectorPieces,
} from './blackerRoof'
import { profiles } from '../kit/profiles'
import { fittings } from './roofFittings'
import { eaveBoards, roll } from './tileTrim'

// Long, connected roof runs, in campus metres. Approximate hip intersections
// from the Facilities outlines and aerial views. Keep the lower, separately
// built Olive Walk galleries and covered walks out of these planes. Page and
// Lloyd stop short of their flat north ends (northHouseRoofs.js), with the
// tile edge about 7 cm on the high side of the step.
export const wings = {
  '053': [
    [182, 43.775, 194, 84],
    [158, 46, 194, 59],
    [158, 39, 171, 59],
  ],
  '054': [
    [215, 43.875, 228, 84],
    [215, 71, 251, 84],
  ],
  '055': [
    [223, 11, 254, 24],
    [241, 14, 254, 45],
    [241, 32, 273, 45],
    [260, 32, 273, 61],
  ],
  '057': [
    [161, 108, 170, 145],
    [161, 133, 204, 144],
    [192, 104, 204, 144],
    [168, 110.9, 195, 118],
    [204, 133, 231, 144],
  ],
  '058': [
    [166, 145, 175, 174],
    [166, 162, 203, 173],
    [192, 144, 203, 176],
  ],
  '059': [
    [231, 104, 242, 145],
    [239, 110.9, 256, 118],
    [239, 133, 272, 145],
    [256, 105, 264.4, 135],
    [262, 135, 272, 155],
  ],
  '060': [
    [203, 157, 240, 166],
    [231, 138, 240, 176],
    [231, 162, 272, 173],
    [262, 154, 272, 174],
  ],
  '099': [
    [132, -341, 164, -326],
    [132, -341, 145, -277.6],
    [159, -333, 202, -322],
    [189, -335, 201, -278],
    [172.19, -289, 201, -278],
    [172.19, -296.67, 179, -278],
    [145, -309, 159, -300],
  ],
}

const clay = '#b55f3e'

// The ridge runs along the longer side. `run` is the plan depth of the long
// slopes and `inset` sets how far each hipped end leans in.
function shape([l, t, r, d]) {
  const run = Math.min(d - t, r - l) / 2 + 0.31
  return { across: r - l > d - t, run, inset: Math.min(run - 0.31, 4.45) }
}

// Height of one hip above its eaves, or undefined beyond them. An east-west
// run can stop square at `cut`, where it meets a taller wall.
function hipRise([l, t, r, d], rise, x, z, cut) {
  const { across, run, inset } = shape([l, t, r, d])
  const dx = cut === undefined ? Math.min(x - l, r - x) + 0.31
      : x < cut ? -1 : r - x + 0.31,
    dz = Math.min(z - t, d - z) + 0.31
  if (dx < 0 || dz < 0) return
  return rise * Math.min(1, (across ? dz : dx) / run, (across ? dx : dz) / (inset + 0.31))
}

function hip(b, y, [l, t, r, d], rise, shade, cut) {
  const { across, inset } = shape([l, t, r, d])
  const start = across ? [cut ?? l + inset, y + rise, (t + d) / 2] : [(l + r) / 2, y + rise, t + inset]
  const end = across ? [r - inset, y + rise, (t + d) / 2] : [(l + r) / 2, y + rise, d - inset]
  const left = cut ?? l - 0.31
  const C = [
    [left, t - 0.31],
    [r + 0.31, t - 0.31],
    [r + 0.31, d + 0.31],
    [left, d + 0.31],
  ].map(([x, z]) => [x, y, z])
  const peaks = across ? [start, end, end, start] : [start, start, end, end]
  for (let i = 0; i < 4; i++) {
    // The taller wall closes a square end.
    if (cut !== undefined && i === 3) continue
    const j = (i + 1) % 4
    const a = C[i],
      c = C[j]
    b.quad(a, c, peaks[j], peaks[i], shade, 0.82)
    eaveBoards(b, a, c)
    roll(b, a, peaks[i], 0.092)
  }
  roll(b, start, end, 0.137)
}

function plan(o) {
  const runs = wings[o.code]
  if (!runs) return
  const north = ['053', '054', '055'].includes(o.code)
  const rises = runs.map(([x, z, X, Z]) =>
    Math.min(north ? 1.28 : 1.69, Math.min(X - x, Z - z) * 0.17))
  // Only the tie-in east of Blacker's raised connector stays at this level.
  const cuts = o.code === '060' ? [connector.right] : []
  return { runs, rises, north, y: o.base + o.h + 0.185, cuts, raised: o.code === '060' }
}

// Chimneys, vents and hatches. Runs cut by the raised roof carry none there.
function dress(b, { runs, rises, north, y, cuts, raised }) {
  fittings(b, runs.map(([l, t, r, d], i) => [cuts[i] ?? l, t, r, d]), y, rises, north)
  if (raised) connectorPieces(b)
}

export function houseRoofs(b, o) {
  const roofs = plan(o)
  if (!roofs) return false
  const { runs, rises, north, y, cuts, raised } = roofs
  runs.forEach((run, i) => {
    const shade = north ? '#a85e45' : i % 3 === 1 ? '#af593c' : clay
    hip(b, y + 0.009 * i, run, rises[i], shade, cuts[i])
  })
  if (raised) blackerRoof(b, o.base + o.h, profiles[o.code].wall)
  dress(b, roofs)
  return true
}

// The chimneys, vents and hatches as drawn: plan limits, then the height at
// the middle of the top face and its fall toward +x and +z.
const fixtures = new Map()
function fixtureTops(roofs) {
  const key = [roofs.y, roofs.north, roofs.raised, ...roofs.runs].join()
  if (fixtures.has(key)) return fixtures.get(key)
  const tops = []
  const add = (x, z, w, d, top, east = 0, south = 0) =>
    tops.push({ l: x - w / 2, t: z - d / 2, r: x + w / 2, d: z + d / 2, x, z, top, east, south })
  dress({
    box(x, Y, z, w, h, d, color, yaw, lean = 0, tip = 0) {
      add(x, z, w, d, Y + h / 2 / Math.cos(lean) / Math.cos(tip), Math.tan(lean), -Math.tan(tip))
    },
    // The chimney caps are shallow pyramids. Take their middle height.
    quad(...corners) {
      const [xs, ys, zs] = [0, 1, 2].map((k) => corners.slice(0, 4).map((p) => p[k]))
      const [l, t, r, d] = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]
      add((l + r) / 2, (t + d) / 2, r - l, d - t, (Math.min(...ys) + Math.max(...ys)) / 2)
    },
  }, roofs)
  fixtures.set(key, tops)
  return tops
}

// The highest tile or fitting over a point, or undefined clear of the roofs.
// Ridge rolls stay within the flight margin and are left out.
export function houseRoofHeight(o, x, z) {
  const roofs = plan(o)
  if (!roofs) return
  let top = roofs.raised ? connectorHeight(x, z) : undefined
  roofs.runs.forEach((run, i) => {
    const rise = hipRise(run, roofs.rises[i], x, z, roofs.cuts[i])
    if (rise !== undefined) top = Math.max(top ?? -Infinity, roofs.y + 0.009 * i + rise)
  })
  if (top === undefined) return
  for (const f of fixtureTops(roofs))
    if (x >= f.l && x <= f.r && z >= f.t && z <= f.d)
      top = Math.max(top, f.top + f.east * (x - f.x) + f.south * (z - f.z))
  return top
}

// Plan lines where a roof changes pitch, for exact sightlines.
export function houseRoofLines(o) {
  const raised = o.code === '060' ? connectorLines : []
  return raised.concat((wings[o.code] ?? []).flatMap(([l, t, r, d]) => {
    const { across, inset } = shape([l, t, r, d])
    const start = across ? [l + inset, (t + d) / 2] : [(l + r) / 2, t + inset]
    const end = across ? [r - inset, (t + d) / 2] : [(l + r) / 2, d - inset]
    const C = [[l - 0.31, t - 0.31], [r + 0.31, t - 0.31], [r + 0.31, d + 0.31], [l - 0.31, d + 0.31]]
    const peaks = across ? [start, end, end, start] : [start, start, end, end]
    return [C, [start, end], ...C.map((corner, i) => [corner, peaks[i]])]
  }))
}

// For smaller houses intersect each original roof triangle with the four
// slopes of a hip. A ridge may cross many triangles. Interpolate at each
// crossing so adjoining facets share a clean seam, including on a rotated
// lot. A return in the plan gets a wall up to the roof, never a flying hip.
export function hipPlanes(p) {
  let max = 0,
    a = 1,
    c = 0
  for (let i = 0; i < p.length; i++) {
    const [x, z] = p[i],
      [X, Z] = p[(i + 1) % p.length],
      length = Math.hypot(X - x, Z - z)
    if (length > max) {
      max = length
      a = (X - x) / length
      c = (Z - z) / length
    }
  }
  const U = p.map(([x, z]) => a * x + c * z),
    V = p.map(([x, z]) => a * z - c * x)
  const l = Math.min(...U),
    r = Math.max(...U),
    t = Math.min(...V),
    d = Math.max(...V)
  const slope = Math.min(0.39, 3.62 / Math.max(0.1, Math.min(r - l, d - t)))
  return [
    [a, c, -l],
    [-a, -c, r],
    [-c, a, -t],
    [c, -a, d],
  ].map((s) => s.map((v) => v * slope))
}

const height = ([a, c, k], [x, z]) => a * x + c * z + k
function facet(points, plane, planes) {
  for (const other of planes) {
    if (other === plane) continue
    const next = []
    let a = points.at(-1),
      h = height(other, a) - height(plane, a)
    for (const b of points) {
      const k = height(other, b) - height(plane, b)
      if (k >= 0 !== h >= 0) {
        const f = h / (h - k)
        next.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f])
      }
      if (k >= 0) next.push(b)
      a = b
      h = k
    }
    if (!next.length) return []
    points = next
  }
  return points
}

export function pitchTriangle(b, tri, planes, y, color) {
  for (const plane of planes) {
    const face = facet(tri, plane, planes)
    for (let i = 2; i < face.length; i++) {
      for (const p of [face[0], face[i - 1], face[i]]) {
        b.vertex(p[0], y + 0.16 + height(plane, p), p[1], color)
      }
    }
  }
}

export function gableReturn(b, start, end, planes, y, wall, trim) {
  for (const plane of planes) {
    // Treat the edge as a closed two-point polygon and take its extremes.
    const pts = facet([start, end], plane, planes)
    if (pts.length < 2) continue
    const a = pts[0],
      c = pts.find((p) => Math.hypot(p[0] - a[0], p[1] - a[1]) > 0.015)
    if (!c) continue
    const l = [a[0], y + 0.16 + height(plane, a), a[1]],
      r = [c[0], y + 0.16 + height(plane, c), c[1]]
    b.quad([a[0], y, a[1]], [c[0], y, c[1]], r, l, wall, 0.85)
    if (!trim) continue
    const w = Math.hypot(a[0] - c[0], a[1] - c[1])
    b.box(
      (a[0] + c[0]) / 2,
      (l[1] + r[1]) / 2 - 0.031,
      (a[1] + c[1]) / 2,
      Math.hypot(w, l[1] - r[1]) + 0.06,
      0.146,
      0.41,
      trim,
      Math.atan2(a[1] - c[1], c[0] - a[0]),
      Math.atan2(r[1] - l[1], w),
    )
  }
}
