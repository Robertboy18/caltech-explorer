import { IcosahedronGeometry } from 'three'
import { MOORE_BED, hedgeEdge } from './mooreBedPlan.js'

const leaf = new IcosahedronGeometry(1, 0)
// Highest vertex of the unit icosahedron above its centre.
const crown = 0.8507
const stone = '#e3d5bc',
  trim = '#f1e4cd',
  soil = '#c9b795'
const greens = ['#2f4722', '#385227', '#314a25']
const coping = { height: 0.08, width: 0.26, lip: 0.03 }
const spread = 0.52,
  inset = 0.56,
  perRow = 32

// Only the outer skin is needed: the soil and coping close the top.
function walls(b, ground) {
  const { left, right, north, south, wallTop, footing } = MOORE_BED
  const top = wallTop - coping.height + 0.01
  const x0 = left + coping.lip,
    x1 = right - coping.lip,
    z0 = north + coping.lip,
    z1 = south - coping.lip
  const face = ([x, z], [X, Z], n) => {
    for (let i = 0; i < n; i++) {
      const at = (t) => [x + (X - x) * t, z + (Z - z) * t]
      const [u, v] = at(i / n),
        [U, V] = at((i + 1) / n)
      const low = ground(u, v) - footing,
        LOW = ground(U, V) - footing
      b.quad([u, low, v], [U, LOW, V], [U, top, V], [u, top, v], stone)
    }
  }
  face([x0, z1], [x1, z1], 16)
  face([x1, z0], [x0, z0], 16)
  face([x0, z0], [x0, z1], 2)
  face([x1, z1], [x1, z0], 2)
}

function cap(b) {
  const { left, right, north, south, wallTop, soilTop } = MOORE_BED
  const { height, width } = coping
  const x = (left + right) / 2,
    z = (north + south) / 2,
    y = wallTop - height / 2
  for (const v of [north + width / 2, south - width / 2])
    b.box(x, y, v, right - left, height, width, trim)
  for (const u of [left + width / 2, right - width / 2])
    b.box(u, y, z, width, height, south - north - 2 * width, trim)
  // Tuck the soil just under the coping so no gap shows at its inner edge.
  const edge = width - 0.01
  b.quad(
    [left + edge, soilTop, south - edge],
    [right - edge, soilTop, south - edge],
    [right - edge, soilTop, north + edge],
    [left + edge, soilTop, north + edge],
    soil,
  )
}

// Three staggered rows of overlapping clumps, cropped to a nearly level top.
function shrubs(b) {
  const { left, right, north, south, soilTop, top } = MOORE_BED
  const pitch = (right - left - 2 * inset) / (perRow - 1)
  const rows = [north + inset, (north + south) / 2, south - inset]
  rows.forEach((z, row) => {
    const middle = row === 1
    for (let i = 0; i < perRow - (middle ? 1 : 0); i++) {
      const x = left + inset + (i + (middle ? 0.5 : 0)) * pitch
      const a = i * 2.3 + row * 1.7
      const high = top - 0.06 * (1 + Math.sin(a)),
        low = soilTop - 0.08
      b.shape(
        leaf,
        x,
        (high + low) / 2,
        z,
        spread,
        (high - low) / 2 / crown,
        spread,
        greens[(i + row) % greens.length],
        a,
      )
    }
  })
}

// At the west stairs the hedge grows down the bank rather than on a wall.
// Follow its bend with the same leaf instances used on the terrace.
export function westPlanting(b, ground) {
  for (let j = 0; j < 13; j++) {
    const x = 26.43 + j * 0.847
    const edge = hedgeEdge(x) - 0.47
    for (let i = 0; edge - i * 0.793 > -213.62; i++) {
      const z = edge - i * 0.793
      const y = ground(x, z)
      const top = Math.min(3.86, 3.36 + 0.147 * i) + 0.062 * Math.sin(i + 2.4 * j)
      const h = Math.max(0.32, top - y)
      b.shape(leaf, x, y + h * 0.42, z, 0.59, h * 0.67, 0.59, greens[(i + j) % 3], i + j * 1.8)
      b.steps.shrubs.push([x, y - 0.11, z, h + 0.12, 0.93])
    }
  }
}

// Contacts are handled by the caller through mooreBedContact.
export function mooreBeds(b, ground) {
  walls(b, ground)
  cap(b)
  shrubs(b)
  if (!b.steps?.shrubs) return
  // The low-poly cores hold the silhouette after the instanced leaf
  // layer fades. Nudge each upper row away from a straight line.
  const { left, right, south, top, soilTop } = MOORE_BED
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 38; i++) {
      const t = i * 2.5 + j * 1.3
      const x = left + ((i + 0.5) * (right - left)) / 38 + 0.054 * Math.cos(t)
      b.steps.shrubs.push([
        x,
        soilTop - 0.086,
        south - 0.48 - j * 0.87 + 0.058 * Math.sin(t),
        top - soilTop + 0.071 + 0.053 * Math.cos(t),
        0.89,
      ])
    }
}
