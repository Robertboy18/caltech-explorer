import { crossVault, capital, pendant } from './cloister'
import { wallLight } from './houseGalleries'
import { parkedBike } from '../grounds/parkedBike'
import { corbel, rearDoor } from './housePortals'

// L-shaped public passage around the east end of Ricketts. The steps in
// the outline are the door reveals in Facilities path polygon 1711.
const eastFace = 265.65,
  shaft = 106.89,
  side = 0.73,
  opening = 0.57,
  spring = 2.21
export function rickettsOpen(x, z, h) {
  if (x < 256.18 || z < 105.31 || z > rearDoor.z) return false
  if (z >= 117.31) return eastGalleryOpen(x, z, h)
  if (x <= 256.74) return z > 106.31 && z < 108.14 && h < 2.675
  if (x >= 265.07) {
    const u = Math.abs(Math.abs(z - shaft) - side)
    return u < opening && h < spring + Math.sqrt(opening * opening - u * u)
  }
  return h < 3.26 && (x >= 261.98 || z < 108.42)
}

// Canopy centers and heights estimated from B23 and the east walk.
// Keep the long central strip of lawn open.
export const eastGrove = [
  [273.62, 118.87, 3, 9.98, 0.84],
  [271.47, 132.75, 3, 5.91, 0.77],
  [289.42, 127.46, 0, 14.63, 1.28],
  [276.24, 101.02, 3, 7.61, 0.94],
]
const plaster = '#f6eedb',
  rim = '#dfceb0',
  shade = '#b49c78',
  beam = '#75533e'
const inner = 262.53,
  outer = 265.2,
  top = 117.87,
  turn = 135.28,
  rear = rearDoor.z
const spacing = (turn - top) / 6,
  pier = 0.208
const springing = 2.764,
  lift = 1.073,
  span = spacing / 2 - pier
const col = 265.49,
  bay = 3.3
const lip = turn + pier,
  depth = (rear - lip) / 2,
  cornerCenter = (inner + col + pier) / 2,
  cornerWidth = (col + pier - inner) / 2
function under(a, b, h) {
  const u = Math.min(Math.abs(a), Math.abs(b))
  return u < 1 && h < springing + lift * Math.sqrt(1 - u * u)
}
function eastGalleryOpen(x, z, h) {
  if (z < top) return x > 263 && x < 264.86 && h < 2.574
  if (x <= inner) return false
  if (z < turn && (x < col || z < turn + pier - 0.536)) {
    const u = ((z - top) % spacing) - spacing / 2
    return under(u / span, x < outer ? (x - (inner + outer) / 2) / ((outer - inner) / 2) : 1, h)
  }
  if (x >= 271.23 && z >= 135.71 && z < 137.49) return h < 2.65
  if (x >= 271.88) return false
  // The corner is open below both vaults, except for the carved post.
  if (z < lip && Math.abs(x - col) < pier) return false
  const v = z > lip ? (z - (lip + rear) / 2) / depth : 1
  if (x < col + pier) return under((x - cornerCenter) / cornerWidth, v, h)
  const u = ((x - col) % bay) - bay / 2
  return under(u / (bay / 2 - pier), v, h)
}

// B23 has a ridge near x=262.35 and eave returns one metre beyond the
// footprint. Heights are already in the world's vertical datum.
const ridge = 262.35,
  edge = 267.18,
  soffitStart = 265.535,
  soffit = 7.067 - 0.25 * (edge - ridge) - 0.222
export function eastRoof(x, z) {
  if (x >= 260.14 && x < edge && z > 104.51 && z <= 135.18)
    return 7.067 - 0.25 * Math.abs(x - ridge)
}
export function eastEave(x, z, y) {
  const h = eastRoof(x, z)
  return h != null && y >= (x >= soffitStart ? soffit : h - 0.234) && y < h + 0.45
}
function roof(b, y) {
  for (const [a, c] of [
    [260.14, ridge],
    [ridge, edge],
  ]) {
    const h = eastRoof(a, 106),
      H = 7.067 - 0.25 * Math.abs(c - ridge)
    b.box(
      (a + c) / 2,
      (h + H) / 2 - 0.077,
      119.845,
      Math.hypot(H - h, c - a),
      0.163,
      30.67,
      '#9d4f2d',
      0,
      Math.atan2(H - h, c - a),
    )
    for (const z of [104.72, 135.115])
      b.quad([a, 5.82, z], [c, 5.82, z], [c, H, z], [a, h, z], plaster)
  }
  b.box(ridge, 7.09, 119.845, 0.196, 0.127, 30.67, '#9f5031')
  b.box((edge + soffitStart) / 2, soffit + 0.0655, 119.845, edge - soffitStart, 0.131, 30.67, rim)
  b.box(265.665, y + 7.244, 119.846, 0.283, 0.098, 30.32, rim)
}

