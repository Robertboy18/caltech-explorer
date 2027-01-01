import { towerTop } from './bridgePlan'

const cream = '#e6ddca',
  trim = '#efe7d6',
  stone = '#b9ae9a',
  wood = '#694737',
  panelWood = '#7a5541',
  frame = '#3f2d24',
  glass = '#527483',
  iron = '#292e31',
  lamp = '#e7c98f',
  lampFoot = '#d9bd82',
  brass = '#ab8d61'
const center = 3
const panelBases = [.295, 1, 1.705, 2.41]
const windows = [4.62, 8.93]

// Kryy4JoY2iQ 667–676 s, corroborated by the campus 033E photograph.
// The 1920 tablet occupies the head of the door. The sash starts above
// the projecting coping. Dimensions below the surveyed roof are estimates.
function portal(plane, box) {
  box(center, 0.065, 3.16, 0.13, 0.25, 0.5, stone)
  plane(center - 1.22, 0.13, 2.44, 3.06, 0.03, frame)
  for (const side of [-1, 1]) {
    const u = center + side * 0.555
    plane(u - 0.545, 0.13, 1.09, 3, 0.05, wood)
    for (const v of panelBases) plane(u - 0.37, v, 0.74, 0.56, 0.07, panelWood)
    box(center + side * 1.16, 1.63, 0.12, 3, 0.09, 0.12, stone)
    box(center + side * 1.4, 1.86, 0.36, 3.46, 0.17, 0.34, cream)
    box(center + side * 1.43, 3.97, 0.3, 0.76, 0.1, 0.2, cream)
  }
  box(center + 0.115, 1.574, 0.082, 0.082, 0.145, 0.072, brass)
  box(center, 3.342, 2.44, 0.424, 0.06, 0.12, '#dfd4bf')
  box(center, 3.555, 2.445, 0.09, 0.126, 0.06, trim)
  box(center, 3.965, 2.56, 0.73, 0.06, 0.12, '#e2d7bf')
  box(center, 4.34, 2.56, 0.08, 0.095, 0.19, stone)
  box(center, 4.42, 3.5, 0.14, 0.25, 0.5, trim)
  for (const v of windows) {
    plane(center - 0.73, v - 0.09, 1.46, 1.94, 0.009, stone)
    plane(center - 0.645, v, 1.29, 1.74, 0.018, glass)
    plane(center - 0.035, v, 0.07, 1.74, 0.029, trim)
    plane(center - 0.645, v + 0.84, 1.29, 0.06, 0.034, trim)
  }
}

function mouldings(plane, box) {
  for (const side of [-1, 1]) {
    const u = center + side * 0.555
    for (const v of panelBases) {
      // Narrow bevels around a recessed panel, with a shadow under its rail.
      plane(u - 0.425, v - 0.05, 0.85, 0.66, 0.059, frame)
      plane(u - 0.397, v - 0.029, 0.794, 0.594, 0.063, '#a67d56')
      plane(u - 0.37, v + 0.507, 0.74, 0.053, 0.077, '#594131')
    }
    box(center + side * 1.25, 1.825, 0.075, 3.39, 0.34, 0.061, trim)
    for (const v of [0.61, 1.09, 1.57, 2.05, 2.53, 3.01])
      plane(center + side * 1.4 - 0.18, v, 0.36, 0.012, 0.349, stone)
    // Keep the higher limestone relief within the existing wall clearance.
    for (const v of windows) {
      plane(center + side * 0.655 - 0.045, v, 0.09, 1.74, 0.023, trim)
      plane(center + side * 0.325 - 0.013, v, 0.026, 1.74, 0.028, cream)
    }
    for (const [v, d, w] of [[8.45, 0.64, 0.3], [8.57, 0.79, 0.34], [8.69, 0.86, 0.42]])
      plane(center + side * d - w / 2, v, w, 0.12, 0.028, stone)
    for (const v of [9.3, 10.24]) box(center + side * 0.99, v, 0.23, 0.23, 0.014, 0.026, stone, Math.PI/4)
  }
  box(center + 0.115, 1.574, 0.126, 0.155, 0.079, 0.062, '#443833')
  box(center, 3.14, 2.44, 0.053, 0.143, 0.062, trim)
  plane(center - 1.13, 8.81, 2.26, 0.11, 0.033, '#c7b99f')
  plane(center - 0.55, 8.39, 1.1, 0.42, 0.016, '#d4c7ae')
  for (const v of windows)
    for (const h of [0.42, 1.3]) plane(center - 0.645, v + h, 1.29, 0.027, 0.035, cream)
}

