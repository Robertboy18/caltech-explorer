import * as T from 'three'
import { dimAtNight } from '../../engine/lighting'
import { patioWall } from './coveredPatios'
import { galleryRoof } from './instituteRoof'
import { arch } from '../other/labCourt'

// Set the north beds and their shared paving edges back from the double doors.
export function instituteBeds(data){
  for(const [, ...rings] of data.surfaces)for(const ring of rings)for(const p of ring){
    const [x,z]=p
    if((x===-147.65&&z===-201.14)||(x===-147.71&&z===-203.7))p[0]=-149.8
    if((x===-114.62&&z===-201.18)||(x===-114.67&&z===-207.97))p[0]=-112.55
  }
}

export function instituteSigns(scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#292925'
  ctx.font = '70px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('B  E  C  K  M  A  N', 474, 89)
  ctx.fillText('I  N  S  T  I  T  U  T  E', 1558, 89)
  const letters = new T.Mesh(
    new T.PlaneGeometry(27.4, 0.966),
    dimAtNight(new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true })),
  )
  letters.rotation.y = Math.PI / 2
  letters.position.set(-104.72, 18.382, -166.14)
  scene.add(letters)
  const westLetters = letters.clone()
  westLetters.rotation.y = -Math.PI / 2
  westLetters.position.set(-157.28, 18.382, -166.08)
  scene.add(westLetters)
}

// Deep flutes turn out into scallops at the outer lip. Both sides of the
// Institute have the same fan motif centered over an arched window.
function shell(b, point) {
  const count = 13,
    strips = count * 6
  function rib(i, t, cap = 0) {
    const theta = (Math.PI * i) / strips
    const s = Math.sin((i * Math.PI) / 6) ** 2
    const scallop = Math.sqrt(s)
    const r = 0.67 + (1.398 + 0.139 * scallop) * t + cap
    const d = 0.41 + 0.811 * t - 0.403 * scallop * Math.sin(t * 2.72) + cap
    return point(r * Math.cos(theta), 12.478 + r * Math.sin(theta), d)
  }
  for (let i = 0; i < strips; i++) {
    for (let j = 0; j < 4; j++) {
      const lo = j / 4,
        high = (j + 1) / 4
      b.quad(
        rib(i, lo),
        rib(i + 1, lo),
        rib(i + 1, high),
        rib(i, high),
        '#efe2cd',
        0.746 + lo * 0.237,
      )
    }
    b.quad(rib(i, 1), rib(i + 1, 1), rib(i + 1, 1, 0.081), rib(i, 1, 0.081), '#f6ecdc')
    const end = (k) => {
      const a = (k * Math.PI) / strips
      return point(2.351 * Math.cos(a), 12.478 + 2.351 * Math.sin(a), 0.753)
    }
    b.quad(rib(i, 1, 0.081), rib(i + 1, 1, 0.081), end(i + 1), end(i), '#d4c6ab')
  }
}

