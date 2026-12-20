import { IcosahedronGeometry } from 'three'
import { hall } from './hallPlan'

// Side elevations and terrace from Guignard (2019) and Antony-22 (2022).
// The B23 crown returns define the envelope. Joints, reveals and light
// spacing approximate the perspective in the west photograph.
const steel = '#24252a',
  white = '#eae8df',
  pane = '#243440'
const sides = [-1, 1]
const foliage = new IcosahedronGeometry(1, 1)

export function hallEnd(b, { box, pt }, west) {
  const height = hall.peak,
    bottom = west ? -0.3 : 4.36
  const span = 8.55,
    width = 14.9
  const depth = 11
  // The glass rises above the terrace soffit either side of the fin.
  // One pane per bay with individual floor joints in front.
  for (const s of sides) {
    const edge = width / 2
    for (let k = 0; k < 3; k++) {
      const u = s * (span / 2 + k * 1.02),
        v = u + s * 1.02
      b.quad(
        pt(u, 5.6, depth + 0.026),
        pt(v, 5.6, depth + 0.026),
        pt(v, hall.roof - 0.15, depth + 0.026),
        pt(u, hall.roof - 0.15, depth + 0.026),
        '#243440',
        0.75,
      )
      box(u, 22.36, depth + 0.076, 0.052, 33.66, 0.086, '#353738')
    }
    for (let j = 1; j <= 16; j++)
      box(s * 5.82, 5.62 + j * 1.968, depth + 0.06, 3.1, 0.034, 0.06, '#313335')
    box(s * 5.83, 5.02, depth + 0.035, 3.18, 1.3, 0.31, '#dddcd4')
    box(s * (edge - 0.23), 21.83, depth + 0.18, 0.58, 34.82, 0.62, white)
  }
  // Faceted sweep of the central pier. The ends reach about 40 cm
  // farther into the terrace than the centre.
  const extent = (u) => 14.65 + 0.43 * (u / (span / 2)) ** 2
  const v = (height + bottom) / 2
  box(0, v, 12.62, span, height - bottom, 3.96, '#888481')
  const first = b.count
  for (let j = 0; j < 6; j++) {
    const u = span * (j / 6 - 0.5),
      t = u + span / 6
    const at = (x, y, d = 0) => pt(x, y, extent(x) + d)
    // Additional vertices near the lights let the per-vertex wash fade
    // into the stone without a separate pass or real-time lights.
    const levels = west ? [bottom, 1, 2.7, 3.5, 4.45, 5.4, 7.5, 11, height] : [bottom, height]
    for (let i = 1; i < levels.length; i++) {
      const lo = levels[i - 1],
        hi = levels[i]
      b.quad(at(u, lo), at(t, lo), at(t, hi), at(u, hi), j % 2 ? '#96938f' : '#999591')
    }
    b.quad(at(u, height), at(t, height), pt(t, height, 14.55), pt(u, height, 14.55), '#858481')
    if (j)
      b.quad(
        at(u - 0.009, bottom, 0.008),
        at(u + 0.009, bottom, 0.008),
        at(u + 0.009, height, 0.008),
        at(u - 0.009, height, 0.008),
        '#797470',
      )
    for (let i = 1; i <= 19; i++) {
      const h = (height * i) / 20
      if (h <= bottom) continue
      b.quad(
        at(u, h, 0.008),
        at(t, h, 0.008),
        at(t, h + 0.018, 0.008),
        at(u, h + 0.018, 0.008),
        '#827f7d',
      )
    }
  }
  for (const s of sides) box((s * span) / 2, v, 14.82, 0.1, height - bottom, 0.54, '#989591')
  if (!west) return
  const base = pt(0, 0, 0)[1]
  b.uplight?.(first, (_x, y, z) => {
    const line = (z - 92) / 2.05
    const gap = 2.05 * (line - Math.round(line - 0.5) - 0.5)
    return 0.34 / (1 + 0.42 * (y - base - 4.15) ** 2 + 1.95 * gap * gap)
  })
  for (let k = 0; k < 4; k++) {
    const u = (k - 1.5) * 2.05,
      r = extent(u)
    box(u, 4.94, r + 0.12, 0.24, 0.86, 0.23, '#686663')
    box(u, 4.94, r + 0.24, 0.19, 0.82, 0.13, '#c6c1b8')
    box(u, 4.52, r + 0.17, 0.22, 0.04, 0.21, '#ffedc3')
  }
}

