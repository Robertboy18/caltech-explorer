import { armsFooting } from './armsRoof'
import { armsPortal } from './armsPortal'

// The south steps at Arms. Two flights climb inward along the wall to one
// landing, behind a continuous stone guard. Distances are in metres. The
// frame and levels follow the LiDAR. The guard's openings are estimates.
const limestone = '#d9cbb6',
  pale = '#e3dac6',
  ochre = '#d2bb99'
const yaw = Math.atan2(0.02, 13.51),
  c = Math.cos(yaw),
  k = Math.sin(yaw)
export const armsLanding = 1.41
const deck = armsLanding,
  half = 3, // Half the landing, then eight flats out to the foot.
  flats = 8,
  run = 0.35,
  toe = half + flats * run
const north = -0.06,
  south = 2.44,
  walk = 1.28
const seam = 0.0002,
  foundation = -0.2
// The guard: opaque base, pierced band and a rounded coping.
const axis = 2.55,
  depth = 0.22,
  crown = 2.32,
  dome = 0.08,
  sill = 1.83,
  lintel = 2.1
const bays = 3,
  openings = 5,
  gap = 0.2,
  band = 0.14

// East along the wall by u, and south from it by s.
const at = (u, s) => [-127.475 + c * u + k * s, 139.86 - k * u + c * s]
const point = (u, [s, y]) => {
  const [x, z] = at(u, s)
  return [x, y, z]
}

// Cut the grade locally where it originally showed through the first
// few treads against the wall. Hold the tie-in at the foot of each run.
export const armsSupport = {
  left: -137,
  right: -119,
  north: 138,
  south: 144,
  xs: [-1, 1].flatMap((side) =>
    [toe + 0.08, toe - 0.15, toe - 0.45, toe - 0.85].map((u) => at(u * side, 0)[0]),
  ),
  zs: [139.78, 139.89, 140.64],
  height(x, z, elevation) {
    const h = elevation(x, z)
    if (z < 139.76 || z > 140.66) return h
    const inset = toe - Math.abs(x + 127.475)
    if (inset < -0.1 || inset > 0.88) return h
    return Math.min(h, 0.063 + Math.max(inset, 0) * 0.335)
  },
}

// Profiles run up the south side, over the top and down the north side.
const arch = (bottom, top, d = depth) => [
  [axis + d / 2, bottom],
  [axis + d / 2, top],
  [axis - d / 2, top],
  [axis - d / 2, bottom],
]
const coping = (top) =>
  Array.from({ length: 7 }, (_, i) => {
    const a = (Math.PI * i) / 6
    return [axis + (depth / 2) * Math.cos(a), top + dome * (Math.sin(a) - 1)]
  })

// Join matching profiles at u and U, with u to the west. Faces wind outward.
function sweep(b, u, U, from, to, color) {
  for (let i = 1; i < from.length; i++)
    b.quad(point(u, from[i - 1]), point(U, to[i - 1]), point(U, to[i]), point(u, from[i]), color)
}

function end(b, u, side, profile, color) {
  const face = profile.map((p) => point(u, p))
  b.quad(...(side < 0 ? face : face.reverse()), color)
}

// A square pilaster or a narrow pier in the band, without hidden ends.
function pier(b, u, w, d) {
  const [a, A, C, e] = arch(sill, lintel, d)
  for (const face of [
    [a, A],
    [C, e],
  ])
    sweep(b, u - w / 2, u + w / 2, face, face, pale)
  for (const side of [-1, 1]) end(b, u + (side * w) / 2, side, [a, A, C, e], pale)
}

function balustrade(b, footing) {
  const base = arch(footing, sill)
  sweep(b, -half, half, base, base, ochre)
  const [right, , , left] = arch(lintel, crown)
  const beam = [left, right, ...coping(crown), left]
  sweep(b, -half, half, beam, beam, pale)
  const pitch = (2 * half - depth) / bays,
    solid = (pitch - depth - openings * gap) / (openings - 1)
  for (let i = 0; i <= bays; i++) {
    const u = depth / 2 - half + i * pitch
    pier(b, u, depth, depth)
    if (i === bays) continue
    for (let j = 1; j < openings; j++)
      pier(b, u + depth / 2 + j * (gap + solid) - solid / 2, solid, band)
  }
}

function cheek(b, side, low, footing) {
  // List the profiles from west to east on either side.
  const order = (inner, outer) => (side < 0 ? [outer, inner] : [inner, outer])
  const [u, U] = order(side * half, side * toe)
  sweep(b, u, U, ...order(arch(footing, crown - dome), arch(footing, low - dome)), ochre)
  sweep(b, u, U, ...order(coping(crown), coping(low)), pale)
  end(b, side * toe, side, arch(footing, low - dome), ochre)
  const cap = coping(low)
  for (const i of [0, 2, 4])
    end(b, side * toe, side, [[axis, low - dome], ...cap.slice(i, i + 3)], pale)
}

// Contacts follow the sloping cheeks in rises under 6 cm.
function contacts(b, side, rise) {
  const n = Math.max(1, Math.ceil(rise / 0.06)),
    w = (toe - half) / n
  for (let j = 0; j < n; j++)
    b.steps.solids.box(
      ...at(side * (half + (j + 0.5) * w), axis),
      w + seam,
      depth,
      yaw,
      foundation,
      crown - (rise * j) / n,
    )
}

export function armsSteps(b, ground) {
  armsFooting(b.steps.solids)
  const feet = [-1, 1].map((side) => [side, ground(...at(side * toe, walk))])
  const footing = Math.min(...feet.map(([, g]) => g)) - 0.3
  const slab = (u, w, top) => {
    const [x, z] = at(u, (north + south) / 2)
    b.tread(x, (top + footing) / 2, z, w + seam, top - footing, south - north, limestone, yaw)
  }
  slab(0, 2 * half, deck)
  b.steps.solids.box(...at(0, axis), 2 * half + seam, depth, yaw, foundation, crown)
  for (const [side, g] of feet) {
    const rise = deck - g
    for (let j = 0; j < flats; j++)
      slab(side * (toe - run * (j + 0.5)), run, g + ((j + 1) * rise) / (flats + 1))
    contacts(b, side, rise)
  }
  // Keep the landing open under the cornice while treating the
  // projecting jambs and balcony as part of the wall.
  armsPortal(
    (u, y, w, h, s, d) => {
      if (s + d / 2 >= 0.16) b.steps.solids.box(...at(u, s), w, d, yaw, y - h / 2, y + h / 2)
    },
    0,
    deck,
  )
  if (!b.quad) return // Terrain and step-only builders omit render faces.
  balustrade(b, footing)
  for (const [side, g] of feet) cheek(b, side, crown - deck + g, footing)
}
