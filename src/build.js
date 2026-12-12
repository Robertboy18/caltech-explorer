import { fairchild, kellogg } from './quads'
import { jorgensen } from './jorgensen'
import { resnick } from './resnick'
import { directory } from './directory'
import { bechtel } from './bechtel'
import { chen } from './chen'
import { catsNumber, rooms as recRooms, catsFacade } from './housing'
import { hameetman } from './hameetman'
import { studentServices, athenaeum } from './east'
import { onCourt } from './tennis'
import { tennis } from './courtModels'
import { glazing, reflects } from './glazing'
import { profiles } from './profiles'
import { facadeBay } from './facades'
import { terrainSampler, groundMesh, pools } from './relief'
import { haze, soil, sprays, palm } from './detail'
import { surfaces } from './surfaces'
import { landmark, details } from './campus'
import * as T from 'three'
import { bounds, occupied, inside } from './geo'
const tau = Math.PI * 2,
  S = Math.sin,
  C = Math.cos
let seed = 823
function rnd() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const pick = (a) => a[Math.floor(rnd() * a.length)]
const mat = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
})
export const nightLight = { value: 0 }
mat.onBeforeCompile = haze
const architecture = mat.clone()
architecture.onBeforeCompile = (shader) => {
  haze(shader)
  shader.uniforms.lamps = nightLight
  shader.vertexShader =
    'attribute float lamp; varying float glow;\n' +
    shader.vertexShader.replace(
      '#include <color_vertex>',
      '#include <color_vertex>\nglow=lamp;',
    )
  shader.fragmentShader =
    'uniform float lamps; varying float glow;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight+=lamps*glow*vec3(1.,.60,.22);\n#include <opaque_fragment>',
    )
  glazing(shader)
}
const cube = new T.BoxGeometry(),
  round = new T.CylinderGeometry(1, 1, 1, 24),
  ball = new T.IcosahedronGeometry(1)
const tm = new T.Matrix4(),
  obj = new T.Object3D(),
  v = new T.Vector3(),
  col = new T.Color()
