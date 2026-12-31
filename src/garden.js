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
  // A triangle spanning either drop used to cut as much as half a
  // metre below the bank. Slice the flat plan at common stations before
  // draping it. Only triangles crossing a change of grade are divided.
  const cuts = []
  for (const [a,b,n] of [[-1,4.15,16],[13.12,18.9,12]]) {
    for (let i=0;i<=n;i++) cuts.push(a+(b-a)*i/n)
  }
  const points = [], coords = [], indices = []
  const contour = ring.map(([x,z])=>new T.Vector2(x,94-z))
  function face(poly) {
    const base = points.length/3
    for (const {x,y} of poly) {
      points.push(x-9,y,pondLevel(x)+.52)
      coords.push(x-9,y)
    }
    for (let i=2;i<poly.length;i++) indices.push(base,base+i-1,base+i)
  }
  for (const triangle of T.ShapeUtils.triangulateShape(contour,[])) {
    let poly = triangle.map(i=>contour[i])
    const low = Math.min(...poly.map(p=>p.x)), high = Math.max(...poly.map(p=>p.x))
    for (const x of cuts) {
      if (x>=high) break
      if (x<=low) continue
      const west = [], east = []
      let a = poly.at(-1)
      for (const b of poly) {
        if ((a.x-x)*(b.x-x)<0) {
          const p = new T.Vector2(x,a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x))
          west.push(p)
          east.push(p)
        }
        if (b.x<=x) west.push(b)
        if (b.x>=x) east.push(b)
        a = b
      }
      face(west)
      poly = east
    }
    face(poly)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  g.setIndex(indices)
  g.computeVertexNormals()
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
  for(const [x,z] of basking){
    b.shape(shapes[2], x, pondLevel(x) + 0.035, z, 0.61, 0.226, 0.48, '#605848')
  }
}

// Shared rock locations and basking directions in both basins.
export const basking = [
  [7.3, 100.61, 0.45],
  [8.35, 100.79, 1.98],
  [10.95, 94.7, 1.3],
  [11.64, 98, 3.8],
  [20.3, 76.98, 1.2],
  [23.1, 86.1, 2.7],
  [6.27,100.34,5.8],
  [9.59,100.2,4.65],
  [23.56,77.95,2.6],
]
