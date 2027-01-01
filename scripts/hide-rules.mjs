// Where a piece of hide-and-seek cover may stand. Plain geometry over the
// campus data, shared by the proposer (scripts/hide-cover.mjs) and its test.
// A piece is {kind, x, z, yaw, length, depth, height, pocket: [x, z, yaw]}:
// `length` runs along local x, turned by `yaw` as three.js turns a box.
import { inside } from '../src/gameplay/geo.js'
import { plantingMask } from '../src/world/grounds/planting.js'
import { court } from '../src/world/grounds/associatesPlan.js'
import { cartHalfLength, cartHalfWidth, parkingSpots } from '../src/gameplay/cartStops.js'
import { courses } from '../src/gameplay/activities/courses.js'
import tourStops from '../src/gameplay/tours/stops.json'
import { families, solidsOf } from '../src/gameplay/hideCover.js'
import { paintedGreen } from './hide-paint.mjs'

export { families, solidsOf }
// City Green Space and tree groves are the campus's other lawns and beds.
export const soil = ['Planting beds', 'Shrub borders', 'Lawn areas', 'City Green Space', 'Tree groves:']
export const clearances = Object.freeze({ path: 0.6, door: 2.5, cart: 1.5, pockets: 8, sameKind: 12 })
const paved = ['Path', 'Driveway', 'Road', 'water']

export const axes = ({ yaw }) => [
  [Math.cos(yaw), -Math.sin(yaw)],
  [Math.sin(yaw), Math.cos(yaw)],
]

/** Points covering a piece's footprint, grown by `margin`. */
export function footprint(piece, margin = 0, step = 0.3) {
  const [u, v] = axes(piece),
    out = []
  const w = piece.length + 2 * margin,
    d = piece.depth + 2 * margin,
    n = Math.ceil(w / step),
    m = Math.ceil(d / step)
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const a = (i / n - 0.5) * w,
        b = (j / m - 0.5) * d
      out.push([piece.x + u[0] * a + v[0] * b, piece.z + u[1] * a + v[1] * b])
    }
  return out
}

/** How far a point is from a piece's footprint. */
export function fromPiece(piece, x, z) {
  const [u, v] = axes(piece),
    dx = x - piece.x,
    dz = z - piece.z
  return Math.hypot(
    Math.max(0, Math.abs(dx * u[0] + dz * u[1]) - piece.length / 2),
    Math.max(0, Math.abs(dx * v[0] + dz * v[1]) - piece.depth / 2),
  )
}

/** How far a point is from the nearest solid part of a piece. */
export function fromSolids(piece, x, z) {
  const [u, v] = axes(piece),
    a = (x - piece.x) * u[0] + (z - piece.z) * u[1],
    b = (x - piece.x) * v[0] + (z - piece.z) * v[1]
  return Math.min(
    ...solidsOf(piece).map(([ca, cb, w, d]) => Math.hypot(Math.max(0, Math.abs(a - ca) - w / 2), Math.max(0, Math.abs(b - cb) - d / 2))),
  )
}

export function fromSegment(x, z, [a, c], [b, d]) {
  const u = b - a,
    v = d - c,
    t = Math.max(0, Math.min(1, ((x - a) * u + (z - c) * v) / (u * u + v * v || 1)))
  return Math.hypot(x - a - t * u, z - c - t * v)
}

// Rings near a point, found by their boxes on a 6 m grid. Asked millions of
// times by a search, so it reuses one list.
function ringIndex(rings) {
  const cells = new Map(),
    cell = (v) => Math.floor(v / 6)
  for (const ring of rings) {
    const xs = ring.map((p) => p[0]),
      zs = ring.map((p) => p[1])
    const o = { ring, l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...zs), b: Math.max(...zs), seen: 0 }
    for (let i = cell(o.l); i <= cell(o.r); i++)
      for (let j = cell(o.t); j <= cell(o.b); j++) {
        const key = i * 4096 + j
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(o)
      }
  }
  let query = 0
  return (x, z, pad) => {
    const out = []
    query++
    for (let i = cell(x - pad); i <= cell(x + pad); i++)
      for (let j = cell(z - pad); j <= cell(z + pad); j++) {
        const list = cells.get(i * 4096 + j)
        if (!list) continue
        for (const o of list)
          if (o.seen !== query && x >= o.l - pad && x <= o.r + pad && z >= o.t - pad && z <= o.b + pad) {
            o.seen = query
            out.push(o)
          }
      }
    return out
  }
}