// A downward-tapering lantern standing on an iron bracket (eEnDLCdxopk C6,
// 24–34 s). Projection, finish and the squared-off scrolls are estimates.
function lantern(box, u) {
  // Depth stays just under height to retain upright panes at distance.
  box(u, 2.71, 0.28, 0.20, 0.37, 0.19, lamp)
  box(u, 2.53, 0.19, 0.16, 0.37, 0.14, lampFoot)
  box(u, 2.43, 0.22, 0.04, 0.37, 0.2, iron)
  box(u, 2.83, 0.34, 0.045, 0.37, 0.3, iron)
  box(u, 2.873, 0.03, 0.045, 0.37, 0.03, iron)
  box(u, 2.913, 0.055, 0.04, 0.37, 0.055, iron)
  const slope = Math.atan2(0.045, Math.hypot(0.16, 0.025)),
    tilt = Math.atan2(0.025, 0.16)
  for (const side of [-1, 1])
    for (const face of [-1, 1]) {
      box(u + side * 0.14, 2.71, 0.018, 0.2, 0.37 + face * 0.095, 0.018, iron)
      box(u + side * 0.118, 2.53, 0.016, 0.17, 0.37 + face * 0.0825, 0.016, iron, -side * slope, face * tilt)
    }
  // Wall plate, level arm and a brace rising outward beneath it.
  box(u, 2.3, 0.09, 0.34, 0.015, 0.03, iron)
  box(u, 2.395, 0.035, 0.035, 0.2, 0.4, iron)
  box(u, 2.275, 0.028, 0.366, 0.18, 0.028, iron, 0, Math.atan2(0.3, 0.21))
  // Two curls hang from the arm: drop, foot and upturned end.
  box(u, 2.34, 0.014, 0.077, 0.08, 0.014, iron)
  box(u, 2.308, 0.014, 0.014, 0.11, 0.07, iron)
  box(u, 2.328, 0.014, 0.043, 0.138, 0.014, iron)
  box(u, 2.355, 0.012, 0.047, 0.2, 0.012, iron)
  box(u, 2.337, 0.012, 0.012, 0.221, 0.05, iron)
  box(u, 2.35, 0.012, 0.028, 0.241, 0.012, iron)
}

function towerLight(plane, box, u, v) {
  box(u, v, 0.54, 1.56, 0.04, 0.08, trim)
  plane(u - 0.19, v - 0.7, 0.38, 1.4, 0.085, glass)
  box(u, v + 0.23, 0.38, 0.045, 0.1, 0.03, iron)
  box(u, v - 0.81, 0.62, 0.1, 0.09, 0.18, cream)
}

/**
 * East Bridge's east-facing tower portal on a 6 m bay, u increasing north.
 * The caller supplies the wall behind, up to the tower top.
 *
 * @param {{ base: number }} o
 * @param {(u: number, v: number, width: number, height: number, out: number, color: string) => void} plane
 * @param {(u: number, v: number, width: number, height: number, out: number, depth: number, color: string, slope?: number, tilt?: number) => void} box
 *   slope turns a box about the wall normal, then tilt about the u axis.
 */
export function bridgeEntrance(o, plane, box) {
  portal(plane, box)
  for (const side of [-1, 1]) lantern(box, center + side * 2.2)
  const v = towerTop - o.base - 1.52
  for (const u of [-1, 0, 1]) towerLight(plane, box, center + u, v)
}

// Edge 11 faces east. Keep the ordinary roof over the labs, rising just
// over the doorway (April 2026 aerial, B23 and eEnDLCdxopk 10–30 s).
export function bridgeTower(o, plane, box, fine = (draw) => draw()) {
  const top = towerTop - o.base,
    sill = 0.05 - o.base
  plane(0, -4, 6, top + 4, 0, '#e8decb')
  const start = o.h - 0.3,
    depth = 5.75
  box(3, (top - 0.15 + start) / 2, 6, top - 0.15 - start, -depth / 2 - 0.02, depth, cream)
  box(3, sill - 0.124, 3.16, 0.25, 0.25, 0.5, stone)
  box(3, top - 0.12, 6.18, 0.24, -depth / 2, depth + 0.18, trim)
  box(3, top - 0.35, 6.12, 0.16, -depth / 2, depth + 0.12, stone)
  box(3, top - 2.57, 6.05, 0.18, -depth / 2, depth + 0.1, stone)
  for (const side of [-1, 1]) box(3 + side * 2.8, 4.59, 0.38, 11.5, 0.025, 0.085, cream)
  const face = (u, v, ...rest) => plane(u, v + sill, ...rest)
  const solid = (u, v, ...rest) => box(u, v + sill, ...rest)
  bridgeEntrance({ base: 0.05 }, face, solid)
  fine(() => mouldings(face, solid))
}
