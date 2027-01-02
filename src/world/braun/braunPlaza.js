import * as T from 'three'
import { gymGarden } from './braunGarden'
import { entranceLabels } from '../athletics/athleticsWalk'
import { roomGlow } from '../../engine/lighting'
import {
  gymYaw,
  northDoor,
  northPitch,
  gymPoint,
  gymPitch,
  reveal,
  glassLine,
  halfBay,
  halfFront,
  outerTrim,
  atPiers,
} from './braunPlan'

const stone = '#f4e9d8',
  recess = '#d0c0ab',
  edge = '#dacbb6',
  iron = '#292228'
const glass = '#494b4e',
  rail = '#322a2b'
const { sin, cos, PI } = Math
const spring = 4.11,
  rise = 1.71,
  head = 2.16
const cobble = '#90523c'

// Take the sill as the common datum for both glazed leaves and lettering.
// The flight model uses the grade independently on the two wings.
function frame(b, y) {
  function pt(u, h, v) {
    const [x, z] = gymPoint(u, v)
    return [x, y + h, z]
  }
  function box(u, h, v, w, d, t, color) {
    b.box(...pt(u, h, v), w, d, t, color, gymYaw)
  }
  // A flat metal bar. Used only where it sits directly on a pane.
  function strip(x, h, X, H, width, v, color = iron) {
    const k = (width * 0.5) / Math.hypot(X - x, H - h),
      a = (H - h) * k,
      c = (x - X) * k
    b.quad(
      pt(x + a, h + c, v),
      pt(X + a, H + c, v),
      pt(X - a, H - c, v),
      pt(x - a, h - c, v),
      color,
    )
  }
  return { b, pt, box, strip }
}

function fanlight({ b, pt, box, strip }, u, glow) {
  const R = halfBay,
    t = glassLine
  const center = pt(u, spring, t)
  const point = (i, v) => pt(u + R * cos((i * PI) / 20), spring + rise * sin((i * PI) / 20), v)
  const crown = spring + rise
  for (let i = 0; i < 20; i++) {
    const a = point(i, t),
      c = point(i + 1, t),
      A = point(i, reveal),
      C = point(i + 1, reveal)
    b.quad(center, a, c, center, glass, 1, glow)
    // Deep plaster reveal with a dark soffit and a solid spandrel.
    b.quad(c, a, A, C, recess, 0.55)
    b.quad(A, [A[0], center[1] + rise, A[2]], [C[0], center[1] + rise, C[2]], C, stone, 0.92)
    for (const [scale, width] of [
      [0.96, 0.065],
      [0.56, 0.048],
    ]) {
      const r = scale * R,
        h = scale * rise
      const p = (i * PI) / 20,
        q = ((i + 1) * PI) / 20
      strip(
        u + r * cos(p),
        spring + h * sin(p),
        u + r * cos(q),
        spring + h * sin(q),
        width,
        t + 0.02,
      )
    }
  }
  for (const a of [0.25, 0.5, 0.75]) {
    const angle = PI * a
    strip(u, spring, u + R * 0.96 * cos(angle), spring + rise * 0.96 * sin(angle), 0.048, t + 0.03)
  }
  const sill = head + 0.365
  b.quad(
    pt(u - R, sill, t),
    pt(u + R, sill, t),
    pt(u + R, spring, t),
    pt(u - R, spring, t),
    glass,
    1,
    glow,
  )
  for (let j = 0; j <= 4; j++)
    box(
      u + (j - 2) * R * 0.5,
      (sill + spring) * 0.5,
      t + 0.024,
      j % 4 ? 0.047 : 0.088,
      spring - sill,
      0.05,
      iron,
    )
  for (let j = 0; j <= 3; j++)
    box(u, sill + (j * (spring - sill)) / 3, t + 0.04, 2 * R, j % 3 ? 0.052 : 0.079, 0.055, iron)
  box(u, (head + sill) * 0.5, t + 0.073, 2 * R, sill - head - 0.022, 0.16, '#e8dcca')
  box(u, head + 0.018, t + 0.16, 2 * R, 0.04, 0.046, '#ab9987')
  // Shade the perimeter, keeping the strips away from the door handles.
  for (const k of [-1, 1]) {
    box(u + k * (R - 0.045), spring * 0.5, t + 0.016, 0.088, spring, 0.115, iron)
    box(u + k * (R - 0.056), spring * 0.5, t - 0.065, 0.113, spring, 0.113, recess)
  }
  box(u, crown + 0.01, t - 0.135, 2 * R, 0.16, 0.2, recess)
}

