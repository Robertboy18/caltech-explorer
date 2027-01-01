import { calderRelief } from '../world/chemistry/calderRelief'
import { clockNumerals } from '../world/throop/throopClock'
import { facade, tower, turret, plaster, trim, ledge, inset, reveal, tile, sides } from './masonry'

const { PI, sin, cos, atan2, hypot } = Math
const end = 30.94,
  depth = 9.48,
  front = 11.09
const gable = 6.34,
  wing = 19.13

// The long bands of small sash above the tall windows differ on opposite
// sides. The grade fell away to the orchard and exposed the basement.
function wings(b) {
  b.box(0, 3.38, 0, 2 * end, 14.64, 2 * depth, plaster)
  for (const s of sides) {
    const west = facade(b, s * wing, depth)
    west.cornice(0, 10.51, 17.2, 0.55)
    west.block(0, 7.49, 0.078, 17, 0.17, 0.28, ledge)
    west.block(0, 1.31, 0.22, 17, 0.29, 0.62, trim)
    for (let j = -3; j <= 3; j++) west.light(j * 2.39, 7.85, 1.86, 1.98, 3, 3)
    for (const u of [-4.76, 0, 4.76]) {
      west.light(u, 1.74, 2.23, 4.15, 3, 5, 'rail')
      west.block(u, 0.608, 0.043, 2.38, 0.59, 0.16, reveal)
      for (let j = -4; j <= 4; j++)
        west.block(u + j * 0.248, 0.628, 0.17, 0.071, 0.69, 0.104, ledge)
    }
    const east = facade(b, s * wing, -depth, PI)
    east.cornice(0, 10.48, 17.2, 0.54)
    for (const [y, h] of [
      [-3.34, 2.94],
      [0.71, 3.87],
      [6.45, 2.5],
    ]) {
      east.block(0, y - 0.16, 0.045, 17, 0.21, 0.32, ledge)
      for (let j = -3; j <= 3; j++) east.light(j * 2.36, y, 1.66, h, 3, 4)
    }
    // Projecting corner piers and the slotted end walls under the tile ridge.
    for (const side of sides) {
      const f = facade(b, s * 29.18, side * 10.05, side > 0 ? 0 : PI)
      f.block(0, 3.825, -0.53, 3.54, 15.53, 1.09, plaster)
      f.cornice(0, 11.51, 3.58, 0.37)
      f.light(0, 4.01, 0.73, 1.75, 1, 3)
      f.quatrefoil(0, 9, 0.91)
      if (side < 0) f.light(0, -2.41, 0.79, 1.91, 1, 3)
    }
    const edge = facade(b, s * end, 0, (s * PI) / 2)
    for (const d of sides) {
      b.triangle(edge.at(0, 15.31), edge.at(0, 10.6), edge.at(d * (depth + 0.24), 10.6), plaster)
      b.beam(edge.at(0, 15.28), edge.at(d * (depth + 0.24), 10.71), 0.22, trim)
    }
    edge.quatrefoil(0, 11.8, 0.83)
    for (const u of [-4.74, -2.37, 0, 2.37, 4.74]) edge.light(u, 6.64, 1.69, 2.42, 3, 3)
  }
}

