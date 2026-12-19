import * as T from 'three'
import { wingPoint, wallDepth } from './catalinaPlan'
import { redwoods, courtEdge, groveInfill, southTrees } from './catalinaGrove'

// The low returns below 1024 leave a gap to the bridge. The Housing
// courtyard photo also shows two backless wooden benches at right angles.
// Bounds and plant locations are photo estimates within the mapped courts.
const walls = [
  [-343.46, -326.27, -336.72, -326.33],
  [-346.07, -325.55, -347.17, -323.53],
  [-347.17, -323.53, -346.17, -321.53],
]
// Housing's view of 434 looks across the brick apron toward
// the first two doors. Follow the angle of the Facilities bed, set back
// from the covered walk. The height and exact ends are estimates.
const southEdge = [
  [-339.01, -144.34, -337.84, -145.28],
  [-337.84, -145.28, -334.34, -145.38],
]
const lamps = [
  [-330.92, -139.11],
  [-349.59, -323.48],
  [-331.21, -181.01],
  [-333.69, -116.56],
  [-335.42, -300.76],
  [-333.82, -86.81],
  [-336.88, -211.25],
]
const benches = [
  [-331.62, -193.02, 1.8, 0],
  [-332.59, -194.01, 1.547, Math.PI / 2],
]
const iron = '#48403a',
  brick = '#974f37'
const stairPlanter = [
  [-333.87, -117.44],
  [-331.68, -119.63],
  [-332.95, -120.87],
  [-335.14, -118.68],
]

function lowWall(b, ground, line, rim) {
  const [x, z, X, Z] = line,
    d = Math.hypot(X - x, Z - z)
  const a = Math.atan2(z - Z, X - x)
  const mid = (x + X) / 2,
    c = (z + Z) / 2,
    y = rim ?? ground(mid, c) + 0.476
  b.contacts.box(mid, c, d + 0.277, 0.374, a, y - 0.91, y)
  b.box(mid, y - 0.452, c, d + 0.235, 0.797, 0.339, '#b88c73', a)
  b.box(mid, y - 0.029, c, d + 0.336, 0.066, 0.383, '#a55d46', a)
  // Running bond on the two visible faces. Thin quads keep the brick
  // courses independent of the lower resolution terrain texture.
  const face = (u, h, s) => [
    x + u * Math.cos(a) + s * 0.174 * Math.sin(a),
    h,
    z - u * Math.sin(a) + s * 0.174 * Math.cos(a),
  ]
  const n = Math.round((d + 0.23) / 0.221),
    pitch = (d + 0.23) / n
  for (let j = 0; j < 8; j++) {
    const top = y - 0.069 - j * 0.077
    for (let k = 0; k < n + (j % 2); k++) {
      const t = (k - 0.5 * (j % 2)) * pitch
      const left = Math.max(0, t) - 0.115,
        right = Math.min(d + 0.23, t + pitch - 0.009) - 0.115
      const shade = (j * 5 + k * 3) % 7
      for (const s of [-1, 1]) {
        const u = s === 1 ? left : right,
          v = s === 1 ? right : left
        b.quad(
          face(u, top - 0.068, s),
          face(v, top - 0.068, s),
          face(v, top, s),
          face(u, top, s),
          shade === 0 ? '#a94d34' : shade === 1 ? '#834230' : brick,
          0.888,
        )
      }
    }
  }
}

function light(b, ground, shade, x, z) {
  const y = ground(x, z)
  b.contacts.circle(x, z, 0.073, y - 0.15, y + 3.16)
  b.contacts.circle(x, z, 0.288, y + 3.16, y + 3.78)
  b.cyl(x, y + 1.576, z, 0.064, 3.34, iron)
  b.cyl(x, y + 0.101, z, 0.098, 0.212, iron)
  b.shape(shade, x, y + 3.297, z, 0.26, 0.221, 0.26, '#fff3cf')
  b.cyl(x, y + 3.541, z, 0.271, 0.285, '#605b53')
  b.cyl(x, y + 3.692, z, 0.276, 0.042, '#655e54')
}

