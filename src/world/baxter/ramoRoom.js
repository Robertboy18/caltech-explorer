import * as T from 'three'
import { roomKit, painted } from '../../interiors/roomKit'
import { projection } from './houseSky'
import { housePlan } from './ramoHouse'

// The room is enclosed. Paint light pools, foot shadows and the scalloped
// reflectors into the geometry once instead of drawing dozens of spot lights.
function panels() {
  const vertices = [],
    colors = [],
    indices = []
  function patch(cols, rows, sample) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, y, z, color] = sample(i / cols, j / rows)
        const k = vertices.length / 3
        vertices.push(x, y, z)
        colors.push(color.r, color.g, color.b)
        if (i && j) indices.push(k - cols - 2, k - cols - 1, k, k, k - 1, k - cols - 2)
      }
  }
  function geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(indices)
    return g
  }
  return { patch, geometry }
}

const mix = T.MathUtils.lerp
const paint = (hex, strength = 1) => new T.Color(hex).multiplyScalar(strength)
const pool = (x, z, w, d) => Math.exp(-((x / w) ** 2 + (z / d) ** 2))
const enamel = 0x252224

function steps({ patch }, p) {
  const { blockEdge: b, wingStart: w, rise, sag, tier, banks } = p
  const spans = [-9.3, -w, -b, b, w, 9.3]
  for (let i = 0; i < banks.length; i++) {
    const y = i * rise,
      rear = i === banks.length - 1
    for (let j = 0; j < 5; j++) {
      const left = spans[j],
        right = spans[j + 1],
        carpet = j % 2
      const color = carpet ? 0xb15141 : 0xd5cbae
      const cols = Math.ceil((right - left) / 0.15)
      patch(cols, 5, (u, v) => {
        const x = mix(left, right, u)
        const z = mix(i ? tier(i) + sag(x) : -4.8, rear ? 12.5 : tier(i + 1) + sag(x), v)
        const shadow = 1 - 0.23 * v ** 6 - 0.22 * (Math.abs(x) / 9) ** 5
        return [x, y, z, paint(color, shadow * (0.827 + 0.051 * Math.sin(i * 1.61)))]
      })
      if (i)
        patch(cols, 2, (u, v) => {
          const x = mix(left, right, u)
          return [x, y - rise * (1 - v), tier(i) + sag(x), paint(color, 0.18 + v * 0.24)]
        })
    }
  }
}

// A moulded back, a folded seat and narrow hardwood arm caps. One shared
// mesh for all the shells, including the lighter edge on the rear veneer.
function chairShell() {
  const { patch, geometry } = panels()
  function back(u, v, offset, color) {
    const t = 2 * u - 1
    return [
      0.213 * t * (1 - 0.134 * (1 - v)),
      0.187 + 0.649 * v - 0.014 * t * t,
      0.047 + 0.207 * v - 0.052 * t * t + offset,
      color,
    ]
  }
  patch(8, 4, (u, v) =>
    back(u, v, 0, paint(0x544032, (0.12 + 0.715 * v) * (0.672 + 0.328 * Math.sin(3 * u)))),
  )
  patch(8, 4, (u, v) => back(u, v, -0.052, paint(0x763424, 0.48 + 0.5 * v)))
  for (const s of [0, 1]) {
    patch(8, 2, (u, v) =>
      back(u, s, -0.052 * v, paint(v < 0.5 ? 0xd39d6e : 0x352327, s ? 0.84 : 0.38)),
    )
    patch(1, 2, (u, v) => back(s, v, -0.052 * u, paint(0x372627, 0.41 + v * 0.49)))
  }
  return geometry()
}

