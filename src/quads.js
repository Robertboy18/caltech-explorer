import { garageFront } from './p3'
import { mallArcade, northSteps } from './mall'
import * as T from 'three'
import { facade } from './campus'
const stone = '#cfbb9c',
  edge = '#deccb1',
  ink = '#3a3936'
const { PI, sin, cos } = Math

// East-facing library facade. Arched openings are recessed behind stone
// pilasters. The lawn rises in arcs from the stage to the upper walk.
export function fairchild(b, o, ground) {
  const y = o.base,
    h = 14.9
  b.box(45.48, y + 6.54, 39.27, 15.3, h + 1.82, 42.72, stone)
  b.box(45.48, y + h, 39.27, 15.9, 0.39, 43.13, edge)
  b.box(45.48, y + h + 0.46, 39.27, 13.63, 0.47, 41.6, '#99866c')
  for (let s of [-1, 1]) {
    const f = facade(b, s > 0 ? 53.19 : 37.78, y, 39.27, (s * PI) / 2)
    for (let j = 0; j < 4; j++) {
      const v = j * 3.63
      for (let i = -6; i <= 6; i++) {
        const u = i * 3.08
        const inner = Math.abs(i) <= 1
        const w = inner ? 2.54 : 1.68,
          H = j === 0 ? 3.45 : 2.2
        const r = inner ? 0.051 : 0.18
        f.box(u, v + 1.98, r, w, H, 0.14, ink)
        for (let k = -1; k <= 1; k++)
          f.box(
            u + (k * (w - 0.08)) / 3,
            v + 1.98,
            r + 0.085,
            w / 3 - 0.082,
            H - 0.16,
            0.037,
            ['#374449', '#415c6b', '#517383'][(i + 6 + j) % 3],
          )
        for (let k of [0.59, 1.21, 1.81, 2.41, 3.02])
          if (j === 0 || k > 0.6)
            f.box(u, v + k, r + 0.13, w, 0.058, 0.075, ink)
        f.box(u, v + 1.94 - H * 0.5, r + 0.19, w + 0.23, 0.16, 0.33, '#b09977')
        if (inner && j === 2) {
          f.box(u, 8.06, 0.99, 2.66, 1.2, 0.09, ink)
          for (let k = -6; k <= 6; k++)
            f.box(u + k * 0.2, 8.06, 1.05, 0.036, 1.2, 0.043, '#806844')
        }
      }
    }
    for (let u of [-4.86, 4.86, -1.52, 1.52]) {
      f.box(u, 5.76, 0.54, Math.abs(u) > 4 ? 0.74 : 0.42, 11.6, 1.04, edge)
      f.box(u, 11.62, 0.52, 0.92, 0.4, 1.33, stone)
    }
    for (let v of [3.77, 11.49, 14.51])
      f.box(0, v, 0.53, 42.47, 0.23, 1.28, edge)
    if (s < 0) continue
    for (let u of [-1, 1])
      for (let i = 0; i < 13; i++)
        f.box(
          u * (10.12 + i * 0.365),
          0.08 + i * 0.195,
          1.09,
          0.38,
          0.32 + i * 0.39,
          2.13,
          edge,
        )
  }
  b.cyl(53.2, y + 0.005, 39.3, 6.7, 0.19, '#b77658')
  const shrub = new T.IcosahedronGeometry(1, 1)
  for (let r of [8.4, 12.5, 16.6]) {
    for (let i = -35; i <= 35; i++) {
      const t = i * 0.033,
        a = 53.2 + r * cos(t),
        c = 39.3 + r * sin(t)
      const H = ground(a, c)
      b.box(a, H - 0.16, c, 0.56, 0.73, 0.93, '#9b8a72', -t)
      b.shape(
        shrub,
        a,
        H + 0.18,
        c,
        0.73,
        0.33,
        0.57,
        ['#7a8d3d', '#778e50', '#a1ae57', '#63783d'][Math.abs(i % 4)],
        -t,
      )
    }
  }
  for (let u of [-2.7, 2.7]) {
    b.box(57.72, y + 0.52, 39.3 + u, 0.46, 0.095, 2.18, '#805439')
    for (let sign of [-1, 1])
      b.box(57.72, y + 0.3, 39.3 + u + sign * 0.84, 0.29, 0.44, 0.093, ink)
  }
}
export function kellogg(b, o) {
  const y = o.base
  b.box(14.74, y + 2.62, 135.48, 22.42, 11.68, 15.54, '#cbb597')
  b.box(14.74, y + 8.57, 135.48, 22.9, 0.34, 16.13, edge)
  const f = facade(b, 14.74, y, 127.62, PI)
  for (let u of [-10.87, -3, 2.98, 10.88])
    f.box(u, 4, 0.16, 0.56, 8.92, 0.43, edge)
  for (let u of [-7, 7]) {
    f.box(u, 2.49, 0.28, 2.58, 5.29, 0.31, edge)
    f.box(u, 2.17, 0.46, 2.07, 4.64, 0.19, '#433529')
    for (let k of [-1, 1])
      f.box(u + k * 0.44, 2.21, 0.583, 0.78, 3.93, 0.06, '#374449')
    f.box(u, 4.93, 0.62, 2.89, 0.19, 1.09, stone)
  }
  // Round clock and projecting cap on the north approach.
  const disk = new T.CylinderGeometry(1, 1, 1, 48)
  b.shape(
    disk,
    ...f.pt(0, 5.12, 0.17),
    1.49,
    0.24,
    1.49,
    '#eee9d9',
    0,
    0,
    PI / 2,
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    b.box(
      ...f.pt(1.24 * sin(a), 5.12 + 1.24 * cos(a), 0.303),
      0.086,
      0.22,
      0.065,
      ink,
      PI,
      a,
    )
  }
  for (let a of [-1.1, 2.65])
    b.box(
      ...f.pt(0.47 * sin(a), 5.12 + 0.47 * cos(a), 0.37),
      0.079,
      1.17,
      0.061,
      ink,
      PI,
      -a,
    )
  f.box(0, 8.02, 0.27, 22.87, 0.2, 0.64, edge)
  for (let i of [-1, 1]) {
    const side = facade(b, 14.74 + i * 11.25, y, 135.48, (i * PI) / 2)
    for (let k = -2; k <= 2; k++) {
      side.box(k * 3.12, 5.25, 0.115, 1.24, 2.17, 0.33, edge)
      side.box(k * 3.12, 5.24, 0.297, 1.05, 1.91, 0.112, '#374449')
    }
  }
}

