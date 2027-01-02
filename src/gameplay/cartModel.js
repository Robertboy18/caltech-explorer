import * as T from 'three'
import { halfTrack, cartAxle as axle, driverZ } from './cartStops.js'
import { receiveCabShadow } from '../engine/bikeShadow.js'

// The seated rider and the proportions of the video cart set these anchors. See
// docs/alpha.md for the two cab styles and the video timestamps.
const radius = 0.26
const paint = 0xe14d17,
  rail = 0x26232a,
  rubber = 0x1d2025,
  alloy = 0xa9b2b7
const cube = new T.BoxGeometry()
const disc = new T.CylinderGeometry(1, 1, 1, 12)
const farTire = new T.CylinderGeometry(1, 1, 1, 8)
const farRim = new T.CircleGeometry(1, 8)
const face = new T.PlaneGeometry()
const half = Math.PI / 2
const turn = new T.Matrix4(),
  pose = new T.Object3D()

// Combine pieces once, sharing the resulting buffers across all vehicles
// of the same type. The marks, glazing and contact shade share a second draw.
function assembly(transparent = false) {
  const xyz = [],
    normal = [],
    color = [],
    uv = [],
    index = [],
    shell = []
  const pt = new T.Vector3(),
    n = new T.Matrix3(),
    tint = new T.Color()
  function add(g, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, opacity = 1, region) {
    pose.position.set(x, y, z)
    pose.rotation.set(rx, ry, rz, 'YXZ')
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    n.getNormalMatrix(pose.matrix)
    tint.set(c)
    const base = xyz.length / 3
    const a = g.attributes
    for (let i = 0; i < a.position.count; i++) {
      pt.fromBufferAttribute(a.position, i).applyMatrix4(pose.matrix)
      xyz.push(pt.x, pt.y, pt.z)
      pt.fromBufferAttribute(a.normal, i).applyNormalMatrix(n)
      normal.push(pt.x, pt.y, pt.z)
      color.push(tint.r, tint.g, tint.b)
      if (transparent) {
        color.push(opacity)
        if (region)
          uv.push(region[0] + a.uv.getX(i) * region[2], region[1] + a.uv.getY(i) * region[3])
        else uv.push(0.215, 0.29)
      }
    }
    const start = index.length
    if (g.index) for (const i of g.index.array) index.push(base + i)
    else for (let i = 0; i < a.position.count; i++) index.push(base + i)
    if (g === sidePanel || (g === cube && Math.max(w, h, d) > 0.25 && Math.min(w, h, d) >= 0.03))
      for (let i = start; i < index.length; i++) shell.push(index[i])
  }
  function box(c, ...p) {
    add(cube, c, ...p)
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(color, transparent ? 4 : 3))
    if (transparent) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    g.computeBoundingSphere()
    return g
  }
  function body() {
    // Keep the same cab, sills and rails in silhouette. At a distance each
    // tyre and hub has a simple profile baked into the body draw.
    const count = index.length
    for (const s of [-1, 1])
      for (const z of [-axle, axle]) {
        add(farTire, rubber, s * halfTrack, radius, z, radius, 0.194, radius, 0, 0, half)
        add(farRim, alloy, s * (halfTrack + 0.099), radius, z, 0.142, 0.142, 1, 0, s * half)
      }
    const far = index.splice(count)
    const near = finish()
    const distant = new T.BufferGeometry()
    for (const [name, attribute] of Object.entries(near.attributes))
      distant.setAttribute(name, attribute)
    distant.setIndex(shell.concat(far))
    distant.boundingSphere = near.boundingSphere.clone()
    return { near, distant }
  }
  return { add, box, finish, body }
}

