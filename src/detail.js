import * as T from 'three'

// Blend distant blocks into the atmosphere without hiding the mountain silhouette.
export function haze(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <fog_fragment>',
    `
 #include <fog_fragment>
 #ifdef USE_FOG
 gl_FragColor.rgb=mix(gl_FragColor.rgb, fogColor, .44*smoothstep(100.,850.,vFogDepth));
 #endif`,
  )
}
export function soil(map, random) {
  const mat = new T.MeshLambertMaterial({ map })
  const pixels = new Uint8Array(256 * 256)
  for (let i = 0; i < pixels.length; i++) pixels[i] = random() * 255
  const grain = new T.DataTexture(pixels, 256, 256, T.RedFormat)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.generateMipmaps = true
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.magFilter = T.LinearFilter
  grain.needsUpdate = true
  mat.onBeforeCompile = (s) => {
    haze(s)
    s.uniforms.grain = { value: grain }
    s.fragmentShader =
      'uniform sampler2D grain;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
   #include <map_fragment>
   vec2 metres=vMapUv*2000.;
   float paving=smoothstep(.01,.12,diffuseColor.r-diffuseColor.g);
   float n=texture2D(grain,metres*.23).r-.5;
   float patches=texture2D(grain,metres*.012).r-.5;
   float falloff=1.-smoothstep(6.,36.,length(vViewPosition));
   vec2 joint=abs(fract(metres*.5)-.5);
   float seam=1.-smoothstep(.001,.011,min(joint.x,joint.y));
   diffuseColor.rgb *= 1.+(n*.44+patches*.19)*(1.-.6*paving)-.21*seam*paving*falloff;
  `,
      )
  }
  return mat
}

// Crossed sprays of leaves soften the outlines of the solid canopy cores.
export function sprays(k, random) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 256
  const c = sheet.getContext('2d')
  const colors = [
    ['#27462e', '#476f36', '#66883d', '#8f9f56', '#a0b260'],
    [],
    ['#714681', '#854e99', '#ab79c4', '#bd90d4', '#e5b4eb'],
    ['#426047', '#516c48', '#6c8757', '#8c9c67', '#a8b585'],
  ][k]
  for (let i = 0; i < 135; i++) {
    const t = random() * 6.28,
      r = Math.sqrt(random()),
      x = 128 + r * 103 * Math.sin(t),
      y = 128 + r * 96 * Math.cos(t)
    for (let j = 0; j < 48; j++) {
      let u = x + random() * 35 - 17,
        v = y + random() * 34 - 17
      c.fillStyle =
        colors[
          Math.max(
            0,
            Math.min(
              4,
              Math.floor((y - v) / 13 + random() * 3 + 1.45 - y / 116),
            ),
          )
        ]
      c.beginPath()
      c.ellipse(
        u,
        v,
        2 + random() * 5,
        1 + random() * 2,
        random() * 3,
        0,
        Math.PI * 2,
      )
      c.fill()
    }
  }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.41,
    side: T.DoubleSide,
  })
  material.onBeforeCompile = haze
  const pos = [],
    uv = []
  for (let i = 0; i < 6; i++) {
    let t = i * 2.4
    const x = Math.cos(t) * 0.19,
      z = Math.sin(t) * 0.19,
      y = i === 5 ? 0.86 : 0.59 + random() * 0.13
    for (let [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      const w = (u - 0.5) * 0.71,
        h = (v - 0.5) * 0.58
      pos.push(
        x - Math.sin(t) * w + Math.cos(t) * h * 0.55,
        y + h * 0.8,
        z + Math.cos(t) * w + Math.sin(t) * h * 0.55,
      )
      uv.push(u, v)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return { geometry, material }
}

// Each curved frond is a ribbed strip with a procedural, cut-out leaflet texture.
export function palm(random) {
  const a = document.createElement('canvas')
  a.width = 128
  a.height = 256
  const ctx = a.getContext('2d')
  ctx.fillStyle = '#7a843c'
  ctx.fillRect(61, 0, 6, 256)
  for (let s of [-1, 1])
    for (let i = 0; i < 56; i++) {
      let y = i * 4.4,
        r = 8 + Math.sin((i / 56) * Math.PI) ** 0.55 * (42 + random() * 12)
      ctx.fillStyle = ['#54692c', '#71853c', '#425d2a', '#637c36', '#3e652f'][
        i % 5
      ]
      ctx.beginPath()
      ctx.moveTo(64, 256 - y)
      ctx.lineTo(64 + s * r, 256 - y - 17)
      ctx.lineTo(64 + s * r * 0.72, 256 - y - 16)
      ctx.lineTo(64, 249 - y)
      ctx.fill()
    }
  const map = new T.CanvasTexture(a)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.29,
    side: T.DoubleSide,
  })
  material.onBeforeCompile = haze
  const pos = [],
    uv = []
  for (let i = 0; i < 23; i++) {
    const t = i * 2.4,
      r = 0.14 + random() * 0.105,
      up = 0.07 + (i % 6) * 0.04,
      d = 0.28 + random() * 0.15
    for (let j = 0; j < 6; j++) {
      for (let [x, y] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        const q = (j + y) / 6,
          w = (x - 0.5) * 0.096
        pos.push(
          Math.sin(t) * r * q + Math.cos(t) * w,
          1 + q * (up * 2 - d * q),
          Math.cos(t) * r * q - Math.sin(t) * w,
        )
        uv.push(x, q)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return { geometry, material }
}