// The west elevation has flowering bougainvillea. The pool side is a
// green wisteria canopy with more of the bare piers visible beneath it.
function climbingPlants(b, point, flowering) {
  if (!b.steps) return
  const shoots = flowering ? b.steps.blooms : b.steps.shrubs
  let seed = flowering ? 5113 : 9692
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const mass = new T.IcosahedronGeometry(1)
  function spray(u, y, d, r, h) {
    const c = random()
    const tint =
      flowering && c > 0.18 ? (c > 0.45 ? '#841b37' : '#661f2d') : c > 0.65 ? '#627931' : '#364723'
    b.shape(mass, ...point(u, y, d), r * 0.54, h * 0.657, r * 0.746, tint, c * 0.5, c, c * 0.79)
    const leaves = flowering && c < 0.13 ? b.steps.shrubs : shoots
    leaves.push([...point(u, y - h * 0.884, d + 0.064), h * 2.06, r * 1.905])
    // Fine trails hang below the denser growth. The cutout can taper
    // to an individual leaf without leaving dark solids in mid-air.
    if (c > 0.27)
      leaves.push([
        ...point(u + (c - 0.5) * r, y + h * 0.61, d + r * 0.63),
        h * (1.15 + 1.625 * c),
        r * 0.923,
        2.73 + c * 0.765,
      ])
  }
  for (let i = 0; i <= 5; i++) {
    const u = (i - 2.5) * 5.4
    // A woody root winds up the face before branching out to the next arch.
    for (let j = 0; j < 23; j++) {
      const y = -0.36 + j * 0.228
      const offset = (k) => Math.sin(i * 30 + k * 0.59) * 0.083 + Math.sin(k * 0.21 + i) * 0.144
      const along = u + offset(j)
      const r = 0.072 - j * 0.0018
      const xy = (j0, s, d) => point(u + offset(j0) + r * s, y + 0.228 * (j0 - j), 0.102 + d * r)
      b.quad(xy(j, -1, 0), xy(j, 1, 1), xy(j + 1, 1, 1), xy(j + 1, -1, 0), '#62412d')
      b.quad(xy(j, 1, 1), xy(j, 1, -1), xy(j + 1, 1, -1), xy(j + 1, 1, 1), '#443025')
      const weight = flowering ? 0.361 + 0.15 * random() : 0.101 + 0.163 * random()
      const w = weight + Math.max(0, y - 3) * 0.159
      if (!flowering && y < 3.5 && (j < 2 || (i === 3 && j < 7) || random() < 0.285)) continue
      spray(
        along + 0.135 * (random() - 0.5),
        y,
        0.183 + random() * 0.145,
        w,
        0.285 + 0.216 * random(),
      )
      if (j % 3 === 1 || y > 3.4) {
        const side = j % 2 ? 1 : -1
        spray(along + side * w * 0.76, y + 0.12, 0.087, w * 0.74, 0.375)
      }
    }
    for (const s of [-1, 1]) {
      if ((i === 0 && s < 0) || (i === 5 && s > 0)) continue
      for (let j = 0; j < 10; j++) {
        const t = j / 10,
          extra = random() * 0.318
        const y = 4.86 + 0.611 * Math.sin(t * 2.5) + 0.192 * Math.cos(u * 4 + t * 3.8) + extra
        const w = (flowering ? 0.472 : 0.272) + random() * 0.169 - t * 0.079
        const rise = j < 4 ? random() * 0.376 : 0.073
        spray(u + s * t * 2.7, y + rise, 0.217 + random() * 0.125, w, w * 1.17)
        if (random() < 0.68)
          spray(u + s * t * 2.7 + 0.067, y + 0.183 + rise, 0.447, w * 0.611, w * 0.93)
      }
    }
  }
  mass.dispose()
}

