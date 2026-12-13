import * as T from 'three'
import { pondLevel } from './garden'

// Keep each loop on the flat part of its basin, clear of the channel.
export const swims = [
  [7.7, 98.9, 1.62, 0.72],
  [9.1, 96, 1.4, 0.78],
  [6.2, 96.3, 0.68, 1.16],
  [22.9, 75.1, 2.38, 1.26],
  [22.1, 84.5, 1.51, 0.8],
]
export function turtles(scene) {
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 8),
    new T.MeshStandardMaterial({ roughness: 0.68 }),
    swims.length * 24,
  )
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  scene.add(mesh)
  const root = new T.Object3D(),
    part = new T.Object3D(),
    color = new T.Color()
  let n = 0
  function oval(x, y, z, w, h, d, c, yaw = 0) {
    part.position.set(x, y, z)
    part.scale.set(w, h, d)
    part.rotation.y = yaw
    part.updateMatrix()
    mesh.setMatrixAt(n, part.matrix.premultiply(root.matrix))
    mesh.setColorAt(n++, color.set(c))
  }
  return (time, eye) => {
    mesh.visible = Math.hypot(eye.x - 14, eye.z - 89) < 60
    if (!mesh.visible) return false
    n = 0
    swims.forEach(([cx, cz, w, d], i) => {
      const t = time * 0.00018 * (1 + i * 0.1) + i * 2
      const x = cx + w * Math.cos(t),
        z = cz + d * Math.sin(t)
      root.position.set(x, pondLevel(x) + 0.034 + 0.013 * Math.sin(t * 11), z)
      root.rotation.y = Math.atan2(-w * Math.sin(t), d * Math.cos(t))
      root.scale.setScalar(i % 2 ? 0.84 : 1.08)
      root.updateMatrix()
      oval(0, 0, 0, 0.224, 0.076, 0.294, 0xc5aa50)
      oval(0, 0.034, 0, 0.216, 0.128, 0.28, 0x36462a)
      for (let u = -1; u <= 1; u++)
        for (let v = -1; v <= 1; v++)
          oval(
            u * 0.106,
            0.159 - 0.024 * (u * u + v * v),
            v * 0.13,
            0.057,
            0.014,
            0.07,
            u ? 0x72813e : 0x89954c,
          )
      oval(0, 0.067, 0.31, 0.09, 0.081, 0.135, 0x76893e)
      for (const s of [-1, 1]) {
        oval(s * 0.077, 0.093, 0.358, 0.018, 0.021, 0.02, 0x171916)
        oval(s * 0.082, 0.088, 0.292, 0.012, 0.015, 0.043, 0xe4783c)
        for (const k of [-1, 1])
          oval(
            s * 0.215,
            0,
            k * 0.14,
            0.119,
            0.035,
            0.053,
            0x778449,
            s * k * 0.57 + 0.45 * Math.sin(17 * t),
          )
      }
    })
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor.needsUpdate = true
    return true
  }
}
