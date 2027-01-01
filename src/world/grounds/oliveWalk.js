import { engrave } from '../broad/broadLettering'
import { neutralWash } from '../../engine/lighting'
import { terraceWalls } from './oliveTerraces'

// Facilities raised planters 47–59 and 67. The first vertex identifies
// the ring. Stem locations and soil elevations are estimates from B23 and
// the west- and eastbound walks. Crown spread varies with the pruning.
const beds = [
  // first x, first z, tree x, tree z, soil y, height, roll, pitch, spread
  [153.46, 85.49, 151.75, 87.64, -1.433, 9.54, -0.054, 0.119, 1.05],
  [162.86, 95.75, 160.79, 97.75, -1.532, 8.46, 0.081, 0.053, 1.204],
  [168.31, 85.56, 165.88, 87.39, -1.319, 10.12, 0.075, 0.104, 1.06],
  [176.87, 95.72, 174.65, 97.83, -1.432, 8.53, -0.06, -0.085],
  [185.26, 85.89, 183.31, 87.79, -1.287, 8.82, -0.149, 0.107, 0.99],
  [194.63, 95.76, 193.11, 98.16, -1.355, 8.93, 0.189, 0.035, 1.118],
  [197.62, 85.09, 195.17, 88.66, -1.197, 8.357, 0.035, 0.155, 0.892],
  [210.32, 95.82, 208.93, 97.26, -1.286, 8.786, 0.078, -0.043, 1.172],
  [219.71, 85.77, 217.77, 88.477, -1.18, 7.99, -0.156, 0.104, 0.867],
  [229.19, 95.88, 227.31, 98.22, -1.265, 8.96, -0.056, 0.091, 1.114],
  [241.71, 85.82, 239.85, 87.95, -1.128, 8.728, 0.124, 0.08, 0.877],
  [246.41, 95.93, 244.42, 98.4, -1.222, 6.68, -0.139, 0.105, 0.694],
  [257.35, 85.85, 255.58, 88.05, -1.059, 8.945, -0.171, 0.094, 1.067],
  [262.19, 95.96, 260.37, 98.19, -1.143, 8.291, 0.147, -0.035],
]
export const oliveRow = beds.map(([, , x, z, , h, roll, pitch, spread]) => [
  x,
  z,
  3,
  h,
  roll,
  pitch,
  'olive',
  spread,
])
export function oliveTreeLevel(x, z) {
  if (x < 148 || x > 263 || z < 85 || z > 100) return
  return beds.find((b) => b[2] === x && b[3] === z)?.[4]
}
export function olivePlanter([[x, z]]) {
  if (x < 149 || x > 263 || z < 84 || z > 97) return
  return beds.find((b) => b[0] === x && b[1] === z)
}

export function plantOlive(b, source) {
  const [first, , , , soil] = olivePlanter(source)
  // At Page the mapped polygon wraps around the front steps. The landing
  // and handrail take priority under the portico. Fill only the street side.
  const ring = first === 197.62 ? [[197.62, 86.95], [192.5, 86.95], source[5], source[6]] : source
  const north = ring[0][1] < 92
  const rim = soil + (north ? 0.063 : 0.112)
  b.quad(...ring.map(([x, z]) => [x, soil, z]), '#79543d', 0.86)
  b.contacts.polygon(ring, rim - 0.94, rim, 0.093)
  for (let i = 0; i < 4; i++) {
    const [x, z] = ring[i],
      [u, v] = ring[(i + 1) % 4]
    const len = Math.hypot(u - x, v - z),
      yaw = Math.atan2(z - v, u - x)
    const X = (x + u) / 2,
      Z = (z + v) / 2
    b.box(X, rim - 0.509, Z, len + 0.056, 0.938, 0.171, north ? '#a46746' : '#dbceba', yaw)
    b.box(X, rim - 0.034, Z, len + 0.181, 0.068, 0.189, north ? '#d0ae8e' : '#eee2d0', yaw)
    if (!north) continue
    // Divide the brick cap on its existing footprint. A single face per
    // brick leaves the lighter mortar visible without a box per joint.
    const count = Math.max(1, Math.round((len - 0.19) / 0.224))
    const point = (s, t) => [
      x + Math.cos(yaw) * s + Math.sin(yaw) * t,
      rim + 0.004,
      z - Math.sin(yaw) * s + Math.cos(yaw) * t,
    ]
    for (let j = 0; j < count; j++) {
      const pitch = (len - 0.19) / count
      const a = 0.101 + pitch * j, c = a + pitch - 0.012
      const tint = ['#b77653', '#b9744a', '#c58c68', '#c3815a', '#b97654'][(j * 3 + i) % 5]
      b.quad(point(a, -0.093), point(a, 0.093), point(c, 0.093), point(c, -0.093), tint)
    }
  }
}

