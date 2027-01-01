import { apronEdge } from './jorgensenPlan'
import { labMetal } from './jorgensenRamp'
import { labApron } from './jorgensenWalk'
import { facade } from '../kit/campus'
import { pane, table, grasses, graphite } from '../grounds/commons'
const silver = '#bbb9b1',
  charcoal = '#363536',
  ivory = '#efece2'
const { PI } = Math
// Two aluminium double doors in the recess. Sizes are estimated from
// film and Caltech photos.
function entrance(f) {
  f.box(0, 1.51875, -1.42, 0.4, 2.9225, 0.09, silver)
  f.box(0, 3.16, -1.42, 4.4, 0.36, 0.09, silver)
  f.box(0, 1.25, -1.36, 0.09, 0.15, 0.035, graphite)
  for (const s of [-1, 1]) {
    f.box(s * 2.24, 1.69875, -1.42, 0.08, 3.2825, 0.11, silver)
    f.box(s * 1.2, 2.959, -1.37, 2, .038, .036, graphite)
    for (const u of [0.7, 1.7]) {
      f.box(s * u, .18, -1.42, .98, .23, .07, silver)
      f.box(s * u, 2.83, -1.42, .98, .22, .07, silver)
      for (const edge of [-.423, .423])
        f.box(s * u + edge, 1.5075, -1.42, .134, 2.425, .07, silver)
    }
    // Continuous hinge strips on the outer edge of each leaf.
    for (const u of [0.215, 2.185])
      f.box(s * u, 1.51, -1.375, 0.025, 2.82, 0.02, silver)
    // Staggered pulls, one either side of the meeting seam.
    for (const [u, v] of [[1.083, 1.17], [1.317, 1.23]]) {
      f.box(s * u, v, -1.313, .035, .82, .04, silver)
      for (const dy of [-.38, .38]) f.box(s * u, v + dy, -1.355, .033, .033, .087, silver)
    }
  }
}
// The glazed reception lobby is one room and stays lit into the evening. The
// value is above a small window's, as its clear glass shows less of it.
const lobbyLight = 1.15
export function jorgensen(b, glass, o, ground) {
  const y = o.base
  // The original laboratory sits behind the lower 2012 reception pavilion.
  const box = (x, v, z, ...rest) => b.box(x, y + v, z, ...rest)
  box(130.89, 2.48, -59.4, 29.68, 8.9, 29.56, '#99948b')
  box(130.9, 7.07, -59.4, 29.79, 2.92, 29.81, '#314450')
  box(130.9, 8.6, -59.4, 30.06, 0.18, 30.08, '#6c706e')
  box(130.9, 8.75, -59.4, 29.65, 0.15, 29.64, '#cec8bb')
  box(131, 9.1, -59, 7.34, 0.76, 9.22, '#526971')
  for (let k = -3; k <= 3; k++)
    box(131 + k * 1.13, 9.48, -59, 0.077, 0.08, 9.34, silver)
  for (let k = -1; k <= 1; k++) {
    const x = 138 + k * 1.79
    b.cyl(x, y + 10.55, -62, 0.54, 3.8, '#787c7e')
    for (let h of [9.26, 10.68, 11.9, 12.4])
      b.cyl(x, y + h, -62, 0.576, 0.1, '#50545a')
  }
  // Narrow dark reveals between offset panes, weathered bronze floor band.
  for (let k = 0; k < 4; k++) {
    const angle = (k * PI) / 2
    const f = facade(
      b,
      130.9 + 14.91 * Math.sin(angle),
      y,
      -59.4 + 14.91 * Math.cos(angle),
      angle,
    )
    for (let j = 0; j < 16; j++) {
      const u = (j - 7.5) * 1.86
      f.box(
        u,
        6.48,
        0.102,
        1.824,
        4.18,
        0.12,
        ['#517383', '#415c6b', '#527483', '#364543'][(j * 7 + k) % 4],
      )
      f.box(u - 0.93, 6.49, 0.189, 0.065, 4.28, 0.144, charcoal)
      f.box(u, 6.1 + (j % 3) * 0.55, 0.175, 1.85, 0.046, 0.065, graphite)
      if (k === 0 && j > 4 && j < 13) continue
      f.box(u, 1.64, 0.09, 1.73, 3.53, 0.1, '#315565')
      if (j % 3 === 0) f.box(u - 0.9, 1.53, 0.14, 0.27, 4.14, 0.5, '#8a8173')
    }
    f.box(0, 3.91, 0.24, 29.99, 0.94, 0.66, charcoal)
    for (let i = -60; i <= 60; i++)
      f.box(i * 0.246, 3.91, 0.584, 0.038, 0.87, 0.08, '#585349')
  }
  box(112.91, 2.91, -59.36, 6.51, 9.72, 9.59, '#998e7d')
  // Glazed pavilion and illuminated soffit. The two white portal frames
  // follow the front step and the wall behind the vestibule.
  const f = facade(b, 131.78, y, -31.58, 0)
  // The last 1.32 m are the walkable threshold in labSteps.
  f.box(0, -0.27, -7.26, 10.67, 0.64, 11.78, '#d3d3cf')
  f.box(0, 4.73, -6.65, 10.85, 0.33, 12.87, '#afa99c')
  f.box(0, 4.54, -6.6, 10.47, 0.12, 12.98, '#e6e4da')
  for (let k of [-1, 1]) {
    const side = facade(b, 131.78 + k * 5.28, y, -38.9, (k * PI) / 2)
    pane(glass, side, -5.63, 0, 11.26, 4.58, 0, lobbyLight)
    for (let j = -3; j <= 3; j++)
      side.box(j * 1.68, 2.24, 0, 0.056, 4.65, 0.12, charcoal)
    side.box(0, 3.32, 0.09, 11.3, 0.054, 0.097, charcoal)
    for (let d of [0, -2.37]) f.box(k * 6.47, 2.4, d, 0.348, 4.93, 0.35, ivory)
    f.box(k * 6.5, 0.08, -1.21, 0.32, 0.46, 2.55, ivory)
    f.box(k * 5.86, 4.79, -6.8, 1.42, 0.37, 13.85, ivory)
    f.box(k * 2.95, 0.44, -7.6, 2.5, 0.45, 1.12, k < 0 ? '#cc4c28' : '#e5a329')
    f.box(k * 2.95, 0.87, -8.02, 2.5, 0.63, 0.28, '#924531')
  }
  f.box(0, 4.83, -1.17, 13.25, 0.46, 2.76, ivory)
  f.box(0, 4.57, -1.25, 12.65, 0.09, 2.42, '#e6e4da')
  for (let j = -4; j <= 4; j++)
    b.cyl(...f.pt(j * 1.42, 4.518, -0.66), 0.094, 0.036, '#fff6ca')
  pane(glass, f, -5.25, -1.46, 10.5, 4.51, 0, lobbyLight)
  for (let q of [-5.25, -4, -2.7, -1.45, 0, 1.45, 2.7, 4, 5.25]) {
    // Over the doors the grid starts above the single glazed transom.
    const [v, h] = Math.abs(q) < 2.24 ? [3.9875, 1.155] : [2.27, 4.59]
    f.box(q, v, -1.45, 0.066, h, 0.076, '#484840')
  }
  entrance(f)
  labMetal(b)
  f.box(0, 3.375, -1.397, 10.71, .07, .128, charcoal)
  table(b, 131.78, y + 0.075, -37.1)
  // Leave the ramp and crossing clear above the short planting edges.
  for (const s of [-1, 1]) {
    // Follow the straight terrace and the west quadratic in surfaces.js.
    const edge = z => {
      const t = (24-Math.sqrt(576-36*(z+30)))/18
      return s>0 ? apronEdge(z) : Math.min(128,130-4*t-3*t*t)
    }
    // On the west, path 1412 continues to the porch through the
    // opening from z=-27.95 to -25.67. Start at the end of the turn.
    for (let i=s>0?0:7;i<14;i++) {
      const z=-30.6+i*.75, a=edge(z), c=edge(z+.75)
      const low=ground(a,z), high=ground(c,z+.75)
      const span=Math.hypot(c-a,.75)
      b.box((a+c)/2,(low+high)/2-.055,z+.375,.192,.39,
        Math.hypot(span,high-low)+.055,'#ccc4b5',Math.atan2(c-a,.75),0,Math.atan2(low-high,span))
    }
  }
  const inBed = (x,z) => x>apronEdge(z)+.40 && z> -30.62+(x-135.68)*.527+.5
  for (let [x, z, w, d] of [
    [141, -30, 9, 7],
    [140, -24, 4.8, 3],
  ])
    grasses(b, ground, x, z, w, d, Math.round(w * d * 1.8), inBed)
  labApron(b, ground)
}