function woodenSeat(b, g, x, z, w, a) {
  const y = g(x, z)
  const part = (t, h, d, W, H, D, col) =>
    b.box(
      x + t * Math.cos(a) + d * Math.sin(a),
      y + h,
      z + d * Math.cos(a) - t * Math.sin(a),
      W,
      H,
      D,
      col,
      a,
    )
  for (const s of [-1, 0, 1]) part(0, 0.429, s * 0.143, w, 0.062, 0.132, '#9b6a48')
  for (const s of [-1, 1]) {
    part(s * w * 0.369, 0.197, 0, 0.083, 0.495, 0.113, iron)
    part(s * w * 0.369, 0.36, 0, 0.11, 0.078, 0.378, '#695043')
  }
  b.bench(x, z, y + 0.46, w, 0.424, a)
}

export function courtPlanter(b, g, ring) {
  const top = Math.max(...ring.map(([x, z]) => g(x, z))) + 0.579
  b.quad(...ring.map(([x, z]) => [x, top - 0.082, z]), '#775031')
  b.contacts.polygon(ring, top - 1.03, top, 0.177)
  const center = [0, 1].map((i) => ring.reduce((a, p) => a + p[i], 0) / 4)
  for (const [i, p] of ring.entries()) {
    lowWall(b, g, [...p, ...ring[(i + 1) % 4]], top)
    for (let j = 0; j < 3; j++) {
      const t = 0.12 + 0.4 * j
      const [x, z] = p.map(
        (v, k) => 0.42 * center[k] + 0.58 * (t * ring[(i + 1) % 4][k] + (1 - t) * v),
      )
      b.steps.shrubs.push([x, top - 0.097, z, 0.383 + 0.032 * Math.cos(i + 4 * j), 0.941])
    }
  }
}

// The 2018 courtyard photo shows a small roof over two short cabinets
// and a round bin beyond the through path. Their use is unclear.
function shelter(b, g) {
  const x = -347.23,
    z = -333.32,
    y = g(x, z)
  for (const s of [-1, 1]) {
    b.box(x + 0.899 * s, y + 1.071, z, 0.148, 2.416, 0.141, iron)
    b.box(x + 0.899 * s, y + 1.049, z, 0.517, 1.151, 1.36, '#997b62')
    b.box(x + 0.899 * s, y + 1.049, z + 0.689, 0.477, 1.096, 0.037, '#ac927c')
    b.contacts.box(x + 0.899 * s, z, 0.52, 1.362, 0, y - 0.09, y + 2.187)
  }
  b.box(x, y + 2.259, z, 2.698, 0.149, 1.943, '#4e413a')
  b.box(x, y + 2.333, z, 2.725, 0.046, 1.943, '#736258')
  b.contacts.box(x, z, 2.71, 1.95, 0, y + 2.184, y + 2.359)
  b.cyl(x - 0.833, y + 0.441, z + 1.164, 0.267, 0.894, '#96877a')
  b.cyl(x - 0.833, y + 0.891, z + 1.164, 0.268, 0.063, iron)
  b.cyl(x - 0.833, y + 0.926, z + 1.164, 0.197, 0.016, '#281e1a')
  b.contacts.circle(x - 0.833, z + 1.164, 0.268, y - 0.053, y + 0.935)
}

