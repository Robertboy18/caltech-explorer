import { Matrix4, Frustum, Vector4 } from 'three'

// Project the rectangular water surface into the camera. A reflection
// samples only that part of the mirrored world, plus a guard for waves.
// Keep the original texture matrix, resolution and shadow map.
export function poolView({ min, max }) {
  const projection = new Matrix4(),
    crop = new Matrix4(),
    frustum = new Frustum()
  const y = (min.y + max.y) / 2
  const mirror = new Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * y, 0)
  const point = new Vector4()
  const hidden = []
  return (scene, cam, draw) => {
    if (!cam.isPerspectiveCamera) return draw()
    projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    let l = Infinity,
      r = -Infinity,
      b = Infinity,
      t = -Infinity
    for (const x of [min.x, max.x])
      for (const z of [min.z, max.z]) {
        point.set(x, y, z, 1).applyMatrix4(projection)
        // A projected corner behind the camera would invert the bounds.
        if (point.w <= cam.near) return draw()
        const u = point.x / point.w,
          v = point.y / point.w
        l = Math.min(l, u)
        r = Math.max(r, u)
        b = Math.min(b, v)
        t = Math.max(t, v)
      }
    // Three percent of the texture on each side in normalized device space.
    l = Math.max(-1, l - 0.06)
    r = Math.min(1, r + 0.06)
    b = Math.max(-1, b - 0.06)
    t = Math.min(1, t + 0.06)
    if (r <= l || t <= b || (r - l) * (t - b) > 3.4) return draw()
    crop
      .makeScale(2 / (r - l), 2 / (t - b), 1)
      .setPosition(-(l + r) / (r - l), -(t + b) / (t - b), 0)
    frustum.setFromProjectionMatrix(crop.multiply(projection).multiply(mirror))
    // The reflector uses an oblique near plane. Only test the side planes.
    frustum.planes[4].constant = frustum.planes[5].constant = Infinity
    try {
      for (const m of scene.children) {
        if (!m.visible || !(m.userData.staticTile || m.userData.districtInRange)) continue
        if (frustum.intersectsBox(m.geometry.boundingBox)) continue
        hidden.push(m)
        m.visible = false
      }
      return draw()
    } finally {
      for (const m of hidden) m.visible = true
      hidden.length = 0
    }
  }
}
