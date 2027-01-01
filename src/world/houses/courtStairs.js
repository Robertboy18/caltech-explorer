// The south wall of the South Houses cloister court: two mirrored outdoor
// stairs climbing from a low brick landing, three grilled casements with iron
// crests between them, and a door and a lattice window under each flight.
// TfPN7ouuvPQ 14–18 s, DTFS36IaRQ8 476–500 s and LDFTIZ-_b8c 1170–1190 s.
// All heights and widths are estimates from those frames.

// Campus metres. The wall is Fleming's surveyed edge and the flights stand
// out from it toward the cloister, to the north.
export const courtStairs = {
  center: 217.185,
  wall: 133.28,
  face: 131.98,
  // Half the landing, and the distance from the middle to each corner.
  half: 2,
  end: 13.76,
}
const { center, wall, face, half, end } = courtStairs
const surface = wall - 0.07 // the front of the plaster panel behind

const plaster = '#f6eedb',
  coping = '#d8ceb9',
  drip = '#e5d7bb',
  tread = '#9a5542',
  riser = '#7c4436',
  brick = '#a4614b',
  curb = '#b7a690',
  cast = '#bdb7a9',
  cream = '#dfd3bb',
  iron = '#2b2b2c',
  sash = '#33443c',
  glass = '#374955',
  doorWood = '#59392a',
  doorPanel = '#6b4633',
  upperWood = '#553525'

// The solid parapet, metres along a flight from its foot: distance and the
// height of its cap. Two runs with a short landing between them.
const profile = [[0, 1.45], [0.7, 1.45], [4.2, 3.65], [5.5, 3.65], [8.8, 5.75], [end - half, 5.75]]
export function parapet(d) {
  const i = profile.findIndex(([at]) => at >= d)
  if (i <= 0) return profile.at(i)[1]
  const [a, low] = profile[i - 1], [c, high] = profile[i]
  return low + (high - low) * (d - a) / (c - a)
}

// Treads behind the parapet: where each starts, ends and how high it stands.
function treads() {
  const steps = []
  for (const [first, depth, count, low, high, until] of [
    [0.35, 0.28, 14, 0.18, 2.65, 5.4],
    [5.4, 0.3, 12, 2.65, 4.75, end - half],
  ])
    for (let i = 0; i < count; i++) {
      const from = first + i * depth
      steps.push({
        from,
        to: i === count - 1 ? until : from + depth,
        height: low + ((high - low) * (i + 1)) / count,
        below: low + ((high - low) * i) / count,
      })
    }
  return steps
}

function flight(b, floor, side) {
  const x = (d) => center + side * (half + d)
  const box = (u, v, z, w, h, depth, color, roll = 0) =>
    b.box(u, floor + v, z, w, h, depth, color, 0, roll)
  const thick = 0.24, inner = face + thick
  // The outer cheek wall, the side of it facing the treads and its capping.
  for (let i = 1; i < profile.length; i++) {
    const [d, low] = profile[i - 1], [D, high] = profile[i]
    const [left, right] = side > 0 ? [[x(D), high], [x(d), low]] : [[x(d), low], [x(D), high]]
    const panel = (a, c, z) =>
      b.quad([a[0], floor - 0.1, z], [c[0], floor - 0.1, z], [c[0], floor + c[1], z],
        [a[0], floor + a[1], z], plaster, 0.86)
    panel(left, right, face)
    panel(right, left, inner)
    box((x(d) + x(D)) / 2, (low + high) / 2 + 0.04, face + thick / 2 - 0.02,
      Math.hypot(D - d, high - low) + 0.04, 0.11, thick + 0.1, coping,
      side * Math.atan2(high - low, D - d))
  }
  box(x(0.06), 0.7, face + thick / 2, 0.12, 1.5, thick, plaster)
  // Quarry tile treads, and the stepped drip blocks that show them outside.
  const width = surface - inner
  for (const { from, to, height, below } of treads()) {
    const mid = x((from + to) / 2), run = to - from
    box(mid, (height - 0.04) / 2, inner + width / 2, run, height - 0.04, width, riser)
    box(mid - side * 0.015, height - 0.02, inner + width / 2, run + 0.03, 0.04, width, tread)
    box(mid, height - 0.045, face - 0.02, run + 0.07, 0.09, 0.05, drip)
    const foot = from < 0.4 ? 0 : below - 0.09
    box(x(from), (foot + height) / 2, face - 0.02, 0.07, height - foot, 0.05, drip)
  }
  // The stone seat against the foot of the parapet.
  box(x(0.36), 0.3, face - 0.17, 0.72, 0.62, 0.38, plaster)
  box(x(0.36), 0.66, face - 0.18, 0.8, 0.1, 0.46, coping)
  // A slack white rope keeps the foot of the stair closed.
  const links = 8, run = width / links,
    hang = (i) => floor + 1 - 0.32 * (1 - (2 * i / links - 1) ** 2)
  for (let i = 0; i < links; i++)
    b.box(x(0.14), (hang(i) + hang(i + 1)) / 2, inner + (i + 0.5) * run, 0.035, 0.035,
      Math.hypot(run, hang(i + 1) - hang(i)) + 0.01, '#e4e1d6', 0, 0,
      -Math.atan2(hang(i + 1) - hang(i), run))
  // Walkers and the camera stop at the parapet, whose height they can clear.
  for (let i = 1; i < profile.length; i++) {
    const [d] = profile[i - 1], [D] = profile[i]
    const pieces = Math.ceil((D - d) / 1.2)
    for (let j = 0; j < pieces; j++) {
      const u = d + ((D - d) * j) / pieces, U = d + ((D - d) * (j + 1)) / pieces
      b.contacts?.box(x((u + U) / 2), (face + wall) / 2, U - u + 0.01, wall - face, 0,
        floor - 0.3, floor + Math.max(parapet(u), parapet(U)) + 0.1)
    }
  }
  b.contacts?.box(x(0.36), face - 0.18, 0.8, 0.46, 0, floor - 0.3, floor + 0.71)
}

