import { oval } from './athletics'
import { neutralWash } from '../../engine/lighting'

// Survey offsets east and south from the middle of Fox Stanton. Use the
// same slight rotation as the lanes for equipment and contact geometry.
const [cx, cz, angle] = oval
const c = Math.cos(angle),
  s = Math.sin(angle)
function point(u, v) {
  return [cx + u * c - v * s, cz + u * s + v * c]
}

// The return clusters in USGS Los Angeles B23 are narrow near both 4 m
// and 14–15 m. The 2026 aerial shadows and Athletics view agree on these
// six locations. Other clusters in the southeast are broad tree crowns.
const lights = [
  [-61.15, -42.58, 15.3],
  [-6.56, -42.74, 15.3],
  [48.1, -42.88, 15.4],
  [-62.3, 45.35, 14.52],
  [-35.14, 45.04, 14.18],
  [19.19, 44.86, 14.26],
]
const banks = [
  [-3, -41.84],
  [7.65, -41.84],
  [36.85, -41.84],
]
const steel = '#727b7f',
  zinc = '#bbc1c3'
// The throwing cage: black knotted netting on bright galvanized poles
// (IOJObPpPlag at 77 and 108 s). The mesh size is an estimate.
const galvanized = '#c3c8ca',
  cord = '#1c2120',
  netMesh = 0.09
function tower(b, ground, u, v, height) {
  const [x, z] = point(u, v)
  const y = ground(x, z),
    top = y + height
  b.contacts.circle(x, z, 0.187, y - 0.2, top + 0.17)
  b.cyl(x, y + 0.18, z, 0.19, 0.48, '#91918b')
  b.cyl(x, y + height / 2, z, 0.112, height, steel)
  b.box(x, y + 3.83, z, 0.43, 0.99, 0.395, '#889599')
  b.box(x, top, z, 2.54, 0.089, 0.14, steel)
  // Three luminaires on a common crossbar. Tip the reflector faces
  // toward the straight and spread the outside pair across the field.
  const sign = v < 0 ? 1 : -1
  for (const i of [-1, 0, 1]) {
    const X = x + i * 0.985,
      Y = top - 0.31
    const yaw = (v < 0 ? 0 : Math.PI) + sign * i * 0.46
    const tilt = i ? 0.55 : 0.89
    b.box(X, top - 0.15, z, 0.061, 0.3, 0.09, steel)
    b.box(X, Y, z, 0.53, 0.38, 0.38, '#364149', yaw, 0, tilt)
    // Keep the luminous aperture even when the distant batch drops
    // the small housing. A single double-sided quad covers the lens.
    const lens = (dx, dy) => {
      const depth = 0.199 * Math.cos(tilt) + dy * Math.sin(tilt)
      return [
        X + Math.cos(yaw) * dx + Math.sin(yaw) * depth,
        Y - 0.199 * Math.sin(tilt) + dy * Math.cos(tilt),
        z - Math.sin(yaw) * dx + Math.cos(yaw) * depth,
      ]
    }
    const start = b.count
    b.quad(
      lens(-0.24, -0.165),
      lens(0.24, -0.165),
      lens(0.24, 0.165),
      lens(-0.24, 0.165),
      '#e6e8e1',
    )
    b.uplight(start, () => neutralWash(3.7))
  }
  // Stamp the two beams into the campus light map once. No dynamic
  // spotlights or shadow maps, including on phones.
  b.fixtures.push(
    [x, top, z + sign * 11, 23, 0.48],
    [x * 0.92 + cx * 0.08, top, z + sign * 32, 39, 0.34],
  )
}

