import { IcosahedronGeometry } from 'three'
const leaf = new IcosahedronGeometry(1, 0)
// Vertical reach of the unit icosahedron.
const reach = 0.850651
const greens = ['#384e25', '#465f2f', '#3b5424']
const stone = '#8b8275'
const dark = '#292c2a'

// Hedge centrelines from the public tour, 31–42 s. The centre stays open.
const hedges = [
  [-42.15, 136.68, -42.15, 143.56],
  [-42.15, 143.58, -38.05, 143.58],
  [-42.1, 136.2, -23.2, 136.2],
  [-26.6, 137.25, -26.6, 143.62],
  [-26.6, 143.67, -23.14, 143.67],
]

// Two small clumps across each sample keep the hedge narrower than walkDetails'.
function clippedHedge(b, ground, [x, z, X, Z]) {
  const length = Math.hypot(X - x, Z - z),
    n = Math.ceil(length / 0.34)
  const px = -(Z - z) / length,
    pz = (X - x) / length
  for (let i = 0; i <= n; i++) {
    const u = x + ((X - x) * i) / n,
      v = z + ((Z - z) * i) / n,
      y = ground(u, v),
      a = i * 13.7 + x
    const h = 0.475 + 0.03 * Math.sin(a * 3)
    b.steps?.shrubs?.push([u, y, v, h])
    for (const s of [-1, 1])
      b.shape(
        leaf,
        u + px * 0.17 * s,
        y + h / 2,
        v + pz * 0.17 * s,
        0.22,
        h / 2 / reach,
        0.22,
        greens[(i + (s + 1) / 2) % 3],
        a + s,
      )
  }
}

// The tour does not resolve any lettering, so the board is left blank.
function board(b, ground) {
  const x = -42.09,
    z = 142.68,
    y = ground(x, z)
  b.contacts?.box(x, z, 0.29, 1.36, 0, y - 0.06, y + 0.16)
  b.box(x, y + 0.05, z, 0.29, 0.22, 1.36, stone)
  for (const s of [-1, 1]) b.cyl(x, y + 0.465, z + s * 0.52, 0.031, 0.61, dark)
  b.contacts?.box(x, z, 0.06, 1.36, 0, y + 0.77, y + 1.69)
  b.box(x, y + 1.23, z, 0.06, 0.92, 1.36, dark)
}

/**
 * Low hedges and one blank board in the spine garden.
 * @param {object} b scene builder
 * @param {(x: number, z: number) => number} ground terrain height
 * @returns {void}
 */
export function spineGarden(b, ground) {
  for (const line of hedges) clippedHedge(b, ground, line)
  board(b, ground)
}

// Canopy groups from B23, approximate trunks from the two walk-throughs.
// Keep the tall pale trunk beside the wall, out of the north-south walk.
export function lindeTrees(trees, shade) {
  const group = [
    [-39.7, 141.7, 3, 9.2, 0, 0, 'olive', 1.14],
    [-24.92, 142.03, 3, 4.14, 0, 0, true, 1.05],
    [-39.62, 133.39, 3, 6.91, 0, 0, true, 0.87],
    [-27.36, 133.36, 3, 7.43, 0, 0, true, 0.86],
    [-18.89, 136.35, 4, 21.8, -0.081, 0, false, 0.44],
  ]
  for (const tree of group) {
    const [x, z, , h] = tree
    trees.push(tree)
    shade(x, z, Math.min(4, h * 0.45), '#37281374', '#32291935')
  }
}

function roses(b, x, y, z, h, red = false) {
  const tone = red ? '#bd1d44' : x % 1 < -0.6 ? '#f5e1c7' : '#e28a7f'
  b.steps?.shrubs?.push([x, y, z, h * 0.87, 0.655])
  if (red) b.steps?.blooms?.push([x, y + h * 0.29, z, h * 0.77, 0.52])
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4 + x,
      u = x + 0.155 * Math.sin(a),
      v = z + 0.11 * Math.cos(a)
    const rise = h * (0.94 + 0.19 * Math.sin(i * 6.9 + x * 6))
    b.shape(leaf, u, y + rise * 0.44, v, 0.19, rise * 0.54, 0.164, greens[i], a, 0.11)
    b.shape(leaf, u, y + rise * 0.95, v, 0.066, 0.064, 0.058, tone, a)
    if (red)
      b.shape(leaf, u + 0.054, y + rise * 0.92, v + 0.048, 0.048, 0.044, 0.043, '#e66382', a + 0.72)
  }
}

function pot(b, x, y, z) {
  b.cyl(x, y + 0.032, z, 0.39, 0.064, '#af9e82')
  b.cyl(x, y + 0.265, z, 0.48, 0.405, '#cfbea3')
  b.cyl(x, y + 0.469, z, 0.462, 0.018, '#4a342b')
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4
    roses(
      b,
      x + 0.29 * Math.sin(a),
      y + 0.46,
      z + 0.27 * Math.cos(a),
      0.75 + 0.16 * Math.sin(4 * a),
      true,
    )
  }
  b.contacts?.circle(x, z, 0.49, y - 0.34, y + 0.51)
}

// Raised flower beds at the ends of the lawn. The short returns at the
// lower corners carry the two pots visible in bfudwF9ideA at 126.67 s.
export function roseBeds(b, ground) {
  const x = -32.65,
    left = -42.69,
    right = -22.61
  for (const lower of [true, false]) {
    const edge = lower ? 165.93 : 149.74,
      y = lower ? -0.689 : 0.09
    const z = edge - 0.61,
      depth = lower ? 1.57 : 1.95
    const back = edge - depth,
      w = right - left
    const wall = '#cec0a7'
    b.box(x, y - 0.531, edge - 0.126, w, 1.05, 0.252, wall)
    b.box(x, y - 0.036, edge - 0.128, w + 0.02, 0.072, 0.285, '#e0d2b9')
    b.box(x, y - 0.466, (edge + back) / 2, w - 0.41, 0.84, depth - 0.42, '#674931')
    for (const u of [left + 0.114, right - 0.114])
      b.box(u, y - 0.43, edge - depth / 2 - 0.126, 0.228, 0.82, depth - 0.252, wall)
    b.contacts?.box(x, edge - depth / 2, w, depth, 0, y - 1.1, y + 0.38)
    for (let i = 0; i < 21; i++) {
      const u = x + (i - 10) * 0.86
      roses(
        b,
        u,
        y - 0.04,
        z + 0.14 * Math.sin(i * 6.63),
        0.55 + 0.14 * Math.sin(i * 1.13),
        i % 4 === 1,
      )
    }
    for (let i = 0; i <= 40; i++) {
      const u = left + 0.43 + i * 0.48,
        v = edge + 0.54
      const bottom = ground(u, v)
      b.steps?.shrubs?.push([u, bottom, v, 0.37, 0.85])
      b.shape(leaf, u, bottom + 0.14, v, 0.41, 0.26, 0.46, greens[i % 3], 0.65 * i)
    }
    if (lower)
      for (const [u, v] of [
        [-42, 165.34],
        [-23.52, 165.45],
      ]) {
        b.box(u, y - 0.231, v, 1.11, 0.438, 1.11, wall)
        pot(b, u, y - 0.012, v)
      }
  }
}
