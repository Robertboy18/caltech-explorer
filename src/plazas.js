import { pathLamps } from './pathLamps'
import { lamp } from './walkDetails'
import * as T from 'three'
import { table, umbrellaOrange } from './commons'

// The Facilities plan has two openings either side of the planting island.
// The survey gives the landings. Tread counts and furniture are estimates.
const flights = [
  [4.05, 2.78],
  [21.24, 2.44],
]
const chairs = [
  [139.2, 6.2],
  [139.2, 10.7],
  [139.2, 15.2],
  [143.7, 18.5],
  [143.7, 7.2],
  [143.7, 10.7],
  [154.95, 6.4],
  [154.95, 10.55],
  [154.95, 14.7],
  [154.95, 18.2],
]
const stone = '#d8c5a8',
  edge = '#f1e1c9',
  iron = '#34413f'
export function plazaGrade(x, z, h) {
  if (x < 133 || x > 160 || z < -2 || z > 28) return h
  const w = Math.min(
    1,
    (x - 133) / 4,
    (160 - x) / 1.5,
    (z + 2) / 4,
    (28 - z) / 5,
  )
  const slope = Math.max(0, Math.min(1, (x - 149.5) / 3.96))
  const y = -1.39 + 1.36 * slope
  return h + w * (y - h)
}
export function plazaBarrier(x, z, height, pad) {
  if (x < 135 || x > 160 || z < 0 || z > 26 || height > 1.15) return false
  if ((x - 150.4) ** 2 + (z - 7.8) ** 2 < (0.46 + pad) ** 2) return true
  if (chairs.some(([a, c]) => (x - a) ** 2 + (z - c) ** 2 < (1.16 + pad) ** 2))
    return true
  return flights.some(
    ([a, w]) =>
      x > 149.5 - pad &&
      x < 153.46 + pad &&
      Math.abs(Math.abs(z - a) - w / 2) < pad + 0.06,
  )
}
function waste(b, x, y, z) {
  b.contacts?.box(x,z,1.56,.54,0,y-.1,y+1)
  for (let i = -1; i <= 1; i++) {
    const u = x + i * 0.52
    b.box(u, y + 0.46, z, 0.48, 0.98, 0.51, iron)
    b.box(
      u,
      y + 0.96,
      z,
      0.5,
      0.09,
      0.54,
      ['#466776', '#53634a', '#525653'][i + 1],
    )
    b.box(u, y + 0.8, z + 0.26, 0.32, 0.11, 0.025, '#1c2222')
    b.box(u, y + 0.6, z + 0.26, 0.21, 0.085, 0.026, edge)
  }
}
export function diningCourt(b, ground) {
  for (const [z, width] of flights) {
    for (let i = 0; i < 9; i++) {
      const x = 149.5 + 0.44 * (i + 0.5),
        y = ground(x + 0.22, z)
      b.tread(x, y - 0.176, z, 0.445, 0.406, width, stone)
      b.box(x - 0.204, y + 0.015, z, 0.042, 0.035, width, '#977f66')
    }
    for (const s of [-1, 1]) {
      const v = z + (s * width) / 2
      for (let i = 0; i < 4; i++) {
        const x = 149.5 + 1.32 * i
        b.cyl(x, ground(x, z) + 0.47, v, 0.027, 1.02, iron)
      }
      for (const h of [0.5, 0.97])
        b.box(
          151.48,
          h - 0.71,
          v,
          4.21,
          0.055,
          0.055,
          iron,
          0,
          Math.atan2(1.36, 3.96),
        )
    }
  }
  b.box(153.35, -0.69, 12.74, 0.26, 1.68, 14.35, stone)
  b.box(153.35, 0.16, 12.74, 0.37, 0.09, 14.42, edge)
  const canopy = new T.ConeGeometry(1.64, 0.47, 8)
  for (const [x, z] of chairs) {
    const y = ground(x, z)
    table(b, x, y, z, 4, z === 10.7, true)
    if (![6.2, 6.4, 18.2].includes(z)) continue
    b.cyl(x, y + 1.34, z, 0.031, 2.69, iron)
    b.shape(
      canopy,
      x,
      y + 2.5,
      z,
      1,
      1,
      1,
      umbrellaOrange,
      0.39,
    )
    b.cyl(x, y + 2.76, z, 0.054, 0.09, iron)
  }
  // Walking Through Caltech at 21:25. A pale rounded bin sits against
  // the garden edge, outside the two main approaches to the plaza.
  const x = 137.48, z = 17.76, y = ground(x,z)
  b.contacts?.circle(x,z,0.49,y-0.1,y+0.85)
  b.cyl(x,y+0.409,z,0.477,0.843,'#c6ae92')
  b.cyl(x,y+0.836,z,0.49,0.052,'#dcc6ab')
  b.cyl(x,y+0.866,z,0.338,0.014,'#302920')
}
export function mallFurniture(b, ground) {
  for (const [x,z] of pathLamps) lamp(b,ground,x,z)
  for (const s of [-1, 1]) {
    const x = -22 + 18.3 * s
    for (const z of [-43, -58, -74, -88, -105, -119]) {
      const y = ground(x, z)
      b.bench?.(x,z,y+.51,2.35,.58,-s*Math.PI/2)
      for (const side of [-1, 1])
        b.box(x, y + 0.18, z + side * 0.82, 0.47, 0.54, 0.17, '#92816c')
      b.box(x, y + 0.46, z, 0.58, 0.1, 2.35, edge)
    }
    for (const z of [-36, -94]) waste(b, x, ground(x, z), z)
    for (const z of [-44, -65, -88, -113]) {
      const u = (s > 0 ? -7.25 : -38.4) - (z + 80) * .005,
        y = ground(u, z)
      b.contacts?.circle(u,z,.13,y-.1,y+3.72)
      b.cyl(u, y + 1.79, z, 0.053, 3.72, iron)
      b.cyl(u, y + 0.22, z, 0.13, 0.54, iron)
      b.cyl(u, y + 3.72, z, 0.21, 0.38, '#f8edce')
      b.cyl(u, y + 3.95, z, 0.29, 0.09, iron)
    }
  }
}