// A casement behind a projecting grille, under a moulded hood and a crest.
function crested(b, floor, u) {
  // `out` is measured from the face of the wall toward the court.
  const box = (du, v, out, w, h, depth, color, roll = 0) =>
    b.box(u + du, floor + v, surface - out, w, h, depth, color, 0, roll)
  box(0, 2.65, 0.02, 1, 1.5, 0.05, cream)
  box(0, 2.65, 0.035, 0.9, 1.38, 0.05, sash)
  box(0, 2.65, 0.045, 0.78, 1.26, 0.05, glass)
  box(0, 2.65, 0.075, 0.05, 1.26, 0.02, sash)
  for (const v of [2.34, 2.65, 2.96]) box(0, v, 0.072, 0.78, 0.03, 0.02, sash)
  // The grille, returned to the wall at its four corners.
  for (let i = -4; i <= 4; i++) box(i * 0.135, 2.64, 0.19, 0.022, 1.56, 0.022, iron)
  for (const v of [1.88, 2.38, 2.93, 3.4]) box(0, v, 0.19, 1.12, 0.028, 0.03, iron)
  for (const s of [-1, 1]) {
    for (const v of [1.88, 3.4]) box(s * 0.55, v, 0.095, 0.028, 0.028, 0.2, iron)
    box(s * 0.53, 1.79, 0.15, 0.03, 0.18, 0.03, iron, -s * 0.5)
    box(s * 0.46, 1.72, 0.15, 0.1, 0.03, 0.03, iron)
  }
  box(0, 3.41, 0.12, 1.22, 0.05, 0.24, iron)
  box(0, 3.485, 0.14, 1.32, 0.1, 0.3, iron)
  // Crest: a rail, a finial on a shield and two scrolls falling to end posts.
  const out = 0.25
  box(0, 3.56, out, 1.26, 0.035, 0.035, iron)
  box(0, 3.75, out, 0.04, 0.38, 0.035, iron)
  box(0, 3.76, out, 0.17, 0.17, 0.03, iron, Math.PI / 4)
  box(0, 3.96, out, 0.07, 0.07, 0.035, iron)
  for (const s of [-1, 1]) {
    for (const [du, v, r] of [[0.21, 3.68, 0.105], [0.43, 3.645, 0.07]])
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        box(s * du + r * Math.cos(a), v + r * Math.sin(a), out, 0.03, r * 0.9, 0.03, iron, a)
      }
    box(s * 0.61, 3.66, out, 0.035, 0.2, 0.035, iron)
    box(s * 0.61, 3.79, out, 0.06, 0.06, 0.035, iron)
  }
}

// Fittings on the outer face of a flight: the door and its small window, and
// the triangular terracotta lattice under the top landing.
function underStair(b, floor, side) {
  const box = (dx, v, out, w, h, depth, color, roll = 0) =>
    b.box(center + side * dx, floor + v, face - out, w, h, depth, color, 0, roll)
  // `along` runs toward the corner from the named distance.
  const door = (along, v, out, w, h, depth, color) => box(7.3 + along, v, out, w, h, depth, color)
  door(0, 1.1, 0.01, 1.02, 2.16, 0.04, '#3f2a20')
  door(0, 1.1, 0.025, 1, 2.14, 0.04, doorWood)
  for (const s of [-1, 1]) {
    for (const v of [0.45, 1.1, 1.75]) door(s * 0.22, v, 0.05, 0.32, 0.5, 0.02, doorPanel)
    door(s * 0.59, 1.15, 0.04, 0.18, 2.3, 0.08, cast)
  }
  door(0, 2.3, 0.05, 1.36, 0.2, 0.1, cast)
  door(-0.36, 1.05, 0.08, 0.06, 0.06, 0.05, '#ab8d61')
  door(0, 0.03, 0.08, 1.3, 0.06, 0.18, curb)
  box(5.9, 1.62, 0.02, 0.7, 0.8, 0.05, cream)
  box(5.9, 1.62, 0.035, 0.5, 0.6, 0.05, glass)
  box(5.9, 1.62, 0.065, 0.035, 0.6, 0.02, sash)
  // Wall lantern beside the door.
  box(8.35, 2.18, 0.02, 0.14, 0.4, 0.03, iron)
  box(8.35, 2.2, 0.12, 0.2, 0.28, 0.16, '#ffedc7')
  for (const v of [2.03, 2.37]) box(8.35, v, 0.12, 0.25, 0.05, 0.2, iron)
  box(8.35, 2.45, 0.12, 0.08, 0.1, 0.08, iron)
  for (const s of [-1, 1]) box(8.35 + s * 0.105, 2.2, 0.205, 0.022, 0.3, 0.022, iron)
  lattice(b, floor, side)
}