function marks() {
  if (typeof document === 'undefined') return null
  const tile = document.createElement('canvas')
  tile.width = 512
  tile.height = 256
  const ctx = tile.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(66, 148, 90, 72)
  ctx.textAlign = 'center'
  ctx.font = 'bold 61px Arial,sans-serif'
  ctx.fillText('Caltech', 133, 65)
  ctx.font = 'bold 32px Arial,sans-serif'
  ctx.fillText('Facilities', 133, 101)
  // A soft underbody shadow, including when the sun map is disabled.
  // Twelve stepped outlines also work on browsers without Canvas filters.
  ctx.fillStyle = 'rgba(0,0,0,.034)'
  for (let r = 2; r <= 24; r += 2) {
    ctx.beginPath()
    ctx.roundRect(309 - r, 57 - r, 150 + 2 * r, 142 + 2 * r, r + 6)
    ctx.fill()
  }
  for (const sign of [-1, 1])
    for (const z of [-1, 1]) {
      const x = 384 + (sign * halfTrack * 128) / 1.06,
        y = 128 + (z * axle * 128) / 2.18
      const stop = ctx.createRadialGradient(x, y, 0, x, y, 24)
      stop.addColorStop(0, 'rgba(0,0,0,.73)')
      stop.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = stop
      ctx.fillRect(x - 24, y - 24, 48, 48)
    }
  const map = new T.CanvasTexture(tile)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Revolve the tread and the pressed rim around the axle, then add the hub
// and lug nuts. All four corners use this geometry, including on a phone.
function roadWheel() {
  const { add, finish } = assembly()
  function lathe(c, profile) {
    const g = new T.LatheGeometry(
      profile.map(([r, x]) => new T.Vector2(r, x)),
      20,
    )
    add(g, c, 0, 0, 0, 1, 1, 1, 0, 0, -half)
  }
  lathe(rubber, [
    [0, -0.099],
    [0.214, -0.099],
    [0.255, -0.081],
    [radius, -0.053],
    [radius, 0.054],
    [0.254, 0.082],
    [0.213, 0.104],
    [0.148, 0.1],
    [0.146, 0.07],
  ])
  lathe(0xc2c7c5, [
    [0.152, 0.079],
    [0.152, 0.108],
    [0.135, 0.109],
    [0.117, 0.087],
    [0.085, 0.08],
    [0.069, 0.104],
    [0, 0.104],
  ])
  add(disc, 0x3a4046, 0.107, 0, 0, 0.049, 0.017, 0.049, 0, 0, half)
  for (const y of [-0.049, 0.049])
    for (const z of [-0.049, 0.049])
      add(disc, 0x828981, 0.104, y, z, 0.013, 0.013, 0.013, 0, 0, half)
  return finish()
}

function steering({ box, add }, column) {
  const z = driverZ - 0.595
  if (column) {
    box(rubber, 0, 0.86, z - 0.186, 0.048, 0.614, 0.048, 0.653)
    return
  }
  add(new T.TorusGeometry(0.18, 0.018, 6, 20), rubber, 0, 1.1, z, 1, 1, 1, -0.82)
  box(rail, 0, 1.1, z, 0.36, 0.037, 0.018, -0.82)
  box(rail, 0, 1.04, z + 0.064, 0.034, 0.18, 0.021, -0.82)
  add(disc, 0x37383a, 0, 1.1, z, 0.057, 0.045, 0.057, 0.75)
}

function cab(solid, glass, grounds) {
  const { box, add } = solid
  const back = driverZ + 0.518
  const trim = grounds ? 0x3f4b52 : paint
  const white = 0xeae6db
  // Sloped nose and cowl. Narrow door sills leave both footwells open.
  box(paint, 0, 0.655, -1.596, 1.302, 0.743, 0.096, 0.159)
  box(0xc13b0f, 0, 0.334, -1.667, 1.342, 0.076, 0.122)
  box(paint, 0, 0.974, -1.435, 1.264, 0.087, 0.318, 0.055)
  box(0x412e29, 0, 0.903, -1.354, 1.24, 0.116, 0.13)
  box(rail, 0, 0.927, -1.28, 0.98, 0.088, 0.03, -0.12)
  for (const side of [-1, 1]) {
    box(trim, side * 0.628, 1.48, -1.345, 0.049, 1.096, 0.061, 0.401)
    box(rubber, side * 0.597, 1.48, -1.352, 0.018, 1.046, 0.036, 0.401)
    box(rail, side * 0.111, 0.566, -1.179, 0.132, 0.025, 0.095, -0.61)
    box(0x614939, side * 0.37, 0.94, -1.255, 0.14, 0.035, 0.014)
    box(alloy, side * 0.373, 0.938, -1.246, 0.108, 0.012, 0.009)
    if (grounds) {
      add(disc, 0xd4934c, side * 0.484, 0.556, -1.673, 0.071, 0.024, 0.071, half + 0.159)
      add(disc, 0x37383b, side * 0.584, 1.81, -1.179, 0.064, 0.042, 0.064, half)
    } else {
      box(0xf9e5bb, side * 0.388, 0.757, -1.646, 0.149, 0.072, 0.023, 0.159)
      box(0xe8872b, side * 0.512, 0.757, -1.647, 0.077, 0.072, 0.021, 0.159)
    }
  }
  if (grounds) {
    add(disc, rubber, 0, 0.864, -1.625, 0.097, 0.09, 0.097, half + 0.159)
    add(disc, 0xffefc9, 0, 0.873, -1.677, 0.077, 0.033, 0.077, half + 0.159)
  } else box(rail, 0, 0.754, -1.617, 1.152, 0.103, 0.048, 0.159)
  // The long axis of the windshield runs from the lip to the inner roof.
  glass.add(face, 0x98c7da, 0, 1.48, -1.353, 1.19, 1.028, 1, 0.401, 0, 0, 0.17)
  box(trim, 0, 1.943, -1.15, 1.28, 0.067, 0.064, 0.401)
  box(rubber, 0, 1.032, -1.543, 1.222, 0.035, 0.05, 0.401)
  box(rubber, -0.17, 1.125, -1.518, 0.56, 0.016, 0.013, 0.401, 0, 0.09)
  box(grounds ? white : paint, 0, 1.996, -0.644, 1.393, 0.07, 1.397)
  box(grounds ? 0x85878a : 0x922b0a, 0, 1.956, -0.644, 1.37, 0.023, 1.377)
  box(grounds ? 0xfffbec : 0xf26222, 0, 2.043, -0.644, 1.269, 0.032, 1.296)
  if (!grounds) {
    box(paint, 0, 1.136, back, 1.269, 0.489, 0.061)
    box(rail, 0, 1.356, back, 1.118, 0.048, 0.068)
    box(rail, 0, 1.913, back, 1.118, 0.068, 0.068)
    glass.add(face, 0x98bdd3, 0, 1.635, back, 1.102, 0.514, 1, 0, 0, 0, 0.105)
  }
  for (const side of [-1, 1]) {
    box(trim, side * (grounds ? 0.604 : 0.589), 1.41, back, grounds ? 0.034 : 0.102, 1.124, 0.059)
    if (!grounds) box(rail, side * 0.543, 1.635, back, 0.024, 0.569, 0.069)
  }
}

// A continuous folded sill wraps both wheels. The arch cuts through the
// full width of each fender rather than covering the tyres with panels.
function fender() {
  const edge = [[-1.672, 0.265]]
  for (const z of [-axle, axle]) {
    for (let i = 0; i <= 8; i++) {
      const a = (i * Math.PI) / 8
      edge.push([z - 0.317 * Math.cos(a), 0.265 + 0.296 * Math.sin(a)])
    }
  }
  edge.push(
    [1.685, 0.265],
    [1.685, 0.754],
    [-0.137, 0.754],
    [-0.198, 0.728],
    [-0.641, 0.728],
    [-0.675, 0.603],
    [-1.095, 0.603],
    [-1.197, 0.494],
    [-1.648, 0.494],
  )
  const shape = new T.Shape(edge.map(([z, y]) => new T.Vector2(-z, y)))
  return new T.ExtrudeGeometry(shape, { depth: 0.19, bevelEnabled: false })
}
const sidePanel = fender()

function chassis(solid, glass, ladder) {
  const { box } = solid
  box(0x4b322b, 0, 0.334, 0.036, 0.926, 0.134, 3.234)
  box(0x282a2e, 0, 0.445, -0.966, 1.217, 0.088, 1.146)
  box(paint, 0, 0.635, 0.557, 0.906, 0.236, 2.274)
  box(0x8c2a12, 0, 0.656, 1.648, 1.282, 0.23, 0.043)
  box(paint, 0, 0.505, 1.689, 1.321, 0.487, 0.048)
  box(rail, 0, 0.286, 1.71, 1.235, 0.077, 0.071)
  box(0x302f32, 0, 0.775, 0.788, 1.25, 0.061, 1.742)
  // Narrow ribs, hinged panels and two open rails on the cargo bed.
  for (let i = -4; i <= 4; i++) box(0x525156, i * 0.135, 0.809, 0.813, 0.028, 0.01, 1.65)
  for (const side of [-1, 1]) {
    const s = side * 0.617
    solid.add(sidePanel, paint, side > 0 ? 0.474 : -0.664, 0, 0, 1, 1, 1, 0, half)
    box(0x201f21, side * 0.564, 0.589, 1.725, 0.144, 0.135, 0.036)
    box(0xcc311d, side * 0.564, 0.587, 1.749, 0.111, 0.09, 0.018)
    box(0xf18d55, side * 0.564, 0.613, 1.76, 0.091, 0.012, 0.008)
    box(alloy, side * 0.343, 0.358, 1.721, 0.133, 0.042, 0.029)
    for (const z of [0.005, 1.556]) {
      box(0x939699, side * 0.66, 0.699, z, 0.026, 0.06, 0.078)
      box(rail, side * 0.64, 0.923, z, 0.026, 0.436, 0.047)
      for (const y of [0.867, 1.043]) box(alloy, side * 0.656, y, z, 0.016, 0.014, 0.017)
    }
    box(0x3e3330, s, 0.858, 0.775, 0.055, 0.107, 1.695)
    box(0x372f2f, s, 1.002, 0.775, 0.055, 0.116, 1.695)
    box(0x272226, s, 1.075, 0.775, 0.058, 0.023, 1.699)
    // Plain type only. No photo pixels or official artwork are imported.
    glass.add(
      face,
      0xffffff,
      side * 0.668,
      0.585,
      0.184,
      0.358,
      0.157,
      1,
      0,
      side * half,
      0,
      1,
      [0.024, 0.562, 0.469, 0.401],
    )
  }
  for (const y of [0.864, 1.008]) box(0x383033, 0, y, 1.64, 1.27, 0.106, 0.058)
  for (const x of [-0.562, 0.562]) {
    box(rail, x, 0.931, 1.667, 0.041, 0.31, 0.034)
    for (const y of [0.863, 1.008]) box(alloy, x, y, 1.687, 0.021, 0.021, 0.01)
  }
  box(0x4c4542, 0, 0.329, 1.733, 0.193, 0.047, 0.031)
  glass.add(face, 0x050810, 0, 0.019, 0, 2.12, 4.36, 1, -half, 0, 0, 1, [0.5, 0, 0.5, 1])
  if (ladder) {
    for (const s of [-1, 1]) {
      for (const z of [0.073, 1.585]) box(rail, s * 0.602, 1.548, z, 0.034, 1.003, 0.045)
      box(paint, s * 0.264, 2.084, 0.067, 0.043, 0.094, 3.214)
      for (const z of [-1.522, 1.656]) box(0xefb431, s * 0.264, 2.084, z, 0.052, 0.103, 0.071)
    }
    for (const z of [0.07, 1.573]) box(rail, 0, 2.021, z, 1.258, 0.037, 0.067)
    for (let i = -5; i <= 5; i++) box(alloy, 0, 2.083, 0.067 + i * 0.291, 0.533, 0.029, 0.049)
  }
}

function seat({ box }) {
  box(rubber, 0, 0.807, driverZ + 0.181, 1.177, 0.134, 0.493)
  box(0x393635, 0, 0.869, driverZ + 0.176, 1.158, 0.022, 0.467)
  box(0x272629, 0, 1.067, driverZ + 0.447, 1.17, 0.346, 0.087, 0.037)
  box(0x4b4240, 0, 1.235, driverZ + 0.446, 1.136, 0.024, 0.062)
  for (const side of [-1, 1]) {
    box(rail, side * 0.593, 0.954, driverZ + 0.424, 0.038, 0.434, 0.041)
    box(rail, side * 0.593, 0.905, driverZ - 0.014, 0.032, 0.255, 0.037)
    box(rail, side * 0.593, 1.02, driverZ + 0.205, 0.037, 0.035, 0.478)
  }
}

function lenses(grounds, braking = false) {
  const { add, finish } = assembly(true)
  if (grounds)
    add(new T.CircleGeometry(0.074, 16), 0xfff3cd, 0, 0.876, -1.697, 1, 1, 1, Math.PI + 0.159)
  for (const side of [-1, 1]) {
    if (!grounds) {
      add(face, 0xfff6df, side * 0.388, 0.76, -1.662, 0.145, 0.068, 1, Math.PI + 0.159)
      add(face, 0xffac44, side * 0.512, 0.76, -1.662, 0.072, 0.066, 1, Math.PI + 0.159)
    }
    add(face, braking ? 0xff310d : 0xdf1709, side * 0.564, 0.587, 1.766, 0.108, 0.084, 1)
    if (braking) add(face, 0xffc28a, side * 0.564, 0.589, 1.768, 0.084, 0.045, 1)
    else add(face, 0xff6544, side * 0.564, 0.613, 1.768, 0.091, 0.014, 1)
  }
  return finish()
}

function cartBody(kind, shared, mat, glazing, lights) {
  const solid = assembly(),
    glass = assembly(true)
  chassis(solid, glass, kind === 'ladder')
  seat(solid)
  cab(solid, glass, kind === 'grounds')
  const group = new T.Scene()
  group.name = kind
  function add(name, geometry, material) {
    const part = new T.Mesh(geometry, material)
    part.name = name
    part.castShadow = !material.transparent
    part.receiveShadow = true
    group.add(part)
  }
  for (const column of [true, false]) {
    const kit = shared ? assembly() : solid
    steering(kit, column)
    if (shared) add(column ? 'steering column' : 'steering wheel', kit.finish(), mat)
  }
  const { near, distant } = solid.body()
  add('cart body', near, mat)
  add('cart glass', glass.finish(), glazing)
  add('running lights', lenses(kind === 'grounds'), lights)
  return { group, near, distant, brake: lenses(kind === 'grounds', true) }
}

export function cartModels(shared) {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = receiveCabShadow
  const glazing = new T.MeshLambertMaterial({
    vertexColors: true,
    map: marks(),
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  })
  glazing.forceSinglePass = true
  const lights = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  })
  const stop = lights.clone()
  const wheel = roadWheel(),
    tire = new T.MeshLambertMaterial({ vertexColors: true })
  const models = new Map()
  return (i) => {
    const style =
      i === 0 || i === 3 || i === 8 ? 'grounds' : i === 5 || i === 9 ? 'ladder' : 'service'
    if (!models.has(style)) models.set(style, cartBody(style, shared, material, glazing, lights))
    const { group, near, distant, brake } = models.get(style)
    const cart = group.clone()
    const chassis = cart.getObjectByName('cart body')
    cart.detail = (distance2, range) => {
      const detailed = chassis.geometry === near
      if (detailed ? distance2 <= range * range : distance2 > (range - 10) ** 2) return
      chassis.geometry = detailed ? distant : near
      for (const piece of cart.children) if (piece !== chassis) piece.visible = !detailed
    }
    const wheels = new T.InstancedMesh(wheel, tire, 4)
    wheels.name = 'road wheels'
    wheels.castShadow = wheels.receiveShadow = true
    wheels.boundingSphere = new T.Sphere(new T.Vector3(0, radius, 0), 1.46)
    cart.add(wheels)
    cart.wheels = wheels
    cart.glass = cart.getObjectByName('cart glass')
    cart.lights = cart.getObjectByName('running lights')
    cart.lights.visible = false
    const running = cart.lights.geometry
    cart.illuminate = (darkness, braking) => {
      const lamp = cart.lights
      // The brake material stays opaque, so the road beam reads this instead.
      cart.headlight = darkness
      lamp.visible = !!(darkness || braking)
      if (!lamp.visible) return
      lamp.geometry = braking ? brake : running
      lamp.material = braking ? stop : lights
      if (!braking) lights.opacity = darkness
      // Both ends still draw together. Only the local driver uses this
      // buffer. Keep full strength at the rear even at noon or dusk.
      else if (brake.userData.front !== darkness) {
        const { position, color } = brake.attributes
        for (let i = 0; i < position.count; i++) if (position.getZ(i) < 0) color.setW(i, darkness)
        color.needsUpdate = true
        brake.userData.front = darkness
      }
    }
    cart.roll = 0
    rotateWheels(cart, 0, 0)
    return cart
  }
}

export function rotateWheels(cart, travel, deltaYaw) {
  const angle =
    Math.sign(travel) *
    T.MathUtils.clamp(Math.atan2(axle * 2 * deltaYaw, Math.abs(travel)), -0.45, 0.45)
  if (!travel && angle === cart.steer) return
  cart.roll = (cart.roll - travel / radius) % (2 * Math.PI)
  cart.steer = angle
  let i = 0
  for (const z of [-axle, axle])
    for (const x of [-halfTrack, halfTrack]) {
      turn.makeRotationY(z < 0 ? -angle : 0)
      turn.multiply(pose.matrix.makeRotationX(cart.roll))
      if (x < 0) turn.multiply(pose.matrix.makeRotationY(Math.PI))
      cart.wheels.setMatrixAt(i++, turn.setPosition(x, radius, z))
    }
  cart.wheels.instanceMatrix.needsUpdate = true
}