// Matching east and west elevations. The footprint fixes the span and passage axis.
// Bay sizes, recessed gallery depth and decorative proportions are estimates.
export function lawnFront(b, o, len, plane, box, pos) {
  const mid = len / 2,
    plaster = '#eee8db',
    trim = '#d3c9b8',
    dark = '#373738'
  const slab = (u, y, w, h, d, t, c) => box(mid + u, y, w, h, d, t, c)
  const pane = (u, y, w, h, d = 0.1) => {
    slab(u, y, w, h, d, 0.1, dark)
    const glass = Math.sin(u * 15 + y * 46) > 0.19 ? '#333842' : '#38454a'
    slab(u, y, w - 0.12, h - 0.12, d + 0.06, 0.045, glass)
    slab(u, y, 0.06, h, d + 0.1, 0.06, dark)
    for (const s of [-1, 1]) slab(u, y + (s * h) / 6, w, 0.055, d + 0.1, 0.06, dark)
  }
  function arc(u, y, r, depth, width, color, start = 0, end = Math.PI) {
    const point = (a, R) => pos(mid + u + R * Math.cos(a), y + R * Math.sin(a), depth)
    for (let i = 0; i < 24; i++) {
      const a = start + ((end - start) * i) / 24,
        c = start + ((end - start) * (i + 1)) / 24
      b.quad(point(a, r), point(c, r), point(c, r + width), point(a, r + width), color)
    }
  }
  const point = (u, y, d) => pos(mid + u, y, d)
  const poolSide = point(0, 0, 1)[0] > point(0, 0, 0)[0]
  // Coffered soffit and five wide through arches. Keep their radii and
  // spring line in step with the public passage in geo.js.
  plane(mid - 13.86, 5.65, 27.72, 8.88, -0.236, plaster)
  slab(0, 5.64, 27.1, 0.22, -6.25, 12.5, '#cdb39d')
  for (const s of [-1, 1]) {
    plane(s < 0 ? 0 : mid + 13.86, -4, mid - 13.86, 19.4, 0, plaster)
    slab(s * 13.56, 1.9, 0.3, 8, -8.85, 17.7, plaster)
    patioWall(b, point, s, o.base)
  }
  // Only these ribs descend below the through passage used by flight.
  // Use the same local offsets as the soffit so spaces between ribs stay open.
  function beam(u, d, span, depth, underside) {
    const [x, y, z] = point(u, underside, d)
    b.steps?.solids?.box(x, z, depth, span, 0, y, o.base + 5.54)
  }
  const start = b.count
  for (let i = -2; i <= 2; i++) {
    const u = i * 5.4
    arch(b, pos, mid + u, 3.04, 2.25, o.base + 5.67, 0.94)
    for (let j = 0; j < 6; j++) {
      const d = -1.52 - j * 1.863
      beam(u, d, 5.38, 0.61, 5.208)
      slab(u, 5.407, 5.38, 0.33, d, 0.61, '#e6d1bc')
      slab(u, 5.229, 4.66, 0.042, d, 0.579, '#e9d6c3')
      // Flush recesses on the soffit, small enough to disappear at distance.
      for (const s of [-1, 1]) slab(u + s * 1.74, 5.205, 0.078, 0.011, d, 0.078, '#997f70')
    }
  }
  // The beam ends are supported by tapered plaster corbels. Keep their
  // lower corner above the springing line and tucked against the piers.
  for (let i = -2.5; i <= 2.5; i++) {
    const u = i * 5.4
    beam(u, -6.16, 0.704, 10.96, 4.914)
    slab(u, 5.224, 0.704, 0.62, -6.16, 10.96, '#d9bfa7')
    for (const end of [-1, 1]) {
      if (end < 0 && Math.abs(i) > 1.5) continue
      const at = (s, a, h) => point(u + 0.328 * s, h, -6.16 + end * (5.48 - a))
      const top = 4.942
      for (let j = 0; j < 4; j++) {
        const a = j / 4,
          c = (j + 1) / 4
        const y = 4.882 - 0.982 * (1 - a) ** 2,
          Y = 4.882 - 0.982 * (1 - c) ** 2
        beam(u, -6.16 + end * (5.48 - a - 0.125), 0.656, 0.25, y)
        b.quad(at(-1, a, y), at(1, a, y), at(1, c, Y), at(-1, c, Y), '#c9ad94')
        for (const s of [-1, 1])
          b.quad(at(s, a, y), at(s, c, Y), at(s, c, top), at(s, a, top), '#dcc4ae')
      }
    }
  }
  for (let i = 0; i <= 5; i++) {
    const u = (i - 2.5) * 5.4
    slab(u, 2.3, 0.91, 6.74, -0.47, 0.94, plaster)
    slab(u, 3.02, 1.05, 0.18, -0.47, 1.06, trim)
    slab(u, -0.287, 0.977, 0.326, -0.474, 1.016, trim)
    if (i === 0 || i === 5) continue
    // Half-bowl sconces on the inside faces throw light onto the arch.
    for (let j = 0; j < 4; j++)
      slab(u, 2.724 + j * 0.061, 0.254 + j * 0.069, 0.066, -1.037, 0.103 + j * 0.062, '#906044')
    slab(u, 2.95, 0.417, 0.031, -1.082, 0.211, '#fff6c7')
  }
  const origin = point(0, 0, 0)
  b.uplight?.(start, (x, y, z) => {
    const u = z - origin[2],
      depth = Math.abs(x - origin[0])
    const du = u - 5.4 * (Math.floor(u / 5.4) + 0.5)
    const h = y - origin[1] - 2.91
    const cone = Math.max(0, 1 - Math.abs(du) / (0.61 + Math.max(0, h) * 0.72))
    const diffusion = 0.242 + 0.19 * Math.min(1, depth / 4)
    return (
      (diffusion + cone * (h > 0 ? 0.94 : 0.37)) *
      Math.exp(-Math.abs(h) * 0.351 - 0.056 * Math.abs(depth - 1.02))
    )
  })
  climbingPlants(b, point, !poolSide)

  // Two rows of eleven steel casements. Three share a central recess.
  slab(0, 5.94, 27.71, 1.044, -0.018, 0.464, plaster)
  slab(0, 6.443, 27.85, 0.127, 0.117, 0.491, trim)
  slab(0, 6.528, 27.94, 0.063, 0.126, 0.54, plaster)
  slab(0, 9.587, 27.71, 2.092, -0.082, 0.276, plaster)
  for (let i = -5; i <= 5; i++) {
    const u = i === 0 ? 0 : Math.sign(i) * (Math.abs(i) - 0.5) * 2.7
    const frame = i === 0 ? 1.152 : 1.177
    for (const y of [7.548, 11.547]) {
      const h = 1.964 + (i === 0 && y > 10 ? 0.118 : 0)
      pane(u, y, frame, h, -0.116)
      for (const s of [-1, 1]) {
        slab(u + s * (frame / 2 + 0.041), y, 0.089, h + 0.06, -0.035, 0.337, plaster)
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let j = 1; j <= 5; j++) {
      const u = s * j * 2.7,
        w = j < 5 ? 1.419 : 1.22
      slab(u, 9.64, w, 6.306, 0.023, 0.514, plaster)
      for (const side of [-1, 1])
        slab(u + side * (w / 2 - 0.039), 9.64, 0.078, 6.288, 0.231, 0.119, trim)
      slab(u, 12.715, w + 0.015, 0.238, 0.291, 0.374, trim)
      for (let j = -2; j <= 2; j++) {
        const t = u + j * 0.235
        b.quad(
          point(t - 0.095, 12.777, 0.41),
          point(t + 0.095, 12.777, 0.41),
          point(t + 0.012, 13.24, 0.692),
          point(t - 0.012, 13.24, 0.692),
          '#dfd5c3',
          0.664,
        )
      }
    }
    slab(s * 0.673, 9.62, 0.113, 6.166, 0.063, 0.472, plaster)
    slab(s * 8.02, 12.611, 11.954, 0.144, 0.098, 0.566, trim)
  }
  slab(0, 13.487, 27.8, 1.756, -0.176, 0.353, plaster)
  slab(0, 13.922, 28.17, 1.163, 0.286, 0.584, plaster)
  for (const [v, h, d] of [
    [13.27, 0.154, 0.726],
    [13.417, 0.079, 0.678],
    [14.51, 0.146, 0.73],
    [14.609, 0.048, 0.64],
  ]) {
    slab(0, v, 28.3, h, d / 2, d, trim)
  }
  // Above the frieze, a wider middle opening flanked by four pairs of bays.
  for (const s of [-1, 1]) {
    for (let j = 1; j <= 5; j++) {
      const u = s * j * 2.7
      slab(u, 15.437, 0.642, 1.773, -0.32, 1.352, plaster)
      if (j === 5) continue
      const v = u + s * 1.35
      slab(v, 15.412, 2.2, 1.702, -1.053, 0.063, '#303638')
      slab(v, 15.35, 2.105, 1.531, -0.986, 0.054, '#63777d')
      slab(v, 15.377, 0.044, 1.606, -0.933, 0.038, dark)
    }
  }
  slab(0, 15.398, 4.953, 1.625, -1.03, 0.053, '#303638')
  slab(0, 15.334, 4.802, 1.455, -0.988, 0.049, '#415c6b')
  for (let k = -1; k <= 1; k++) slab(k * 1.245, 15.398, 0.06, 1.625, -0.92, 0.06, dark)
  slab(0, 16.198, 27.8, 0.177, 0.009, 1.126, plaster)
  slab(0, 16.321, 27.9, 0.067, 0.073, 1.299, trim)
  galleryRoof(b, o.base, mid, pos, box)
  arc(0, 12.463, 0.001, 0.149, 0.554, '#38454a')
  arc(0, 12.463, 0.548, 0.169, 0.081, dark)
  slab(0, 12.476, 1.17, 0.052, 0.173, 0.043, dark)
  slab(0, 12.744, 0.047, 0.527, 0.173, 0.044, dark)
  arc(0, 12.478, 0.613, 0.456, 0.135, plaster)
  arc(0, 12.478, 2.256, 0.715, 0.141, plaster)
  shell(b, point)
  for (const s of [-1, 1]) {
    const u = s * 17.2
    slab(s * 24.8, 14.48, 20.6, 0.36, 0.2, 0.74, trim)
    slab(s * 24.8, 14.86, 20.6, 0.14, 0.34, 0.93, plaster)
    for (const j of [22.14, 25.76, 29.38, 33]) {
      for (const y of [2.12, 7.97]) pane(s * j, y, 1.757, 2.329)
      slab(s * j, 13.461, 0.601, 0.597, 0.048, 0.115, '#af9e88')
      slab(s * j, 13.461, 0.499, 0.508, 0.123, 0.043, '#504741')
      for (let k = -2; k <= 2; k++) slab(s * j, 13.46 + k * 0.093, 0.489, 0.038, 0.161, 0.038, trim)
    }
    slab(u, 3.64, 3.6, 8.4, 0.13, 0.33, trim)
    for (const dir of [-1, 1]) slab(u + dir * 1.558, 3.56, 0.439, 8.261, 0.326, 0.182, plaster)
    pane(u, 5.52, 2.12, 3.3, 0.35)
    pane(u, 1.04, 1.94, 3.08, 0.35)
    pane(u, 9.83, 1.18, 2.26)
    arc(u, 1.9, 0.99, 0.56, 0.22, plaster)
    slab(u, 7.6, 3.96, 0.25, 0.38, 0.55, plaster)
    arc(u, 7.55, 1.91, 0.48, 0.21, trim, -0.2, Math.PI + 0.2)
    for (const k of [-1, 1])
      arc(u + k * 0.68, 9.03, 0.58, 0.58, 0.19, plaster, Math.PI, 2 * Math.PI)
    slab(s * 27, 0.08, 15.4, 1.57, 1.38, 2.68, plaster)
    for (let j = 0; j < 30; j++)
      slab(s * (19.9 + j * 0.49), 0.98, 0.64, 0.88 + 0.19 * Math.sin(j), 1.35, 2.37, '#3e6034')
    // Leave both pool walks clear on the east facade.
    for (const j of poolSide ? [12, 18] : [5, 12, 18])
      b.cyl(...pos(mid + s * j, 0.08, 5.4), 0.14, 1.14, '#958775')
  }
}

// End elevations from the north and south service drives. The footprint
// fixes the corners. Bay widths, pier relief and landing heights are estimates.
export function instituteEnd(b,o,north,len,plane,box,pos,ground){
  const stone='#eee8db', trim='#d3c9b8', iron='#303033', concrete='#bcb8af'
  const m=len/2,h=o.h,pitch=3.72
  const grade=u=>{
    const [x,y,z]=pos(u,0,.5)
    return ground(x,z)-y
  }
  const sill=north?1.84:1.53
  plane(0,-4,len,h+4,0,stone)
  box(m,sill/2-2,len,sill+4,.035,.09,trim)
  box(m,sill-.14,len,.22,.12,.29,stone)
  for(const [v,H,D] of [[h-.93,.16,.39],[h-.55,.6,.66],[h-.29,.07,.83],[h-.09,.18,.98]])
    box(m,v,len+D,H,D/2,D,v===h-.29?'#a89e8d':trim)
  for(const s of [-1,1]){
    for(const a of [16.7,23.7]){
      const u=m+s*a
      box(u,h/2,3.75,h,.1,.23,stone)
      box(u,h-.57,3.91,.74,.49,.69,trim)
      box(u,h-.09,4.11,.25,.54,1.03,stone)
      for(const [v,w,H] of [[12.7,1.77,3.45],[10.69,1.49,.58],[10.1,1.13,.6],[9.55,.81,.5],[9.16,.43,.28]])
        box(u,v,w,H,.28,.16,stone)
    }
  }
  for(let j=0;j<8;j++){
    const u=m+(j-3.5)*pitch
    box(u,h-1.32,.66,.52,.035,.08,'#a39786')
    plane(u-.29,h-1.55,.58,.34,.08,'#c9d7dc')
    for(const upper of [false,true]){
      if(!upper && !north && j<2)continue
      const v=upper?7.44:sill+.18,H=upper?2.46:2.76,w=1.72
      box(u,v+H/2,w+.14,H+.14,.052,.12,iron)
      plane(u-w/2,v,w,H,.12,upper?'#333842':'#626565')
      for(const s of [-1,1]){
        box(u+s*w/6,v+H/2,.056,H,.146,.048,iron)
        box(u,v+H/2+s*H/6,w,.053,.15,.05,iron)
        box(u+s*(w/2+.11),v+H/2,.105,H+.29,.125,.26,stone)
        box(u,v+H/2+s*(H/2+.1),w+.19,.095,.125,.26,stone)
      }
    }
  }
  // North upper bays have dark louvers behind the muntins in the top lights:
  // all three on one bay, the two higher-u lights on the next.
  if(north)for(const [j,offset,w] of [[2,0,1.66],[3,.287,1.09]]){
    const u=m+(j-3.5)*pitch+offset, v=9.49, H=.76
    plane(u-w/2,v-H/2,w,H,.127,'#1f2124')
    for(let k=-2;k<=2;k++)box(u,v+k*.14,w,.028,.138,.014,'#484b4e')
  }
  function door(u,width,level,double=false){
    const H=width>3?3.48:2.35
    box(u,level+H/2,width+.21,H+.17,.32,.19,'#796e60')
    const n=double?2:1
    for(let j=0;j<n;j++){
      box(u+width*((j+.5)/n-.5),level+H/2,width/n-.035,H,.43,.09,'#ded8c9')
      box(u+(double?(j-.5)*.22:.36),level+1.05,.045,.27,.51,.08,iron)
    }
    box(u,level+H+.35,.4,.19,.44,.39,iron)
    box(u,level+H+.24,.33,.05,.5,.24,'#fff6de')
  }
  if(north){
    for(const [u,w] of [[m-16.7,2],[m+17,2.05]])door(u,w,grade(u)-.05,true)
    return
  }
  const top=5.53
  for(const s of [-1,1]){
    const u=m+s*16.7
    const [x,,z]=pos(u,0,0)
    door(u,1.12,top-o.base)
    const slab=(a,c,w,d,y)=>b.tread(a,y-1,c,w,2,d,concrete)
    slab(x,z+1.05,2.3,2.1,top)
    if(s<0){
      door(m-11.16,4.25,top-o.base,true)
      slab(x+4.7,z+1.05,7.1,2.1,top)
      // The dock's exposed face starts beside the stair and wraps its
      // east end. Riders can still approach from the west ramp.
      b.steps.solids?.box(x+4.7,z+2.05,7.1,.1,0,top-2,top)
      b.steps.solids?.box(x+8.2,z+1.05,.1,2.1,0,top-2,top)
      // A flush run of shallow treads follows the sloping ramp surface.
      const start=x-1.15,run=7.6,low=ground(start-run,z+1.05)
      for(let k=0;k<64;k++)slab(start-run*(k+.5)/64,z+1.05,run/64,2.1,top-(top-low)*k/64)
      for(const side of [-1,1]){
        const c=z+1.05+side*.98
        b.box(start-run/2,(low+top)/2+.94,c,Math.hypot(run,top-low),.06,.06,iron,0,Math.atan2(top-low,run))
        for(let k=0;k<=32;k++)b.box(start-run*k/32,top+.46-(top-low)*k/32,c,.035,.94,.035,iron)
      }
      b.steps.flight(start-run,z+1.05,1,0,run,2.1,true)
    }
    const run=2.94,foot=z+2.1+run,low=ground(x,foot)
    for(let k=0;k<9;k++)slab(x,foot-(k+.5)*run/9,2.3,run/9,low+(top-low)*(k+1)/9)
    for(const side of [-1,1]){
      const a=x+side*1.08
      b.box(a,(low+top)/2+1,foot-run/2,.06,.06,Math.hypot(run,top-low),iron,0,0,Math.atan2(top-low,run))
      for(let k=0;k<=18;k++)b.box(a,low+.51+(top-low)*k/18,foot-run*k/18,.038,1,.038,iron)
      if(s>0){
        b.steps.solids?.box(a,z+1.05,.06,2.1,0,top-2,top+1.03)
        b.box(a,top+1,z+1.05,.06,.06,2.1,iron)
        for(let k=1;k<=9;k++)b.box(a,top+.5,z+2.1-k*.2,.038,1,.038,iron)
      }
    }
    b.steps.flight(x,foot,0,-1,run,2.3,true)
  }
}
