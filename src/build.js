import { haze, soil, sprays } from './detail'
import { surfaces } from './surfaces'
import { landmark, details } from './campus'
import * as T from 'three'
import { bounds, occupied, sample } from './geo'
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
  vertex(x, y, z, c, m = 1) {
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
      g.setAttribute('lamp', new T.BufferAttribute(a, 1))
    }
    g.computeVertexNormals()
    let m = new T.Mesh(g, lit ? architecture : mat)
    m.receiveShadow = m.castShadow = true
    return m
  }
}
function structure(b, o, ground) {
  const {
    p,
    holes,
    h,
    name,
    base: y,
    bounds: [l, t, r, d],
  } = o
  if (landmark(b, o)) return
  const core = l > -335 && r < 360 && t > -385 && d < 510
  const modern =
    /Resnick|Ginsburg|AWS|Chen |Annenberg|Cahill|Broad |Hameetman|Schlinger|Watson|Bechtel/.test(
      name,
    )
  const spanish =
    /House|Athenaeum|Dabney|Arms |Kerckhoff|Spalding|Bridge |Linde Hall|Parsons|Guggenheim|Church|Gates|Crellin|Alles/.test(
      name,
    )
  const terra = o.code === '052' || spanish || (!core && rnd() < 0.34)
  const wall = modern
    ? '#a4bac1'
    : pick(['#edcba4', '#ffdfbc', '#f5ddbf', '#eee4d0', '#ffdaaa', '#e8bd91'])
  const roof = terra
    ? pick(['#b55333', '#c5623f', '#ce6945', '#ac492d'])
    : pick(['#d9cabc', '#ded5c7', '#cfc6b7'])
  const trim = modern
    ? /Ginsburg|Resnick/.test(name)
      ? '#dc9b57'
      : '#e8e0ce'
    : '#ffedcf'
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
      if (len < 3) return
      let n = Math.floor(len / (modern ? 2.65 : 3.55)) || 1,
        w = len / n
      for (let j = 0; j < floors; j++) {
        let base = j * fh
        if (modern || /Baxter|Thomas/.test(name)) {
          plane(
            0,
            base + 0.33,
            len,
            fh - 0.79,
            0.05,
            modern ? '#437283' : '#455263',
          )
          box(len / 2, base + 0.32, len, 0.38, 0.16, 0.91, trim)
        }
        for (let k = 0; k < n; k++) {
          const u = w * (k + 0.5),
            door = core && j === 0 && k === Math.floor(n / 2) && n >= 4
          let W = modern ? w - 0.14 : w * 0.56,
            H = door ? fh * 0.88 : fh * 0.57,
            Y = door ? 0.02 : base + fh * 0.21
          plane(
            u - W / 2,
            Y,
            W,
            H,
            0.105,
            door
              ? '#69422c'
              : pick(['#466875', '#4e7783', '#415c6b', '#527483']),
            0.62,
          )
          if (!core) continue
          plane(u - W / 2, Y + H * 0.76, W, H * 0.24, 0.123, '#344754')
          plane(u - 0.05, Y, 0.1, H, 0.145, modern ? '#cedfdf' : '#bdac93')
          if (spanish && j === 0 && n > 2) {
            for (let q = 0; q < 8; q++) {
              let a = (Math.PI * q) / 8,
                A = (Math.PI * (q + 1)) / 8
              const arc = (g, r) =>
                pos(u + C(g) * r, Y + H - 0.3 + S(g) * r, 0.16)
              b.quad(
                arc(a, W / 2),
                arc(A, W / 2),
                arc(A, W / 2 + 0.22),
                arc(a, W / 2 + 0.22),
                trim,
              )
              b.quad(
                arc(a, W / 2),
                arc(A, W / 2),
                pos(u, Y + H - 0.3, 0.15),
                pos(u, Y + H - 0.3, 0.15),
                '#354553',
              )
            }
          }
          if (!modern) box(u, Y, W + 0.28, 0.15, 0.17, 0.29, trim)
        }
      }
      if (core && (modern || /Baxter|Thomas|Beckman|Fairchild/.test(name))) {
        for (let j = 0; j <= n; j++)
          box(j * w, h / 2, 0.24, h, 0.31, 0.66, trim)
        if (/Thomas|Baxter/.test(name))
          for (let j = 0; j < n; j += 2)
            box(j * w, 1.95, 0.65, 4, 1.7, 0.62, trim)
        if (/Thomas|Baxter/.test(name)) box(len / 2, 4, len, 0.38, 1, 2.7, trim)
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
  const trees = []
  function plant(x, z, k, size) {
    trees.push([x, z, k, size])
    disk(x, z, size * 0.39, '#22302120')
    disk(x, z, size * 0.25, '#34332827')
  }
  for (let [x, z, palm] of data.trees) plant(x, z, palm ? 1 : 0, 7 + rnd() * 8)
  for (let i = 0; i < 4800; i++) {
    let x = rnd() * 1150 - 540,
      z = rnd() * 1120 - 620
    if (
      (z > 186 && z < 219 && x > -18 && x < 31) ||
      (z > -301 && z < -270 && x > 228 && x < 292) ||
      (x > 106 && x < 139 && z > 5 && z < 35) ||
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
  for (let x = 119; x < 298; x += 10)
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
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  const g = new T.PlaneGeometry(2000, 2000, 175, 175)
  g.rotateX(-Math.PI / 2)
  const a = g.attributes.position
  for (let i = 0; i < a.count; i++) a.setY(i, ground(a.getX(i), a.getZ(i)))
  g.computeVertexNormals()
  const m = new T.Mesh(g, soil(texture, rnd))
  m.receiveShadow = true
  scene.add(m)
  // One instanced batch per species and district for frustum culling.
  for (let k = 0; k < 4; k++) {
    let b = new Batch()
    if (k === 1) {
      b.shape(
        new T.CylinderGeometry(0.012, 0.024, 1, 7),
        0,
        0.5,
        0,
        1,
        1,
        1,
        '#996b47',
      )
      for (let i = 0; i < 13; i++) {
        let t = i * 2.4,
          r = 0.18 + rnd() * 0.13,
          y = 1.03 + rnd() * 0.09
        const pt = (u, h, w) => [S(t) * u + C(t) * w, h, C(t) * u - S(t) * w]
        const green = pick(['#5b922c', '#718e29', '#447b35', '#79a734'])
        for (let j = -1; j < 2; j += 2) {
          b.quad(
            pt(0, 1, 0),
            pt(0.55 * r, y, 0),
            pt(0.6 * r, y - 0.034, j * 0.047),
            pt(0, 1, 0),
            green,
          )
          b.quad(
            pt(0.55 * r, y, 0),
            pt(r, y - 0.13, 0),
            pt(r * 0.82, y - 0.11, j * 0.026),
            pt(0.6 * r, y - 0.034, j * 0.047),
            green,
          )
        }
      }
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
          0.184,
          0.18,
          0.184,
          color,
          t,
        )
      }
    }
    const canopy = k === 1 ? null : sprays(k, rnd)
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
        scene.add(leaves)
      }
    }
  }
}
export function build(scene, data, terrain) {
  const ground = (x, z) =>
    sample(terrain.near, x, z) - sample(terrain.near, 0, 0)
  const chunks = {}
  for (let o of data.buildings) {
    let [l, t, r, d] = (o.bounds = bounds(o.p)),
      x = (l + r) / 2,
      z = (t + d) / 2
    o.base = ground(x, z)
    o.top =
      o.base +
      (/Beckman Auditorium/.test(o.name)
        ? 17
        : o.name === 'Caltech Hall'
          ? 40
          : o.h + 2)
    const b = (chunks[Math.floor(x / 90) + ',' + Math.floor(z / 90)] ??=
      new Batch())
    structure(b, o, ground)
  }
  for (let b of Object.values(chunks)) scene.add(b.mesh(true))
  landscape(scene, data, ground)
  let decor = new Batch()
  details(scene, decor, ground, data)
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