function doors({ b, pt, box, strip }, u, divided, room) {
  const r = halfBay
  const v = glassLine
  b.quad(
    pt(u - r, 0.04, v),
    pt(u + r, 0.04, v),
    pt(u + r, head, v),
    pt(u - r, head, v),
    '#29262a',
    0.79,
    room,
  )
  // Narrow panes in each leaf of the three middle entrances. The two depths
  // keep crossing bars apart, between the glazing and the rails.
  if (divided)
    for (const k of [-1, 1]) {
      strip(u + k * 0.45, 0.26, u + k * 0.45, head - 0.04, 0.031, v + 0.013)
      for (const h of [1, 1.4])
        strip(u + (k - 1) * 0.45, h, u + (k + 1) * 0.45, h, 0.031, v + 0.016)
    }
  // Paired doors, two narrow sidelights, centre kick plates and separate pulls.
  for (const y of [0.046, 1.2, head - 0.042]) box(u, y, v + 0.056, 2 * r, 0.09, 0.075, rail)
  // In the lobby view the divided lights continue across both sidelights.
  for (const y of [0.73, 1.668]) box(u, y, v + 0.061, 2 * r, 0.052, 0.055, iron)
  box(u, 1.05, v + 0.058, 0.114, 2.1, 0.092, iron)
  for (const k of [-1, 1]) {
    box(u + k * 0.902, head * 0.5, v + 0.052, 0.093, head, 0.09, iron)
    box(u + k * 0.45, 0.143, v + 0.051, 0.86, 0.24, 0.062, '#30282a')
    box(u + k * 0.116, 1.092, v + 0.106, 0.13, 0.435, 0.029, '#53473f')
    box(u + k * 0.111, 1.084, v + 0.193, 0.031, 0.369, 0.031, '#af9b7f')
    for (const d of [-1, 1])
      box(u + k * 0.111, 1.084 + d * 0.167, v + 0.15, 0.031, 0.03, 0.081, '#8a765a')
  }
  box(u, 0.014, v + 0.181, 2 * r, 0.041, 0.437, '#9e9384')
}

const lampLid = new T.ConeGeometry(1, 1, 8)
const lantern = new T.CylinderGeometry(1, 0.57, 1, 8)
function fixture({ b, pt, box }, u, h = 2.97) {
  const v = reveal + 0.27
  box(u, h - 0.01, reveal + 0.03, 0.14, 0.53, 0.081, iron)
  box(u, h + 0.25, reveal + 0.159, 0.044, 0.048, 0.281, iron)
  box(u, h - 0.238, reveal + 0.146, 0.032, 0.045, 0.247, iron)
  b.shape(lantern, ...pt(u, h, v), 0.144, 0.496, 0.144, '#fff3d4')
  for (const d of [-1, 1]) {
    box(u + d * 0.106, h, v + 0.072, 0.021, 0.516, 0.051, iron)
    box(u + d * 0.067, h, v + 0.099, 0.016, 0.503, 0.028, iron)
  }
  b.shape(lampLid, ...pt(u, h + 0.362, v), 0.215, 0.247, 0.215, iron)
  for (const [dy, r, l] of [
    [-0.26, 0.11, 0.076],
    [0.244, 0.193, 0.058],
    [0.491, 0.04, 0.094],
    [-0.35, 0.044, 0.116],
  ])
    b.cyl(...pt(u, h + dy, v), r, l, iron)
}