function twinArch(b, y) {
  const x = 265.07,
    outside = eastFace
  for (const s of [-1, 1]) {
    const v = shaft + s * side
    for (let i = 0; i < 14; i++) {
      const p = (j) => [
        v + opening * Math.cos((j * Math.PI) / 14),
        y + spring + opening * Math.sin((j * Math.PI) / 14),
      ]
      const [z, h] = p(i),
        [Z, H] = p(i + 1)
      b.quad([x, h, z], [x, H, Z], [outside, H, Z], [outside, h, z], rim)
      for (const X of [x, outside])
        b.quad([X, h, z], [X, H, Z], [X, y + 3.636, Z], [X, y + 3.636, z], plaster)
    }
    b.box(265.356, y + spring - 0.03, shaft + s * 1.29, 0.65, 0.118, 0.239, rim)
  }
  b.box(
    (x + outside) / 2,
    y + (spring + 3.636) / 2,
    shaft,
    outside - x,
    3.636 - spring,
    2 * (side - opening),
    plaster,
  )
  b.box(265.356, y - 0.068, shaft, 0.429, 0.927, 0.309, rim)
  b.cyl(265.356, y + 0.414, shaft, 0.161, 0.082, shade)
  b.cyl(265.356, y + 1.25, shaft, 0.112, 1.632, rim)
  b.cyl(265.356, y + 2.013, shaft, 0.139, 0.131, shade)
  b.box(265.356, y + spring - 0.092, shaft, 0.434, 0.21, 0.316, rim)
}

function corner(b, y, windowBay) {
  const wall = (a, c, A, C, low = -0.647, high = 3.636, color = plaster) =>
    b.box((a + A) / 2, y + (low + high) / 2, (c + C) / 2, A - a, high - low, C - c, color)
  // From the timber gallery, square pavers wrap right into a taller,
  // enclosed corner. The east exits and the two window reveals are deep.
  const left = 256.18,
    front = 104.76
  wall(left, front, 256.74, 106.31)
  wall(left, 108.14, 256.74, 108.42)
  wall(left, 106.31, 256.74, 108.14, 2.675)
  wall(left - 0.038, 106.31, 256.78, 108.14, 2.675, 2.764, rim)
  for (const z of [106.31, 108.14])
    wall(left - 0.028, z - 0.034, 256.78, z + 0.034, -0.425, 2.675, rim)
  wall(256.74, front, 258.061, 105.31)
  wall(259.38, front, 262.15, 105.31)
  wall(263.37, front, eastFace, 105.31)
  for (const [a, c] of [
    [258.061, 259.38],
    [262.15, 263.37],
  ]) {
    wall(a, front, c, 105.31, -0.425, 1.074)
    wall(a, front, c, 105.31, 2.65)
    wall(a, front - 0.037, c, 105.384, 1.016, 1.115, rim)
  }
  wall(left, front, eastFace, 105.31, 3.636, 7.458)
  wall(left, 105.31, 256.74, 108.674, 3.636, 7.458)
  wall(256.74, 108.42, 261.98, 108.66)
  wall(261.66, 108.42, 261.98, 117.36)
  wall(265.07, 105.31, eastFace, 105.59)
  twinArch(b, y)
  wall(265.07, 108.19, eastFace, 110.16)
  wall(265.07, 111.43, eastFace, 114.03)
  wall(265.07, 115.3, eastFace, 117.31)
  for (const z of [110.16, 114.03]) {
    wall(265.07, z, eastFace, z + 1.27, -0.68, 1.107)
    wall(265.07, z, eastFace, z + 1.27, 2.662)
    wall(265.02, z, eastFace + 0.05, z + 1.27, 1.043, 1.154, rim)
  }
  // Return around the opening to the southern arcade.
  wall(261.77, 117.31, 263, top)
  wall(264.86, 117.31, 265.718, top)
  wall(263, 117.31, 264.86, top, 2.574)
  wall(265.052, 105.31, 265.65, 117.31, 3.636, 7.454)
  for (const x of [257.805, 261.1, 264.26]) windowBay(b, x, y + 5.747, front, -1, 1.34)
  // Red-brown deck boards over white cross beams.
  wall(256.74, 105.31, 265.07, 108.421, 3.487, 3.598, '#714b38')
  wall(261.98, 108.42, 265.07, 117.31, 3.487, 3.598, '#714b38')
  for (let i = 0; i < 5; i++)
    b.box(256.94 + i * 1.521, y + 3.378, 106.864, 0.148, 0.224, 3.161, rim)
  for (let i = 0; i < 6; i++) b.box(263.526, y + 3.378, 108.54 + i * 1.67, 3.111, 0.224, 0.154, rim)
  b.box(263.53, y + 3.38, 106.885, 4.357, 0.218, 0.145, rim, -Math.PI / 4)
  for (let i = 0; i < 43; i++)
    b.box(256.871 + i * 0.192, y + 3.477, 106.867, 0.011, 0.024, 3.11, '#4a3022')
  for (let i = 0; i < 46; i++)
    b.box(263.529, y + 3.479, 108.563 + i * 0.191, 3.09, 0.023, 0.012, '#4a3022')
  for (const [x, z] of [
    [260.85, 106.866],
    [263.53, 112.74],
  ])
    pendant(b, x, y + 3.474, z, 0.236)
  // High clerestory windows on the residential wall.
  for (const z of [110.27, 114.77]) {
    b.box(261.998, y + 2.28, z, 0.055, 0.949, 1.24, rim)
    b.box(262.032, y + 2.28, z, 0.066, 0.698, 1.01, '#36424a')
    b.box(262.077, y + 2.28, z, 0.063, 0.719, 0.052, beam)
  }
}

