import { bounds, inside } from '../../engine/polygons'
import { facadeBay } from '../houses/facades'
import { profiles } from '../kit/profiles'

// The low rear part of Fitzhugh House, #065. A garage-sized gable runs north
// to south, with a shallow east–west roof over the neck to the main house.
// Heights are world Y from the LA B23 survey. Plan limits are the mapped walls.
const garage = { axis: 0, ridge: -290.44, peak: 4.66, fall: .52 }
const neck = { axis: 1, ridge: 122.08, peak: 4.45, fall: .264 }
const joint = -287.69
// The house stands east of the shoulder, and south of the neck.
const shoulder = [-283.88, 124.64]
const garageWalls = [-293.18, 117.53, joint, 123.63]
const neckWalls = [joint, 118.95, ...shoulder]
// Fills the sliver north of the neck where the mapped corner is clipped.
const corner = [[-283.99, 118.95], [shoulder[0], 118.95], [shoulder[0], 118.84]]
// Low enough to stay buried where the drive falls away from the house.
const foot = -.5
const { wall, roof } = profiles['065']

const topOf = ({ axis, ridge, peak, fall }, point) => peak - fall * Math.abs(point[axis] - ridge)
const along = (a, c, t) => a.map((v, k) => v + (c[k] - v) * t)

// Rings run clockwise, as in structure(). Step just inside an edge to tell
// which mass owns it, even when the edge lies on a dividing line.
function within([x, z], [X, Z]) {
  const inset = .02 / Math.hypot(X - x, Z - z)
  return [(x + X) / 2 + (Z - z) * inset, (z + Z) / 2 - (X - x) * inset]
}
const sectionAt = (a, c) => (within(a, c)[0] < joint ? garage : neck)

function pieces(p) {
  return p.flatMap((a, edge) => {
    const c = p[(edge + 1) % p.length]
    if (a[0] === c[0] && a[1] === c[1]) return []
    const stops = shoulder.map((v, k) => (v - a[k]) / (c[k] - a[k]))
      .filter(t => t > .001 && t < .999).sort((s, t) => s - t)
    const points = [a, ...stops.map(t => along(a, c, t)), c]
    return points.slice(1).map((end, i) => {
      const [x, z] = within(points[i], end)
      return { start: points[i], end, edge, west: x < shoulder[0] && z < shoulder[1] }
    })
  })
}

// Close one side of the split. The cut runs through the neck's ridge, so the
// house's wall and hip follow the low roof up to it and down again.
function outline(parts, west) {
  const p = [], edges = []
  const add = (point, edge) => {
    p.push(point)
    edges.push(edge)
  }
  parts.forEach((part, i) => {
    if (part.west !== west) return
    const before = parts.at(i - 1), after = parts[(i + 1) % parts.length]
    // Rejoin a wall that only met the extension of a dividing line.
    if (before.west !== west || before.edge !== part.edge) add(part.start, part.edge)
    if (after.west !== west) {
      add(part.end, null)
      add([shoulder[0], neck.ridge], null)
    }
  })
  return { p, edges }
}

// The two-storey footprint, with the low part in `west`. Each side p[i] to
// p[i+1] came from side edges[i] of the mapped outline, or null on the cut.
// `front` is the new index of the Wilson face, listed as 11 in wilsonHouses.
export function fitzhughMain(o) {
  if (o.code !== '065' || bounds(o.p)[2] < -300) return
  const parts = pieces(o.p), main = outline(parts, false)
  return { ...main, front: main.edges.indexOf(11), west: outline(parts, true) }
}

// World Y of the low roofs, or undefined beyond their walls.
export function fitzhughHeight({ west }, x, z) {
  if (inside(west.p, x, z)) return topOf(x < joint ? garage : neck, [x, z])
}

// One wall under a gable profile, divided where it passes the ridge.
function face(b, a, c, section, bottom) {
  const { axis, ridge } = section
  const t = (ridge - a[axis]) / (c[axis] - a[axis])
  const points = t > 0 && t < 1 ? [a, along(a, c, t), c] : [a, c]
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], q = points[i]
    b.quad([p[0], bottom, p[1]], [q[0], bottom, q[1]],
      [q[0], topOf(section, q), q[1]], [p[0], topOf(section, p), p[1]], wall, .85)
  }
}

function slopes(b, [l, t, r, d], section) {
  const { axis, ridge } = section
  const halves = axis ? [[l, t, r, ridge], [l, ridge, r, d]] : [[l, t, ridge, d], [ridge, t, r, d]]
  for (const [x, z, X, Z] of halves)
    b.quad(...[[x, z], [x, Z], [X, Z], [X, z]].map(p => [p[0], topOf(section, p), p[1]]), roof)
}

export function fitzhughGables(b, { west: { p, edges } }) {
  p.forEach((a, i) => {
    // The taller house wall closes the cut.
    if (edges[i] === null) return
    const c = p[(i + 1) % p.length]
    face(b, a, c, sectionAt(a, c), foot)
  })
  slopes(b, garageWalls, garage)
  slopes(b, neckWalls, neck)
  const [a, c, d] = corner.map(([x, z]) => [x, topOf(neck, [x, z]), z])
  b.quad(a, c, d, d, roof)
  // The neck roof is higher than the garage eave where the two meet.
  face(b, [joint, neckWalls[1]], [joint, garageWalls[3]], neck, topOf(garage, [joint]))
}

// The house's shuttered casements, one storey to each low wall.
export function fitzhughCasements(b, o, ground) {
  const { p, edges } = o.fitzhugh.west
  p.forEach(([x, z], i) => {
    if (edges[i] === null) return
    const [X, Z] = p[(i + 1) % p.length],
      len = Math.hypot(X - x, Z - z),
      a = (X - x) / len,
      c = (Z - z) / len,
      angle = Math.atan2(-c, a),
      section = sectionAt([x, z], [X, Z]),
      eave = Math.min(topOf(section, [x, z]), topOf(section, [X, Z]))
    const pos = (u, v, s) => [x + u * a - c * s, o.base + v, z + u * c + a * s]
    const plane = (u, v, w, h, s, color, m = .83) =>
      b.quad(pos(u, v, s), pos(u + w, v, s), pos(u + w, v + h, s), pos(u, v + h, s), color, m)
    const box = (u, v, w, h, s, d, color) => b.box(...pos(u, v, s), w, h, d, color, angle)
    // The cottage style keeps its window tones fixed, so no draws are taken.
    facadeBay(b, { ...o, h: eave - o.base }, len, plane, box, pos, () => .5, ground, edges[i])
  })
}
