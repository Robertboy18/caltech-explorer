import { shoreRocks } from './pondBanks'
import * as T from 'three'
import { inside } from '../../gameplay/geo'

// Two quiet basins and the short channel between them, stepped to follow
// the west-to-east drop in the Throop garden survey.
export function pondLevel(x) {
  return (
    -0.52 +
    1.86 * (1 - T.MathUtils.smoothstep(x, -1, 4.15)) -
    0.66 * T.MathUtils.smoothstep(x, 13.12, 18.9)
  )
}
// One mirror follows the closest basin. The mesh stays in place for the
// main view, only the reflection camera sees this temporary transform.
export function pondMirror(water) {
  const delta = water.material.uniforms.levelDelta = {value:0}
  let captured = NaN
  return {
    reusable: x => Math.abs(pondLevel(x) - captured) < .025,
    draw(x, render) {
      const matrix = water.matrixWorld.elements
      const old = matrix[13], level = pondLevel(x)
      captured = NaN
      delta.value = level - old
      matrix[13] = level
      try {
        render()
        captured = level
      } finally {
        matrix[13] = old
      }
    },
  }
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
  // The survey uses metre cells here, with a two-metre span across
  // the eastern turn. Ease the bed up under the aggregate rim. A full
  // height step at the outline pokes dry triangles through the water.
  const distance = Math.sqrt(d2)
  const shore = T.MathUtils.lerp(water + .074, h, T.MathUtils.smoothstep(distance, .4, 2.45))
  return shore - .18 * Math.max(0, 1 - distance / .95)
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
  shoreRocks(b, ring, ground, pondLevel, basking)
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