function seats(kit, p) {
  const { fixture, assembly, random } = kit
  const shells = new T.InstancedMesh(
    chairShell(),
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    p.chairs.length,
  )
  const shade = painted(96, 128, (c, w, h) => {
    const gradient = c.createRadialGradient(w / 2, h * 0.68, 0, w / 2, h * 0.68, h * 0.585)
    gradient.addColorStop(0, '#180b04ec')
    gradient.addColorStop(0.61, '#170e0865')
    gradient.addColorStop(1, '#1d152000')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
  })
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(0.495, 0.823),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
    p.chairs.length,
  )
  const obj = new T.Object3D()
  function post(x, y, z, angle) {
    const f = fixture(x, z, angle)
    f.box(0, y + 0.266, -0.01, 0.031, 0.521, 0.084, enamel, 'matte', 0, 0.19)
    f.box(0, y + 0.037, -0.033, 0.059, 0.052, 0.243, 0x1e191a)
    f.box(0, y + 0.532, -0.055, 0.043, 0.065, 0.355, enamel)
    f.box(0, y + 0.58, -0.064, 0.045, 0.034, 0.332, 0xbf945f, 'wood')
    f.box(0, y + 0.383, 0.078, 0.044, 0.207, 0.095, 0x1c1b1a, 'matte', 0, 0.235)
  }
  p.chairs.forEach(({ x, y, z, angle, ends }, i) => {
    obj.position.set(x, y, z)
    obj.rotation.set(0, angle, 0)
    obj.updateMatrix()
    shells.setMatrixAt(i, obj.matrix)
    shells.setColorAt(i, paint(0xffffff, (0.75 + random() * 0.32) * (1 - (0.22 * Math.abs(x)) / 9)))
    obj.position.set(x - 0.153 * Math.sin(angle), y + 0.003, z - 0.153 * Math.cos(angle))
    obj.rotation.set(-Math.PI / 2, angle, 0, 'YXZ')
    obj.updateMatrix()
    shadows.setMatrixAt(i, obj.matrix)
    const f = fixture(x, z, angle)
    f.box(0, y + 0.482, -0.027, 0.402, 0.374, 0.099, 0x44271e, 'matte', 0, 0.064)
    f.box(0, y + 0.496, -0.092, 0.39, 0.351, 0.048, 0x96472e, 'matte', 0, 0.064)
    f.box(0, y + 0.665, -0.057, 0.38, 0.023, 0.112, 0x2a2421)
    for (const sign of [-1, 1]) {
      if (sign === 1 && ends !== 1) continue
      const shift = p.seatWidth * 0.5 * sign
      post(x + shift * Math.cos(angle), y, z - shift * Math.sin(angle), angle)
    }
  })
  shells.name = 'Ramo · moulded backs'
  assembly.add(shells, shadows)
}

function plaster({ patch }, p) {
  const { wall } = p
  for (const side of [-1, 1]) {
    for (let k = 1; k < wall.length; k++) {
      const [a, x0] = wall[k - 1],
        [b, x1] = wall[k]
      patch(10, 25, (u, v) => {
        const x = mix(x0, x1, u) * side,
          z = mix(a, b, u),
          y = -0.05 + v * 8.32
        const height = y - Math.max(0, (z - p.sag(x) + 2) * 0.242)
        const wash = 0.231 + 0.022 * Math.sin(z * 0.95) + 0.009 * Math.sin(y * 1.82 + z * 0.54)
        const light =
          pool(z + 5.46, y - 0.43, 1.8, 1.31) * 1.27 + pool(z - 6, y - 6, 2, 0.72) * 0.119
        const lower = 0.49 + 0.51 * Math.min(1, Math.abs(height) * 1.18)
        return [
          x,
          y,
          z,
          paint(0xc0a785, lower * (wash + light) * (0.962 + 0.038 * Math.sin(u * Math.PI))),
        ]
      })
    }
  }
}

