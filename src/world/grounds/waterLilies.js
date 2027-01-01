import * as T from 'three'
import { clipped } from '../../engine/distance'
import { haze } from '../../materials/detail'

const tau = 2 * Math.PI

function coloredMesh(positions, colors, triangles) {
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.setIndex(triangles)
  shape.computeVertexNormals()
  return shape
}

// A split blade with a shallow center, a raised lobe and a rolled rim.
// Vertical scale controls how far a crowded leaf curls out of the water.
function blade() {
  const p = [0, 0.015, 0],
    rgb = [0.56, 0.63, 0.49],
    index = []
  const segments = 19
  for (let i = 0; i <= segments; i++) {
    const a = 0.047 + ((tau - 0.094) * i) / segments
    const r =
      i === 0 || i === segments ? 0.864 : 0.973 + 0.026 * Math.sin(7 * a) + 0.04 * Math.cos(a)
    const x = r * Math.sin(a),
      z = r * Math.cos(a)
    const rise = 0.07 + 0.086 * (1 - Math.cos(2 * a)) + 0.21 * Math.exp(-3 * (a - 1.8) ** 2)
    p.push(x * 0.75, rise * 0.26, z * 0.75, x, rise + 0.041 * Math.sin(5 * a), z)
    const v = i % 2 ? 0.937 : 1
    rgb.push(v, v, v, 1.12, 1.08, 0.79)
    const j = 2 * i + 1
    if (i) index.push(0, j - 2, j, j - 2, j - 1, j, j, j - 1, j + 1)
  }
  const geometry = coloredMesh(p, rgb, index)
  const uv = []
  for (let i = 0; i < p.length; i += 3) uv.push(0.5 + 0.48 * p[i], 0.5 + 0.48 * p[i + 2])
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return geometry
}

// Small radial veins and mottling, filtered away beyond close-up range.
function venation() {
  const n = 96,
    pixels = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) + 0.5) / n - 0.5,
      z = (Math.floor(i / n) + 0.5) / n - 0.5
    const r = 2 * Math.sqrt(x * x + z * z),
      a = Math.atan2(z, x)
    const vein = Math.pow(0.5 + 0.5 * Math.sin(a * 13 + 0.7 * Math.sin(a * 5 + r * 4)), 13)
    const dot = Math.sin(x * 501 + z * 317) * Math.cos(x * 61 + z * 17)
    const v = 214 + vein * 24 + 14 * dot + 6 * Math.sin(x * 266) * Math.sin(z * 71)
    pixels.set(
      [v + 10 * r, v, v - 20 * r, 255].map((c) => Math.min(255, Math.round(c))),
      4 * i,
    )
  }
  const map = new T.DataTexture(pixels, n, n)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

function flower() {
  const p = [],
    rgb = [],
    index = []
  // Outer petals lie nearly open. Each inner whorl lifts towards the stamens.
  for (const [n, r, h] of [
    [11, 0.091, 0.052],
    [8, 0.069, 0.078],
    [7, 0.043, 0.084],
    [9, 0.021, 0.074],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + n * 0.31,
        c = Math.cos(a),
        s = Math.sin(a)
      const j = p.length / 3
      const petal = (u, v, w) => p.push(c * u - s * w, v, s * u + c * w)
      petal(0.005, 0.003, 0)
      petal(0.58 * r, h * 0.49, -r * 0.249)
      petal(0.58 * r, h * 0.29, 0)
      petal(0.58 * r, h * 0.49, r * 0.249)
      petal(r, h, 0)
      index.push(j, j + 2, j + 1, j, j + 3, j + 2, j + 1, j + 2, j + 4, j + 2, j + 3, j + 4)
      if (n === 9) for (let k = 0; k < 5; k++) rgb.push(1, 0.65, 0.084)
      else
        rgb.push(0.73, 0.091, 0.218, 1, 0.515, 0.71, 1, 0.29, 0.57, 1, 0.515, 0.71, 1, 0.902, 0.953)
    }
  }
  // Run the short stalk down through the pad and below the water.
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6,
      b = a + tau / 6,
      j = p.length / 3
    for (const t of [a, b])
      for (const y of [-0.19, 0.011]) {
        p.push(0.007 * Math.sin(t), y, 0.007 * Math.cos(t))
        rgb.push(0.123, 0.24, 0.046)
      }
    index.push(j, j + 2, j + 1, j + 2, j + 3, j + 1)
  }
  return coloredMesh(p, rgb, index)
}