function lattice(b, floor, side) {
  const u = center + side * 11.1, w = 1.3, low = 2.45, h = 1.7
  const box = (du, v, out, W, H, depth, color, roll = 0) =>
    b.box(u + du, floor + v, face - out, W, H, depth, color, 0, roll)
  box(0, low + h / 2, 0.012, w, h, 0.02, '#332a26')
  const clay = '#a96b4d', rows = 7, row = h / rows, pitch = (2 * row) / Math.sqrt(3)
  for (let i = 1; i < rows; i++) box(0, low + i * row, 0.04, w, 0.035, 0.03, clay)
  // Bars at sixty degrees either way, trimmed to the opening.
  const lean = h / Math.sqrt(3)
  for (const s of [-1, 1])
    for (let c = -Math.ceil((w / 2 + lean) / pitch) * pitch; c <= w / 2 + lean; c += pitch) {
      const ends = [(-w / 2 - c) * s * Math.sqrt(3), (w / 2 - c) * s * Math.sqrt(3)]
      const t = Math.max(0, Math.min(...ends)), T = Math.min(h, Math.max(...ends))
      if (T - t < 0.08) continue
      const middle = (t + T) / 2
      box(c + (s * middle) / Math.sqrt(3), low + middle, 0.045, ((T - t) * 2) / Math.sqrt(3), 0.035,
        0.03, clay, (s * Math.PI) / 3)
    }
  // Stone frame, hood, and a shelf on two corbels above a little light.
  for (const s of [-1, 1]) {
    box(s * 0.73, low + h / 2, 0.035, 0.16, h + 0.14, 0.07, cream)
    box(s * 0.7, 2.17, 0.07, 0.16, 0.26, 0.14, cream)
  }
  box(0, 4.22, 0.035, 1.66, 0.14, 0.07, cream)
  box(0, 4.34, 0.07, 1.84, 0.08, 0.16, cream)
  box(0, 2.36, 0.1, 1.86, 0.12, 0.2, cream)
  box(0, 1.68, 0.02, 0.66, 0.64, 0.05, cream)
  box(0, 1.68, 0.035, 0.52, 0.5, 0.05, glass)
  box(0, 1.68, 0.065, 0.035, 0.5, 0.02, sash)
}

// The closed door onto the terrace from the head of each flight.
function upperDoor(b, floor, side) {
  const u = center + side * 12.3
  const box = (du, v, out, w, h, depth, color) =>
    b.box(u + du, floor + v, surface - out, w, h, depth, color)
  box(0, 5.8, 0.02, 1, 2.1, 0.05, upperWood)
  for (const s of [-1, 1]) {
    box(s * 0.24, 5.85, 0.05, 0.34, 1.7, 0.02, '#65422f')
    box(s * 0.57, 5.82, 0.04, 0.14, 2.14, 0.08, cream)
  }
  box(0, 6.93, 0.05, 1.34, 0.16, 0.1, cream)
}

// "SERVERY" on the plate beside the western door, read from the court.
function plate(b, floor, engrave) {
  const u = center - 8.35
  b.box(u, floor + 1.62, face - 0.015, 0.5, 0.36, 0.03, iron)
  b.box(u, floor + 1.62, face - 0.025, 0.46, 0.32, 0.03, '#efe8d6')
  const z = face - 0.043
  engrave((points) => b.quad(...points.map(([a, v]) => [u - a, floor + v, z]), iron),
    'SERVERY', -0.18, 0.36, 1.59, 0.065)
}

/**
 * @param {object} b the geometry batch, with contacts for collision
 * @param {number} floor the height of the court's paving
 * @param {Function} engrave single stroke lettering
 */
export function courtStairWall(b, floor, engrave) {
  for (const side of [-1, 1]) {
    flight(b, floor, side)
    underStair(b, floor, side)
    upperDoor(b, floor, side)
  }
  for (const i of [-1, 0, 1]) crested(b, floor, center + i * 3.5)
  plate(b, floor, engrave)
  // The brick landing between the flights, one step above the court.
  const depth = surface - face, z = face + depth / 2
  b.box(center, floor + 0.05, z, 2 * half, 0.14, depth, curb)
  b.box(center, floor + 0.15, z - 0.03, 2 * half, 0.06, depth + 0.06, brick)
  b.contacts?.box(center, (face + wall) / 2, 2 * half, wall - face, 0, floor - 0.3, floor + 0.18)
}
