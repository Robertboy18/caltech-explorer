import { inside } from '../../engine/polygons'

// Rotate Caltech Housing's 2022 property plan so Del Mar is at the top.
// The entries are street numbers, front edge indices on the surveyed
// outlines and the count of bays. End stairs sit beyond these rows.
const streets = {
  100: [434, 0, 3],
  101: [430, 2, 4],
  102: [442, 2, 4],
  103: [446, 2, 4],
  104: [450, 0, 5],
  105: [438, 0, 8],
  106: [454, 2, 0],
  107: [378, 2, 2],
  108: [370, 2, 2],
  109: [362, 0, 3],
  110: [366, 2, 2],
  111: [350, 1, 0],
  112: [348, 2, 2],
  113: [346, 0, 2],
  114: [1040, 0, 4],
  115: [1036, 2, 4],
  116: [1048, 3, 0],
  117: [1032, 2, 4],
  118: [1020, 2, 4],
  119: [1024, 0, 3],
  120: [1028, 0, 4],
}

export const galleryWidth = 1.62
export const wallDepth = -1.28
export const levelHeight = 2.72
export const eave = 7.92
export const deck = 8.4
export const rim = 2.955
export const fall = 0.524
export const overhang = 0.38

// Median B23 cap heights of the common room chimneys above each model base.
const stackTops = { 106: 6.61, 111: 6.22, 116: 6.37 }

export function wingPlan({ cat, p, bounds }) {
  if (!cat) return
  const [address, edge, bays] = streets[cat]
  const [x, z] = p[edge],
    [X, Z] = p[(edge + 1) % p.length]
  const length = Math.hypot(X - x, Z - z),
    c = (X - x) / length,
    s = (Z - z) / length
  const depth = Math.max(...p.map(([u, v]) => (u - x) * s - (v - z) * c))
  // 1028 has one continuous row interrupted by a 2.8 m offset.
  const join = cat !== 120 ? 0 : bounds[1] < -310 ? 1 : -1
  const w = {
    cat,
    x,
    z,
    c,
    s,
    angle: Math.atan2(-s, c),
    length,
    depth,
    address,
    bays: join === 1 ? 3 : bays,
    join,
  }
  w.edge = wingRing(w, 0)
  w.ridge = wingRing(w, bays ? rim : Math.min(depth, length) / 2 + overhang - 0.01)
  w.stack = stackPlan(w)
  const xs = w.edge.map((p) => p[0]),
    zs = w.edge.map((p) => p[1])
  w.limits = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]
  w.soffit = (bays ? eave : 2.52) - 0.24
  return w
}

export function wingPoint({ x, z, c, s }, u, v) {
  return [x + c * u - s * v, z + s * u + c * v]
}

// One stone chimney stands west of centre, toward the back of each common
// room. The 2.37 by 1.33 m plan is an estimate. Its long side runs
// northwest to southeast at 454 and 1048, southwest to northeast at 350.
function stackPlan(w) {
  const top = stackTops[w.cat]
  if (!top) return
  const [x, z] = wingPoint(w, w.length / 2 - Math.sign(w.c) * 4.22, -w.depth / 2 - 1.05)
  const turn = { x, z, c: Math.SQRT1_2, s: w.cat === 111 ? -Math.SQRT1_2 : Math.SQRT1_2 }
  const u = 2.37 / 2,
    v = 1.33 / 2
  const ring = [
    wingPoint(turn, -u, v),
    wingPoint(turn, u, v),
    wingPoint(turn, u, -v),
    wingPoint(turn, -u, -v),
  ]
  return { top, ring }
}

// The roof pitches, flight envelope and sight lines use the same corners.
export function wingRing(w, d) {
  const left = w.join === -1 ? 0 : d - overhang,
    right = w.join === 1 ? w.length : w.length + overhang - d
  const near = overhang - d,
    far = -w.depth - overhang + d
  return [
    wingPoint(w, left, near),
    wingPoint(w, right, near),
    wingPoint(w, right, far),
    wingPoint(w, left, far),
  ]
}

// The covered gallery lies inside the mapped roof edge. Continuous strips
// and the stair, guard and post contacts take care of overhead obstacles.
export function belowGallery(w, x, z, h) {
  if (h > eave - 0.16 || !w.bays) return false
  return (z - w.z) * w.c - (x - w.x) * w.s > wallDepth
}

export function roofSection(w, inset) {
  if (!w.bays) return 2.52 + Math.min(inset * 0.48, 3.12)
  return inset > rim ? deck : eave + inset * fall
}

export function wingRoof(w, x, z) {
  if (w.stack && inside(w.stack.ring, x, z)) return w.stack.top
  const u = (x - w.x) * w.c + (z - w.z) * w.s
  const d = (x - w.x) * w.s - (z - w.z) * w.c
  const a = w.join === -1 ? Infinity : u
  const b = w.join === 1 ? Infinity : w.length - u
  return roofSection(w, Math.max(0, Math.min(a, b, d, w.depth - d) + overhang))
}

// The lamps at 434 and 1024 sit over the number at the end of a wall.
// In the other wings, centre it on the pier beside the end door.
export function housePlates(w) {
  if (!w.bays) return [patioPlan(w).door + 1.235]
  if (w.cat === 100) return [0.696]
  if (w.cat === 119) return [0.481]
  const pitch = w.length / w.bays
  const center = pitch * 0.529 + Math.min(1.014, (pitch * 0.262 + 0.11) / 2)
  return w.bays > 3 && w.bays % 2 === 0 ? [center, w.length - center] : [center]
}

export function streetNumber(code) {
  return streets[code]?.[0]
}

export function streetAddress(code) {
  const n = streetNumber(code)
  if (!n) return ''
  return n + (n > 1000 ? ' E. Del Mar Blvd.' : ' S. Catalina Ave.')
}

// Keep the focal point inside the mapped outline. Stand in the courtyard
// between the trees, clear of the projecting stairs and walkway supports.
export function courtyardView(o) {
  const w = o.catalina ?? wingPlan(o)
  const shifts = {
    100: 11.75,
    101: 16.3,
    102: 16.3,
    103: 16.3,
    104: 13.7,
    105: 26.7,
    106: 10.85,
    107: 11.1,
    108: 11.1,
    109: 25.45,
    110: 3.3,
    111: 10,
    112: 11.1,
    113: 11.1,
    114: 16.3,
    115: 13.05,
    116: 8.65,
    117: 16.3,
    118: 8.45,
    119: 9.15,
    120: 6.55,
  }
  // Aim past the large trees below 1020 and across the 454 deck.
  const focus = o.cat === 118 ? 11.1 : o.cat === 106 ? 10.3 : w.length / 2
  const [x, z] = wingPoint(w, focus, -1.86)
  return { x, z, walk: wingPoint(w, shifts[o.cat], w.bays ? 7.75 : 7.3) }
}

export function patioPlan({ cat, length }) {
  // The B23 surface changes height about 2.9 m from the north-facing
  // fronts and 4 m south of 350. Furniture sizes and gates are estimates.
  const central = cat === 111
  return {
    door: length * 0.767,
    y: central ? 0.204 : cat === 106 ? 0.171 : 0.144,
    depth: central ? 3.948 : 2.937,
    left: central ? -0.08 : -1.704,
    right: length - 0.19,
    table: [central ? 3.07 : 1.837, central ? 2.21 : 1.566],
  }
}