// The two rectangular ponds flank San Pasqual Walk. Keep their water
// horizontal even where the elevation survey picks up the concrete rims.
const ponds = [
  [-72.2, -43.75, -30.25, -24.4, 1.04],
  [-6.4, 29.35, -29.47, -24.55, 0.62],
]
export function lilyGrade(x, z, h) {
  // Carry the east pool apron through the bin alcove at Ramo.
  if(x>-11 && x<6 && z>-41 && z<-28){
    const edge=Math.min(x+11,6-x,z+41,-28-z)
    h=T.MathUtils.lerp(h,ponds[1][4]-.07,T.MathUtils.smoothstep(edge,0,4))
  }
  if (z < -34 || z > -21) return h
  for (const [l, r, t, d, y] of ponds) {
    const weight = Math.min(
      1,
      (x - l + 3) / 2.5,
      (r - x + 3) / 2.5,
      (z - t + 3) / 2.5,
      (d - z + 3) / 2.5,
    )
    if (weight > 0) return h + weight * (y - 0.07 - h)
  }
  return h
}
export function lilyPools(b) {
  const leaf = new T.CylinderGeometry(1, 1, 1, 9, 1, false, 0.15, 5.95)
  for (const [l, r, t, d, y] of ponds) {
    const x = (l + r) / 2,
      z = (t + d) / 2
    b.box(x, y - 0.06, z, r - l, 0.12, d - t, '#396966')
    for (const a of [l, r]) b.box(a, y, z, 0.28, 0.39, d - t + 0.28, stone)
    for (const a of [t, d]) b.box(x, y, a, r - l, 0.39, 0.28, stone)
    for (let i = 0; i < 19; i++) {
      const u = l + 1.22 + ((r - l - 2.44) * i) / 18,
        v = z + Math.sin(i * 2.33) * 1.21
      for (let j = 0; j < 10; j++) {
        const a = j * 2.4 + i,
          k = 0.26 * Math.sqrt(j),
          size = 0.14 + 0.074 * Math.sin(2 * i + j) ** 2
        b.shape(
          leaf,
          u + k * Math.cos(a),
          y + 0.016 + j * 0.002,
          v + k * Math.sin(a),
          size,
          0.015,
          size * 0.91,
          ['#557440', '#76934a', '#44654a'][j % 3],
          a,
        )
      }
      if (i % 3 === 1) {
        for (let j = 0; j < 7; j++) {
          const a = (j * 2 * Math.PI) / 7
          b.box(
            u + 0.073 * Math.sin(a),
            y + 0.091,
            v + 0.073 * Math.cos(a),
            0.067,
            0.03,
            0.15,
            '#e7a6bf',
            a,
            0,
            -0.61,
          )
        }
        b.cyl(u, y + 0.081, v, 0.05, 0.06, '#e5af49')
      }
    }
  }
}
