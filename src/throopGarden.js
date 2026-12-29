import { IcosahedronGeometry } from 'three'
import { grasses } from './commons'
import { phoneColumn } from './oliveWalk'

// Crown groups from USGS B23, checked against the Facilities 2026 aerial.
// A return at canopy height does not locate the trunk. The bases and species
// are estimates inside the planting beds. Carry an explicit spread so new
// specimens don't shift the rest of the campus's seeded tree sequence.
export const gardenCanopy = [
  [3.32, 74.98, 0, 22.8, 0.068, 0.01, false, 0.76],
  [4.28, 82.68, 0, 24.85, -0.016, -0.028, false, 0.74],
  [10.91, 71.94, 3, 14.5, 0.024, 0.005, true, 1.09],
  [25.1, 65.41, 0, 21.49, -0.05, 0.018, false, 0.86],
  [28.98, 68.23, 3, 18.92, -0.046, 0.025, true, 0.85],
  [34.72, 99.25, 3, 14.07, 0.082, 0.029, true, 0.88],
  [35.12, 112.23, 0, 17.6, 0.09, -0.05, false, 0.87],
  [26.77, 106.61, 3, 9.58, 0.04, -0.103, true, 1.25],
  [17.51, 110.13, 0, 23.65, -0.041, 0.02, false, 0.96],
  [12.2, 112.1, 0, 21.97, 0.071, 0.03, false, 0.71],
  [6.97, 120.18, 0, 22.42, -0.054, 0.014, false, 0.8],
  [19.32, 118.75, 3, 13.9, 0.053, -0.013, true, 0.88],
  [3.3, 109.3, 3, 12.8, -0.12, -0.073, true, 0.89],
  [10.26, 91.53, 3, 15.37, 0.125, -0.106, true, 1.12],
  [-3.7, 95.82, 3, 12.1, 0.055, 0.091, true, 1.04],
]

const eastMarker = [28.59, 90.45]
const lights = [
  [28.1, 93.37],
  [20.35, 99.88],
  [14.3, 104.81],
  [8.3, 104.12],
  [3.95, 106.14],
  [-3.22, 103.73],
]
// West of the long walk the path forks around a low island. Keep the
// outermost leaves inside its curve. Each line follows one planted edge.
const borders = [
  [0.83, [27.78, 92.85], [27.44, 99.56], [27.5, 102.06], [26.41, 101.22], [24.74, 96.8]],
  [
    0.58,
    [17.22, 100.06],
    [18.06, 98],
    [19.59, 96.04],
    [21.32, 96.4],
    [22.98, 100.46],
    [17.22, 100.06],
  ],
  [
    0.85,
    [27.26, 111.88],
    [27.44, 105.61],
    [24.3, 104.05],
    [20.57, 103.21],
    [17.43, 103.61],
    [15.26, 104.22],
  ],
  [0.86, [4.6, 106.19], [6.7, 106.88], [10.41, 106.58], [12.81, 105.68]],
  [0.73, [34.44, 112.72], [34.59, 110.27], [36.03, 108.31]],
  [0.82, [22.59, 90.46], [19.61, 90.65], [17.47, 92.16], [18.16, 93.01]],
]
function eachShrub(place) {
  for (const [height, ...path] of borders) {
    for (let j = 1; j < path.length; j++) {
      const [x, z] = path[j - 1],
        [u, v] = path[j]
      const n = Math.ceil(Math.hypot(x - u, z - v) / 0.69)
      for (let i = 0; i < n; i++) place(x + ((u - x) * i) / n, z + ((v - z) * i) / n, height)
    }
  }
}
export function gardenShade(shade) {
  for (const [x, z, , h] of gardenCanopy) shade(x, z, h * 0.4, '#2227187a', '#1b261831')
  eachShrub((x, z) => shade(x, z, 0.84, '#211b1090', '#2c251540'))
  shade(...eastMarker, 1.34, '#342921a0', '#3e291944')
}

export function gardenDetails(b, ground) {
  // From the western steps the phone stands on the left in bed 631.
  // Estimate the setback from the south plaza walk and face it west.
  const postX = -6.95, postZ = 103.61, base = ground(postX, postZ)
  phoneColumn(b, postX, base, postZ, -1, 0)
  b.contacts.circle(postX, postZ, .206, base - .08, base + 2.74)
  const solid = new IcosahedronGeometry(1, 0)
  eachShrub((x, z, h) => {
    const y = ground(x, z)
    b.shape(solid, x, y + h * 0.48, z, 0.637, h * 0.59, 0.637, '#435827', x + 0.26 * z)
    b.steps.shrubs.push([x, y, z, h, 1.15])
  })
  grasses(b, ground, 27.22, 90.6, 1.07, 3.7, 14)
  grasses(b, ground, 28.46, 92.1, 1.2, 0.67, 8)
  const rock = new IcosahedronGeometry(1, 1)
  // Roughly a metre across at eye height in Walking Through Caltech.
  // The two bronze faces are visible on the approach. No invented text.
  const [x, z] = eastMarker
  const y = ground(x, z)
  b.shape(rock, x, y + 0.4, z, 0.7, 0.92, 0.71, '#bcaf97', 0.43, 0.26, -0.16)
  b.contacts.circle(x, z, 0.68, y - 0.21, y + 1.3)
  for (const a of [2.66, 1.24]) {
    const d = 0.594,
      c = Math.cos(a),
      s = Math.sin(a)
    b.box(x + d * s, y + 0.764, z + d * c, 0.384, 0.391, 0.066, '#b68a52', a, 0, -0.4)
    const plate = (width, height, offset, v, color) => {
      const at = (u, t) => {
        const r = d + offset * Math.cos(0.4) - t * Math.sin(0.4)
        return [
          x + r * s + u * c,
          y + 0.764 + t * Math.cos(0.4) + offset * Math.sin(0.4),
          z + r * c - u * s,
        ]
      }
      const w = width / 2,
        low = v - height / 2,
        high = v + height / 2
      b.quad(at(-w, low), at(w, low), at(w, high), at(-w, high), color)
    }
    plate(0.355, 0.36, 0.035, 0, '#463930')
    plate(0.214, 0.017, 0.038, 0.142, '#c6a474')
    for (let i = 0; i < 11; i++)
      plate(i % 4 === 2 ? 0.208 : 0.299, 0.006, 0.039, 0.097 - 0.022 * i, '#ab875a')
  }
  for (let j = 0; j < 22; j++) {
    const u = x - 0.82 + j * 0.081,
      v = z - 1.14 - 0.246 * Math.sin(j * 1.8)
    b.shape(
      solid,
      u,
      ground(u, v) + 0.035,
      v,
      0.115 + 0.045 * Math.cos(j),
      0.061,
      0.124,
      ['#a69986', '#a9a194', '#beb3a9'][j % 3],
      j,
    )
  }
  for (const [u, v] of lights) {
    const base = ground(u, v)
    b.cyl(u, base + 0.398, v, 0.107, 0.9, '#493727')
    b.cyl(u, base + 0.928, v, 0.095, 0.16, '#fff2cd')
    b.cyl(u, base + 1.03, v, 0.116, 0.065, '#433228')
    b.contacts.circle(u, v, 0.108, base - 0.055, base + 1.06)
  }
}
