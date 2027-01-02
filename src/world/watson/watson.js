import * as T from 'three'
import { doorHeight, halfDoor, lobbyObstacle, pierHalf, piers, roof, walls } from './watsonPlan'
import { inside } from '../../engine/polygons'
export { lobbyDoors } from './watsonPlan'
import { grasses, table, umbrellaOrange } from '../grounds/commons'
import { spray } from '../grounds/waterForms'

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
// The two southern crowns are visible in the walk and in the aerial.
// Estimate the stems inside beds 392 and 434. Independent seeds keep
// all later campus tree variants and their trunk contacts unchanged.
export const approachTrees = [
  [68.8,-135.50,0,10.31,.14,-.047,false,1.12],
  [85.6,-136.40,0,13.10,.031,.045,false,1.05],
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
export const steeleLink={x:100.34,z:-131.36,width:3.56}
export function linkDeck(ground){
  return ground(steeleLink.x,steeleLink.z)+4.03
}
// h is height above the local ground. base is that ground and ceiling the top
// of the body, both in world coordinates like the level roof.
export function watsonObstacle(u, v, h, pad, base = 0, ceiling = base + h) {
  if(Math.abs(u-steeleLink.x)<steeleLink.width/2+pad && v> -136.21 && v< -126.5)
    return (h>3.22 && h<5.51)||(h>7.33 && h<8.66)
  if (lobbyObstacle(u,v,base+h,ceiling,pad,base)) return true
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
  // The walk shows a red threshold and a shaded band to the first pier.
  c.fillStyle='#9e705b'
  c.fillRect(71.48,-146.8,17.92,3.66)
  c.fillStyle='#623930'
  c.fillRect(75.2,-146.92,2.8,.26)
  const shade=c.createLinearGradient(0,-146.7,0,-138.86)
  shade.addColorStop(0,'#251b1ba9')
  shade.addColorStop(.73,'#261a1838')
  shade.addColorStop(1,'#261a1800')
  c.fillStyle=shade
  c.fillRect(67,-146.7,22.4,7.84)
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
export function watson(scene, b, ground, surfaces) {
  const y = ground(x, z)
  lobby(b, ground, y)
  // Keck merges two surveyed islands before drawing the campus. Select the
  // planting polygon by its tree so the result is independent of array order.
  const [tx,tz] = approachTrees[0]
  const bed = surfaces?.find(([kind,rim]) => kind==='Planting beds' && inside(rim,tx,tz))
  southBed(b, ground, bed?.[1])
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
function lobby(b, ground, y) {
  const stone = '#d8cdb8',
    frame = '#34322e'
  const { west, east, south, north, chamfer, soffit, top } = roof
  // Chamfer the court side so the fountain and terrace remain open to sky.
  const rim = [
    [west, south],
    [east, south],
    [east, east - chamfer],
    [north + chamfer, north],
    [west, north],
  ]
  const coping = top - 0.08
  for (let i = 0; i < rim.length; i++) {
    const [x, z] = rim[i],
      [X, Z] = rim[(i + 1) % rim.length]
    const edge = (h) => [x, h, z],
      next = (h) => [X, h, Z],
      center = (h) => [76, h, -151]
    b.quad(edge(soffit), next(soffit), next(coping), edge(coping), stone)
    b.quad(edge(coping), next(coping), next(top), edge(top), '#bdb7aa')
    b.quad(edge(top), next(top), center(top), center(top), '#c49e8a')
    b.quad(
      next(soffit),
      edge(soffit),
      center(soffit),
      center(soffit),
      '#947855',
    )
  }
  // A light patch is visible from above. Its use is unclear.
  b.box(76.46,top+.013,-149.08,1.95,.04,2.04,'#e4d3c2')
  // Sink each pier into its own ground and hide its head inside the roof.
  for (const [a,pierZ] of piers) {
    const foot = ground(a, pierZ) - 0.45,
      head = top - 0.1
    b.box(
      a,
      (foot + head) / 2,
      pierZ,
      2 * pierHalf,
      head - foot,
      2 * pierHalf,
      stone,
    )
  }
  const panes = b.count
  // A continuous glass corner with bronze-framed paired leaves on each face.
  for (const { x, z, dx, dz, length, door } of walls) {
    const a = Math.atan2(-dz, dx)
    const panel = (u, low, high, d, w, D, color) =>
      b.box(
        x + Math.cos(a) * u + Math.sin(a) * d,
        (low + high) / 2,
        z - Math.sin(a) * u + Math.cos(a) * d,
        w,
        high - low,
        D,
        color,
        a, 0, 0, .071, // One room, including the glass above the doors.
      )
    // Glass stops at the soffit. The transom clears the ground at each door.
    const sill = y - 0.34
    const head =
      (door ? ground(x + dx * door, z + dz * door) : y) + doorHeight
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
          sill,
          soffit,
          0,
          w,
          0.08,
          i % 3 ? '#28313d' : '#323e4d',
        )
        panel(start + i * w, sill, soffit, .008, 0.055, 0.121, frame)
      }
      if (end < length) panel(end, sill, soffit, .008, 0.055, 0.121, frame)
    }
    panel(length / 2, head, head + 0.08, 0.01, length, 0.149, frame)
    if (door)
      panel(door, head + 0.08, soffit, 0, 2 * halfDoor, 0.08, '#28313d')
  }
  b.shade?.(panes, (x,y,z) => .59 - .17*Math.max(0,(y-1)/3.4))
}

function southBed(b, ground, rim) {
  // The front and west sides follow the planted curve beside the lobby.
  const deepGreen = ['#3b5c2c','#567b36','#7c9a42','#293d26']
  if (rim) {
    const include = (x,z) => inside(rim,x,z) && Math.hypot(x-65.52,z+139.18)>.57
    grasses(b,ground,65.4,-141.1,14.4,13.5,380,include,deepGreen)
    grasses(b,ground,67.35,-136.84,10,4.7,159,include,deepGreen)
  }

  const x=72.2, z=-135.74, foot=ground(x,z)
  b.cyl(x,foot+.356,z,.386,.83,'#c6b292')
  b.cyl(x,foot+.767,z,.39,.046,'#e0ccb0')
  b.cyl(x,foot+.792,z,.313,.016,'#54453e')
  b.contacts?.circle(x,z,.39,foot-.06,foot+.80)
  const u=85.13, v=-139.88, base=ground(u,v)
  b.box(u,base+.064,v,1.95,.17,.61,'#978f83')
  b.box(u,base+.356,v,2.16,.55,.765,'#f2ebe2')
  b.box(u,base+.636,v,2.01,.031,.61,'#483932')
  b.contacts?.box(u,v,2.16,.765,0,base-.05,base+.65)
  grasses(b,()=>base+.65,u,v,1.88,.53,24,undefined,deepGreen)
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