// The two outer lanterns sit beside the first buff planter and across
// the Ricketts crossing from the blue phone, toward Athenaeum West Lawn.
const lamps = [
  [160.82, 94.87],
  [203.77, 94.837],
  [233.23, 95.31],
  [274.33, 94.81],
]
function lantern(b, g, x, z) {
  const y = g(x, z),
    iron = '#433730',
    bronze = '#605043'
  b.contacts.circle(x, z, 0.192, y - 0.2, y + 0.374)
  b.contacts.circle(x, z, 0.082, y + 0.374, y + 3.29)
  b.contacts.circle(x, z, 0.233, y + 3.195, y + 3.917)
  b.box(x, y + 0.073, z, 0.388, 0.233, 0.397, '#d6c6ad')
  b.cyl(x, y + 0.219, z, 0.159, 0.11, iron)
  b.cyl(x, y + 0.339, z, 0.117, 0.174, bronze)
  b.cyl(x, y + 1.825, z, 0.067, 2.894, iron)
  for (const h of [0.47, 0.507, 2.947, 3.095, 3.191])
    b.cyl(x, y + h, z, h < 0.6 ? 0.117 : 0.094, 0.043, bronze)
  b.cyl(x, y + 3.21, z, 0.162, 0.084, iron)
  b.cyl(x, y + 3.431, z, 0.151, 0.391, '#fff3d4')
  const pt = (n, r, h) => [
    x + Math.sin((n * Math.PI) / 4) * r,
    y + h,
    z + Math.cos((n * Math.PI) / 4) * r,
  ]
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    b.box(...pt(i, 0.169, 3.443), 0.021, 0.426, 0.022, bronze, a, 0, 0.195)
    b.quad(
      pt(i, 0.233, 3.657),
      pt(i + 1, 0.233, 3.657),
      pt(i + 1, 0.041, 3.82),
      pt(i, 0.041, 3.82),
      iron,
    )
  }
  b.cyl(x, y + 3.631, z, 0.218, 0.055, bronze)
  b.cyl(x, y + 3.842, z, 0.039, 0.137, iron)
}

// July 2026 campus map and both passes in the walking video. The guard
// spacing, phone dimensions and offsets into the lawns are estimates.
function bluePhone(b, ground, x, z, side) {
  const y = ground(x, z)
  phoneColumn(b, x, y, z, 0, side)
  b.contacts.box(x, z, .3, .32, 0, y - .08, y + 2.74)
  for (const s of [-1, 1]) {
    const X = x + s * .51, Z = z + side * .12, h = ground(X, Z)
    b.cyl(X, h + .49, Z, .069, 1.13, '#222322')
    b.contacts.circle(X, Z, .072, h - .075, h + 1.055)
    // A second cylinder would leave a coarse post in the far tile even
    // inside fine(). Keep the narrow reflective strip on the near faces.
    b.fine?.(() => {
      const rim = (i, v) => [X + .073 * Math.sin(i * Math.PI / 6), h + v, Z + .073 * Math.cos(i * Math.PI / 6)]
      for (let i = 0; i < 12; i++)
        b.quad(rim(i, .96), rim(i + 1, .96), rim(i + 1, .995), rim(i, .995), '#dddcd5')
    })
  }
}

// The paired guards belong to Olive Walk only. Point the control panel
// toward the adjacent walk with a cardinal direction (dx, dz).
export function phoneColumn(b, x, y, z, dx, dz) {
  b.box(x, y + 1.33, z, .29, 2.82, .29, '#716e6b')
  // Four blue panes stay in the distant batch. The white lettering,
  // speaker grille and push button are only useful from up close.
  const faces = [[0, 1], [-1, 0], [0, -1], [1, 0]].map(([a, c]) =>
    (u, v) => [x + .149 * a + u * c, y + v, z + .149 * c - u * a])
  const start = b.count
  for (const at of faces)
    b.quad(at(-.126, 2.33), at(.126, 2.33), at(.126, 2.687), at(-.126, 2.687), '#2963d2', .61)
  b.uplight?.(start, () => neutralWash(1.35))
  b.fine?.(() => {
    for (const at of faces) {
      const label = points => b.quad(...points.map(([u, v]) => at(u, v)), '#faf6e9')
      for (const [i, letter] of [...'EMERGENCY'].entries())
        engrave(label, ' ' + letter + ' ', -.1, .2, 2.175 - i * .104, .086)
    }
    const panel = (v, offset, w, h, d, color) =>
      b.box(x + dx * offset, y + v, z + dz * offset, dx ? d : w, h, dx ? w : d, color)
    panel(1.09, .146, .26, .343, .012, '#bbb9b1')
    for (let i = 0; i < 4; i++)
      panel(1.135 + i * .015, .154, .083, .008, .006, '#222322')
    panel(1.013, .154, .05, .051, .02, '#a83822')
  })
}