function column(b, x, y, z, ground) {
  const floor = ground(x, z)
  b.box(x, floor + 0.012, z, 0.501, 0.169, 0.485, rim)
  b.cyl(x, floor + 0.124, z, 0.22, 0.072, shade)
  b.cyl(x, floor + 0.181, z, 0.192, 0.047, rim)
  const neck = y + springing - 0.38
  b.cyl(x, (neck + floor + 0.181) / 2, z, 0.163, neck - floor - 0.155, rim)
  capital(b, x, y + springing, z)
}

function bicycleRow(b, ground) {
  // Separate the rack contacts so the gaps between them stay open.
  const ink = '#303132'
  for (let j = 0; j < 9; j++) {
    const z = 119.857 + j * 1.482,
      x = 263.066,
      y = ground(x, z)
    for (const s of [-1, 1]) b.cyl(x + s * 0.351, y + 0.252, z, 0.026, 0.579, ink)
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) * Math.PI) / 12
      b.box(
        x + 0.351 * Math.cos(a),
        y + 0.532 + 0.351 * Math.sin(a),
        z,
        0.105,
        0.048,
        0.052,
        ink,
        0,
        a + Math.PI / 2,
      )
    }
    b.contacts?.box(x, z, 0.754, 0.057, 0, y - 0.058, y + 0.913)
  }
  const x = 263.22,
    z = 130.915,
    y = ground(x, z),
    angle = -0.865
  parkedBike(b, x, y, z, '#626765', angle)
  b.contacts?.box(x, z, 1.81, 0.38, angle, y, y + 1.106)
  b.contacts?.box(
    x + 0.27 * Math.cos(angle),
    z - 0.27 * Math.sin(angle),
    0.04,
    0.55,
    angle,
    y + 1.039,
    y + 1.081,
  )
}

