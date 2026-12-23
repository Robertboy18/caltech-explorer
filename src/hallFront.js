import { IcosahedronGeometry } from 'three'
import { hall, pierSpan, westPierSpan, pierDepth, rowPitch, firstRow, endBand }
  from './hallPlan'

// Side elevations and terrace from Guignard (2019) and Antony-22 (2022).
// Widths and crown heights are the B23 measurements in hallPlan. The band,
// pane grid and lamps are estimated from a camera fit of the 2022 west
// photograph (1.6 px rms), +/- 0.3 m: the glass starts 5.4 m above the
// terrace in panes about 1.4 m wide and 1.1 m tall, four across each west
// wing and five across each east wing. Both ends follow the same pattern.
// Rooms light at night only in the two panes beside each pier, under 3 m,
// about the width that lit before the walls were widened. The whole 6 m
// wing would bury the Lloyd displays. The 2022 dusk view shows none lit.
const steel = '#24252a',
  white = '#eae8df',
  cast = '#e4e2da',
  pane = '#243440',
  // Dark grey solar glass with fine joints, and the polished wall below it.
  solar = '#494b4e',
  joint = '#404245',
  granite = '#2c2d30'
const sides = [-1, 1]
const foliage = new IcosahedronGeometry(1, 1)
const glassFrom = 5.4

export function hallEnd(b, face, west) {
  const span = west ? westPierSpan : pierSpan
  hallWings(b, face, span, west ? 4 : 5)
  hallPier(b, face, span, west)
  pierScreens(b, face, span)
}

function hallWings(b, { box, pt }, span, columns) {
  const half = hall.width / 2,
    edge = half - 0.65,
    top = hall.parapet - 0.4,
    width = edge - span / 2,
    depth = 11,
    rows = 34,
    row = (top - glassFrom) / rows
  for (const s of sides) {
    const middle = (s * (span / 2 + edge)) / 2
    const rooms = s * (span / 2 + (width * 2) / columns)
    // An undefined room light keeps the shared per-room night mask.
    for (const [from, to, room] of [[(s * span) / 2, rooms], [rooms, s * edge, 0]]) {
      const [left, right] = [from, to].sort((a, c) => a - c)
      b.quad(
        pt(left, glassFrom, depth + 0.026),
        pt(right, glassFrom, depth + 0.026),
        pt(right, top, depth + 0.026),
        pt(left, top, depth + 0.026),
        solar,
        1,
        room,
      )
    }
    for (let k = 1; k < columns; k++)
      box(s * (span / 2 + (width * k) / columns), (glassFrom + top) / 2,
        depth + 0.06, 0.034, top - glassFrom, 0.06, joint)
    for (let j = 1; j < rows; j++)
      box(middle, glassFrom + j * row, depth + 0.06, width, 0.034, 0.06, joint)
    // The white frame turns the corner and closes the top of each wing.
    box(s * (half - 0.325), (glassFrom + hall.parapet) / 2, depth + 0.18,
      0.65, hall.parapet - glassFrom, 0.62, white)
    box(middle, (top + hall.parapet) / 2, depth + 0.18, width, hall.parapet - top, 0.62, white)
    // Seen from above, the screen has a back where it rises past the deck.
    box(middle, (hall.roof + top) / 2, depth - 0.12, width, top - hall.roof, 0.1, '#b9b8b1')
    // A concrete band carries the glass. The dark wall below is recessed
    // behind the corner column.
    box((s * (span / 2 + half)) / 2, endBand.v, endBand.r,
      half - span / 2, endBand.height, endBand.depth, cast)
    box((s * (span / 2 + 6.75)) / 2, 1.35, 10.06, 6.75 - span / 2, 3.3, 0.12, granite)
  }
}

// Faceted sweep of the stone pier. The ends reach about 40 cm farther into
// the terrace than the centre.
function hallPier(b, { box, pt }, span, west) {
  const height = hall.peak,
    bottom = west ? -0.3 : 4.36,
    v = (height + bottom) / 2
  box(0, v, 12.62, span, height - bottom, 3.96, '#888481')
  const first = b.count
  for (let j = 0; j < 6; j++) {
    const u = span * (j / 6 - 0.5),
      t = u + span / 6
    const at = (x, y, d = 0) => pt(x, y, pierDepth(x, span) + d)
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
  const base = pt(0, 0, 0)[1],
    gap = 2.5
  b.uplight?.(first, (_x, y, z) => {
    const line = (z - 92) / gap
    const off = gap * (line - Math.round(line - 0.5) - 0.5)
    return 0.34 / (1 + 0.42 * (y - base - 4.15) ** 2 + 1.95 * off * off)
  })
  for (let k = 0; k < 4; k++) {
    const u = (k - 1.5) * gap,
      r = pierDepth(u, span)
    box(u, 4.94, r + 0.12, 0.24, 0.86, 0.23, '#686663')
    box(u, 4.94, r + 0.24, 0.19, 0.82, 0.13, '#c6c1b8')
    box(u, 4.52, r + 0.17, 0.22, 0.04, 0.21, '#ffedc3')
  }
}

// Both returns of each pier carry one small perforated panel per floor,
// seen in the 2017 Parsons-Gates view. Panel sizes are estimates.
function pierScreens(b, { pt }, span) {
  for (const s of sides) {
    const flank = (out, r, R, v, V, color) => {
      const u = s * (span / 2 + out)
      const [near, far] = s > 0 ? [R, r] : [r, R]
      b.quad(pt(u, v, near), pt(u, v, far), pt(u, V, far), pt(u, V, near), color)
    }
    for (let k = 0; k < 9; k++) {
      const v = firstRow + 1.05 + k * rowPitch
      flank(0.02, 12.5, 13.6, v - 0.85, v + 0.85, '#8d8a86')
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 6; j++) {
          const r = 12.65 + i * 0.23,
            y = v - 0.7 + j * 0.25
          flank(0.04, r, r + 0.11, y, y + 0.14, '#3d3c3e')
        }
    }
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
  // Spacing estimated from the 2022 west photograph. The stair takes the
  // place of a fifth planter at the south end.
  for (const [j, z] of [82.6, 87.3, 92, 96.7].entries()) {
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
