import { paintKey } from '../houses/halfCourt'
import { watsonPaving } from '../watson/watson'
import { hollistonPaint } from './streets'
import { drivePaint } from '../avery/averyDrive'
import { heartPaving } from './heartCourt'
import { northFieldMarks, diamond, track, pitchDetails, wilson } from '../athletics/athletics'
import { pitches } from '../athletics/fields'
import { paintParkedCar } from '../../materials/parkedFinish'
import * as T from 'three'
import { parks, streetCars } from './parking'
import { haze } from '../../materials/detail'
import { laneStencils, trackPaint } from '../athletics/trackPaint'

// Build the body in transverse sections, including the sloped windshield,
// inset greenhouse and rocker panels. Paint and trim share instance matrices.
// The distant form keeps the body, glass, lamps and coarse wheels, for the
// kerbside rows seen down a whole street.
export function parkedVehicle(Batch, model, distant = false) {
  const parts = new Batch()
  const suv = model === 1,
    hatch = model === 2
  const top = suv ? 1.735 : hatch ? 1.51 : 1.43
  const L = hatch ? 1.98 : 2.26
  const belt = suv ? 1.06 : 0.945
  const tail = suv || hatch ? L - 0.12 : 1.76
  const rear = suv || hatch ? tail - 0.39 : 0.88
  const enamel = '#ffffff',
    rubber = '#16191e',
    silver = '#acaeb0',
    glass = '#223543'
  function band(y, a, b, w, rise = 0, pillar = 0.167) {
    return [
      [-w + pillar, y, a],
      [w - pillar, y, a],
      [w, y, a + 0.225],
      [w, y + rise, b - 0.22],
      [w - pillar, y + rise, b],
      [-w + pillar, y + rise, b],
      [-w, y + rise, b - 0.22],
      [-w, y, a + 0.225],
    ]
  }
  const rows = [
    band(0.19, -L + 0.16, L - 0.1, 0.825),
    band(0.36, -L, L, 0.89),
    band(belt - 0.22, -L + 0.02, L - 0.02, 0.91, 0.1),
    band(belt - 0.13, -L + 0.14, L - 0.09, 0.876, 0.14),
    band(belt, -1.27, tail, 0.837, 0.02, 0.118),
    band(top - 0.064, -0.49, rear, 0.701, 0, 0.121),
    band(top, -0.4, rear - 0.13, 0.59),
  ]
  const faces = []
  function mark(kind, reverse = false) {
    faces.push({ start: parts.count, kind, reverse })
  }
  const tints = {
    lamp: '#d3d9db',
    nose: '#aea59a',
    tail: '#ac2422',
    rear: '#a51d1e',
    grille: '#26272a',
    plate: '#e3e2d7',
  }
  function decal(kind, a, b, c, d) {
    // A decal's first edge runs from the center towards the outer lens.
    // Turn its triangles outward while keeping the same UV orientation.
    const reverse = a[2] * (b[0] - a[0]) < 0
    mark(kind, reverse)
    if (reverse) parts.quad(b, a, d, c, tints[kind])
    else parts.quad(a, b, c, d, tints[kind])
  }
  // Lay down the enamel first so every panel has an explicit finish.
  // Its tint can now vary per vehicle without coloring the glass or trim.
  function panels(trim) {
    for (let i = 0; i < rows.length - 1; i++) {
      const a = rows[i],
        b = rows[i + 1]
      for (let j = 0; j < 8; j++) {
        const k = (j + 1) % 8
        const window = i === 4 && j % 2 === 0
        if ((window || i === 0) !== trim) continue
        if (window) mark('glass')
        if (i >= 1 && i <= 3 && (j === 2 || j === 6)) mark('door')
        parts.quad(
          a[k],
          a[j],
          b[j],
          b[k],
          window ? glass : i === 0 ? rubber : enamel,
          i < 3 ? 0.68 : 0.9,
        )
      }
    }
  }
  panels(false)
  // Wind every panel outwards. Cap both ends with three quads apiece.
  const roof = rows[6],
    floor = rows[0]
  for (let i = 1; i < 7; i += 2) parts.quad(roof[0], roof[i + 2], roof[i + 1], roof[i], enamel)
  if (!distant)
    for (const s of [-1, 1]) parts.box(0.95 * s, belt + 0.08, -0.82, 0.184, 0.07, 0.148, enamel)
  const enamelEnd = parts.count
  panels(true)
  if (!distant)
    for (let i = 1; i < 7; i += 2) parts.quad(floor[0], floor[i], floor[i + 1], floor[i + 2], rubber)
  const wheels = []
  // Leave the curved tires in geometry. The hubs are static at every LOD.
  const wheel = new T.CylinderGeometry(1, 1, 1, distant ? 8 : 18)
  const r = suv ? 0.368 : 0.324
  const hubY = r - 0.013
  for (const s of [-1, 1]) {
    for (const z of [-L + 0.83, L - 0.85]) {
      const first = parts.count
      parts.shape(wheel, 0.84 * s, hubY, z, r, 0.252, r, rubber, 0, Math.PI / 2)
      wheels.push({ start: first, end: parts.count, side: s, hubY, z, radius: r })
    }
    if (!distant) fittings(s)
    const nose = (x, dy, dz) => [s * x, belt + dy, -L + dz]
    const back = (x, dy, dz) => [s * x, belt + dy, L - dz]
    decal(
      'lamp',
      nose(0.342, -0.356, -0.008),
      nose(0.75, -0.356, -0.008),
      nose(0.75, -0.214, 0.012),
      nose(0.342, -0.214, 0.012),
    )
    decal(
      'nose',
      nose(0.75, -0.356, -0.008),
      nose(0.912, -0.356, 0.207),
      nose(0.918, -0.214, 0.23),
      nose(0.75, -0.214, 0.012),
    )
    decal(
      'tail',
      back(0.355, -0.233, 0.002),
      back(0.75, -0.233, 0.002),
      back(0.75, -0.079, 0.028),
      back(0.355, -0.079, 0.028),
    )
    decal(
      'rear',
      back(0.75, -0.233, 0.002),
      back(0.91, -0.233, 0.213),
      back(0.911, -0.079, 0.25),
      back(0.75, -0.079, 0.028),
    )
  }
  // Pillar, sill, handles, mirror and roof rail on one side.
  function fittings(s) {
    const pane = (x, y, z) => [x * s, y, z]
    const a = 0.106 + 0.059 * s,
      b = 0.106 - 0.059 * s
    parts.quad(
      pane(0.842, belt, a),
      pane(0.842, belt, b),
      pane(0.704, top - 0.06, b),
      pane(0.704, top - 0.06, a),
      rubber,
    )
    parts.box(0.886 * s, 0.296, 0, 0.034, 0.048, 2.25, '#525456')
    for (let z of [-0.08, hatch ? 0.91 : 1.04])
      parts.box(0.895 * s, belt - 0.167, z, 0.048, 0.032, 0.173, silver)
    parts.box(0.93 * s, belt + 0.05, -0.805, 0.226, 0.103, 0.159, rubber)
    if (suv) parts.box(0.55 * s, top + 0.019, 0.53, 0.059, 0.055, 1.72, rubber)
  }
  if (!distant && (suv || hatch)) {
    const y = belt - 0.285
    const span = suv ? 0.316 : 0.245
    decal(
      'grille',
      [-span, y - 0.043, -L - 0.004],
      [span, y - 0.043, -L - 0.004],
      [0.343, y + 0.061, -L + 0.007],
      [-0.343, y + 0.061, -L + 0.007],
    )
  }
  if (!distant) {
    decal(
      'grille',
      [-0.47, 0.363, -L - 0.012],
      [0.47, 0.363, -L - 0.012],
      [0.413, 0.606, -L - 0.006],
      [-0.413, 0.606, -L - 0.006],
    )
    for (const side of [-1, 1]) {
      const z = (L + (side < 0 ? 0.022 : 0.002)) * side
      decal('plate', [-0.153, 0.442, z], [0.153, 0.442, z], [0.153, 0.59, z], [-0.153, 0.59, z])
    }
  }
  return paintParkedCar(parts.mesh(), { enamelEnd, wheels, faces, halfLength: L, belt })
}

