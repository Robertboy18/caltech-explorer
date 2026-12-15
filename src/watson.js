import * as T from 'three'
import { grasses, table } from './commons'
import { spray } from './waterForms'

// Caltech Facilities traces the pool but includes the terrace in the roof.
// Diagonal walls follow the aerial, brick coping and jet follow the photos at
// https://filming.caltech.edu/photos/outdoor-spaces-at-caltech/courtyards
const x = 89.5,
  z = -165.1
export const watsonTrees = [
  [82, -168],
  [87, -175.4],
  [96, -161.3],
  [95, -169.6],
  [92.35, -155.6],
]
const seats = [
  [77.5, -165.2],
  [80.1, -161.9],
  [82.5, -158.3],
]
export function openWatson(o) {
  if (o.p.length !== 32) return
  o.p = [
    ...o.p.slice(0, 7),
    [74, -166.33],
    [89.4, -181.73],
    [104.95, -166.18],
    [89.35, -150.58],
    [89.35, -143.57],
    ...o.p.slice(9),
  ]
}
export function watsonObstacle(u, v, h, pad) {
  if (u > 68 - pad && u < 90 + pad && v > -166.4 - pad && v < -143 + pad) {
    if (h >= 3.62 && h < 6.05 && u - v < 241 + pad) return true
    if (
      h < 3.62 &&
      ((u > 71.5 - pad &&
        u < 86.2 + pad &&
        v > -163 - pad &&
        v < -146.75 + pad &&
        u - v < 232 + pad) ||
        posts.some(
          ([a, c]) => Math.max(Math.abs(a - u), Math.abs(c - v)) < 0.37 + pad,
        ))
    )
      return true
  }
  if (u < 74 || u > 101 || v < -178 || v > -152) return false
  if (h < 0.32 && Math.hypot((u - x) * 1.16, v - z) < 5.94 + pad * 1.16)
    return true
  if (h < 2.8 && seats.some(([a, b]) => Math.hypot(a - u, b - v) < 1.25 + pad))
    return true
  return (
    h < 5 && watsonTrees.some(([a, b]) => Math.hypot(a - u, b - v) < 0.23 + pad)
  )
}
export function watsonPaving(c) {
  c.fillStyle = '#bc8265'
  c.beginPath()
  c.moveTo(72, -166.3)
  c.lineTo(89.4, -183.7)
  c.lineTo(107, -166.1)
  c.lineTo(89, -148.1)
  c.closePath()
  c.fill()
  c.fillStyle = '#d6ae91'
  c.fillRect(75, -166, 14, 9)
  c.fillStyle = '#966348'
  for (let i = 0; i < 24; i++) c.fillRect(75, -166 + i * 0.37, 14, 0.022)
}
export function watson(scene, b, ground) {
  const y = ground(x, z)
  lobby(b, ground, y)
  // Low clipped planting along the window bays. Leave the doors clear.
  for (const [a, c, angle, dir] of [
    [81.7, -174.03, 1, 1],
    [97.17, -173.95, -1, 1],
    [97.15, -158.38, 1, -1],
  ]) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const u = side * (2.1 + 0.76 * i)
        b.box(
          a + 0.707 * u + dir * angle * 1.54,
          y + 0.28,
          c - 0.707 * angle * u + dir * 1.54,
          0.81,
          0.59 + 0.06 * Math.cos(i * 4),
          1.02,
          i % 3 ? '#426032' : '#4e693b',
          (angle * Math.PI) / 4,
        )
      }
    }
  }
  for (const [u, v] of seats) {
    table(b, u, y, v)
    b.cyl(u, y + 1.41, v, 0.035, 2.82, '#302d29')
    b.shape(
      new T.ConeGeometry(1.62, 0.48, 8),
      u,
      y + 2.57,
      v,
      1,
      1,
      1,
      '#f4ebdb',
    )
  }
  // The measured basin is slightly oval. Keep the cap joints radial.
  const point = (a, r, h) => [
    x + 0.86 * r * Math.cos(a),
    y + h,
    z + r * Math.sin(a),
  ]
  const colors = ['#a35237', '#b96e51', '#9c513b', '#c78462']
  for (let i = 0; i < 144; i++) {
    const a = (i * Math.PI) / 72,
      d = a + Math.PI / 72
    const p = (r, h) => point(a, r, h),
      q = (r, h) => point(d, r, h)
    b.quad(
      [x, y + 0.075, z],
      q(5.36, 0.075),
      p(5.36, 0.075),
      [x, y + 0.075, z],
      '#799c91',
    )
    b.quad(
      p(5.36, 0.07),
      q(5.36, 0.07),
      q(5.36, 0.25),
      p(5.36, 0.25),
      '#483833',
    )
    b.quad(
      p(5.36, 0.25),
      q(5.36, 0.25),
      q(5.95, 0.25),
      p(5.95, 0.25),
      '#e4c7ad',
    )
    b.quad(
      p(5.95, 0.25),
      q(5.95, 0.25),
      q(5.95, -0.08),
      p(5.95, -0.08),
      colors[i % 4],
    )
    for (let j = 0; j < 3; j++) {
      const r = 5.37 + j * 0.195
      b.quad(
        p(r, 0.254),
        point(d - 0.002, r, 0.254),
        point(d - 0.002, r + 0.18, 0.254),
        p(r + 0.18, 0.254),
        colors[(i + 3 * j) % 4],
      )
    }
  }
  for (let i = 0; i < 6; i++)
    b.shape(
      new T.TorusGeometry(0.5 + i * 0.49, 0.021 - i * 0.003, 4, 40),
      x,
      y + 0.08,
      z,
      1,
      1,
      1,
      '#b0c9b6',
      0,
      0,
      Math.PI / 2,
    )
  b.cyl(x, y + 0.14, z, 0.099, 0.22, '#474340')
  spray(scene, y + 0.075, x, z, 0.55)
}