// How far a point is from a surface and its holes; nothing when on it.
function fromSurface([ring, ...holes], x, z) {
  if (inside(ring, x, z) && !holes.some((h) => inside(h, x, z))) return 0
  return Math.min(...[ring, ...holes].flatMap((r) => r.map((p, i) => fromSegment(x, z, p, r[(i + 1) % r.length]))))
}

// Surfaces of some kinds, found by where they are.
function surfaceIndex(data, kinds) {
  const rings = new Map(data.surfaces.filter(([kind]) => kinds.includes(kind)).map(([, ...r]) => [r[0], r]))
  const near = ringIndex([...rings.keys()])
  return (x, z, pad) => near(x, z, pad).map((o) => rings.get(o.ring))
}

/**
 * Doorways the campus data can vouch for: where a walk runs up to a building,
 * the doors walking tours stop at, and any `more` the caller knows of.
 */
export function doorsOf(data, more = []) {
  const near = ringIndex(data.buildings.map((o) => o.p))
  const doors = [...more, ...Object.values(tourStops).flatMap((stop) => stop.at)]
  for (const [line, , kind] of data.paths) {
    if (!['footway', 'pedestrian', 'steps', 'path'].includes(kind)) continue
    for (const [x, z] of [line[0], line.at(-1)])
      if (near(x, z, 2).some((o) => fromSurface([o.ring], x, z) < 2)) doors.push([x, z])
  }
  return doors
}

/** Straight runs a piece can be squared to: walls and walks. */
export function runs(data) {
  const out = []
  const add = (p, q) => {
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) >= 2) out.push([p, q])
  }
  for (const { p } of data.buildings) p.forEach((a, i) => add(a, p[(i + 1) % p.length]))
  for (const [line] of data.paths) for (let i = 1; i < line.length; i++) add(line[i - 1], line[i])
  return out
}

/** Yaws squared to the walls and walks within `reach`, nearest first. */
export function alignments(lines, x, z, reach = 14) {
  const out = []
  for (const [p, q] of lines) {
    if (Math.min(p[0], q[0]) - reach > x || Math.max(p[0], q[0]) + reach < x) continue
    const d = fromSegment(x, z, p, q)
    if (d < reach) out.push([d, Math.atan2(p[1] - q[1], q[0] - p[0])])
  }
  return out.sort((a, b) => a[0] - b[0]).map((a) => a[1])
}

const quarter = Math.PI / 2
const offSquare = (a, b) => Math.abs(((((a - b) % quarter) + quarter * 1.5) % quarter) - quarter / 2)

/**
 * The campus data prepared once, for judging many pieces. The result also has
 * `clear(x, z)`: whether any part of a piece may cover that point.
 */
