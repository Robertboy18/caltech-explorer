import * as T from 'three'
import { distance } from './journey.js'

// One mipmapped strip on the ground. Short spans follow individual steps
// and a depth test keeps the trail behind walls and furniture.
function stripe() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 512
  const c = canvas.getContext('2d')
  c.fillStyle = '#073749'
  c.fillRect(7, 0, 50, 512)
  c.fillStyle = '#14c4c5'
  c.fillRect(11, 0, 42, 512)
  c.fillStyle = '#e8ffff'
  for (const x of [15, 46]) c.fillRect(x, 0, 3, 512)
  c.strokeStyle = '#ffffff'
  c.lineWidth = 6
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(17, 278)
  c.lineTo(32, 247)
  c.lineTo(47, 278)
  c.stroke()
  const map = new T.CanvasTexture(canvas)
  map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function ribbon(scene, line, ground, inside) {
  const vertices = [],
    uv = [],
    indices = [],
    lengths = []
  const step = inside ? 0.095 : 0.17
  const width = inside ? 0.105 : 0.205
  let sum = 0
  for (let j = 1; j < line.length; j++) {
    const a = line[j - 1],
      b = line[j],
      d = distance(a, b)
    if (d < 0.001) continue
    const n = Math.ceil(d / step)
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const u = (width * dz) / d,
      v = (-width * dx) / d
    for (let i = 0; i <= n; i++) {
      const q = i / n,
        x = a[0] + q * dx,
        z = a[1] + q * dz
      const h = ground(x, z) + (inside ? 0.035 : 0.075)
      const k = vertices.length / 3,
        t = (sum + d * q) / (width * 19)
      vertices.push(x - u, h, z - v, x + u, h, z + v)
      uv.push(0, t, 1, t)
      if (i) {
        indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
        lengths.push(sum + d * q)
      }
    }
    sum += d
  }
  if (!indices.length) return
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  const map = stripe()
  const material = new T.MeshBasicMaterial({
    map,
    depthWrite: false,
    transparent: true,
    opacity: 0.91,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    toneMapped: false,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Simulator directions'
  mesh.renderOrder = 6
  mesh.userData.noReflection = true
  scene.add(mesh)
  let start = 0
  return {
    mesh,
    trim(remaining) {
      const limit = sum - remaining - 0.15
      while (start < lengths.length && lengths[start] < limit) start++
      while (start > 0 && lengths[start - 1] >= limit) start--
      geometry.setDrawRange(start * 6, indices.length - start * 6)
    },
    dispose() {
      mesh.removeFromParent()
      material.dispose()
      map.dispose()
      geometry.dispose()
    },
  }
}

// In CSS pixels, leave the compass, scale and zoom buttons around the edge
// of the large map. The destination dot stays fixed when its caption shifts.
export function mapLabel(x, y, width, size, above) {
  if (x < 0 || x > size || y < 0 || y > size || width + 12 > size) return
  const cx = Math.max(6 + width / 2, Math.min(size - 6 - width / 2, x))
  for (const top of above ? [y - 37, y + 13] : [y + 13, y - 37]) {
    if (top < 6 || top + 24 > size - 57) continue
    if (top < 48 && cx - width / 2 < 60) continue
    return { dx: cx - x, dy: top - y }
  }
}

export function paintLine(ctx, path, s, canvas) {
  if (!path?.line.length) return
  ctx.save()
  const px = canvas.width / Math.max(85, canvas.clientWidth) / s
  const dot = ([x, z], size, fill) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.arc(x, z, size * px, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.lineJoin = ctx.lineCap = 'round'
  for (const line of [path.line, path.finish]) {
    if (!line?.length) continue
    ctx.beginPath()
    for (const [x, z] of line) ctx.lineTo(x, z)
    ctx.lineWidth = 6.8 * px
    ctx.strokeStyle = '#fbfcf9'
    ctx.stroke()
    ctx.lineWidth = 3.9 * px
    ctx.strokeStyle = '#006875'
    if (path.flight || line === path.finish) ctx.setLineDash([4 * px, 4 * px])
    ctx.stroke()
    ctx.setLineDash([])
  }
  const dest = (path.finish ?? path.line).at(-1)
  dot(dest, 7.8, 'white')
  dot(dest, 6.3, '#005466')
  dot(dest, 2.7, 'white')
  if (canvas.width > 800 && path.goal) {
    const name = path.goal.name
    ctx.save()
    ctx.translate(...dest)
    ctx.scale(px, px)
    ctx.font = '750 12px "Manrope Variable",sans-serif'
    ctx.textAlign = 'center'
    const w = ctx.measureText(name).width + 22
    const { e, f } = ctx.getTransform()
    const size = canvas.clientWidth
    const offset = mapLabel(
      (e * size) / canvas.width,
      (f * size) / canvas.width,
      w,
      size,
      path.marker.z > dest[1],
    )
    if (!offset) {
      ctx.restore()
      ctx.restore()
      return
    }
    const { dx, dy } = offset
    ctx.beginPath()
    ctx.roundRect(dx - w / 2, dy, w, 24, 8)
    ctx.fillStyle = '#004e5e'
    ctx.fill()
    ctx.lineWidth = 1.3
    ctx.strokeStyle = '#fff'
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.fillText(name, dx, dy + 16)
    ctx.restore()
  }
  ctx.restore()
}
