import { pondDeck } from './pondBridges.js'
import * as T from 'three'
import { inside } from './geo'
import { grasses } from './commons'

// Two quiet basins and the short channel between them, stepped to follow
// the west-to-east drop in the Throop garden survey.
export function pondLevel(x) {
  return (
    -0.52 +
    1.86 * (1 - T.MathUtils.smoothstep(x, -1, 4.15)) -
    0.66 * T.MathUtils.smoothstep(x, 13.12, 18.9)
  )
}
export function pondRing(data) {
  return data?.surfaces.find(
    ([k, p]) =>
      k === 'water' && p.some(([x, z]) => x > 4 && x < 14 && z > 90 && z < 104),
  )?.[1]
}
export function bank(ring, x, z, h) {
  if (!ring || x < -10 || x > 31 || z < 68 || z > 105) return h
  const water = pondLevel(x)
  if (inside(ring, x, z)) return water - 0.15
  let d2 = 10
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = ring[i],
      [c, d] = ring[(i + 1) % ring.length]
    const u = c - a,
      v = d - b
    const t = Math.min(
      1,
      Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)),
    )
    d2 = Math.min(d2, (x - a - t * u) ** 2 + (z - b - t * v) ** 2)
  }
  return T.MathUtils.lerp(
    water + 0.074,
    h,
    T.MathUtils.smoothstep(Math.sqrt(d2), 0.4, 2.45),
  )
}
export function pondGeometry(ring) {
  const g = new T.ShapeGeometry(
    new T.Shape(ring.map(([x, z]) => new T.Vector2(x - 9, 94 - z))),
  )
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++)
    pos.setZ(i, pondLevel(pos.getX(i) + 9) + 0.52)
  return g
}
export function rockGarden(b, ring, ground) {
  let seed = 10025
  function rand() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647
  }
  const types = [
    '#6f685d',
    '#a69c84',
    '#787369',
    '#746659',
    '#8d8575',
    '#b0aaa2',
    '#615e55',
  ]
  const shapes = []
  for (let n = 0; n < 7; n++) {
    const g = new T.IcosahedronGeometry(1, 1)
    const a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        y = a.getY(i),
        z = a.getZ(i)
      const j = 1 + 0.157 * Math.sin(17 * x + 31 * z + y * 14 + 12.2 * n)
      a.setXYZ(i, x * j, Math.min(0.77 + x * 0.21, y * j), z * j)
    }
    shapes.push(g)
  }
  for (let i = 0; i < ring.length; i++) {
    let [x, z] = ring[i],
      [X, Z] = ring[(i + 1) % ring.length]
    const len = Math.hypot(X - x, Z - z)
    for (let a = 0; a < len; a += 0.43 + rand() * 0.43) {
      const u = x + ((X - x) * a) / len,
        v = z + ((Z - z) * a) / len
      const r = 0.32 + rand() ** 2 * 0.75,
        h = pondLevel(u)
      if (pondDeck(u,v,Math.max(1.05,r*1.17)) !== undefined) continue
      b.shape(
        shapes[Math.floor(rand() * 7)],
        u,
        h + 0.045,
        v,
        r,
        0.21 + r * 0.66,
        r * 0.86,
        types[Math.floor(rand() * 7)],
        rand() * 6.28,
      )
      let dx = (Z - z) / len,
        dz = (x - X) / len
      if (inside(ring, u + 0.34 * dx, v + 0.34 * dz)) {
        dx *= -1
        dz *= -1
      }
      // Keep the west concrete promenade and bridge landing free of tufts.
      if (rand() < 0.62 && !(u<0 && v<94))
        grasses(b, ground, u + dx * 0.84, v + dz * 0.84, 0.85, 0.83, 5)
      for (let k = 0; k < 4; k++) {
        const s = 0.07 + rand() * 0.21
        b.shape(
          shapes[k],
          u + dx * (rand() - 0.48) * 1.45,
          h + 0.01,
          v + dz * (rand() - 0.48) * 1.45,
          s,
          s * 0.69,
          s * 0.78,
          types[k],
          rand() * 6,
        )
      }
    }
  }
  // Basking turtles, their shells, marginal scutes, limbs and heads.
  for (const [x, z, a] of [
    [7.3, 100.61, 0.45],
    [8.35, 100.79, 2.1],
    [10.95, 94.7, 1.3],
    [11.64, 98, 3.8],
    [20.3, 76.98, 1.2],
    [23.1, 86.1, 2.7],
  ]) {
    const y = pondLevel(x)
    b.shape(shapes[2], x, y + 0.035, z, 0.61, 0.226, 0.48, '#605848')
    b.shape(
      new T.SphereGeometry(1, 12, 7),
      x,
      y + 0.256,
      z,
      0.174,
      0.124,
      0.229,
      '#4f5025',
      a,
    )
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const u = i * 0.086,
          v = j * 0.11
        b.shape(
          shapes[1],
          x + u * Math.cos(a) + v * Math.sin(a),
          y + 0.385 - 0.026 * (i * i + j * j),
          z + v * Math.cos(a) - u * Math.sin(a),
          0.05,
          0.013,
          0.065,
          '#68622b',
          a,
        )
      }
    for (let s of [-1, 1])
      for (let j of [-1, 1])
        b.shape(
          shapes[0],
          x + s * 0.148 * Math.cos(a) + j * 0.145 * Math.sin(a),
          y + 0.25,
          z + j * 0.145 * Math.cos(a) - s * 0.148 * Math.sin(a),
          0.065,
          0.045,
          0.052,
          '#565a32',
        )
    b.shape(
      shapes[2],
      x + Math.sin(a) * 0.235,
      y + 0.302,
      z + Math.cos(a) * 0.235,
      0.06,
      0.064,
      0.094,
      '#696e3b',
      a,
    )
  }
}
