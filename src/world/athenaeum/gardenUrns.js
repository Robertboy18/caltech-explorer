// The two pale planted urns in front of the Athenaeum Pavilion's green doors.
// C31 film at 635.66 s. Positions are fixed; the profile is an estimate.
import { IcosahedronGeometry, LatheGeometry, Vector2 } from 'three'
const { PI, cos, sin } = Math
const paving = -0.83,
  stone = '#d9ccb0',
  greens = ['#3f5a2c', '#4b6931', '#587638']
// Pedestal foot, narrow stem, round belly and raised rim, in metres.
const urn = new LatheGeometry(
  [
    [0.23, 0],
    [0.25, 0.05],
    [0.2, 0.09],
    [0.11, 0.14],
    [0.085, 0.26],
    [0.12, 0.32],
    [0.27, 0.41],
    [0.34, 0.53],
    [0.32, 0.65],
    [0.26, 0.73],
    [0.28, 0.77],
    [0.36, 0.81],
    [0.36, 0.85],
    [0.31, 0.86],
    [0.29, 0.8],
  ].map(([r, h]) => new Vector2(r, h)),
  12,
)
const soil = new LatheGeometry([new Vector2(0.295, 0), new Vector2(0, 0.015)], 12)
const clump = new IcosahedronGeometry(1, 1)

// Upright evergreen filling: [height, radius, half height] of stacked clumps.
const crown = [
  [0.98, 0.23, 0.2],
  [1.15, 0.2, 0.22],
  [1.31, 0.14, 0.19],
  [1.44, 0.07, 0.12],
]

// Small pointed leaves that break up the outline of the clumps.
function leaves(b, x, z) {
  const count = 36
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count,
      a = i * PI * (3 - Math.sqrt(5)),
      r = 0.27 - 0.18 * t,
      y = paving + 0.92 + 0.56 * t,
      u = cos(a),
      v = sin(a),
      X = x + r * u,
      Z = z + r * v
    b.quad(
      [X + 0.025 * u, y + 0.05, Z + 0.025 * v],
      [X - 0.022 * v, y, Z + 0.022 * u],
      [X - 0.025 * u, y - 0.05, Z - 0.025 * v],
      [X + 0.022 * v, y, Z - 0.022 * u],
      greens[i % 3],
    )
  }
}

export function gardenUrns(b) {
  const x = 307.1
  for (const z of [55, 59.2]) {
    b.shape(urn, x, paving, z, 1, 1, 1, stone)
    b.shape(soil, x, paving + 0.8, z, 1, 1, 1, '#4a3a28')
    crown.forEach(([h, r, half], i) =>
      b.shape(clump, x, paving + h, z, r, half, r, greens[i % 3], i * 1.3),
    )
    leaves(b, x, z)
    b.contacts?.circle(x, z, 0.4, -0.86, 0.76)
  }
}