// Paint a low resolution contact map in the same local coordinates as the
// projected water. A little darkening extends beyond each leaf silhouette.
function contactMap(pads, l, r, t, d) {
  const w = 512,
    h = 96,
    dx = (r - l) / w,
    dz = (d - t) / h
  const pixels = new Uint8Array(w * h)
  for (const [x, , z, radius] of pads) {
    const u = (x - l) / dx,
      v = (d - z) / dz
    const outer = radius + 0.071
    for (let j = Math.max(0, Math.floor(v - outer / dz)); j < Math.min(h, v + outer / dz); j++)
      for (let i = Math.max(0, Math.floor(u - outer / dx)); i < Math.min(w, u + outer / dx); i++) {
        const dist = Math.sqrt(((i + 0.5 - u) * dx) ** 2 + ((j + 0.5 - v) * dz) ** 2)
        const shade = T.MathUtils.smoothstep(outer - dist, 0, 0.137)
        pixels[j * w + i] = Math.max(pixels[j * w + i], Math.round(shade * 255))
      }
  }
  const map = new T.DataTexture(pixels, w, h, T.RedFormat)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

function instances(scene, name, geometry, items) {
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: geometry.attributes.uv ? venation() : null,
    specular: 0x515448,
    shininess: 19,
  })
  mat.onBeforeCompile = haze
  const mesh = new T.InstancedMesh(geometry, mat, items.length)
  const obj = new T.Object3D(),
    tint = new T.Color()
  for (const [i, [x, y, z, r, h, a, color]] of items.entries()) {
    obj.position.set(x, y, z)
    obj.rotation.y = a
    obj.scale.set(r, h, geometry.attributes.uv ? r * (0.865 + 0.12 * Math.sin(i * 31.5)) : r)
    obj.updateMatrix()
    mesh.setMatrixAt(i, obj.matrix)
    mesh.setColorAt(i, tint.set(color))
  }
  mesh.name = name
  mesh.receiveShadow = true
  scene.add(clipped(mesh, 146, 84))
}