export function gymFacade(b, y) {
  const f = frame(b, y),
    { box } = f
  const width = 2 * halfFront,
    pier = gymPitch - 2 * halfBay
  box(0, 4.424, 0.53, width, 10.665, 1.28, recess)
  box(0, 7.8, 1.548, width, 3.96, 0.704, stone)
  for (let j = -2; j <= 2; j++) {
    // A door and the fanlight over it are one opening, keyed on the fanlight.
    const room = roomGlow(...f.pt(j * gymPitch, 3.37, glassLine))
    fanlight(f, j * gymPitch, room)
    doors(f, j * gymPitch, Math.abs(j) <= 1, room)
  }
  for (let j = -2.5; j <= 2.5; j++) {
    const u = j * gymPitch,
      outside = Math.abs(j) === 2.5
    const x = outside ? u + (outerTrim / 2) * Math.sign(j) : u,
      w = outside ? pier + outerTrim : pier
    box(x, 2.49, 1.51, w, 6.66, 0.78, stone)
    box(x, spring, reveal - 0.34, w + 0.074, 0.082, 0.82, edge)
    box(x, 0.028, reveal - 0.32, w + 0.032, 0.232, 0.714, cobble)
    fixture(f, u)
  }
  // B23 horizontal returns cluster at about 7.5 and 9.25 m over the doors.
  for (const [y, h, v, d, c] of [
    [7.035, 0.084, 1.98, 0.16, recess],
    [7.184, 0.22, 2.036, 0.32, edge],
    [7.371, 0.157, 2.14, 0.54, stone],
    [8.945, 0.094, 2.028, 0.28, edge],
    [9.075, 0.156, 2.052, 0.4, stone],
    [9.211, 0.116, 2.137, 0.552, edge],
    [9.805, 0.122, 1.202, 1.841, stone],
  ])
    box(0, y, v, width + 0.142, h, d, c)
  for (const [u, w] of [
    [0, 10.47],
    [-7.449, 3.024],
    [7.449, 3.024],
  ]) {
    box(u, 8.238, 1.985, w, 1.036, 0.19, edge)
    box(u, 8.238, 2.064, w - 0.201, 0.826, 0.063, stone)
    box(u, 7.72, 2.058, w + 0.105, 0.071, 0.204, recess)
    box(u, 8.751, 2.048, w + 0.02, 0.05, 0.131, edge)
  }
  for (let i = -2; i <= 2; i++) box(i * gymPitch, 6.401, 1.903, 0.014, 1.16, 0.014, edge)
  box(1.5 * gymPitch, 1.675, reveal + 0.052, 0.478, 0.332, 0.095, '#3d2b20')
}

function signs(scene, { pt }, plaque, ground) {
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 256
  const g = canvas.getContext('2d')
  g.fillStyle = '#523f3159'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '95px Georgia, serif'
  const text = 'BRAUN   ATHLETIC   CENTER'
  g.fillText(text, 771, 80, 1352)
  g.fillStyle = '#524640'
  g.fillText(text, 768, 76, 1352)
  g.fillStyle = '#ffe8b2'
  g.font = 'bold 34px Georgia, serif'
  for (const [i, s] of ['BRAUN', 'ATHLETIC', 'CENTER'].entries())
    g.fillText(s, 112, 153 + i * 36, 196)
  // Share the unused right side of the lettering sheet. The name and
  // attribution are a short identification, not a copy of the inscription.
  g.fillStyle = '#786f65'
  g.fillRect(256, 135, 150, 116)
  g.fillStyle = '#f5e8c7'
  g.font = 'bold 22px Georgia, serif'
  g.fillText('Bernoulli', 331, 164, 140)
  g.fillRect(286, 180, 90, 1)
  g.font = '14px Georgia, serif'
  g.fillText('Walter Horak', 331, 201, 140)
  g.fillText('2023', 331, 223, 140)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const p = [],
    uv = [],
    indices = []
  function label(u, v, h, w, H, W, top, bottom) {
    const n = p.length / 3
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        p.push(...pt(u + b * w * 0.5, h + a * H * 0.5, v))
        uv.push(b < 0 ? 0 : W / 1536, 1 - (a > 0 ? top : bottom) / 256)
      }
    indices.push(n, n + 1, n + 3, n, n + 3, n + 2)
  }
  label(0, 2.117, 8.235, 10.14, 0.875, 1536, 0, 134)
  label(gymPitch * 1.5, 2.009, 1.675, 0.444, 0.297, 224, 135, 252)
  const start = p.length / 3
  for (const [i, point] of plaque.entries()) {
    p.push(...point)
    uv.push((i % 2 ? 405 : 257) / 1536, 1 - (i < 2 ? 250 : 136) / 256)
  }
  indices.push(start, start + 1, start + 3, start, start + 3, start + 2)
  entranceLabels(g,ground,p,uv,indices)
  const planes = new T.BufferGeometry()
  planes.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  planes.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  planes.setIndex(indices)
  planes.computeVertexNormals()
  const mesh = new T.Mesh(planes, new T.MeshLambertMaterial({ map, alphaTest: 0.41 }))
  mesh.userData.prepareShader = true
  mesh.receiveShadow = true
  scene.add(mesh)
}