class Batch {
  p = []
  c = []
  lamps = []
  panes = []
  vertex(x, y, z, c, m = 1) {
    this.panes.push(reflects(c))
    col.set(c)
    this.p.push(x, y, z)
    this.c.push(col.r * m, col.g * m, col.b * m)
  }
  shape(g, x, y, z, w, h, d, c, ry = 0, rz = 0, rx = 0) {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(rx, ry, rz, 'YXZ')
    obj.updateMatrix()
    tm.copy(obj.matrix)
    const a = g.attributes.position
    for (let i = 0; i < (g.index?.count || a.count); i++) {
      v.fromBufferAttribute(a, g.index ? g.index.getX(i) : i).applyMatrix4(tm)
      this.vertex(v.x, v.y, v.z, c)
    }
  }
  box(...a) {
    this.shape(cube, ...a)
  }
  cyl(x, y, z, r, h, c) {
    this.shape(round, x, y, z, r, h, r, c)
  }
  quad(a, b, c, d, t, m = 1) {
    if (
      ['#466875', '#4e7783', '#415c6b', '#527483'].includes(t) &&
      Math.sin(a[0] * 4.2 + a[1] * 13 + a[2] * 9) > 0.13
    )
      this.lamps.push(this.p.length / 3)
    for (const p of [a, b, c, a, c, d])
      this.vertex(...p, t, p === a || p === b ? m : 1)
  }
  mesh(lit = false) {
    const g = new T.BufferGeometry()
    for (let k of ['p', 'c'])
      g.setAttribute(
        k == 'p' ? 'position' : 'color',
        new T.Float32BufferAttribute(this[k], 3),
      )
    if (lit) {
      let a = new Float32Array(this.p.length / 3)
      for (let i of this.lamps) a.fill(0.84, i, i + 6)
      g.setAttribute('glazing', new T.Uint8BufferAttribute(this.panes, 1))
      g.setAttribute('lamp', new T.BufferAttribute(a, 1))
    }
    g.computeVertexNormals()
    let m = new T.Mesh(g, lit ? architecture : mat)
    m.receiveShadow = m.castShadow = true
    return m
  }
}
function structure(b, o, ground, glass) {
  if (o.code === '038') return kellogg(b, o)
  if (o.code === '043') return fairchild(b, o, ground)
  if (o.code === '080') return jorgensen(b, glass, o, ground)
  if (o.code === '019') return resnick(b, glass, o, ground)
  const {
    p,
    holes,
    h,
    name,
    base: y,
    bounds: [l, t, r, d],
  } = o
  if (o.code === '014') return bechtel(b, glass, o, ground)
  if (o.code === '018') return chen(b, o)
  if (o.code === '051') return hameetman(b, o)
  if (o.code === '061') return athenaeum(b, o, ground)
  if (o.code === '086') return studentServices(b, o, ground)
  if (landmark(b, o)) return
  const core = l > -335 && r < 360 && t > -385 && d < 510
  const profile = profiles[o.code]
  const terra = o.cat ? false : (profile?.pitched ?? rnd() < 0.38)
  const wall = o.cat
    ? '#c4ad8c'
    : profile?.wall ||
      pick(['#c7b69f', '#efdfc5', '#d6cec2', '#e3d1b6', '#b4ae98', '#dac2b3'])
  const roof = o.cat
    ? '#d2cfc0'
    : profile?.roof ||
      (terra
        ? pick(['#8f5240', '#965737', '#77564b'])
        : pick(['#aeabb0', '#b5ad98', '#7e7365']))
  const trim = profile?.trim || '#dcc7aa'
  const floors = Math.min(6, Math.max(1, Math.round(h / 3.9))),
    fh = h / floors
  const rings = [p, ...holes],
    points = rings.flat()
  for (let tri of T.ShapeUtils.triangulateShape(
    ...[p, holes].map((s, i) =>
      i
        ? s.map((v) => v.map((a) => new T.Vector2(...a)))
        : s.map((a) => new T.Vector2(...a)),
    ),
  )) {
    for (let i of tri) {
      let [x, z] = points[i]
      b.vertex(x, y + h, z, roof)
    }
  }
  for (let ring of rings)
    ring.forEach(([x, z], i) => {
      const [X, Z] = ring[(i + 1) % ring.length],
        len = Math.hypot(X - x, Z - z)
      if (!len) return
      const a = (X - x) / len,
        c = (Z - z) / len,
        ang = Math.atan2(-c, a)
      // Outer rings run clockwise in the projected x,z plane.
      const pos = (u, v, s) => [x + u * a - c * s, y + v, z + u * c + a * s]
      function plane(u, v, w, H, s, color, m = 0.83) {
        b.quad(
          pos(u, v, s),
          pos(u + w, v, s),
          pos(u + w, v + H, s),
          pos(u, v + H, s),
          color,
          m,
        )
      }
      function box(u, v, w, H, s, D, color) {
        b.box(...pos(u, v, s), w, H, D, color, ang)
      }
      plane(0, -4, len, h + 4, 0, wall, 0.52)
      if (o.cat) return catsFacade(o, len, plane, box)
      if (o.code === '003' && x > -181 && X < -189 && Z < 400) return
      if (o.code === '076' || o.code === '077') {
        const trim = '#d6ccb6'
        for (let j = 0; j < 3; j++) {
          plane(0, j * fh + 0.52, len, fh - 0.73, 0.07, '#354c51')
          box(len / 2, j * fh + 0.29, len + 0.04, 0.53, 0.14, 0.57, trim)
          box(0, j * fh + fh / 2, 0.12, fh, 0.16, 0.36, trim)
          if (len > 2.4)
            box(len * 0.5, j * fh + fh / 2, 0.065, fh, 0.14, 0.18, '#253638')
        }
        box(len / 2, h, len + 0.04, 0.4, 0.32, 0.8, trim)
        return
      }
      if (len < 1.1) return
      if (core) box(len / 2, h - 0.1, len + 0.14, 0.42, 0, 0.54, trim)
      if (terra && len > 5) {
        b.quad(
          pos(0, h + 0.14, 0.5),
          pos(len, h + 0.14, 0.5),
          pos(len - 2, h + 2, -3.6),
          pos(2, h + 2, -3.6),
          roof,
          0.87,
        )
        b.quad(
          pos(2, h + 2, -3.6),
          pos(len - 2, h + 2, -3.6),
          pos(len - 2, h, -6.5),
          pos(2, h, -6.5),
          roof,
        )
        for (let end of [0, len]) {
          let u = end ? len - 2 : 2
          b.quad(
            pos(end, h, 0.5),
            pos(u, h, -6.5),
            pos(u, h + 2, -3.6),
            pos(end, h, 0.5),
            roof,
          )
        }
        if (core) box(len / 2, h, len + 0.6, 0.24, 0.3, 0.62, '#954527')
      }
      if (facadeBay(b, o, len, plane, box, pos, rnd, ground) || len < 3) return
      // Surrounding Pasadena blocks use simpler geometry at street scale.
      const n = Math.max(1, Math.floor(len / 3.75)),
        w = len / n
      for (let j = 0; j < floors; j++)
        for (let i = 0; i < n; i++) {
          plane(
            w * (i + 0.2),
            j * fh + fh * 0.24,
            w * 0.58,
            fh * 0.52,
            0.08,
            '#415c6b',
          )
          plane(i * w + 0.14, j * fh + 0.3, w - 0.25, 0.16, 0.1, trim)
        }
    })
  if (core && !terra && r - l > 12 && d - t > 12) {
    for (let i = 0; i < 4; i++) {
      let x = l + 4 + rnd() * (r - l - 8),
        z = t + 4 + rnd() * (d - t - 8)
      if (occupied([o], x, z)) {
        b.box(x, y + h + 0.6, z, 4, 1.3, 2.6, '#adac9d')
        b.box(x, y + h + 1.3, z, 4.15, 0.15, 2.7, '#f9e6ca')
      }
    }
  }
}
function landscape(scene, data, ground) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 4096
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(2.048, 2.048)
  ctx.translate(1000, 1000)
  ctx.fillStyle = '#aec476'
  ctx.fillRect(-1000, -1000, 2000, 2000)
  function disk(x, z, r, c) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(x, z, r, 0, tau)
    ctx.fill()
  }
  function line(p, c, w) {
    ctx.beginPath()
    p.forEach(([x, z]) => ctx.lineTo(x, z))
    ctx.strokeStyle = ctx.fillStyle = c
    if (w) {
      ctx.lineWidth = w
      ctx.stroke()
    } else ctx.fill()
  }
  for (let i = 0; i < 50000; i++)
    disk(rnd() * 1600 - 800, rnd() * 1500 - 800, rnd() * 4, '#507e4220')
  for (let [p, k] of data.areas)
    line(p, k === 'water' ? '#42acbf' : k === 'grass' ? '#91bb60' : '#929490')
  ctx.lineCap = ctx.lineJoin = 'round'
  for (let [p, w] of data.paths) line(p, '#c8b598', w + 1)
  for (let [p, w, k] of data.paths)
    line(p, w < 4 || k === 'pedestrian' ? '#f6e2c5' : '#777e85', w)
  ctx.setLineDash([4, 5])
  for (let [p, w] of data.paths) if (w >= 9) line(p, '#ffe6aa', 0.38)
  ctx.setLineDash([])
  surfaces(ctx, data)
  for (let i = 0; i < 42000; i++)
    disk(rnd() * 620 - 295, rnd() * 950 - 370, rnd() * 0.74, '#4f422610')
  for (let { p } of data.buildings) line(p, '#43392444', 3)
  const clear = data.surfaces
    .filter(([k]) => k === 'water' || k === 'Athletic Field')
    .map(([, ring, ...holes]) => ({ ring, holes, rect: bounds(ring) }))
  const trees = []
  function plant(x, z, k, size, designed = false) {
    // Keep trunks away from the start of each view and its sightline.
    if (
      !designed &&
      data.visits.some(({ walk: [a, c], x: X, z: Z }) => {
        if (Math.abs(x - a) > 13 || Math.abs(z - c) > 13) return false
        const u = X - a,
          v = Z - c,
          len = Math.hypot(u, v) || 1
        const d = Math.min(
          0.74,
          10 / len,
          Math.max(0, ((x - a) * u + (z - c) * v) / (len * len)),
        )
        return (x - a - u * d) ** 2 + (z - c - v * d) ** 2 < 1.48
      })
    )
      return
    if (
      !designed &&
      ((x > 30 && x < 101 && z > -323 && z < -258) ||
        (x > 112 && x < 152 && z > -47 && z < -12) ||
        (x > -217 && x < -159 && z > -135 && z < -70))
    )
      return
    if (
      onCourt(x, z, Math.max(1.2, size * 0.27)) ||
      clear.some(
        ({ ring, holes, rect: [l, t, r, d] }) =>
          x >= l &&
          x <= r &&
          z >= t &&
          z <= d &&
          inside(ring, x, z) &&
          !holes.some((a) => inside(a, x, z)),
      ) ||
      (x > 53 && x < 80 && z > 18 && z < 60) ||
      (x > 8 && x < 23 && z > 107 && z < 128) ||
      (x > 218 && x < 250 && z > -102 && z < -85) ||
      (x > 302 && x < 331 && z > 113 && z < 151 && k !== 1)
    )
      return
    trees.push([x, z, k, size])
    disk(x, z, size * 0.39, '#22302120')
    disk(x, z, size * 0.25, '#34332827')
  }
  for (const [x, z, size] of [
    [46, -306, 7],
    [47, -296, 7],
    [40, -311, 8],
    [67, -310, 8],
    [75, -305, 6],
    [92, -309, 9],
    [91, -271, 6],
    [56, -271, 6],
    [116, -25, 7],
    [145, -26, 8],
    [-215, -123, 8],
    [-163, -121, 7],
  ])
    plant(x, z, 0, size, true)
  for (let [x, z, palm] of data.trees)
    if (!(x > -118 && x < -58 && z > 199 && z < 222))
      plant(x, z, palm ? 1 : 0, 7 + rnd() * 8)
  for (let i = 0; i < 4800; i++) {
    let x = rnd() * 1150 - 540,
      z = rnd() * 1120 - 620
    if (
      (x > -353 && x < -326 && z > -297 && z < -80) ||
      (x > 158 && x < 285 && z > -272 && z < -252) ||
      (x > 251 && x < 334 && z > -36 && z < -10) ||
      (x > -169 && x < -130 && z > -279 && z < -246) ||
      (z > 186 && z < 219 && x > -18 && x < 31) ||
      (z > -301 && z < -270 && x > 228 && x < 292) ||
      (x > -130 && x < -57 && z > 196 && z < 222) ||
      (x > -124 && x < -78 && z > -28 && z < -8) ||
      (x > 106 && x < 151 && z > 5 && z < 55) ||
      (x > 154 && x < 199 && z > -30 && z < 0) ||
      occupied(data.buildings, x, z) ||
      (Math.abs(x + 22) < 20 && z < 0 && z > -195) ||
      (z > 78 && z < 105 && x > -100 && x < 297) ||
      (z > 260 && x > -205 && x < 20)
    )
      continue
    let color = ctx.getImageData(
      Math.round(2048 + x * 2.048),
      Math.round(2048 + z * 2.048),
      1,
      1,
    ).data
    if (color[1] <= color[0] || color[2] > 169) continue
    plant(x, z, rnd() < 0.09 ? 1 : rnd() < 0.078 ? 2 : 0, 4 + rnd() * 9)
  }
  for (const [x, z] of [
    [-309, -310],
    [-311, -273],
    [-347, -291],
    [-347, -317],
    [-366, -275],
    [-365, -302],
    [-347, -250],
    [-350, -230],
    [-329, -219],
    [-329, -192],
    [-365, -206],
    [-341, -185],
    [-362, -154],
    [-336, -137],
    [-331, -109],
    [-364, -91],
    [-366, -119],
    [-308, -174],
    [-280, -158],
    [-287, -154],
    [-286, -143],
    [184, -387],
    [197, -383],
    [173, -377],
    [145, 29],
    [137, 43],
    [151, 49],
    [354, 41],
    [343, 45],
    [305, 45],
    [337, 53],
    [301, 60],
    [343, 66],
    [240, -110],
    [244, -78],
  ])
    plant(x, z, 0, 7 + Math.sin(x) * 2)
  for (let [x, z, h] of [
    [311.25, 117, 13],
    [328.88, 115, 10],
    [299, 111, 12],
    [317, 43, 11],
    [352, 43, 13],
    [360, 13, 10],
    [301, -6, 13],
    [339, -6, 16],
  ])
    plant(x, z, 1, h)
  for (let x = 122; x < 298; x += 10)
    for (let z of [87, 99]) plant(x, z, 3, 5 + rnd() * 2)
  for (let z = -130; z <= -28; z += 11)
    for (let x of [-37, -7]) plant(x, z, 0, 7 + rnd() * 3)
  for (let x = -96; x < -12; x += 14)
    for (let z of [76, 108])
      if (x > -66 || z === 76) plant(x, z, 1, 13 + rnd() * 7)
  for (let [x, z] of [
    [-6, 80],
    [26, 96],
    [18, 112],
    [-48, 114],
    [-90, 113],
    [-112, 81],
    [39, 84],
    [-26, 66],
  ])
    plant(x, z, 2, 9)
  for (let x = 42; x < 144; x += 14)
    for (let z of [83, 102]) plant(x, z, 1, 13 + rnd() * 6)
  for (let x = -103; x < 22; x += 7)
    for (let z of [118, 64]) plant(x, z, 0, 4 + rnd() * 5)
  // Shade the perimeter of the athletic district and the pool deck.
  for (let x = -222; x < 30; x += 7)
    plant(x, 570 + Math.sin(x) * 3, 0, 9 + Math.abs(Math.cos(x)) * 7)
  for (let x of [-169, -143, -120]) plant(x, 447, 1, 14)
  for (let z = -125; z < -32; z += 3.5)
    for (let x of [-39, -6]) plant(x, z, 0, 2.8)
  for (let x of [108, 119, 125, 143, 150, 154])
    plant(x, -211, 0, 2.6 + Math.abs(S(x)) * 2.4)
  for (let x = -209; x < -140; x += 3)
    if (x < -177 || x > -148) plant(x, -272, 0, 2.1 + Math.abs(S(x)) * 1.6)
  for (let z of [81, 104])
    for (let x = -99; x < -9; x += 2.8)
      if (Math.abs(x + 32) > 5 && (x < -51 || (z === 81 && x < -39)))
        plant(x, z, 3, 1.45 + 0.42 * Math.cos(x))
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  const g = groundMesh(ground)
  const m = new T.Mesh(g, soil(texture, rnd))
  m.receiveShadow = true
  scene.add(m)
  // One instanced batch per species and district for frustum culling.
  for (let k = 0; k < 4; k++) {
    let b = new Batch()
    if (k === 1) {
      b.shape(
        new T.CylinderGeometry(0.011, 0.018, 1, 9),
        0,
        0.5,
        0,
        1,
        1,
        1,
        '#80634a',
      )
      for (let n = 0; n < 7; n++)
        b.cyl(
          0,
          0.92 + n * 0.011,
          0,
          0.018 + (0.011 * n) / 7,
          0.013,
          n % 2 ? '#725337' : '#886342',
        )
    } else {
      b.shape(
        new T.CylinderGeometry(0.014, 0.029, 0.65, 6),
        0,
        0.325,
        0,
        1,
        1,
        1,
        '#6f513e',
      )
      for (let i = 0; i < 6; i++) {
        let t = i * 2.4,
          u = i === 5 ? 0 : 0.19
        const color = pick(
          k === 2
            ? ['#a771c2', '#ac84df', '#cd9ced']
            : k === 3
              ? ['#728951', '#849958', '#94a876']
              : ['#375432', '#48652d', '#54743a', '#374c2a', '#375438'],
        )
        b.shape(
          ball,
          u * S(t),
          i === 5 ? 0.84 : 0.58 + rnd() * 0.14,
          u * C(t),
          0.143,
          0.158,
          0.143,
          color,
          t,
        )
      }
    }
    const canopy = k === 1 ? palm(rnd) : sprays(k, rnd)
    let mesh = b.mesh(),
      groups = {}
    for (let [x, z, type, h] of trees)
      if (type === k)
        (groups[Math.floor(x / 160) + ',' + Math.floor(z / 160)] ??= []).push([
          x,
          z,
          h,
        ])
    for (let list of Object.values(groups)) {
      let inst = new T.InstancedMesh(mesh.geometry, mat, list.length)
      list.forEach(([x, z, h], i) => {
        obj.position.set(x, ground(x, z) - 0.12, z)
        obj.scale.setScalar(h)
        obj.rotation.set(0, rnd() * tau, 0)
        obj.updateMatrix()
        inst.setMatrixAt(i, obj.matrix)
        inst.setColorAt(i, new T.Color().setScalar(0.65 + rnd() * 0.55))
      })
      inst.castShadow = inst.receiveShadow = true
      scene.add(inst)
      if (canopy) {
        const leaves = new T.InstancedMesh(
          canopy.geometry,
          canopy.material,
          list.length,
        )
        leaves.instanceMatrix = inst.instanceMatrix
        leaves.instanceColor = inst.instanceColor
        leaves.receiveShadow = true
        leaves.castShadow = k === 1
        scene.add(leaves)
      }
    }
  }
}
export function build(scene, data, terrain, points, wet) {
  const ground = terrainSampler(terrain)
  const chunks = {},
    glass = new Batch()
  for (let o of data.buildings) {
    let [l, t, r, d] = (o.bounds = bounds(o.p)),
      x = (l + r) / 2,
      z = (t + d) / 2
    o.base = ground(x, z)
    o.cat = catsNumber(o.bounds)
    if (recRooms.includes(o.cat)) o.h = 4.28
    if (o.code === '086') o.base = ground(246, -93)
    if (o.code === '061') o.base = ground(321, 121)
    if (o.code === '018') o.base = ground(-160, -271) - 0.09
    if (o.code === '032') o.base = ground(-45, 92)
    if (o.code === '003') o.base = ground(-185, 407)
    if (o.code === '051') o.base = ground(118, 24)
    if (o.code === '019') o.base = 3.68
    if (o.code === '080') o.base = 0.015
    if (o.code === '038') o.base = -0.6
    if (o.code === '037') o.base = 0.5
    if (o.code === '043') o.base = -1.93
    if (o.code === '020') o.base = ground(-104, -28)
    if (o.code === '016') o.base = ground(133, -217)
    if (o.code === '036') o.base = ground(9, 185)
    if (o.code === '051') o.h = 10.6
    o.top =
      o.base +
      (/Beckman Auditorium/.test(o.name)
        ? 17
        : o.name === 'Caltech Hall'
          ? 40
          : o.h + 2)
    const b = (chunks[Math.floor(x / 90) + ',' + Math.floor(z / 90)] ??=
      new Batch())
    structure(b, o, ground, glass)
  }
  for (let b of Object.values(chunks)) scene.add(b.mesh(true))
  if (glass.p.length) {
    const panels = glass.mesh(true)
    panels.material = architecture.clone()
    panels.material.onBeforeCompile = architecture.onBeforeCompile
    panels.material.transparent = true
    panels.material.opacity = 0.295
    panels.material.depthWrite = false
    panels.material.forceSinglePass = true
    panels.castShadow = false
    scene.add(panels)
  }
  data.visits = directory(points, data.buildings, wet)
  landscape(scene, data, ground)
  let decor = new Batch()
  details(scene, decor, ground, data)
  pools(scene, decor, ground)
  tennis(scene, decor, ground)
  for (let [p, k, name] of data.areas)
    if (name === 'Turtle Pond') {
      for (let [x, z] of p)
        decor.shape(ball, x, ground(x, z), z, 0.46, 0.24, 0.37, '#908570')
    }
  for (let x = 126; x < 290; x += 20) {
    for (let z of [89, 97]) {
      const y = ground(x, z)
      decor.box(x, y + 0.48, z, 2, 0.16, 0.6, '#995335')
      for (let i of [-0.75, 0.75])
        decor.box(x + i, y + 0.25, z, 0.12, 0.5, 0.5, '#48464a')
      decor.cyl(x + 3, y + 1.6, z, 0.07, 3.2, '#394447')
      decor.cyl(x + 3, y + 3.3, z, 0.22, 0.45, '#fff8cf')
    }
  }
  for (let [x, z] of [
    [7, 93],
    [8, 93],
    [12, 100],
    [2, 88],
    [19, 83],
  ]) {
    const y = ground(x, z) + 0.21
    decor.shape(ball, x, y, z, 0.29, 0.16, 0.36, '#466b32')
    decor.shape(ball, x, y, z + 0.33, 0.11, 0.11, 0.15, '#8ba63f')
  }
  scene.add(decor.mesh())
  return ground
}
export function mountains(scene, { far }) {
  const g = new T.PlaneGeometry(60000, 60000, 150, 150)
  g.rotateX(-Math.PI / 2)
  const a = g.attributes.position,
    cols = []
  for (let i = 0; i < a.count; i++) {
    let r = Math.hypot(a.getX(i), a.getZ(i)),
      h = far.h[2 * (i % 151) + Math.floor(i / 151) * 602] - 233
    a.setY(i, r < 1100 ? -90 : h - 12)
    col
      .set('#75948c')
      .lerp(new T.Color('#7283a3'), Math.min(1, Math.max(0, h / 1550)))
    cols.push(...col.toArray())
  }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  g.computeVertexNormals()
  scene.add(
    new T.Mesh(
      g,
      new T.MeshLambertMaterial({
        vertexColors: true,
        flatShading: true,
        emissive: '#202931',
      }),
    ),
  )
}