// The Library's TechHub perspective puts a pair of leaves at the west
// end of each glazed wall. The 2021 pumpkin-drop photograph shows dark
// hardware and a hooded orange box, likely the southwest book return.
export function techHub(b, { box }, south) {
  const u = (hall.doorX + 77.5) * (south ? 1 : -1),
    s = south ? 1 : -1
  box(0, 2.29, 6.68, 20.25, 4.66, 0.15, steel)
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 1.55
    if (Math.abs(x - u) < 1.5) continue
    box(x, 2.2, 6.79, 1.49, 4.41, 0.08, pane)
    box(x, 1.35, 6.84, 1.53, 0.045, 0.066, steel)
    if (i % 3 === 1) box(x, 3.31, 6.842, 1.41, 1.92, 0.022, '#bab4a6')
  }
  box(u, 1.48, 6.87, 2.33, 3.04, 0.12, '#333338')
  box(u, 3.72, 6.89, 2.12, 1.37, 0.06, pane)
  for (const dir of sides) {
    const x = u + dir * 0.538
    box(x, 1.26, 6.946, 0.985, 2.35, 0.06, pane)
    box(x, 1.01, 7.017, 1.08, 0.074, 0.11, steel)
    box(x - dir * 0.41, 1.08, 7.079, 0.037, 0.46, 0.048, '#b3ac9e')
    box(x, 0.095, 7.01, 1.03, 0.14, 0.034, '#57585a')
  }
  box(u, 2.63, 6.975, 2.14, 0.24, 0.06, '#bbb8b0')
  box(u, 2.63, 7.016, 2.06, 0.17, 0.032, '#4c4b48')
  if (south) {
    box(u + 1.92, 0.74, 7.32, 0.23, 1.48, 0.25, steel)
    box(u + 1.92, 1.21, 7.46, 0.135, 0.35, 0.03, '#bab4aa')
    box(u + 1.92, 1.3, 7.49, 0.09, 0.075, 0.02, '#433e39')
    const x = u + 2.81
    box(x, 0.52, 7.28, 0.82, 1.04, 0.75, '#d94b10')
    box(x, 1.19, 7.29, 0.854, 0.34, 0.79, '#e95814')
    box(x, 1.18, 7.698, 0.68, 0.15, 0.038, '#64311d')
    box(x, 1.338, 7.61, 0.873, 0.057, 0.35, '#f86c21')
  }
  // A square dark return between the door and the outside column.
  box(-s * 9.49, 2.2, 6.88, 1.09, 4.46, 0.28, '#353438')
}

export function hallPlanters(b, y) {
  const x = -95.4
  for (const [j, z] of [84.36, 88.26, 92.16, 96.06].entries()) {
    b.cyl(x, y + 0.27, z, 0.56, 1.05, '#e4e3df')
    b.cyl(x, y + 0.8, z, 0.589, 0.083, '#faf8f1')
    b.cyl(x, y + 0.845, z, 0.516, 0.016, '#433533')
    b.shape(foliage, x, y + 1.21, z, 0.84, 0.61, 0.83, j % 2 ? '#3e562c' : '#354c2b', j)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + j
      b.shape(
        foliage,
        x + Math.sin(a) * 0.47,
        y + 1.12 + (i % 2) * 0.088,
        z + Math.cos(a) * 0.47,
        0.46,
        0.4,
        0.44,
        ['#465a2f', '#42562a', '#3b5127'][i % 3],
        a,
      )
    }
    b.contacts?.circle(x, z, 0.69, y - 0.48, y + 1.9)
  }
}
