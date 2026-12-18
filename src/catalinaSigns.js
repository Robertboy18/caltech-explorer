import * as T from 'three'
import { housePlates, wallDepth, wingPoint } from './catalinaPlan'
import { clipped } from './distance'

// One small atlas and one draw for all the street numbers. No apartment
// numbers or residents' names. Keep this independent of the floating pins.
export function courtNumbers(scene, buildings, ground) {
  const atlas = document.createElement('canvas')
  atlas.width = 1024
  atlas.height = 512
  const ctx = atlas.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 66px Arial, sans-serif'
  const points = [],
    uv = []
  for (const { base, catalina: w } of buildings) {
    const { bays: n, address, cat } = w
    const i = cat - 100,
      x = (i % 4) * 256,
      y = Math.floor(i / 4) * 80
    if (!n) {
      ctx.fillStyle = '#e7dbc4'
      ctx.fillRect(x + 3, y + 3, 250, 74)
    }
    ctx.fillStyle = '#3f362f'
    ctx.fillText(String(address), x + 128, y + 43, 225)
    const width = n ? 0.468 : 0.391,
      height = (width * 80) / 256
    const v = n ? wallDepth + 0.065 : -0.193
    for (const u of housePlates(w)) {
      const useGrade = n && cat !== 100 && cat !== 119
      const h = (useGrade ? ground(...wingPoint(w, u, wallDepth + 0.14)) : base) + (n ? 1.57 : 1.81)
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        const [X, Z] = wingPoint(w, u + width * (a - 0.5), v)
        points.push(X, h + height * (b - 0.5), Z)
        uv.push((x + 256 * a) / 1024, 1 - (y + 80 * (1 - b)) / 512)
      }
    }
  }
  const map = new T.CanvasTexture(atlas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  mesh.name = 'Catalina street numbers'
  scene.add(clipped(mesh, 95, 56))
}