function lowHedge(b, ground, left, right, z, h) {
  const n = Math.ceil((right - left) / 0.385)
  const step = (right - left) / n
  for (let i = 0; i < n; i++) {
    const x = left + step * (i + 0.5),
      y = ground(x, z)
    b.box(x, y + h * 0.454, z, step + 0.019, h * 0.766, 0.583, '#344825')
    b.steps.shrubs.push([x, y, z, h + 0.028 * Math.cos(x * 5.4), 0.914])
  }
  const x = (left + right) / 2,
    y = ground(x, z)
  b.contacts.box(x, z, right - left, 0.691, 0, y - 0.3, y + h * 0.878)
}
// Short clustered palms at the two ends of the arcade. Each pleated
// fan droops from a single stem and separates into points at the edge.
function dwarfPalm(b, ground, x, z, size) {
  const y = ground(x, z)
  b.contacts.circle(x, z, 0.456 * size, y - 0.15, y + 1.39 * size)
  for (let j = 0; j < 2; j++) {
    const X = x + (j - 0.5) * 0.633 * size,
      Z = z + 0.14 * j
    const h = (j ? 1.086 : 1.476) * size
    b.cyl(X, y + h * 0.47, Z, 0.123 * size, h, '#675138')
    for (let k = 0; k < 7; k++)
      b.cyl(
        X,
        y + h * (0.083 + k * 0.124),
        Z,
        (0.127 + 0.009 * Math.cos(k * 3)) * size,
        0.045 * size,
        '#836041',
      )
    for (let i = 0; i < 21; i++) {
      const a = i * 2.4 + X
      const t = i / 20
      const r = (j ? 0.85 : 1) * size * (0.866 + 0.216 * Math.sin(24.38 * a))
      const pt = (d, v, w = 0) => [
        X + r * (Math.sin(a) * d + Math.cos(a) * w),
        y + h + v * size,
        Z + r * (Math.cos(a) * d - Math.sin(a) * w),
      ]
      const rise = 1.03 * t - 0.293
      b.quad(
        pt(0, -0.13, -0.032),
        pt(0.568, 0.616 * rise, -0.018),
        pt(0.568, 0.616 * rise, 0.018),
        pt(0, -0.13, 0.032),
        '#857938',
      )
      const root = pt(0.51, 0.561 * rise)
      const color = ['#799539', '#9da842', '#63833c', '#778935'][i % 4]
      const edge = (k, ridge) => {
        const u = (k - 5) / 5
        return pt(
          1.11 - u * u * 0.29 + (ridge ? 0.292 : 0),
          rise * 1.49 - 0.34 + 0.14 * u * u + (ridge ? 0.181 * t - 0.134 : 0),
          u * 0.559,
        )
      }
      for (let k = 0; k < 10; k++) {
        const tip = edge(k + 0.5, true)
        for (const v of [root, edge(k, false), tip]) b.vertex(...v, color, 1.06 + t * 0.43)
        for (const v of [root, tip, edge(k + 1, false)]) b.vertex(...v, color, 0.66 + t * 0.31)
      }
    }
  }
}
export function oliveFurniture(b, ground) {
  for (const [x, z] of lamps) lantern(b, ground, x, z)
  terraceWalls(b, ground)
  bluePhone(b, ground, 155.55, 90.58, 1)
  bluePhone(b, ground, 264.08, 95.28, -1)
  dwarfPalm(b, ground, 205.855, 101.393, 1.12)
  dwarfPalm(b, ground, 230.54, 102.57, 0.889)
  lowHedge(b, ground, 231.51, 234, 103.436, 0.746)
  lowHedge(b, ground, 168.42, 196.32, 104.353, 0.742)
  lowHedge(b, ground, 238.37, 255.96, 104.366, 0.733)
  lowHedge(b, ground, 237.68, 251, 84.429, 0.927)
}
