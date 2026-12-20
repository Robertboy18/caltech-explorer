import * as T from 'three'
import { pondLevel, basking } from './garden'

// Keep each loop on the flat part of its basin, clear of the channel.
export const swims = [
  [7.7, 98.9, 1.62, 0.72],
  [9.1, 96, 1.4, 0.78],
  [6.2, 96.3, 0.68, 1.16],
  [22.9, 75.1, 2.38, 1.26],
  [22.1, 84.5, 1.51, 0.8],
  [10.45, 97.54, 0.44, 0.67],
  [7.82, 94.46, 0.65, 0.29],
  [22.51, 79.28, 0.84, 0.41],
]

export function turtles(scene) {
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 8),
    new T.MeshStandardMaterial({ roughness: 0.68 }),
    (swims.length + basking.length) * 64,
  )
  const ripples = new T.InstancedMesh(
    new T.RingGeometry(0.973, 1, 44),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.26, color: 0xd3f4ec, depthWrite: false }),
    swims.length * 2,
  )
  for (const m of [mesh, ripples]) {
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(m)
  }
  mesh.receiveShadow = true
  const root = new T.Object3D(),
    part = new T.Object3D(),
    color = new T.Color()
  let n = 0
  function oval(x, y, z, w, h, d, c, yaw = 0, pitch = 0, roll = 0) {
    part.position.set(x, y, z)
    part.scale.set(w, h, d)
    part.rotation.set(pitch, yaw, roll, 'YXZ')
    part.updateMatrix()
    mesh.setMatrixAt(n, part.matrix.premultiply(root.matrix))
    mesh.setColorAt(n++, color.set(c))
  }
  function slider(i, t, swimming) {
    const skin = 0x637742,
      stripe = 0xe0c75d,
      shell = i % 2 ? 0x615631 : 0x495329
    root.updateMatrix()
    oval(0, 0, -0.28, 0.023, 0.019, 0.082, skin, 0, 0.26)
    oval(0, 0.002, 0, 0.219, 0.071, 0.29, stripe)
    oval(0, 0.039, 0, 0.224, 0.13, 0.287, 0x282f1e)
    // Follow the dome, exposing a narrow dark seam and a ring on each scute.
    for (let u = -1; u <= 1; u++)
      for (let v = -1; v <= 1; v++) {
        const x = u * 0.119,
          z = v * 0.149,
          y = 0.039 + 0.13 * Math.sqrt(1 - (x / 0.224) ** 2 - (z / 0.287) ** 2)
        const tilt = v * (0.27 + 0.09 * u * u),
          roll = -u * (0.32 + 0.1 * v * v)
        oval(x, y, z, 0.072, 0.012, 0.09, shell, 0, tilt, roll)
        oval(x, y + 0.009, z, 0.052, 0.007, 0.061, i % 2 ? 0x90743d : 0x808344, 0, tilt, roll)
        oval(x, y + 0.015, z, 0.042, 0.005, 0.05, shell, 0, tilt, roll)
      }
    const look = 0.034 * Math.sin(2.3 * t),
      y = 0.11 + 0.019 * Math.sin(t * 3) + (swimming ? 0 : 0.029)
    oval(look * 0.52, y * 0.56, 0.265, 0.067, 0.057, 0.115, skin, look * 5, -0.44)
    oval(look, y, 0.352, 0.078, 0.067, 0.104, skin)
    oval(look, y - 0.032, 0.367, 0.074, 0.039, 0.086, stripe)
    for (const s of [-1, 1]) {
      oval(look + s * 0.063, y + 0.012, 0.396, 0.017, 0.019, 0.021, 0xf6cd69)
      oval(look + s * 0.071, y + 0.014, 0.402, 0.012, 0.014, 0.016, 0x141613)
      oval(look + s * 0.071, y + 0.013, 0.337, 0.011, 0.014, 0.039, 0xdb491f, -s * 0.14)
      oval(look + s * 0.073, y - 0.011, 0.351, 0.007, 0.005, 0.058, stripe)
      for (const v of [-1, 1]) {
        const angle = s * v * 0.69 + (swimming ? 0.61 * Math.sin(t * 6 + s * v) : 0)
        const x = s * 0.207,
          z = v * 0.135
        oval(x, -0.006, z, 0.12, 0.038, 0.051, skin, angle, 0, -s * 0.26)
        oval(x, 0.026, z, 0.092, 0.005, 0.011, stripe, angle, 0, -s * 0.26)
        oval(
          x + s * 0.1 * Math.cos(angle),
          -0.036,
          z - s * 0.1 * Math.sin(angle),
          0.056,
          0.023,
          0.049,
          skin,
          angle,
        )
      }
    }
  }
  return (time, eye) => {
    mesh.visible = ripples.visible = Math.hypot(eye.x - 14, eye.z - 89) < 60
    if (!mesh.visible) return false
    n = 0
    swims.forEach(([cx, cz, w, d], i) => {
      const t = time * 0.00018 * (1 + i * 0.1) + i * 2
      const x = cx + w * Math.cos(t),
        z = cz + d * Math.sin(t),
        level = pondLevel(x)
      root.position.set(x, level + 0.034 + 0.012 * Math.sin(t * 11), z)
      root.rotation.y = Math.atan2(-w * Math.sin(t), d * Math.cos(t))
      root.scale.setScalar(i % 2 ? 0.73 : 1.04)
      slider(i, t * 2, true)
      for (let j = 0; j < 2; j++) {
        const age = (time / 3200 + i * 0.36 + j * 0.5) % 1
        const radius = 0.27 + 0.31 * age
        part.rotation.set(-Math.PI / 2, root.rotation.y, 0, 'YXZ')
        part.position.set(
          x - 0.24 * age * Math.sin(root.rotation.y),
          level + 0.012,
          z - 0.24 * age * Math.cos(root.rotation.y),
        )
        part.scale.set(radius, radius * 1.27, 1)
        part.updateMatrix()
        ripples.setMatrixAt(i * 2 + j, part.matrix)
        ripples.setColorAt(i * 2 + j, color.setScalar(1 - age))
      }
    })
    basking.forEach(([x, z, yaw], i) => {
      root.position.set(x, pondLevel(x) + 0.294, z)
      root.rotation.y = yaw
      root.scale.setScalar(i % 3 === 1 ? 0.73 : 0.96)
      slider(i, time * 0.00041 + i, false)
    })
    mesh.count = n
    for (const m of [mesh, ripples]) {
      m.instanceMatrix.needsUpdate = true
      m.instanceColor.needsUpdate = true
    }
    return true
  }
}