function roof(b) {
  const ridge = 14.98,
    eave = 10.73,
    run = 9.73
  const slope = atan2(ridge - eave, run),
    along = hypot(ridge - eave, run)
  for (const side of sides) {
    const ceiling = side * slope
    const plane = (x, w, distance, thickness, length, col, h = 0) => {
      const z = side * distance * cos(slope)
      const y = ridge - distance * sin(slope) + h
      b.box(x, y, z, w, thickness, length, col, 0, 0, ceiling)
    }
    plane(0, 61.47, along / 2, 0.22, along, tile)
    for (const s of sides) {
      for (let j = 0; j < 118; j++) {
        const x = s * (6.3 + 0.207 * j)
        plane(x, 0.087, along / 2, 0.071, along, j % 4 === 1 ? '#c26441' : '#b25a38', 0.127)
      }
      // Raised glazed lights in two banks on the east slope, visible in
      // both the orchard photograph and the 1957 Facilities aerial.
      if (side < 0)
        for (let i = 0; i < 5; i++) {
          const x = s * (8.42 + i * 4.76)
          plane(x, 4.16, 3.67, 0.184, 3, ledge, 0.21)
          plane(x, 3.9, 3.67, 0.1, 2.68, '#596e75', 0.376)
          for (let j = -2; j <= 2; j++) plane(x + j * 0.736, 0.063, 3.67, 0.076, 2.7, trim, 0.461)
          for (const q of [-1, 0, 1]) plane(x, 4, 3.67 + q * 1.33, 0.06, 0.059, trim, 0.454)
        }
    }
    for (let j = 1; j <= 24; j++) plane(0, 61.59, (j * along) / 24, 0.041, 0.067, '#883b29', 0.109)
  }
  b.box(0, ridge + 0.151, 0, 61.72, 0.213, 0.36, '#c2673c')
}