const tapered = new T.CylinderGeometry(1, 0.79, 1, 12)
const rim = new T.CylinderGeometry(1, 1, 1, 36)
function tuft({ b, pt }, u, v, y, w, index) {
  for (let i = 0; i < 19; i++) {
    const a = 2.4 * i + index * 0.8,
      H = w * (0.6 + 0.076 * (i % 9)),
      radius = w * (0.09 + 0.045 * i)
    const dx = sin(a) * 0.1 * w,
      dz = -cos(a) * 0.1 * w
    const tip = pt(u + radius * cos(a), y + H - 0.38 * radius, v + radius * sin(a))
    b.quad(
      pt(u - dx, y, v - dz),
      pt(u + dx, y, v + dz),
      tip,
      tip,
      ['#819062', '#9ba67b', '#788460', '#687e63'][i % 4],
      0.47,
    )
  }
}
export function gymPlaza(scene, b, ground, y) {
  // The archive photo shows a single charcoal mat beyond the center sill.
  function corner(u, v) {
    const [x, z] = gymPoint(u, v)
    return [x, ground(x, z) + 0.014, z]
  }
  b.quad(corner(-1.13, 3.18), corner(1.13, 3.18), corner(1.13, 1.73), corner(-1.13, 1.73), '#51494a')
  const plaque = gymGarden(b, ground)
  signs(scene, frame(b, y), plaque, ground)
  for (const { u, v, r, h, type } of atPiers) {
    const f = frame(b, ground(...gymPoint(u, v)))
    if (type === 'pot') {
      b.shape(tapered, ...f.pt(u, 0.185, v), r * 0.895, 0.45, r * 0.895, '#b7613c')
      b.cyl(...f.pt(u, 0.428, v), r, 0.075, '#cc7046')
      b.cyl(...f.pt(u, 0.468, v), r * 0.84, 0.016, '#594734')
      tuft(f, u, v, 0.47, h - 0.46, 7)
    } else {
      b.shape(rim, ...f.pt(u, 0.487, v), r, 0.928, r, '#bbb4a7')
      b.shape(rim, ...f.pt(u, 0.951, v), r * 0.743, 0.005, r * 0.743, '#473f39')
      b.cyl(...f.pt(u, 0.018, v), 0.418, 0.1, '#82786d')
    }
  }
}