// Copy only triangles under the lot. The lane paint and contact shadows
// then follow the exact terrain at every slope without lifting off the ground.
export function parkCars(scene, Batch, grid, poolsMap, nightLight) {
  const variants = [0, 1, 2].map((model) => parkedVehicle(Batch, model))
  const groups = new Map()
  // Sit a car on the ground under its four wheels.
  function seat({ x, z, angle }) {
    const C = Math.cos(angle),
      S = Math.sin(angle)
    const sample = (u, v) => grid.elevation(x + C * u - S * v, z + S * u + C * v)
    const a = sample(-0.8, -1.31),
      b = sample(0.8, -1.31),
      c = sample(-0.8, 1.31),
      d = sample(0.8, 1.31)
    const obj = new T.Object3D()
    obj.position.set(x, (a + b + c + d) / 4, z)
    obj.rotation.set((a + b - c - d) / 5.24, -angle, (b + d - a - c) / 3.2, 'YXZ')
    obj.updateMatrix()
    return obj.matrix
  }
  function gather(into, key, model, item) {
    if (!into.has(key)) into.set(key, { model, items: [] })
    into.get(key).items.push(item)
  }
  function instances({ geometry, material }, items, name = '') {
    const inst = new T.InstancedMesh(geometry, material, items.length)
    items.forEach(({ matrix, paint }, i) => {
      inst.setMatrixAt(i, matrix)
      if (paint) inst.setColorAt(i, new T.Color(paint))
    })
    inst.computeBoundingSphere()
    inst.name = name
    inst.receiveShadow = true
    scene.add(inst)
    return inst
  }
  // Show an instanced group while the eye is within these distances of it.
  function span(inst, from, to, shadows = true) {
    const { center, radius } = inst.boundingSphere
    inst.castShadow = shadows
    inst.userData.range = (eye, low, maximum) => {
      const d = eye.distanceTo(center) - radius
      inst.visible = d >= from(low, maximum) && d < to(low, maximum)
      inst.castShadow = shadows && d < 139
    }
  }
  // Read grid.index where needed. The range closures below share this scope,
  // and the build drops the index once the ground is finished.
  const { p, stride, xs, zs, cell } = grid
  function decalLayer(canvas, l, t, r, b, w, d, decorate = haze) {
    const pos = [],
      uv = []
    const iEnd = cell(xs, r + 2),
      jEnd = cell(zs, b + 2)
    for (let j = cell(zs, t - 2); j <= jEnd; j++)
      for (let i = cell(xs, l - 2); i <= iEnd; i++) {
        const start = 6 * (j * (stride - 1) + i)
        for (let k = start; k < start + 6; k++) {
          const v = grid.index[k]
          pos.push(p.getX(v), p.getY(v), p.getZ(v))
          uv.push((p.getX(v) - l + 2) / w, 1 - (p.getZ(v) - t + 2) / d)
        }
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const m = new T.MeshLambertMaterial({
      map,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
    m.onBeforeCompile = decorate
    const decal = new T.Mesh(g, m)
    if (decorate !== haze) decal.userData.prepareShader = true
    decal.receiveShadow = true
    scene.add(decal)
  }
  for (const [l, t, r, b] of [
    [222,-30,243,-9],
    [187,-353,222,-334],
    [193, 32, 207, 46],
    [64, -185, 108, -138],
    [-166, -24, -152, -10],
    [-260, 180, -228, 549],
    [-204, 459, -24, 560],
    [-198, 271, -57, 387],
  ]) {
    const canvas = document.createElement('canvas'),
      w = r - l + 4,
      d = b - t + 4
    const scale = t === -24 || t === 32 ? 28 : t === 180 ? 5 : 9
    canvas.width = w * scale
    canvas.height = d * scale
    const c = canvas.getContext('2d')
    c.scale(scale, scale)
    c.translate(2 - l, 2 - t)
    if (t === -30) hollistonPaint(c)
    if (t === -353) drivePaint(c)
    if (t === 32) paintKey(c)
    if (t === -185) watsonPaving(c)
    if (t === -24) heartPaving(c)
    if (t === 180) wilson(c)
    if (t === 271) diamond(c, true)
    if (t > 400) {
      track(c, true, true)
      laneStencils(c)
    }
    for (const [x, z, a, length, wide] of pitches)
      if (x >= l && x <= r && z >= t && z <= b) {
        c.save()
        c.translate(x, z)
        c.rotate(a)
        pitchDetails(c, undefined, length, wide)
        c.restore()
      }
    if (t === 271) northFieldMarks(c)
    decalLayer(canvas, l, t, r, b, w, d,
      t > 400 ? shader => trackPaint(shader, poolsMap, nightLight) : haze)
  }
  for (const {
    rect: [l, t, r, b],
    bays,
    cars,
  } of parks) {
    if (!bays.length) continue
    const canvas = document.createElement('canvas')
    const w = r - l + 4,
      d = b - t + 4
    canvas.width = Math.ceil(w * 13)
    canvas.height = Math.ceil(d * 13)
    const ctx = canvas.getContext('2d')
    ctx.scale(canvas.width / w, canvas.height / d)
    ctx.translate(2 - l, 2 - t)
    for (const { x, z, angle, striped, car } of bays) {
      ctx.save()
      ctx.translate(x, z)
      ctx.rotate(angle)
      ctx.fillStyle = '#edeae2'
      for (const s of [-1, 1]) ctx.fillRect(s * 1.38 - 0.05, -2.46, 0.1, 4.92)
      ctx.fillRect(-1.38, -2.46, 2.76, 0.1)
      if (striped) {
        ctx.fillStyle = '#e4b550'
        for (let j = -2; j < 2; j++) {
          ctx.save()
          ctx.translate(0, j + 0.65)
          ctx.rotate(-0.54)
          ctx.fillRect(-1.47, -0.067, 2.94, 0.134)
          ctx.restore()
        }
      }
      if (car) {
        ctx.scale(1, car.model === 2 ? 1.82 : 2.11)
        ctx.fillStyle = contactShade(ctx)
        ctx.fillRect(-1.55, -1.55, 3.1, 3.1)
      }
      ctx.restore()
    }
    decalLayer(canvas, l, t, r, b, w, d)
    for (const car of cars) {
      const key = [car.model, Math.floor(car.x / 160), Math.floor(car.z / 160)].join()
      gather(groups, key, car.model, { matrix: seat(car), paint: car.paint })
    }
  }
  for (const { model, items } of groups.values())
    span(instances(variants[model], items), () => -Infinity, (low) => (low ? 188 : 365))
  parkKerbsides()

  // The streets hold several hundred cars in sight at once, so all but the
  // nearest take the distant form. Their small tiles leave little to redraw.
  function parkKerbsides() {
    const distant = variants.map(({ material }, model) => ({
      geometry: parkedVehicle(Batch, model, true).geometry,
      material,
    }))
    const rows = new Map(),
      shaded = new Map()
    const lift = new T.Matrix4(),
      stretch = new T.Vector3()
    for (const car of streetCars) {
      const tile = [Math.floor(car.x / 48), Math.floor(car.z / 48)].join()
      const matrix = seat(car)
      gather(rows, car.model + ',' + tile, car.model, { matrix, paint: car.paint })
      // The same soft patch the lots paint beneath each car.
      lift.makeTranslation(0, 0.02, 0).scale(stretch.set(1, 1, car.model === 2 ? 1.82 : 2.11))
      gather(shaded, tile, car.model, { matrix: matrix.clone().multiply(lift) })
    }
    const full = (low, maximum) => (low ? 30 : maximum ? 70 : 48)
    for (const { model, items } of rows.values()) {
      span(instances(variants[model], items, 'street cars'), () => -Infinity, full)
      const far = instances(distant[model], items, 'street cars far')
      span(far, full, (low) => (low ? 188 : 365))
      far.visible = false
    }
    const patch = contactPatch()
    for (const { items } of shaded.values())
      span(instances(patch, items, 'street car shade'), () => -Infinity,
        (low) => (low ? 90 : 170), false)
  }
}

// A soft dark rectangle to lie under one car.
function contactPatch() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.translate(32, 32)
  ctx.scale(64 / 3.1, 64 / 3.1)
  ctx.fillStyle = contactShade(ctx)
  ctx.fillRect(-1.55, -1.55, 3.1, 3.1)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshLambertMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  material.onBeforeCompile = haze
  return { geometry: new T.PlaneGeometry(3.1, 3.1).rotateX(-Math.PI / 2), material }
}

function contactShade(ctx) {
  const shade = ctx.createRadialGradient(0, 0, 0.43, 0, 0, 1.52)
  shade.addColorStop(0, '#0b121bd8')
  shade.addColorStop(0.56, '#11141ba1')
  shade.addColorStop(1, '#21242a00')
  return shade
}