// Three broad arches below a curved pediment. The stepped profile is
// taken from the architect's elevation. Depth and returns are estimates.
function parapet(b, f) {
  f.block(0, 10.26, -0.81, 2 * gable, 3.13, 1.62, plaster)
  const outline = [
    [0, 15.17],
    [0.66, 15.09],
    [1.44, 14.88],
    [2.33, 14.45],
    [2.33, 14.16],
    [2.63, 14.16],
    [3.33, 13.59],
    [3.81, 13.59],
    [4.27, 13.24],
    [4.84, 13.04],
    [5.28, 13.01],
    [gable, 13.01],
  ]
  for (const s of sides) {
    for (let i = 0; i < outline.length - 1; i++) {
      const [x, y] = outline[i],
        [X, Y] = outline[i + 1]
      const width = s * x,
        edge = s * X
      for (const d of [0, -1.62])
        b.quad(
          f.at(width, 11.8, d),
          f.at(edge, 11.8, d),
          f.at(edge, Y, d),
          f.at(width, y, d),
          plaster,
        )
      b.quad(f.at(width, y), f.at(edge, Y), f.at(edge, Y, -1.62), f.at(width, y, -1.62), plaster)
      b.beam(f.at(width, y, 0.059), f.at(edge, Y, 0.059), 0.17, trim, 0.29)
      b.beam(f.at(width, y - 0.17, 0.035), f.at(edge, Y - 0.17, 0.035), 0.082, ledge, 0.149)
    }
  }
}
function entrance(b, clock) {
  const f = facade(b, 0, front)
  const spring = 5.725,
    r = 1.72,
    spacing = 4.05
  f.block(0, 1.29, -0.42, 2 * gable, 0.32, 2.57, ledge)
  for (const u of [-spacing, 0, spacing]) {
    f.arch(u, spring, r, 8.855, 1.63)
    calderRelief(b, Math.round(u / spacing) + 1, u, spring, front + 0.012, r, 0)
    // A shaded recess, timber doors, divided transom and an arched fanlight.
    f.block(u, 4.47, -1.563, spacing, 6.2, 0.141, '#67523f')
    const door = facade(b, u, depth + 0.14)
    door.light(0, 1.56, 2.57, 3.95, 4, 4, 'door')
    for (const s of sides) {
      door.block(s * 0.61, 2.79, 0.158, 1.164, 2.52, 0.127, '#483022')
      door.block(s * 0.61, 3.06, 0.225, 0.898, 1.43, 0.047, '#293635')
      door.block(s * 0.61, 2.03, 0.233, 0.883, 0.352, 0.039, reveal)
      door.block(s * 0.22, 2.52, 0.29, 0.064, 0.454, 0.058, '#dea759')
    }
    for (let j = 0; j < 16; j++) {
      const edge = (i) =>
        door.at(1.28 * cos((i * PI) / 16), spring + 1.22 * sin((i * PI) / 16), 0.07)
      b.triangle(edge(j), edge(j + 1), door.at(0, spring, 0.07), '#292f2b')
      if (j % 4 === 0) b.beam(edge(j), door.at(0, spring, 0.09), 0.057, inset)
    }
  }
  for (const s of sides)
    for (const outside of [false, true]) {
      const width = outside ? gable - spacing - r : spacing - 2 * r
      const x = s * (outside ? gable - width / 2 : spacing / 2)
      f.block(x, 5.09, -0.805, width, 7.65, 1.61, plaster)
      f.block(x, 3.46, 0.087, 0.522, 3.59, 0.3, trim)
      f.block(x, 1.759, 0.168, 0.795, 0.69, 0.51, ledge)
      f.block(x, 2.146, 0.153, 0.806, 0.125, 0.49, trim)
      f.block(x, 5.37, 0.134, 0.766, 0.436, 0.455, ledge)
      f.block(x, 5.645, 0.141, 0.834, 0.16, 0.54, trim)
      b.oval(...f.at(x, 5.193, 0.35), 0.132, 0.22, 0.12, trim)
    }
  f.cornice(0, 8.887, 12.66, 0.485)
  parapet(b, f)
  f.light(0, 9.16, 1.57, 2.58, 3, 3)
  for (const s of sides) {
    f.block(s * 1.19, 10.42, 0.141, 0.321, 2.74, 0.435, trim)
    f.block(s * 1.19, 11.74, 0.113, 0.547, 0.229, 0.491, ledge)
    b.beam(f.at(s * 1.69, 11.987, 0.14), f.at(s * 0.317, 12.44, 0.14), 0.17, trim, 0.53)
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 24
      f.block(
        s * (1.56 + 0.49 * (1 - cos(a))),
        9.214 + 0.792 * (1 - sin(a)),
        0.16,
        0.135,
        0.184,
        0.257,
        trim,
        a * s,
      )
    }
  }
  f.block(0, 11.89, 0.11, 3.32, 0.149, 0.458, trim)
  b.oval(0, 12.17, front + 0.196, 0.27, 0.35, 0.187, ledge)
  if (clock) {
    const y = 13.602
    clockNumerals(b.quad, (u, v) => f.at(u, y + v, 0.053), 0.867)
    const hand = (a, d) =>
      b.beam(f.at(0, y, 0.115), f.at(d * sin(a), y + d * cos(a), 0.115), 0.083, '#382a1e')
    hand(-0.97, 0.517)
    hand(1.04, 0.73)
    b.oval(...f.at(0, y, 0.168), 0.111, 0.111, 0.084, inset)
  }
  for (let j = 0; j < 9; j++) {
    const height = (9 - j) * 0.16
    f.block(
      0,
      height / 2,
      1.01 + j * 0.351,
      13.78 + j * 0.781,
      height,
      0.392,
      j % 2 ? ledge : '#dec5a7',
    )
    f.block(0, height - 0.027, 1.209 + j * 0.351, 13.78 + j * 0.781, 0.062, 0.058, trim)
  }
}

export function hall(b, year) {
  wings(b)
  roof(b)
  entrance(b, year >= 1941)
  for (const s of sides) turret(b, s * 8.458, 10.779)
  const rear = facade(b, 0, -10.945, PI)
  rear.block(0, 3.95, -0.764, 12.7, 15.67, 1.528, plaster)
  parapet(b, rear)
  for (const height of [0.67, 4.346, 8.13]) {
    for (let j = -2.5; j <= 2.5; j++) rear.light(j * 1.938, height, 1.344, 2.21, 3, 3)
    rear.block(0, height - 0.162, 0.121, 12.82, 0.23, 0.389, ledge)
  }
  rear.light(0, -3.7, 2.621, 3.428, 4, 4, 'door')
  for (const s of sides) {
    for (const x of [2.59, 4.731]) rear.light(s * x, -3.3, 1.536, 2.675, 3, 3)
    b.box(s * 8.458, -1.94, -10.037, 4.35, 3.99, 1.48, plaster)
    // Retaining walls at the end of each wing drop to the orchard.
    b.box(s * end, -1.946, 5.82, 0.481, 4.08, 8.15, ledge)
  }
  tower(b)
}