export function campusEntrances(b, ground, sign) {
  mallArcade(b)
  northSteps(b, ground)
  const f = facade(b, 8.5, ground(8.5, -34.67), -34.66, 0)
  f.box(0, 3.49, -0.33, 12.14, 0.29, 1.98, edge)
  f.box(0, 1.49, -0.71, 11.21, 3.64, 0.69, ink)
  for (let i = -3; i <= 3; i++) {
    f.box(i * 1.51, 1.6, -0.31, 1.38, 3.11, 0.17, '#315565')
    f.box(i * 1.51, 1.46, -0.21, 0.046, 2.98, 0.09, edge)
  }
  for (let i of [-1, 1]) f.box(i * 5.7, 1.57, 0.32, 0.41, 3.69, 0.5, edge)
  sign(
    8.5,
    -33.94,
    3.72,
    11.5,
    'BAXTER HALL   ·   RAMO AUDITORIUM',
    0,
    '#404542',
    '#f4e6cb',
    0.746,
  )
  sign(
    54.48,
    39.27,
    4.31,
    9.76,
    'SHERMAN FAIRCHILD LIBRARY',
    PI / 2,
    '#a29172',
    '#2d251f',
    0.73,
  )
  // California Avenue garage is below North Field. Only its headwall,
  // mouth and descending retaining walls stand above the turf.
  garageFront(b, ground)
  const garage = facade(b, -64, ground(-64, 402), 402, PI / 2)
  garage.box(0, 1.12, 0, 11.88, 3.15, 0.88, '#a1907a')
  garage.box(0, 0.79, 0.456, 9.21, 2.87, 0.135, '#242526')
  garage.box(0, 2.64, 0.62, 11.98, 0.24, 1.36, stone)
  for (let s of [-1, 1]) {
    garage.box(s * 5.74, 1.13, 4.1, 0.47, 3.3, 8.7, '#a89b88')
    garage.box(s * 5.74, 2.77, 4.1, 0.56, 0.16, 8.7, edge)
    garage.box(s * 4.47, 0.78, 0.62, 0.13, 2.87, 0.14, '#f3b23b')
  }
  sign(
    -63.15,
    402,
    2.87,
    10.32,
    'P3   CALIFORNIA PARKING STRUCTURE',
    PI / 2,
    '#776857',
    '#f3efe5',
    0.74,
  )
}