function roof({ patch }, { drum, box }) {
  const sections = [
    [-5.8, -1.18, 6.42, 7.17, 0.58],
    [-0.67, 3.81, 6.54, 7.38, 0.55],
    [4.35, 7.99, 6.98, 7.62, 0.1],
    [7.99, 10.41, 7.62, 6.94, 0.01],
    [10.41, 12.6, 6.94, 5.83, 0.04],
  ]
  box(0, 8.21, 3, 19.5, 0.24, 20, 0x151316)
  for (const [a, b, h, H, bow] of sections) {
    const ceiling = (v) => mix(h, H, v) - bow * Math.sin(v * Math.PI)
    patch(48, 14, (u, v) => {
      const x = mix(-9.42, 9.42, u),
        z = mix(a, b, v),
        y = ceiling(v)
      const glow =
        0.188 +
        0.121 * Math.sin(v * Math.PI) +
        0.031 * Math.cos(x * 1.87) +
        0.028 * Math.cos(z * 1.1 + x * 0.6)
      return [x, y, z, paint(0xe3d8cb, glow)]
    })
    for (let i = -2; i <= 2; i++) {
      const x = i * 3.24,
        y = ceiling(0.44),
        z = mix(a, b, 0.44)
      drum(x, y - 0.004, z, 0.245, 0.057, 0.245, 0x272222)
      drum(x, y - 0.036, z, 0.182, 0.012, 0.182, 0xfff1d0, 'light')
    }
  }
  // Two front of house positions in the ceiling, above the apron and mid-house.
  for (const [z, y, count] of [
    [-0.924, 6.89, 21],
    [4.08, 7.31, 19],
  ]) {
    box(0, y + 0.29, z, 18.7, 0.8, 0.49, 0x1b1920)
    box(0, y - 0.12, z, 14.4, 0.048, 0.047, enamel)
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 0.64
      const f = { yaw: Math.atan(x / (z + 6.5)), pitch: -Math.atan(y / (z + 6.5)) }
      const lamp = new T.Vector3(0, 0, -0.211).applyEuler(new T.Euler(f.pitch, f.yaw, 0, 'YXZ'))
      box(x, y - 0.199, z, 0.19, 0.193, 0.405, 0x262228, 'matte', f.yaw, f.pitch)
      drum(
        x + lamp.x,
        y - 0.199 + lamp.y,
        z + lamp.z,
        0.162,
        0.019,
        0.162,
        i % 5 === 3 ? 0xcbdaff : 0x49424b,
        'light',
        f.yaw,
        f.pitch + Math.PI / 2,
      )
    }
  }
}

function exitSign(kit, x, y, z, yaw) {
  const tex = painted(256, 104, (c, w, h) => {
    c.fillStyle = '#253f36'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#b5f7e4'
    c.font = 'bold 81px sans-serif'
    c.textAlign = 'center'
    c.fillText('EXIT', w / 2, 80)
  })
  kit.panel(x, y, z, 0.428, 0.176, tex, yaw)
}

function portals(kit, p) {
  const { box } = kit,
    y = p.rise * (p.banks.length - 1)
  const width = 3.3
  box(0, 4.31, 12.398, 11.12, 5.2, 0.24, 0x8c775f)
  box(0, y + 1.84, 11.57, width * 2, 4.14, 2.22, 0xa38969)
  box(0, y + 0.13, 10.455, width * 2, 0.26, 0.038, 0x33261d)
  box(0, y + 1.85, 10.435, 5.64, 1.17, 0.062, 0x302924)
  box(0, y + 1.85, 10.392, 5.54, 1.066, 0.038, 0x14161c)
  box(0, y + 1.85, 10.365, 5.54, 1.066, 0.029, 0xc4d3d3, 'glass')
  for (let i = -2; i <= 2; i++) box(i * 0.985, y + 1.85, 10.34, 0.045, 1.128, 0.045, 0x332d28)
  for (const side of [-1, 1]) {
    const x = side * p.aisle
    box(side * 5.18, y + 1.86, 11.645, 0.562, 4.6, 1.55, 0x998262)
    box(x, y + 1.056, 12.21, 1.61, 2.244, 0.12, 0x322720)
    for (const s of [-1, 1]) {
      box(x + s * 0.364, y + 1.047, 12.126, 0.719, 2.067, 0.06, 0xb2754b, 'wood')
      box(x + s * 0.366, y + 0.938, 12.061, 0.603, 0.05, 0.083, 0x967653, 'metal')
      box(x + s * 0.351, y + 0.105, 12.08, 0.664, 0.186, 0.035, 0x856a4a, 'metal')
    }
    box(x, y + 2.34, 12.13, 0.516, 0.23, 0.093, 0x261713)
    exitSign(kit, x, y + 2.34, 12.076, Math.PI)
  }
}