// The west net wraps the throw circle on three sides. The chord endpoints
// follow the laser returns, including the flared, asymmetric opening.
const cage = [
  [-59.04, -1.01],
  [-62.41, -3.21],
  [-65.55, -3.08],
  [-67.86, -2.06],
  [-70.01, -0.05],
  [-69.81, 2.45],
  [-67.7, 4.29],
  [-65.52, 5.28],
  [-62.1, 5.37],
  [-58.5, 6.36],
]
function fence(b, ground, panel, points, h, net) {
  const tint = net ? galvanized : zinc
  let prev
  for (const [u, v] of points) {
    const [x, z] = point(u, v),
      y = ground(x, z)
    b.cyl(x, y + h / 2, z, net ? 0.062 : 0.031, h + 0.09, tint)
    if (net) b.cyl(x, y + 0.17, z, 0.12, 0.36, '#3b4142')
    if (prev) {
      const [X, Y, Z] = prev
      const len = Math.hypot(X - x, Z - z)
      const yaw = Math.atan2(z - Z, X - x)
      const midX = (X + x) / 2,
        midZ = (Z + z) / 2
      panel(x, z, X, Z, 0.033, h, h, net ? 1 / netMesh : 10, 0.033, net)
      b.contacts.box(midX, midZ, len + 0.09, 0.096, yaw, Math.min(y, Y) - 0.1, Math.max(y, Y) + h)
      for (const level of [h, 0.064]) {
        const r = net ? 0.022 : 0.038
        b.box(
          midX,
          level + (y + Y) / 2,
          midZ,
          Math.hypot(len, Y - y),
          r,
          r,
          net ? cord : tint,
          yaw,
          Math.atan2(Y - y, len),
        )
      }
    }
    prev = [x, y, z]
  }
}
function bleachers(b, ground, u, v) {
  const [x, z] = point(u, v)
  const yaw = -angle
  // The front plank is a seat. Leave room for the player to stand in
  // front of it, and keep the rear rows solid even on the sloping apron.
  b.bench(x, z, ground(x, z) + 0.43, 4.63, 0.38, yaw)
  for (let i = 0; i < 3; i++) {
    const [X, Z] = point(u, v - i * 0.61)
    const top = ground(x, z) + 0.43 + 0.223 * i
    b.box(X, top - 0.043, Z, 4.63, 0.086, 0.31, '#dbdee0', yaw)
    if (i) {
      b.contacts.box(X, Z, 4.61, 0.62, yaw, ground(X, Z) - 0.22, top)
      const [fx, fz] = point(u, v - i * 0.61 + 0.29)
      b.box(fx, top - 0.475, fz, 4.57, 0.054, 0.27, steel, yaw)
    }
    for (const j of [-1.85, 0, 1.85]) {
      const [x1, z1] = point(u + j, v - i * 0.61),
        base = ground(x1, z1) - 0.05
      b.box(x1, (base + top) / 2, z1, 0.075, top - base, 0.19, steel, yaw)
    }
  }
}
export function fieldEquipment(b, ground, panel) {
  for (const pole of lights) tower(b, ground, ...pole)
  fence(b, ground, panel, cage, 6.28, true)
  // Waist-high chain link, with openings off the drive. Gate positions
  // are estimates. Keep the entrance to the bleacher aisle open.
  for (const [u, end] of [
    [-78, -30],
    [-26, -9],
    [-5, 14],
    [18, 45],
    [50, 69],
  ]) {
    const n = Math.ceil((end - u) / 3.06)
    fence(
      b,
      ground,
      panel,
      Array.from({ length: n + 1 }, (_, i) => [u + ((end - u) * i) / n, -44.1]),
      1.01,
      false,
    )
  }
  for (const bank of banks) bleachers(b, ground, ...bank)
  // Covered pole vault landing, off the long jump pits on the south
  // side. The top of the B23 return patch is about .9 m above the run.
  const [x, z] = point(5.62, 54.98)
  const y = ground(x, z)
  b.contacts.box(x, z, 8.27, 6.58, -angle, y - 0.24, y + 0.91)
  b.box(x, y + 0.28, z, 8.48, 0.82, 6.83, '#445c76', -angle)
  b.box(x, y + 0.758, z, 8.38, 0.249, 6.69, '#c5c8ca', -angle)
  for (const i of [-1, 1]) {
    const [X, Z] = point(5.62, 54.98 + i * 2.43)
    b.box(X, y + 0.871, Z, 8.39, 0.03, 0.077, '#87929b', -angle)
  }
}

// Inferred trunk centres from B23 crowns and the 2026 aerial. Individual
// species in the side groves and the crown spreads are estimates. A fixed
// spread keeps this row out of the seeded sequence for other districts.
const crowns = [
  [-101, 49, 13],
  [-95, 45, 12],
  [-98, 55, 13],
  [-88, 53, 11],
  [-81, 55, 9],
  [-84, 27, 11],
  [-80, 31, 9.7],
  [-74, 49, 9.6],
  [-63, 57, 7.1],
  [-31, 59, 9],
  [36, 55, 19.8],
  [42, 52, 16],
  [50, 46, 16.5],
  [56, 46, 12.7],
  [63, 43, 13.9],
  [66, 49, 13.2],
  [74, 42, 14.6],
  [80, 46, 12.2],
  [85, 36, 13.7],
  [77, 32, 12],
  [86, 28, 11.7],
  [87, 19, 10.3],
  [93, 14, 10.8],
  [95, 6, 8.2],
  [94, -4, 10.3],
  [93, -14, 10.4],
  [89, -19, 13],
  [92, -26, 13.3],
  [96, -34, 17.6],
  [90, -37, 16.8],
  // Across the parking lot behind the finish. The driveway rejects
  // generic park planting here. Use the clusters beyond its far curb.
  [-104, 84, 18],
  [-96, 80, 17],
  [-85, 82, 16],
  [-82, 67, 11],
  [-73, 76, 12],
  [-61, 86, 14],
  [-52, 77, 8],
  [-44, 76, 9],
  [-31, 84, 13],
  [-24, 85, 15],
  [-15, 84, 15],
  [-7, 77, 13],
  [4, 69, 13],
  [5, 80, 20],
  [13, 84, 14],
  [21, 76, 18],
  [26, 85, 13],
  [29, 63, 12],
  [39, 66, 21],
  [49, 75, 11],
  [53, 66, 16],
  [57, 82, 14],
  [63, 67, 14],
  [71, 81, 15],
  [79, 66, 16],
  [86, 72, 10],
  [90, 67, 14],
  [99, 63, 13],
]
const palms = [
  [-71.2, 53.9, 24.8],
  [-61, 57.2, 19.9],
  [-48.4, 52.7, 25.9],
  [-47.7, 58, 27.2],
  [-40.7, 60, 26.6],
  [-37.7, 50.6, 23.9],
  [-33.9, 57.8, 22.8],
]
export function fieldPlanting(trees, shade) {
  for (const [list, kind] of [
    [palms, 1],
    [crowns, 0],
  ]) {
    for (const [u, v, h] of list) {
      const [x, z] = point(u, v)
      if (trees.some(([a, d, , size]) => size > 4 && Math.hypot(a - x, d - z) < 2.5)) continue
      const width = kind === 1 ? 0.66 : 1.02 + 0.098 * Math.sin(u)
      trees.push([x, z, kind, h, 0, 0, false, width])
      shade(x, z, h * (kind === 1 ? 0.135 : 0.53), '#33281583', '#34221929')
    }
  }
  for (const [u, v] of lights) shade(...point(u, v), 0.97, '#251f188c', '#291e152d')
  for (const [u, v] of banks)
    for (let dx = -1.72; dx < 2; dx += 0.87)
      shade(...point(u + dx, v - 0.55), 1.45, '#2d241554', '#2b24131a')
  for (const [u, v] of cage) shade(...point(u, v), 0.59, '#2b251579', '#3830212a')
}
