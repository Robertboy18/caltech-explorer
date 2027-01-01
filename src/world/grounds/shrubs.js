import * as T from 'three'
import { uvFinish } from '../../materials/finishMaps'
import { haze } from '../../materials/detail'
import { clipped } from '../../engine/distance'
import { lampGlow } from '../../engine/lighting'

// A single cutout of live shoots. Keep the dense, darker leaves near the
// center so the upper rim of a hedge catches light one leaf at a time.
function foliage(flowering) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const g = canvas.getContext('2d')
  let seed = 6710
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const colors = flowering === 'pink'
    ? ['#576b35','#385533','#79924a','#7f9555','#567844','#e887a2','#f3c8d6','#f8d3df']
    : flowering
    ? ['#dc2c5a', '#b41835', '#f13d5b', '#8c1031', '#46612e', '#314f2a', '#c02144', '#db1f46']
    : ['#a0b558', '#748c3e', '#43652f', '#637f37', '#879643', '#627538', '#4d732e']
  for (let i = 0; i < 44; i++) {
    const base = 68 + 120 * rand(),
      dx = (rand() - 0.5) * 184,
      dy = 70 + 170 * rand()
    const x = Math.max(18, Math.min(238, base + dx)),
      y = 256 - dy
    g.lineWidth = 1.7
    g.strokeStyle = '#7e6a3c'
    g.beginPath()
    g.moveTo(base, 263)
    g.lineTo(x, y)
    g.stroke()
    for (let j = 0; j < 13; j++) {
      const u = (13 - j) / 13,
        side = j % 2 ? 1 : -1
      const a = 0.45 + rand() * 0.72,
        len = 6 + rand() * 10
      g.save()
      g.translate(x + (base - x) * u, y + dy * u)
      g.rotate(Math.atan2(x - base, dy) + a * side)
      g.fillStyle = colors[Math.floor(colors.length * rand())]
      g.beginPath()
      g.ellipse(0, -len, len * (0.28 + 0.37 * rand()), len, 0, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = 'rgba(248,246,170,.24)'
      g.fillRect(0, -len * 1.8, 0.84, len * 1.72)
      g.restore()
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// The inner branch mass is opaque and continues to cast shadows beyond
// the leaf range. Surround it with overlapping sprays tilted toward the sky.
export function shrubGeometry() {
  const pos = [],
    uv = [],
    normals = [],
    colors = [],
    index = []
  for (let ring = 0; ring < 3; ring++) {
    const count = ring === 2 ? 6 : 8
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + ring * 1.721
      const c = Math.cos(angle),
        s = Math.sin(angle),
        start = pos.length / 3
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const w = (u - 0.5) * (0.684 + 0.041 * Math.sin(i * 13))
        const r =
          ring === 0 ? 0.456 + 0.146 * v : ring === 1 ? 0.514 + 0.038 * v : 0.496 - 0.515 * v
        const y =
          (ring === 0 ? 0.018 + 0.665 * v : ring === 1 ? 0.323 + 0.674 * v : 0.765 + 0.361 * v) +
          0.016 * Math.sin(angle * 3)
        pos.push(c * r - s * w, y, s * r + c * w)
        const ny = ring === 0 ? 0.35 : ring === 1 ? 0.69 : 0.93,
          h = Math.sqrt(1 - ny * ny)
        normals.push(c * h, ny, s * h)
        uv.push(u, v)
        const tone = 0.24 + y * 0.81
        colors.push(tone, tone, tone)
      }
      index.push(start, start + 2, start + 1, start, start + 3, start + 2)
    }
  }
  const g = new T.BufferGeometry()
  for (const [key, values] of Object.entries({ position: pos, color: colors, normal: normals, uv }))
    g.setAttribute(key, new T.Float32BufferAttribute(values, key === 'uv' ? 2 : 3))
  g.setIndex(index)
  return g
}

export function shrubbery(scene, shrubs, flowering = false) {
  if (!shrubs.length) return
  const geo = shrubGeometry()
  const material = new T.MeshPhongMaterial({
    ...uvFinish('leaf', .00085),
    specular: 0x323529, shininess: 21,
    side: T.DoubleSide,
    map: foliage(flowering),
    vertexColors: true,
    alphaTest: 0.32,
  })
  material.onBeforeCompile = (s) => {
    haze(s)
    lampGlow(s)
    // Thin out individual leaves before switching fully to the branch mass.
    s.fragmentShader = s.fragmentShader.replace(
      '#include <alphatest_fragment>',
      `
#ifdef USE_FOG
diffuseColor.a *= 1. - .65 * smoothstep(36.,94.,vFogDepth);
#endif
#include <alphatest_fragment>`,
    )
  }
  const tiles = new Map()
  for (const shrub of shrubs) {
    const key = Math.floor(shrub[0] / 64) * 4096 + Math.floor(shrub[2] / 64)
    if (!tiles.has(key)) tiles.set(key, [])
    tiles.get(key).push(shrub)
  }
  const obj = new T.Object3D(),
    col = new T.Color()
  for (const list of tiles.values()) {
    const mesh = new T.InstancedMesh(geo, material, list.length)
    mesh.name = flowering==='pink' ? 'Pink flowering shrubs' : flowering ? 'Bougainvillea' : 'Hedge foliage'
    mesh.receiveShadow = true
    list.forEach(([x, y, z, h, width = 1, droop = 0], i) => {
      const t = x * 7 + z * 11
      obj.position.set(x, y, z)
      obj.rotation.set(droop, t, 0, 'YXZ')
      obj.scale.set(width, h * (0.945 + 0.04 * Math.sin(t)), width)
      obj.updateMatrix()
      mesh.setMatrixAt(i, obj.matrix)
      const green = 0.96 + 0.13 * Math.cos(t * 2)
      mesh.setColorAt(i, col.setRGB(green, green, 1.04).multiplyScalar(droop ? 1.586 : 1))
    })
    scene.add(clipped(mesh, 96, 54, true))
  }
}