function stage(surface, kit, p) {
  const { patch } = surface
  const { box } = kit
  const top = 0.102,
    pro = -8.95,
    width = 4.877,
    header = top + 3.962
  patch(100, 56, (u, v) => {
    const x = mix(-6.44, 6.44, u),
      z = mix(-13.25, p.lip(x), v)
    // Blue work light on the black floor and a wedge of spill on the apron.
    const base = paint(0x53546b, 0.25 + 0.4 * v)
    const spill = pool(x, z + 8.92, 4.6, 2.45)
    base.add(paint(0x667afe, 1.04 * spill))
    base.add(paint(0xb5edff, 1.55 * pool(x - 0.69, z + 9.11, 1.79, 0.93)))
    base.add(paint(0x9fdaff, 1.18 * pool(x + 2.29, z + 7.32, 1.6, 0.85)))
    base.add(paint(0x99a4fa, 0.83 * pool(x - 0.32, z + 5.62, 5.44, 1.87)))
    base.add(paint(0xffddb8, 0.256 * pool(x - 0.69, z + 3.91, 1.44, 1.03)))
    return [x, top, z, base]
  })
  patch(100, 1, (u, v) => {
    const x = mix(-6.44, 6.44, u)
    return [x, v * top, p.lip(x), paint(0x372e2e, 0.64 + v * 0.51)]
  })
  // Proscenium, borders, legs and traveler. The offstage spaces stay dark.
  patch(42, 18, (u, v) => {
    const x = mix(-6.2, 6.2, u),
      y = top + v * 5.62
    return [x, y, -13.21, paint(0x3a4472, 0.13 + 0.38 * pool(x, y, 1.6, 2.46))]
  })
  box(0, 5.44, pro, 12.2, (5.44 - header) * 2, 0.295, 0x262738)
  box(0, 5.71, -10.98, 12.51, 0.31, 4.42, 0x0f1118)
  box(0, 6.91, -7.4, 12.48, 0.46, 3.55, 0x8a8180)
  box(0, 6.358, -5.818, 12.18, 0.515, 0.152, 0x978a86)
  box(0, 5.984, -5.898, 12.18, 0.29, 0.125, 0x19171b)
  box(0, 5.721, -7.09, 11.89, 0.42, 2.38, 0x242633)
  box(0, 5.341, -6.231, 11.68, 0.814, 0.475, 0x1e2129)
  box(0, 4.845, -5.824, 1.14, 0.825, 0.36, 0x16171a, 'matte', 0, 0.47)
  for (const x of [-2.65, 0, 2.65]) {
    box(x, 5.667, -5.92, 0.469, 0.373, 0.53, 0x111016, 'matte', 0, 0.57)
    box(x, 5.523, -5.65, 0.259, 0.106, 0.038, 0xc8dbfe, 'light', 0, 0.57)
  }
  for (const side of [-1, 1]) {
    box(side * (width + 0.64), 2.2, pro, 1.28, 4.42, 0.284, 0x121118)
    box(side * 3.26, 3.98, -11.99, 6.52, 0.99, 0.381, 0x151725)
    box(side * 6.21, 3, -11.05, 0.175, 6, 4.26, 0x181620)
    box(side * 3.415, 1.149, -12.87, 3.14, 2.14, 0.414, 0x22243a)
    box(side * 5.984, 3.28, -7.55, 0.86, 6.58, 3.65, 0x222431)
    const f = kit.fixture(side * 5.53, -7.23, (-side * Math.PI) / 2)
    f.box(0, 1.118, 0, 1.862, 2.241, 0.07, 0x241b1c)
    for (const s of [-1, 1]) {
      f.box(s * 0.406, 1.099, 0.049, 0.797, 2.079, 0.063, 0x926f60, 'wood')
      f.box(s * 0.41, 0.989, 0.123, 0.692, 0.053, 0.063, 0x594635, 'metal')
    }
    exitSign(kit, side * 5.49, 2.484, -7.23, (-side * Math.PI) / 2)
    const speaker = kit.fixture(side * 5.34, -5.825, -side * 0.24)
    speaker.box(0, 4.891, 0, 0.535, 0.926, 0.482, 0x111217, 'matte', 0, 0.341)
    speaker.box(0, 4.81, 0.238, 0.471, 0.86, 0.031, 0x242327, 'matte', 0, 0.341)
    speaker.box(0, 5.619, -0.066, 0.07, 1, 0.07, 0x252329)
    for (const [z, x, w, tint] of [
      [-8.73, 4.08, 0.8, 0x73242b],
      [-9.44, 4.02, 1.67, 0x211c28],
      [-10.41, 3.08, 2.59, 0x171626],
      [-11.83, 2.94, 2.82, 0x191823],
    ]) {
      patch(64, 7, (u, v) => {
        const phase = u * 14 * Math.PI + v * 0.1
        const depth = z + 0.072 * Math.sin(phase)
        const cloth = paint(
          tint,
          (0.26 + 0.195 * Math.cos(phase) + 0.076 * Math.sin(phase)) * (1.2 - v * 0.856),
        )
        return [side * (x + w * u), top + 4.07 * v, depth, cloth]
      })
    }
  }
  // One folded-up house chair at the back of the empty stage.
  const chair = kit.fixture(-1.07, -12.27, 0.28)
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      chair.box(sx * 0.204, 0.327, sz * 0.192, 0.021, 0.457, 0.021, 0x1c1822, 'metal', 0, 0.21 * sz)
    }
  chair.box(0, 0.569, 0, 0.467, 0.076, 0.423, 0x292439)
  chair.box(0, 0.791, -0.218, 0.445, 0.424, 0.057, 0x332e43, 'matte', 0, -0.16)
}