// The 2023 tower photographs show the gym's plain north and west walls.
// Estimated stations along the north wall increase toward Wilson.
export function gymSide(b, o, sideIndex, len, pos, put) {
  const north = sideIndex === 24
  const box = (u, v, s, w, h, d, c) => put(u, v, w, h, s, d, c)
  const lamp = {
    b,
    pt: (u, v, s) => pos(u, v, s - reveal),
    box: (u, v, s, ...args) => box(u, v, s - reveal, ...args),
  }
  const n = Math.round(len / 5.35)
  for (let i = 1; i < n; i++) box((len * i) / n, 4.25, 0.013, 0.03, 9.5, 0.027, '#ccbeaa')
  if (!north) {
    const u = 14.12
    box(u, 1.89, 0.036, 2.53, 4.15, 0.11, stone)
    for (const s of [-1, 1]) {
      box(u + s * 0.514, 1.18, 0.097, 0.994, 2.52, 0.114, '#ce5625')
      box(u + s * 0.114, 1.12, 0.175, 0.037, 0.48, 0.051, iron)
      fixture(lamp, u + s * 1.76, 3.31)
    }
    box(u, 3.23, 0.094, 2.11, 1.39, 0.108, iron)
    for (let i = 0; i < 8; i++) box(u, 2.69 + i * 0.15, 0.16, 2.03, 0.066, 0.079, '#524c45')
    return
  }
  // The 2023 tower view locates the glazed door at x=-212.18.
  // The September 2024 walk resolves the other two leaves and five
  // projecting banners. Bay spacing, trim and guard lengths are fits.
  // None of the three side doors is the public plaza entrance.
  const door = northDoor, pitch = northPitch
  for (let i = 0; i < 6; i++) {
    const u = door - pitch * i
    const leaf = i === 0 || i === 3 || i === 4
    for (const y of leaf ? [5.54] : [1.93, 5.54]) {
      box(u, y, .037, 1.68, 2.25, .097, stone)
      box(u, y-1.073, .124, 1.72, .1, .149, edge)
      box(u, y, .103, 1.39, 1.968, .059, glass)
      box(u, y, .147, .066, 1.97, .05, iron)
      for (const s of [-1, 1]) box(u, y + s * .328, .148, 1.39, .049, .053, iron)
    }
    if (!leaf) continue
    // Inset orange steel with two concentric returns. Keep the lower
    // ends in the pavement as the grade falls towards Wilson.
    box(u,1.176,.037,2.08,2.742,.104,recess)
    for (const [w,s,d,t] of [[2.43,.119,.209,stone],[1.72,.103,.155,edge]]) {
      const height=w===2.43 ? 2.831 : 2.532
      for (const side of [-1,1]) box(u+side*(w-.221)/2,(height-.31)/2,s,.221,height+.09,d,t)
      box(u,height-.11,s,w,.22,d,t)
    }
    box(u,1.055,.111,1.196,2.438,.044,iron)
    box(u,1.041,.151,1.091,2.374,.057,'#ce5625')
    const hinge=i===3 ? -1 : 1
    for (const y of [.255,1.02,1.954]) box(u+hinge*.532,y,.189,.052,.163,.042,iron)
    if (!i) box(u-.25,1.505,.186,.242,.69,.034,glass)
    box(u-hinge*.418,1.019,.207,.083,.211,.076,iron)
  }
  for (const u of [6.907,door-2.5*pitch,20.48,27.94,35.68]) fixture(lamp,u,2.79)
  box(door-1.5*pitch,4.33,.09,.214,9.2,.203,stone)
  const [x,,z]=pos(0,0,0), [X,,Z]=pos(1,0,0)
  const angle=Math.atan2(z-Z,X-x)
  for (let i=0;i<5;i++) {
    const u=door-i*pitch
    for (const y of [3.242,4.042]) box(u,y,.44,.042,.046,.894,iron)
    box(u,3.642,.471,.038,.776,.67,'#ad422b')
    const [a,,r]=pos(u,0,.446)
    b.contacts?.box(a,r,.048,.89,angle,o.base+3.219,o.base+4.065)
  }
  // Surveyed low returns at (-213.3,392.5) agree with the short
  // western return. Match collision to the rotation of this edge.
  const railY = .881
  function barrier(u, v, w, d) {
    const [x, , z] = pos(u, 0, v)
    box(u,railY,v,w,.046,d,rail)
    b.contacts?.box(x,z,w,d,angle,o.base-.32,o.base+railY+.023)
  }
  for (const u of [door,door-3*pitch]) {
    barrier(u-.765,1.31,3.82,.047)
    barrier(u+1.12,.707,.047,1.21)
    barrier(u-1.944,.241,1.495,.047)
    for (const station of [1.12,-.017,-1.177,-2.65]) {
      for(const offset of station< -1||station>1?[1.31,.241]:[1.31])
        box(u+station,.358,offset,.047,1.055,.047,rail)
    }
  }
}