// The low southwest lobby occupies the missing corner of the mapped roof.
// Leave the sheltered walks along its north and east ends open to the court.
const posts = [
  [68.85, -143.98],
  [78.4, -143.98],
  [83.7, -143.98],
  [89, -143.98],
  [68.85, -153.65],
  [68.85, -159.8],
  [68.85, -166],
]
function lobby(b, ground, y) {
  const stone = '#d8cdb8',
    frame = '#34322e'
  const box = (x, h, z, ...args) => b.box(x, y + h, z, ...args)
  // Chamfer the court side so the fountain and terrace remain open to sky.
  const rim = [
    [68.4, -143.5],
    [89.5, -143.5],
    [89.5, -151.5],
    [74.6, -166.4],
    [68.4, -166.4],
  ]
  for (let i = 0; i < rim.length; i++) {
    const [x, z] = rim[i],
      [X, Z] = rim[(i + 1) % rim.length]
    const edge = (h) => [x, y + h, z],
      next = (h) => [X, y + h, Z]
    b.quad(edge(3.62), next(3.62), next(6), edge(6), stone)
    b.quad(edge(6), next(6), next(6.08), edge(6.08), '#bdb7aa')
    for (const h of [3.62, 6.08]) {
      const center = [76, y + h, -151]
      b.quad(edge(h), next(h), center, center, h === 3.62 ? '#947855' : stone)
    }
  }
  for (const [a, c] of posts) box(a, 1.61, c, 0.74, 4.1, 0.74, stone)
  // A continuous glass corner with bronze-framed paired leaves on each face.
  function wall(x, z, X, Z, door) {
    const length = Math.hypot(X - x, Z - z),
      a = Math.atan2(z - Z, X - x)
    const panel = (u, h, d, w, H, D, color) =>
      box(
        x + Math.cos(a) * u + Math.sin(a) * d,
        h,
        z - Math.sin(a) * u + Math.cos(a) * d,
        w,
        H,
        D,
        color,
        a,
      )
    const n = Math.round(length / 1.45),
      w = length / n
    for (let i = 0; i < n; i++) {
      panel(
        (i + 0.5) * w,
        1.63,
        0,
        w,
        3.94,
        0.08,
        i % 3 ? '#315565' : '#466875',
      )
      panel(i * w, 1.63, 0.045, 0.055, 3.94, 0.11, frame)
    }
    panel(length / 2, 2.88, 0.06, length, 0.08, 0.1, frame)
    if (!door) return
    for (const s of [-1, 1]) {
      panel(door + s * 0.61, 1.38, 0.15, 1.22, 2.83, 0.13, frame)
      panel(door + s * 0.61, 1.42, 0.24, 1.08, 2.57, 0.055, '#415c6b')
      panel(door + s * 0.135, 1.24, 0.33, 0.048, 0.72, 0.07, '#cbb99b')
    }
  }
  wall(71.5, -146.75, 86.2, -146.75, 5.1)
  wall(71.5, -163, 71.5, -146.75, 10.7)
  wall(86.2, -146.75, 86.2, -151, 0)
  wall(86.2, -151, 74.2, -163, 0)
  wall(74.2, -163, 71.5, -163, 0)
  for (const [a, c, w, d] of [
    [65, -143, 5.55, 9],
    [71, -141.4, 6.7, 3.5],
  ]) {
    grasses(b, ground, a, c, w, d, Math.round(w * d * 7))
  }
}