function vaultWalk(b, y, ground) {
  const floor = y + springing,
    cap = y + 3.983
  const mid = (inner + outer) / 2,
    w = (outer - inner) / 2
  const extrude = (p, q, x, z) => {
    const away = ([a, h, c]) => [a + x, h, c + z]
    const A = away(p),
      B = away(q)
    b.quad(p, q, B, A, rim, 0.82)
    b.quad(A, B, [B[0], cap, B[2]], [A[0], cap, A[2]], plaster, 0.89)
  }
  for (let i = 0; i < 6; i++) {
    const z = top + (i + 0.5) * spacing
    crossVault(b, mid, floor, z, w, span, lift, (s, A, B, C, D) => {
      if (s > 0) extrude(C, D, 0.544, 0)
      const end = z + (s * spacing) / 2 + (i === 5 && s > 0 ? pier : 0)
      b.quad(A, B, [B[0], B[1], end], [A[0], A[1], end], rim)
    })
    b.box(265.447, y + 5.68, z, 0.564, 3.454, spacing, plaster)
  }
  for (let i = 0; i <= 6; i++) {
    const z = top + i * spacing
    if (i) column(b, col, y, z, ground)
    b.box(265.459, (floor + cap) / 2, z, 0.576, cap - floor, pier * 2, plaster)
    corbel(b, inner + 0.097, floor, z, 1)
  }
  b.box(inner - 0.125, y + 1.93, 127.85, 0.251, 5.35, 19.97, plaster)
  for (const z of [119.39, 125.12, 130.96, 133.87, 136.75]) {
    b.box(inner + 0.017, y + 2.284, z, 0.08, 0.82, 0.962, rim)
    b.box(inner + 0.052, y + 2.284, z, 0.081, 0.661, 0.751, '#393d38')
    b.box(inner + 0.112, y + 2.284, z, 0.049, 0.65, 0.052, beam)
    b.box(inner + 0.112, y + 2.284, z, 0.048, 0.05, 0.75, beam)
  }
  for (const z of [122.23, 128.04]) wallLight(b, inner + 0.025, y + 2.227, z, Math.PI / 2)
  bicycleRow(b, ground)
  // The return to the walk by the east lawn. A large open corner lets a
  // rider turn clear of the last rack and of the post between the two bays.
  crossVault(b, cornerCenter, floor, (lip + rear) / 2, cornerWidth, depth, lift)
  for (let i = 0; i < 2; i++) {
    const x = col + (i + 0.5) * bay
    crossVault(b, x, floor, (lip + rear) / 2, bay / 2 - pier, depth, lift, (s, A, B, C, D) => {
      if (s < 0) extrude(A, B, 0, -0.536)
      if (s > 0 && i === 0)
        b.quad(C, D, [D[0] + pier * 2, D[1], D[2]], [C[0] + pier * 2, C[1], C[2]], rim)
    })
    if (!i) column(b, col + bay, y, turn, ground)
    b.box(col + (i + 1) * bay, (floor + cap) / 2, turn, 0.416, cap - floor, 0.533, plaster)
  }
  b.box(267.46, y + 1.58, rear + 0.109, 9.886, 4.68, 0.221, plaster)
  b.box(269, y + 5.99, turn, 6.836, 4.024, 0.604, plaster)
  b.box(268.824, y + 7.9, 134.97, 7.564, 0.223, 1.083, '#aa5730')
  b.box(264.042, y + 2.08, rear - 0.019, 1.059, 1.18, 0.08, rim)
  b.box(264.042, y + 2.08, rear - 0.072, 0.898, 0.999, 0.06, '#394036')
  for (const s of [-1, 1]) {
    b.box(264.042 + s * 0.156, y + 2.08, rear - 0.114, 0.036, 0.998, 0.057, beam)
    b.box(264.042, y + 2.08 + s * 0.164, rear - 0.114, 0.887, 0.04, 0.056, beam)
  }
  wallLight(b, 265.12, y + 1.885, rear - 0.024, Math.PI)
  // Residential door faces the courtyard, with the through opening on
  // its left. The inner edge of the dark frame remains flush with the wall.
  b.box(rearDoor.x, y + 1.166, rear - 0.061, 1.901, 2.94, 0.137, '#3c2a23')
  for (const s of [-1, 1]) {
    b.box(rearDoor.x + s * 0.425, y + 1.155, rear - 0.123, 0.821, 2.764, 0.077, '#54302a')
    for (let j = 0; j < 4; j++)
      b.box(
        rearDoor.x + s * 0.425,
        y + 0.205 + j * 0.657,
        rear - 0.179,
        0.678,
        0.534,
        0.083,
        '#432b22',
      )
  }
}

export function rickettsGallery(b, o, ground, windowBay, southWindow) {
  const y = o.base
  const start = b.count
  corner(b, y, windowBay)
  vaultWalk(b, y, ground)
  b.uplight(
    start,
    (x, h, z, red) =>
      red *
      (0.013 +
        0.237 /
          (1 +
            0.47 * (x - 263.37) ** 2 +
            0.341 * (h - y - 2.71) ** 2 +
            0.388 *
              Math.min(
                (z - 106.916) ** 2,
                (z - 112.74) ** 2,
                (z - 122.52) ** 2,
                (z - 131.62) ** 2,
              ))),
  )
  // East wall above the vaulted walk and the side return beyond its door.
  for (const z of [106.67, 109.982, 113.294, 116.606, 119.918, 123.23, 126.542, 129.854, 133.166]) {
    southWindow((u, v, w, h, d, D, c) => b.box(265.747 + d, v, u, D, h, w, c), z, y + 5.702, 1.38)
  }
  b.box(265.372, y + 5.49, 117.578, 0.671, 4.106, 0.669, plaster)
  b.box(265.489, y + 2.844, 117.679, 0.496, 0.689, 0.381, rim)
  b.box(272.155, y + 1.437, 135.336, 0.55, 4.97, 0.748, plaster)
  b.box(271.827, y + 1.441, 141.06, 1.199, 5.247, 7.14, plaster)
  b.box(271.827, y + 3.242, 136.6, 1.199, 1.184, 1.78, plaster)
  b.box(271.827, y + 5.91, 139.81, 1.199, 4.19, 9.665, plaster)
  for (const z of [136.534, 139.847, 143.15]) {
    southWindow((u, v, w, h, d, D, c) => b.box(272.428 + d, v, u, D, h, w, c), z, y + 5.876, 1.45)
    if (z > 138)
      southWindow((u, v, w, h, d, D, c) => b.box(272.428 + d, v, u, D, h, w, c), z, y + 1.93, 1.45)
  }
  roof(b, y)
}