function lamp(kit) {
  const { drum, oval } = kit
  const stand = new T.Group()
  kit.assembly.add(stand)
  // A single ghost light, as seen in Caltech's view from the back aisle.
  const x = 0.69,
    z = -3.91
  drum(x, 0.129, z, 0.385, 0.056, 0.385, 0x26262b)
  drum(x, 0.921, z, 0.026, 1.566, 0.026, 0x69605b, 'metal')
  drum(x, 1.68, z, 0.104, 0.166, 0.104, 0x29262a)
  oval(x, 1.81, z, 0.16, 0.194, 0.16, 0xfffbea, 'light')
  const glow = painted(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fffbcaea')
    g.addColorStop(0.24, '#fff5cb57')
    g.addColorStop(1, '#efc38b00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const halo = kit.panel(x, 1.81, z + 0.084, 1.13, 1.13, glow)
  halo.material.alphaTest = 0
  halo.material.transparent = true
  halo.material.depthWrite = false
  halo.material.blending = T.AdditiveBlending
  stand.add(halo)
  kit.finish(stand)
  return stand
}

export function ramoRoom(stars) {
  const kit = roomKit(7701),
    plan = housePlan(),
    surface = panels()
  const { scene, assembly } = kit
  scene.background = new T.Color(0x110f13)
  const cam = new T.PerspectiveCamera(65, 1, 0.045, 38)
  const soft = new T.HemisphereLight(0xfff5e5, 0x795545, 1.39)
  const key = new T.DirectionalLight(0xffe4be, 1.62)
  key.position.set(4, 8, -2)
  scene.add(soft, key)
  steps(surface, plan)
  plaster(surface, plan)
  roof(surface, kit)
  portals(kit, plan)
  stage(surface, kit, plan)
  seats(kit, plan)
  const mesh = new T.Mesh(
    surface.geometry(),
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  )
  mesh.name = 'Ramo · rake and stage'
  assembly.add(mesh)
  kit.finish()
  const light = lamp(kit)
  const projector = stars && projection(kit, stars, light, mesh.material, plan.lip, cam)
  return {
    ...plan,
    cam,
    scene,
    projection: projector,
    title: 'Ramo Auditorium',
    dispose: kit.dispose,
  }
}