export function judge(data, doors = doorsOf(data)) {
  const beds = surfaceIndex(data, soil),
    hard = surfaceIndex(data, paved),
    houses = ringIndex(data.buildings.map((o) => o.p)),
    mask = plantingMask(data),
    green = paintedGreen(data),
    lines = runs(data)
  // Green here and for a stride around, as the ground is actually painted.
  const around = [[0, 0], ...[0.35, 0.65].flatMap((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((q) => [r * Math.cos((q * Math.PI) / 4), r * Math.sin((q * Math.PI) / 4)]))]
  const widths = new Map()
  const segments = data.paths.flatMap(([line, width]) =>
    line.slice(1).map((q, i) => {
      const segment = [line[i], q]
      widths.set(segment, width / 2)
      return segment
    }),
  )
  const widest = Math.max(...widths.values()),
    ways = ringIndex(segments),
    doorways = ringIndex(doors.map((d) => [d]))
  const carts = parkingSpots.map(([x, z, yaw]) => ({ x, z, yaw: -yaw, length: 2 * cartHalfWidth, depth: 2 * cartHalfLength }))
  const course = [courses.carts.start, ...courses.carts.gates]
  const route = course.slice(1).map((q, i) => [course[i], q])

  // What is wrong with covering one point, cheapest questions first.
  function* faults(x, z) {
    // This former lawn polygon includes the furnished terrace and steps.
    if (x > court[0] - clearances.path && x < court[2] + clearances.path &&
        z > court[1] - clearances.path && z < court[3] + clearances.path)
      yield 'too close to the Garden of the Associates'
    if (!beds(x, z, 0).some((s) => fromSurface(s, x, z) === 0)) yield 'not on lawn, bed or shrub border'
    if (houses(x, z, 0).some((o) => inside(o.ring, x, z))) yield 'inside a building'
    if (mask(x, z, 0.1)) yield 'on paving'
    if (!around.every(([u, v]) => green(x + u, z + v))) yield 'on ground painted as paving'
    for (const o of ways(x, z, widest + clearances.path)) {
      const half = widths.get(o.ring)
      if (fromSegment(x, z, ...o.ring) - half < clearances.path) yield 'too close to a path'
    }
    if (hard(x, z, clearances.path).some((s) => fromSurface(s, x, z) < clearances.path)) yield 'too close to paving'
    for (const { ring: [[u, v]] } of doorways(x, z, clearances.door))
      if (Math.hypot(x - u, z - v) < clearances.door) yield 'too close to a door'
    if (carts.some((c) => fromPiece(c, x, z) < clearances.cart)) yield 'too close to a cart stop'
    if (route.some(([p, q]) => fromSegment(x, z, p, q) < cartHalfWidth + clearances.cart)) yield 'too close to the cart run'
  }

  // With `quick` it stops at the first thing wrong, which is all a search for a
  // place needs.
  function check(piece, quick = false) {
    const wrong = new Set(),
      family = families[piece.kind]?.[piece.shape]
    if (!family) return ['unknown family']
    if (!(piece.height >= 1.5)) wrong.add('core lower than 1.5 m')
    const within = (value, [lo, hi]) => value >= lo - 1e-6 && value <= hi + 1e-6
    if (!within(piece.length, family.length) || !within(piece.depth, family.depth) || piece.height > family.height[1] + 1e-6)
      wrong.add('size outside its family')
    for (const [x, z] of footprint(piece))
      for (const why of faults(x, z)) {
        wrong.add(why)
        if (quick) return [...wrong]
      }
    if (!alignments(lines, piece.x, piece.z, 25).some((yaw) => offSquare(yaw, piece.yaw) < 0.1))
      wrong.add('not squared to a wall or walk')
    const [x, z] = piece.pocket
    if (fromSolids(piece, x, z) < 0.22 || fromPiece(piece, x, z) > 2) wrong.add('pocket not beside the piece')
    if (houses(x, z, 0).some((o) => inside(o.ring, x, z))) wrong.add('pocket inside a building')
    return [...wrong]
  }
  check.clear = (x, z) => faults(x, z).next().done
  return check
}

/** What is wrong between pieces: crowded pockets, twins, overlaps. */
export function crowding(pieces) {
  const wrong = []
  for (let i = 0; i < pieces.length; i++) {
    const a = pieces[i]
    let nearest, near = Infinity
    for (let j = 0; j < pieces.length; j++) {
      if (i === j) continue
      const b = pieces[j]
      const apart = Math.hypot(a.x - b.x, a.z - b.z)
      if (apart < near) [nearest, near] = [b, apart]
      if (j < i) continue
      if (Math.hypot(a.pocket[0] - b.pocket[0], a.pocket[1] - b.pocket[1]) < clearances.pockets)
        wrong.push(`${a.id} and ${b.id}: pockets closer than ${clearances.pockets} m`)
      if (footprint(a).some(([x, z]) => fromPiece(b, x, z) < 1)) wrong.push(`${a.id} and ${b.id}: too close together`)
    }
    if (nearest && near < clearances.sameKind && nearest.kind === a.kind)
      wrong.push(`${a.id} and ${nearest.id}: same family side by side`)
  }
  return wrong
}
