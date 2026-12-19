import * as T from 'three'
import { grasses, table, umbrellaOrange } from './commons'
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
  [77.68, -165.95],
  [80.62, -162.94],
  [83.56, -159.93],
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
// Door centers are distances along each wall, shared by glazing and navigation.
const halfDoor = 1.22
const walls = [
  [71.5, -146.75, 89.4, -146.75, 5.1],
  [71.5, -166.36, 71.5, -146.75, 14.06],
  [89.4, -146.75, 89.4, -150.58, 0],
  [89.4, -150.58, 74, -166.36, 5],
  [74, -166.36, 71.5, -166.36, 0],
].map(([x, z, X, Z, door]) => {
  const length = Math.hypot(X - x, Z - z)
  return { x, z, dx: (X - x) / length, dz: (Z - z) / length, length, door }
})
export const lobbyDoors = walls
  .filter((w) => w.door)
  .map(({ x, z, dx, dz, door }) => ({
    x: x + dx * door,
    z: z + dz * door,
    dx,
    dz,
    half: halfDoor,
    height: 2.84,
  }))
export const steeleLink={x:100.34,z:-131.36,width:3.56}
export function linkDeck(ground){
  return ground(steeleLink.x,steeleLink.z)+4.03
}
export function watsonObstacle(u, v, h, pad) {
  if(Math.abs(u-steeleLink.x)<steeleLink.width/2+pad && v> -136.21 && v< -126.5)
    return (h>3.22 && h<5.51)||(h>7.33 && h<8.66)
  if (u > 68 - pad && u < 90 + pad && v > -166.4 - pad && v < -143 + pad) {
    if (h >= 3.62 && h < 6.05 && u - v < 241 + pad) return true
    if (
      h < 3.62 &&
      (walls.some(({ x, z, dx, dz, length, door }) => {
        const t = (u - x) * dx + (v - z) * dz
        return (
          t > -pad &&
          t < length + pad &&
          Math.abs((u - x) * dz - (v - z) * dx) < pad + 0.08 &&
          !(door && h < 2.84 && Math.abs(t - door) < halfDoor - pad)
        )
      }) ||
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
  // Covered upper walk between Watson and Steele, above the service lane.
  const deck=linkDeck(ground)
  for(const v of [deck,deck+4.02]){
    b.box(steeleLink.x,v,steeleLink.z,steeleLink.width,1.07,9.76,"#ece8df")
    for(let j=0;j<5;j++)b.box(steeleLink.x,v-.55,-127.4-j*1.96,.22,.043,.22,"#fff5cf")
  }
  for(const u of [98.64,102.03]){
    for(let j=0;j<4;j++)b.box(u,deck+.69+j*.27,-131.36,.052,.05,9.72,"#9ea6aa")
    for(let j=0;j<=5;j++)b.box(u,deck+1,-126.55-j*1.92,.06,.99,.06,"#9ea6aa")
  }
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
      umbrellaOrange,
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
// Glass closes against the adjoining wings beneath the shared canopy.
const posts = [
  [68.85, -143.98],
  [78.4, -143.98],
  [83.7, -143.98],
  [89, -143.98],
  [68.85, -153.65],
  [68.85, -159.8],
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
  for (const { x, z, dx, dz, length, door } of walls) {
    const a = Math.atan2(-dz, dx)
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
    const spans = door
      ? [
          [0, door - halfDoor],
          [door + halfDoor, length],
        ]
      : [[0, length]]
    for (const [start, end] of spans) {
      const n = Math.max(1, Math.round((end - start) / 1.45)),
        w = (end - start) / n
      for (let i = 0; i < n; i++) {
        panel(
          start + (i + 0.5) * w,
          1.63,
          0,
          w,
          3.94,
          0.08,
          i % 3 ? '#315565' : '#466875',
        )
        panel(start + i * w, 1.63, 0.045, 0.055, 3.94, 0.11, frame)
      }
      if (end < length) panel(end, 1.63, 0.045, 0.055, 3.94, 0.11, frame)
    }
    panel(length / 2, 2.88, 0.06, length, 0.08, 0.1, frame)
    if (door) panel(door, 3.25, 0, 2 * halfDoor, 0.7, 0.08, '#315565')
  }
  for (const [a, c, w, d] of [
    [62.88, -143.12, 1.54, 7.2],
    [67.75, -138.72, 7.3, .82],
  ]) {
    grasses(b, ground, a, c, w, d, Math.round(w * d * 7))
  }
}

// Two stacked lights wrap the ends of each concrete panel. The single-storey
// glazed lobby uses its own footprint so the court remains open.
export function watsonFace(len,h,plane,box){
  const stone='#ece6da',frame='#303841'
  plane(0,-4,len,h+4,0,stone)
  for(const v of [4.12,4.64,h-1.22,h-.06])
    box(len/2,v,len,.038,.01,.034,'#b9b4a9')
  const bays=Math.max(1,Math.round(len/10))
  for(let j=0;j<=bays;j++){
    const w=j===0||j===bays?1.38:1.93
    const u=j===0?w/2:j===bays?len-w/2:j*len/bays
    for(const [bottom,top] of [[-.14,4.1],[4.66,h-1.24]]){
      const H=top-bottom
      if(j===0)box(0,bottom+H/2,.22,H,.014,.212,frame)
      box(u,bottom+H/2,w,H,.038,.087,frame)
      plane(u+.063-w/2,bottom+.07,w-.126,H-.14,.088,'#517383')
      for(const f of [.27,.41,.78])box(u,bottom+f*H,w,.071,.109,.066,frame)
    }
  }
}