export function plantCourts(b, g) {
  shelter(b, g)
  const pink = []
  const shade = new T.CylinderGeometry(1, 0.304, 1, 16)
  for (const p of lamps) light(b, g, shade, ...p)
  shade.dispose()
  for (const wall of walls) lowWall(b, g, wall)
  const southRim = g(-336.12, -145.32) + 0.32
  for (const wall of southEdge) lowWall(b, g, wall, southRim)
  for (const row of benches) woodenSeat(b, g, ...row)
  courtPlanter(b, g, stairPlanter)
  const hedge = (x, z, X, Z, h, n, flowers = false) => {
    const layer = flowers ? pink : b.steps.shrubs
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const u = x + (X - x) * t + 0.048 * Math.cos(8 * i),
        v = z + (Z - z) * t + 0.051 * Math.sin(8 * i)
      layer.push([u, g(u, v) - 0.024, v, h + 0.062 * Math.sin(5 * i), flowers ? 0.72 : 1.12])
    }
  }
  hedge(-332.6, -144.1, -331.88, -144.25, 0.674, 3)
  hedge(-348.61, -322.68, -348.1, -322.03, 0.729, 3)
  hedge(-342.91, -326.94, -339.07, -326.99, 0.456, 9)
  hedge(-345.13, -108.48, -342.47, -108.73, 0.494, 6, true)
  hedge(-336.94, -108.41, -335.96, -108.56, 0.53, 3, true)
  hedge(-342.38, -211.6, -337.12, -211.28, 0.574, 11, true)
  hedge(-343.27, -292.69, -340.95, -292.53, 0.389, 6, true)
  hedge(-335.23, -301.98, -334.81, -300.55, 0.66, 5)
  hedge(-335.47, -196.98, -335.81, -194.17, 0.461, 7)
  hedge(-336.47, -91.52, -338.89, -91.46, 0.634, 7)
  hedge(-335.81, -91.43, -333.84, -91.46, 0.37, 5, true)
  hedge(-337.45, -87.23, -334.29, -86.89, 0.539, 7, true)
  hedge(-333.26, -86.78, -332.37, -87.92, 0.55, 5)
  return pink
}

export function courtyardPaths(housing, line) {
  for (const { catalina: w } of housing) {
    if (!w.bays) continue
    line(
      [
        [0, wallDepth - 0.66],
        [w.length, wallDepth - 0.66],
        [w.length, 0.46],
        [0, 0.46],
      ].map(([u, v]) => wingPoint(w, u, v)),
      '#ddd2c2',
    )
  }
  line(
    [
      [-339.81, -321.7],
      [-338.58, -317.74],
    ],
    '#ddcdbb',
    1.325,
  )
  line(
    [
      [-328.93, -195.32],
      [-328.91, -178.76],
    ],
    '#ddd0be',
    1.63,
  )
}

export function courtyardSoil(ctx, line, disk) {
  for (const [x, z, h] of [...redwoods, ...courtEdge, ...groveInfill, ...southTrees]) {
    const r = Math.min(2.28, h * 0.115)
    const shade = ctx.createRadialGradient(x, z, 0.17, x, z, r)
    shade.addColorStop(0, '#392019c3')
    shade.addColorStop(0.447, '#684131a4')
    shade.addColorStop(1, '#93715200')
    disk(x, z, r, shade)
  }
  const mulch = ctx.createRadialGradient(-331.39, -144.13, 0.09, -331.39, -144.13, 0.674)
  mulch.addColorStop(0, '#3a2114')
  mulch.addColorStop(0.65, '#6e3f23')
  mulch.addColorStop(1, '#68422d00')
  disk(-331.39, -144.13, 0.674, mulch)
  // Worn grass beside the paving in the 2018 view.
  for (const [x, z] of [
    [-346, -320],
    [-347, -322],
    [-342.5, -320.55],
    [-344, -319.7],
    [-348.2, -323.37],
  ]) {
    const gradient = ctx.createRadialGradient(x, z, 0.1, x, z, 1.94)
    gradient.addColorStop(0, '#9a77557c')
    gradient.addColorStop(1, '#aa7e5b00')
    disk(x, z, 1.94, gradient)
  }
  for (const [x, z, X, Z] of [...walls, ...southEdge])
    line(
      [
        [x, z],
        [X, Z],
      ],
      '#43211745',
      0.83,
    )
  for (const [x, z] of lamps) disk(x, z, 0.36, '#3f241e4a')
  for (const [x, z, w, a] of benches)
    line(
      [-1, 1].map((s) => [x + s * 0.5 * w * Math.cos(a), z - s * 0.5 * w * Math.sin(a)]),
      '#3f241e54',
      0.65,
    )
}
