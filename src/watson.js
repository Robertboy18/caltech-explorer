import * as T from 'three'
import { table } from './commons'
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
  [88.2, -154.6],
]
const seats = [
  [76.5, -163.7],
  [79.8, -161.4],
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
