import { diamond, track, pitchDetails, wilson } from './athletics'
import { pitches } from './fields'
import { environment } from './glazing'
import * as T from 'three'
import { parks } from './parking'
import { haze } from './detail'

// Build the body in transverse sections, including the sloped windshield,
// inset greenhouse and rocker panels. Paint and trim share instance matrices.
function vehicle(Batch, model) {
  const body = new Batch(),
    parts = new Batch()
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
  function band(y, a, b, w, rise = 0) {
    return [
      [-w + 0.167, y, a],
      [w - 0.167, y, a],
      [w, y, a + 0.225],
      [w, y + rise, b - 0.22],
      [w - 0.167, y + rise, b],
      [-w + 0.167, y + rise, b],
      [-w, y + rise, b - 0.22],
      [-w, y, a + 0.225],
    ]
  }
  const rows = [
    band(0.19, -L + 0.16, L - 0.1, 0.825),
    band(0.36, -L, L, 0.89),
    band(belt - 0.22, -L + 0.02, L - 0.02, 0.91, 0.1),
    band(belt - 0.13, -L + 0.14, L - 0.09, 0.876, 0.14),
    band(belt, -1.27, tail, 0.837, 0.02),
    band(top - 0.064, -0.49, rear, 0.701),
    band(top, -0.4, rear - 0.13, 0.59),
  ]
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i],
      b = rows[i + 1]
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8
      const window = i === 4 && j % 2 === 0
      ;(window || i === 0 ? parts : body).quad(
        a[j],
        a[k],
        b[k],
        b[j],
        window ? glass : i === 0 ? rubber : enamel,
        i < 3 ? 0.68 : 0.9,
      )
    }
  }
  for (let i = 1; i < 7; i++)
    body.quad(rows[6][0], rows[6][i], rows[6][i + 1], rows[6][0], enamel)
  const wheel = new T.CylinderGeometry(1, 1, 1, 14)
  const r = suv ? 0.368 : 0.324
  for (const s of [-1, 1]) {
    for (const z of [-L + 0.83, L - 0.85]) {
      parts.shape(
        wheel,
        0.827 * s,
        r - 0.013,
        z,
        r,
        0.226,
        r,
        rubber,
        0,
        Math.PI / 2,
      )
      parts.shape(
        wheel,
        0.944 * s,
        r - 0.013,
        z,
        r * 0.66,
        0.015,
        r * 0.66,
        silver,
        0,
        Math.PI / 2,
      )
      parts.shape(
        wheel,
        0.955 * s,
        r - 0.013,
        z,
        r * 0.46,
        0.012,
        r * 0.46,
        '#484e51',
        0,
        Math.PI / 2,
      )
      for (let j = 0; j < 3; j++)
        parts.box(
          0.964 * s,
          r - 0.013,
          z,
          0.016,
          0.045,
          r * 1.04,
          silver,
          0,
          0,
          (j * Math.PI) / 3,
        )
    }
    const pane = (x, y, z) => [x * s, y, z]
    parts.quad(
      pane(0.842, belt, 0.047),
      pane(0.842, belt, 0.165),
      pane(0.704, top - 0.06, 0.165),
      pane(0.704, top - 0.06, 0.047),
      rubber,
    )
    const near = (side) => [0.915 * s, 0.36, side]
    parts.quad(
      near(0.058),
      near(0.074),
      [0.891 * s, belt - 0.07, 0.074],
      [0.891 * s, belt - 0.07, 0.058],
      rubber,
    )
    parts.box(0.886 * s, 0.296, 0, 0.034, 0.048, 2.25, '#525456')
    parts.box(
      0.776 * s,
      belt - 0.164,
      L - 0.101,
      0.186,
      0.133,
      0.074,
      '#912426',
      s * 0.83,
    )
    for (let z of [-0.08, hatch ? 0.91 : 1.04])
      parts.box(0.893 * s, belt - 0.158, z, 0.034, 0.043, 0.191, silver)
    parts.box(0.93 * s, belt + 0.05, -0.805, 0.226, 0.103, 0.159, rubber)
    body.box(0.95 * s, belt + 0.08, -0.82, 0.184, 0.07, 0.148, enamel)
    if (suv) parts.box(0.55 * s, top + 0.035, 0.43, 0.062, 0.063, 1.68, rubber)
    parts.box(0.56 * s, belt - 0.263, -L + 0.022, 0.363, 0.128, 0.09, '#dfedea')
    parts.box(0.583 * s, belt - 0.134, L - 0.011, 0.38, 0.147, 0.086, '#ab1716')
    parts.box(0.58 * s, belt - 0.134, L + 0.035, 0.19, 0.033, 0.014, '#fe9586')
    parts.box(
      0.784 * s,
      belt - 0.268,
      -L + 0.117,
      0.212,
      0.115,
      0.082,
      '#ccdbdd',
      s * -0.86,
    )
  }
  parts.box(0, 0.495, -L - 0.005, 0.88, 0.26, 0.055, rubber)
  for (let i = 0; i < 3; i++)
    parts.box(0, 0.41 + 0.074 * i, -L - 0.036, 0.8, 0.013, 0.013, '#687178')
  for (let s of [-1, 1])
    parts.box(0, 0.55, s * (L + 0.04), 0.306, 0.147, 0.019, '#e3e2d7')
  parts.box(0, 0.767, L - 0.005, 0.59, 0.027, 0.064, silver)
  const meshes = [body.mesh(), parts.mesh()]
  const coat = meshes[0].material.clone()
  coat.onBeforeCompile = clearcoat
  for (const mesh of meshes) mesh.material = coat
  return meshes
}

