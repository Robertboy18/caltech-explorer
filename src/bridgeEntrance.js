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
  brass = '#ab8d61'
const center = 3

// Estimated from the tour view. The surround stands proud of the door so the
// paneled leaves read as recessed. The paving meets the sill without stairs.
function portal(plane, box) {
  box(center, 0.065, 3.16, 0.13, 0.25, 0.5, stone)
  plane(center - 1.22, 0.13, 2.44, 3.84, 0.03, frame)
  for (const side of [-1, 1]) {
    const u = center + side * 0.555
    plane(u - 0.545, 0.13, 1.09, 3, 0.05, wood)
    for (const [v, height] of [
      [0.35, 0.6],
      [1.1, 0.8],
      [2.05, 0.86],
    ])
      plane(u - 0.37, v, 0.74, height, 0.07, panelWood)
    box(center + side * 0.11, 1.25, 0.045, 0.42, 0.11, 0.06, brass)
    box(center + side * 1.16, 2.05, 0.12, 3.84, 0.09, 0.12, frame)
    box(center + side * 1.4, 2.05, 0.36, 3.84, 0.17, 0.34, cream)
    box(center + side * 0.35, 3.56, 0.045, 0.62, 0.07, 0.03, frame)
  }
  box(center, 3.19, 2.2, 0.12, 0.09, 0.12, frame)
  plane(center - 1.04, 3.25, 2.08, 0.62, 0.055, glass)
  box(center, 3.92, 2.2, 0.1, 0.09, 0.12, frame)
  box(center, 4.16, 3.16, 0.38, 0.2, 0.4, cream)
  box(center, 4.42, 3.5, 0.14, 0.25, 0.5, trim)
}

function lantern(box, u) {
  box(u, 2.67, 0.14, 0.52, 0.03, 0.06, iron)
  box(u, 2.89, 0.05, 0.05, 0.2, 0.34, iron)
  box(u, 2.6, 0.2, 0.36, 0.37, 0.2, lamp)
  box(u, 2.82, 0.3, 0.08, 0.37, 0.3, iron)
  box(u, 2.39, 0.23, 0.06, 0.37, 0.23, iron)
  for (const side of [-1, 1]) box(u + side * 0.1, 2.6, 0.025, 0.38, 0.47, 0.025, iron)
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
 * @param {(u: number, v: number, width: number, height: number, out: number, depth: number, color: string) => void} box
 */
export function bridgeEntrance(o, plane, box) {
  portal(plane, box)
  for (const side of [-1, 1]) lantern(box, center + side * 2.2)
  const v = towerTop - o.base - 1.52
  for (const u of [-1, 0, 1]) towerLight(plane, box, center + u, v)
}

// Edge 11 faces east. Keep the ordinary roof over the labs, rising just
// over the doorway (April 2026 aerial, B23 and eEnDLCdxopk 10–30 s).
export function bridgeTower(o, plane, box) {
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
  bridgeEntrance(
    { base: 0.05 },
    (u, v, ...rest) => plane(u, v + sill, ...rest),
    (u, v, ...rest) => box(u, v + sill, ...rest),
  )
}
