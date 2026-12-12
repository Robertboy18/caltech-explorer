import { courtGround } from './tennis'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { sample } from './geo'
const datum = 231.98
const level = 233.31 - datum
export function bridgeDeck(z) {
  const t = (z - 92.25) / 8.25
  return level + 0.045 + 0.57 * Math.max(0, 1 - t * t)
}
export function terrainSampler({ relief, near }) {
  const blend = T.MathUtils.lerp
  return function ground(x, z, deck = true) {
    // Blend the one metre survey into the regional terrain at the perimeter.
    const weight = T.MathUtils.smoothstep(
      Math.min(500 - Math.abs(x), 600 - Math.abs(z)),
      0,
      48,
    )
    let h = 0
    if (weight < 1) h = sample(near, x, z) - sample(near, 0, 0)
    if (weight > 0) {
      const a = x + 500,
        b = z + 600,
        u = a % 1,
        v = b % 1,
        i = Math.floor(b) * 1001 + Math.floor(a)
      h = blend(
        h,
        230 -
          datum +
          0.01 *
            blend(
              blend(relief[i], relief[i + 1], u),
              blend(relief[i + 1001], relief[i + 1002], u),
              v,
            ),
        weight,
      )
    }
    // Resolve the waterline independently of lidar returns from fountains and deck.
    if (x >= -66 && x <= -11 && z >= 83 && z <= 101) {
      if (deck && Math.abs(x + 32.5) < 1.63 && z >= 84 && z <= 100.5)
        return bridgeDeck(z)
      return level - 0.045
    }
    if (x > -37 && x < -7 && z > -134 && z < -130) {
      // Smooth the approach for wheels and the player's eye, with stepped tread geometry.
      const s = Math.min(1, (-130 - z) / 3.3)
      h = blend(
        h,
        234.64 - datum + s * 0.83,
        1 - T.MathUtils.smoothstep(Math.abs(x + 22), 6, 14),
      )
    }
    // Keep the pavilion terrace level. Blend the surveyed slope back in
    // beyond the building so neither the chairs nor the slab float.
    if (x > 15 && x < 120 && z > -329 && z < -270)
      h = blend(
        h,
        4.01,
        T.MathUtils.smoothstep(
          Math.min(x - 15, 120 - x, z + 329, -270 - z),
          0,
          7,
        ),
      )
    // Lab entry aprons and ramp landings, with local blends into the survey.
    if (x > 108 && x < 152 && z > -57 && z < -15) {
      const w = T.MathUtils.smoothstep(
        Math.min(x - 108, 152 - x, z + 57, -15 - z),
        0,
        8,
      )
      h = blend(h, -0.47 * T.MathUtils.smoothstep(z, -31.8, -28.6), w)
    }
    if (x > -222 && x < -155 && z > -125 && z < -72)
      h = blend(
        h,
        3.65,
        T.MathUtils.smoothstep(
          Math.min(x + 222, -155 - x, z + 125, -72 - z),
          0,
          6,
        ),
      )
    if (x > -3 && x < 32 && z > 119 && z < 151)
      h = blend(
        h,
        -0.62,
        T.MathUtils.smoothstep(Math.min(x + 3, 32 - x, z - 119, 151 - z), 0, 6),
      )
    if (x > 46 && x < 78 && z > 17 && z < 62) {
      const r = Math.hypot(x - 53.2, z - 39.3)
      const stage = -1.96 + 1.76 * T.MathUtils.smoothstep(r, 6.9, 18.5)
      h = blend(
        h,
        stage,
        T.MathUtils.smoothstep(Math.min(21 - r, x - 46), 0, 4),
      )
    }
    return courtGround(x, z, h)
  }
}
export function groundMesh(ground) {
  function axis(lo, hi, fineA, fineB) {
    const a = []
    for (let k = -1000; k < 1000;) {
      a.push(k)
      k += k >= fineA && k < fineB ? 1 : k >= lo && k < hi ? 3 : 14
    }
    a.push(1000)
    return a
  }
  const xs = axis(-330, 360, -80, 25),
    zs = axis(-390, 560, -175, 120)
  const g = new T.PlaneGeometry(2000, 2000, xs.length - 1, zs.length - 1)
  for (let j = 0; j < zs.length; j++)
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i],
        z = zs[j],
        k = j * xs.length + i
      g.attributes.position.setXYZ(k, x, ground(x, z, false), z)
      g.attributes.uv.setXY(k, 0.5 + x / 2000, 0.5 - z / 2000)
    }
  g.computeVertexNormals()
  return g
}
export function pools(scene, b, ground) {
  const shader = Reflector.ReflectorShader
  const water = new Reflector(new T.PlaneGeometry(53.6, 15.64), {
    textureWidth: 640,
    textureHeight: 384,
    multisample: 0,
    clipBias: 0.001,
    shader: {
      ...shader,
      fragmentShader: shader.fragmentShader
        .replace(
          'vec4 base = texture2DProj( tDiffuse, vUv );',
          `
   vec2 p=vUv.xy/vUv.w;
   vec2 wave=vec2(sin(184.*p.y+19.*p.x),cos(446.*p.y+68.*p.x))*0.00155;
   vec4 base=texture2D(tDiffuse,p+wave);
  `,
        )
        .replace(
          'blendOverlay( base.rgb, color )',
          'base.rgb*vec3(.37,.55,.56)+vec3(.012,.051,.049)',
        ),
    },
  })
  water.rotation.x = -Math.PI / 2
  water.position.set(-38.9, level, 92.25)
  scene.add(water)
  // Only render a second view when near the water.
  const render = water.onBeforeRender
  water.onBeforeRender = function (renderer, scene, cam, ...rest) {
    if (
      !renderer.shadowMap.enabled ||
      cam.position.distanceTo(this.position) > 93
    )
      return
    render.call(this, renderer, scene, cam, ...rest)
  }
  for (let z of [84.29, 100.2])
    b.box(-39, level + 0.03, z, 54, 0.18, 0.37, '#b5a590')
  for (let x of [-65.74, -11.92])
    b.box(x, level + 0.03, 92.25, 0.36, 0.18, 16.2, '#b7a998')
  for (let i = 0; i < 48; i++) {
    const z = 84 + (16.5 * i) / 48,
      Z = z + 16.5 / 48
    const p = (x, v, h = 0) => [x, bridgeDeck(v) + h, v]
    b.quad(
      p(-34.08, z),
      p(-34.08, Z),
      p(-30.92, Z),
      p(-30.92, z),
      i % 6 === 0 ? '#c9b8a4' : '#d9cbb5',
    )
    for (let x of [-34.08, -30.92]) {
      const y = x + (x < -32 ? 0.17 : -0.17)
      b.quad(
        p(x, z, -0.23),
        p(x, Z, -0.23),
        p(x, Z, 0.083),
        p(x, z, 0.083),
        '#ab9882',
      )
      b.quad(
        p(x, z, 0.083),
        p(x, Z, 0.083),
        p(y, Z, 0.083),
        p(y, z, 0.083),
        '#ecddc6',
      )
      b.quad(p(y, z), p(y, Z), p(y, Z, 0.083), p(y, z, 0.083), '#867761')
    }
    if (i % 3 === 0)
      b.box(-32.5, bridgeDeck(z) + 0.002, z, 2.86, 0.004, 0.02, '#706753')
  }
  for (let i = 0; i < 7; i++) {
    const z = -130.24 - 0.47 * i
    b.box(-22, ground(-22, z) - 0.12, z, 11, 0.43, 0.48, '#dbccb7')
  }
  for (let s of [-1, 1]) {
    for (let i = 0; i < 17; i++) {
      const x = -22 + s * (5.6 + 0.65 * i),
        z = -133.48 - 0.013 * (x + 22) ** 2
      b.box(
        x,
        ground(x, z) - 0.32,
        z,
        0.68,
        0.92,
        0.51,
        '#bdac92',
        s * 0.027 * Math.abs(x + 22),
      )
    }
  }
}