export function waterLilies(scene, [l, r, t, d, rim]) {
  // B23 includes returns from foliage. Place open water below the pads and
  // about seven centimetres below the cap, independent of both stair grades.
  const y = rim + 0.128,
    pads = [],
    blooms = []
  const east = l > -10
  let seed = east ? 9323 : 2747
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const colors = [
    0x72903a, 0x557329, 0x416328, 0x67833b, 0x647c37, 0x4c7b37, 0x8e9b4c, 0x766730, 0x628234,
    0x819436, 0x497238,
  ]
  // The eastern pool has lower, open mats in the magazine photograph.
  // Caltech’s view along the coping also shows tightly packed patches.
  for (let i = l + 0.38; i < r - 0.28; i += 0.194) {
    for (let j = t + 0.37; j < d - 0.28; j += 0.194) {
      const radius = (0.075 + 0.126 * random()) * (east ? 0.864 : 1)
      const gap = radius * 1.04 + 0.142
      const x = T.MathUtils.clamp(i + (random() - 0.5) * 0.196, l + gap, r - gap)
      const z = T.MathUtils.clamp(j + (random() - 0.5) * 0.196, t + gap, d - gap)
      const cover =
        0.56 +
        0.42 * Math.sin(x * 0.74 + z * 0.61) +
        0.31 * Math.cos(z * 1.08 - x * 0.48) +
        0.23 * Math.sin(1.12 * x - z * 0.33) +
        0.25 * T.MathUtils.smoothstep(x, 17, 25)
      if (random() > cover) continue
      // Lay the leaves in three staggered layers. Test just the last
      // three columns. Reject a fourth leaf or a buried center.
      let taken = 0
      for (let k = pads.length - 1; k >= 0 && pads[k][0] > x - 0.64; k--) {
        const [u, , v, r, , , , layer] = pads[k]
        const d2 = (x - u) ** 2 + (z - v) ** 2
        if (d2 < (radius + r) ** 2) taken |= 1 << layer
        if (d2 < (0.54 * (radius + r)) ** 2) {
          taken = 7
          break
        }
      }
      if (taken === 7) continue
      const layer = !(taken & 1) ? 0 : taken & 2 ? 2 : 1
      const yy = y + [0.002, 0.025, 0.066][layer] * (east ? 0.59 : 1) + random() * 0.004
      const curl = [0.037, 0.076, 0.224][layer] * (0.26 + 0.74 * random()) * (east ? 0.57 : 1)
      pads.push([
        x,
        yy,
        z,
        radius,
        curl,
        tau * random(),
        colors[Math.floor(colors.length * random())],
        layer,
      ])
      if (random() < 0.009 && blooms.every(([u, , v]) => (x - u) ** 2 + (z - v) ** 2 > 1)) {
        const size = 0.57 + random() * 0.55
        blooms.push([
          x,
          yy + 0.019,
          z,
          size,
          size * (0.87 + 0.48 * random()),
          tau * random(),
          random() < 0.68 ? 0xffffff : 0xffb8dd,
        ])
      }
    }
  }
  instances(scene, 'Lily pads', blade(), pads)
  instances(scene, 'Water lilies', flower(), blooms)
  return {
    x: (l + r) / 2,
    y,
    z: (t + d) / 2,
    shade: contactMap(pads, l, r, t, d),
    geometry: new T.PlaneGeometry(r - l, d - t),
  }
}

// Separate calm water from the Hall pool's simulated waves and nozzles.
// Reuse the same camera, clip plane, projection and render target lifecycle.
export function lilyShader(shader) {
  const varying = 'varying vec2 padUV; varying vec3 pos;\n'
  return {
    ...shader,
    vertexShader:
      varying +
      shader.vertexShader.replace(
        'vUv = textureMatrix',
        'padUV=uv;pos=(modelMatrix*vec4(position,1.)).xyz;vUv = textureMatrix',
      ),
    fragmentShader:
      varying +
      'uniform sampler2D pads; uniform float night, useView, seconds;\n' +
      shader.fragmentShader
        .replace(
          'vec4 base = texture2DProj( tDiffuse, vUv );',
          `
        vec3 ray=cameraPosition-pos;
        float dist=length(ray);
        float fresnel=pow(1.-clamp(ray.y/max(.001,dist),0.,1.),3.);
        vec2 p=pos.xz;
        vec2 ripple=vec2(sin(p.x*19.+p.y*15.+seconds*.82)+sin(p.x*28.-p.y*3.-seconds*.53),
                         sin(p.x*4.+p.y*37.-seconds*.72)+sin(p.x*24.+p.y*18.+seconds*.78));
        float light=mix(1.,.047,night);
        float shade=texture2D(pads,padUV).r;
        vec3 deep=vec3(.021,.036,.023)*light;
        float sky=.08+.51*fresnel+.063*ripple.x+.047*sin(p.x*.57+p.y*.34);
        vec3 reflection=mix(deep,vec3(.344,.492,.63)*light,sky);
        if(useView>0.){
          vec2 q=vUv.xy/max(.001,vUv.w)+ripple*.00184;
          float inside=smoothstep(0.,.014,min(min(q.x,q.y),1.-max(q.x,q.y)));
          reflection=mix(reflection,texture2D(tDiffuse,q).rgb,useView*inside);
        }
        vec3 pool=mix(deep,reflection,.39+.48*fresnel)*(1.-.76*shade);
        // Keep the mats visible after individual pads reach the distance limit.
        pool=mix(pool,vec3(.087,.124,.04)*light,smoothstep(55.,80.,dist)*shade);
      `,
        )
        .replace('blendOverlay( base.rgb, color )', 'pool'),
  }
}