// Copy only triangles under the lot. The lane paint and contact shadows
// then follow the exact terrain at every slope without lifting off the ground.
export function parkCars(scene, Batch, terrain) {
  const variants = [0, 1, 2].map((model) => vehicle(Batch, model))
  const groups = new Map()
  const p = terrain.getAttribute('position'),
    index = terrain.index.array
  const stride = terrain.parameters.widthSegments + 1
  // Terrain is a rectilinear grid. Look up the supporting cell instead
  // of raycasting every wheel against the whole parking lot.
  const xs = Array.from({ length: stride }, (_, i) => p.getX(i))
  const zs = Array.from(
    { length: terrain.parameters.heightSegments + 1 },
    (_, i) => p.getZ(i * stride),
  )
  function cell(axis, v) {
    let lo = 0,
      hi = axis.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (axis[mid] <= v) lo = mid
      else hi = mid
    }
    return lo
  }
  function elevation(x, z) {
    const i = cell(xs, x),
      j = cell(zs, z),
      k = i + j * stride
    const u = (x - xs[i]) / (xs[i + 1] - xs[i]),
      v = (z - zs[j]) / (zs[j + 1] - zs[j])
    return u + v <= 1
      ? p.getY(k) * (1 - u - v) + p.getY(k + 1) * u + p.getY(k + stride) * v
      : p.getY(k + stride + 1) * (u + v - 1) +
          p.getY(k + stride) * (1 - u) +
          p.getY(k + 1) * (1 - v)
  }
  function decalLayer(canvas, l, t, r, b, w, d) {
    const pos = [],
      uv = []
    const iEnd = cell(xs, r + 2),
      jEnd = cell(zs, b + 2)
    for (let j = cell(zs, t - 2); j <= jEnd; j++)
      for (let i = cell(xs, l - 2); i <= iEnd; i++) {
        const start = 6 * (j * (stride - 1) + i)
        for (let k = start; k < start + 6; k++) {
          const v = index[k]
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
    m.onBeforeCompile = haze
    const decal = new T.Mesh(g, m)
    decal.receiveShadow = true
    scene.add(decal)
  }
  for (const [l, t, r, b] of [
    [-260, 180, -228, 549],
    [-188, 394, -168, 412],
    [-204, 459, -30, 555],
    [-198, 271, -57, 384],
  ]) {
    const canvas = document.createElement('canvas'),
      w = r - l + 4,
      d = b - t + 4
    const scale = t === 180 ? 5 : t === 394 ? 24 : 9
    canvas.width = w * scale
    canvas.height = d * scale
    const c = canvas.getContext('2d')
    c.scale(scale, scale)
    c.translate(2 - l, 2 - t)
    if (t === 180) wilson(c)
    if (t === 394) {
      c.beginPath()
      c.arc(-178, 403, 8, 0, Math.PI * 2)
      c.clip()
      c.fillStyle = '#c49c84'
      c.fillRect(l, t, w, d)
      for (let j = 0; j < 68; j++)
        for (let i = 0; i < 40; i++) {
          c.fillStyle = ['#a7664b', '#ad7056', '#a06a52'][(i * 7 + j * j) % 3]
          c.fillRect(l + i * 0.5 + (j % 2) * 0.25, t + j * 0.25, 0.47, 0.22)
        }
    }
    if (t === 271) diamond(c, true)
    if (t > 400) track(c, true)
    for (const [x, z, a] of pitches)
      if (x >= l && x <= r && z >= t && z <= b) {
        c.save()
        c.translate(x, z)
        c.rotate(a)
        pitchDetails(c)
        c.restore()
      }
    decalLayer(canvas, l, t, r, b, w, d)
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
        const shade = ctx.createRadialGradient(0, 0, 0.43, 0, 0, 1.52)
        shade.addColorStop(0, '#0b121bd8')
        shade.addColorStop(0.56, '#11141ba1')
        shade.addColorStop(1, '#21242a00')
        ctx.fillStyle = shade
        ctx.fillRect(-1.55, -1.55, 3.1, 3.1)
      }
      ctx.restore()
    }
    decalLayer(canvas, l, t, r, b, w, d)
    for (const { x, z, angle, paint, model } of cars) {
      const C = Math.cos(angle),
        S = Math.sin(angle)
      const sample = (u, v) => elevation(x + C * u - S * v, z + S * u + C * v)
      const a = sample(-0.8, -1.31),
        b = sample(0.8, -1.31),
        c = sample(-0.8, 1.31),
        d = sample(0.8, 1.31)
      const obj = new T.Object3D()
      obj.position.set(x, (a + b + c + d) / 4, z)
      obj.rotation.set(
        (a + b - c - d) / 5.24,
        -angle,
        (b + d - a - c) / 3.2,
        'YXZ',
      )
      obj.updateMatrix()
      const key = [model, Math.floor(x / 160), Math.floor(z / 160)].join()
      if (!groups.has(key)) groups.set(key, { model, items: [] })
      groups.get(key).items.push({ matrix: obj.matrix, paint })
    }
  }
  for (const { model, items } of groups.values()) {
    for (const [part, src] of variants[model].entries()) {
      const inst = new T.InstancedMesh(src.geometry, src.material, items.length)
      items.forEach(({ matrix, paint }, i) => {
        inst.setMatrixAt(i, matrix)
        if (part === 0) inst.setColorAt(i, new T.Color(paint))
      })
      inst.computeBoundingSphere()
      const { center, radius } = inst.boundingSphere
      inst.receiveShadow = true
      inst.castShadow = true
      inst.userData.range = (eye, low) => {
        const d = eye.distanceTo(center) - radius
        inst.visible = d < (low ? 188 : 365)
        inst.castShadow = d < 139
      }
      scene.add(inst)
    }
  }
}
// Share the procedural sky strip with the campus glazing. Reflection moves
// with the eye and falls away after dark, even for the instanced cars.
function clearcoat(shader) {
  haze(shader)
  shader.uniforms.coatSky = { value: environment() }
  shader.fragmentShader =
    'uniform sampler2D coatSky;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 v=normalize(vViewPosition);
    vec3 r=reflect(-v,normal)*mat3(viewMatrix);
    vec3 sky=texture2D(coatSky,vec2(.5+atan(r.z,r.x)*.15915,.49+.59*r.y)).rgb;
    float edge=pow(1.-abs(dot(normal,v)),3.);
    float day=clamp(dot(irradiance,vec3(.21,.24,.17)),0.,1.);
    #ifdef USE_INSTANCING_COLOR
      outgoingLight+=sky*day*(.042+.25*edge);
    #else
      if(distance(vColor.rgb,vec3(.016,.036,.056))<.012)
        outgoingLight=outgoingLight*.47+sky*day*vec3(.245,.3,.33)*(.63+1.11*edge);
    #endif
    #include <opaque_fragment>
  `,
    )
}
