import * as T from 'three'
import { pondLevel, basking } from './garden'
import { dimAtNight } from '../../engine/lighting'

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
  const body = new T.SphereGeometry(1, 12, 8), paint = new T.MeshStandardMaterial({ roughness: .68 })
  const wake = new T.RingGeometry(.973, 1, 36)
  const foam = dimAtNight(
    new T.MeshBasicMaterial({ transparent: true, opacity: .22, color: 0xd3f4ec, depthWrite: false }))
  const groups = [false, true].map(east => {
    const pool = rows => rows.map((p,i)=>[...p,i]).filter(([x])=>(x>16)===east)
    return basin(scene, pool(swims), pool(basking), body, paint, wake, foam)
  })
  const frustum = new T.Frustum(), projection = new T.Matrix4()
  // Returns true when a pond in `view` moved and needs repainting. Leave it
  // out where another camera draws the ponds, as through a window.
  return (time, eye, camera, view) => {
    if (view) {
      view.updateMatrixWorld()
      frustum.setFromProjectionMatrix(
        projection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse))
    }
    const seen = view ? frustum : undefined
    const lens = camera?.projectionMatrix.elements[5] ?? 1.5
    const zoom = lens / 1.5 * (scene.userData.graphics === 'maximum' ? 1.65 : 1)
    const west = groups[0](time,eye,zoom,seen)
    const east = groups[1](time,eye,zoom,seen)
    return west || east
  }
}

function basin(scene, loops, rocks, body, paint, wake, foam) {
  const mesh = new T.InstancedMesh(body, paint, (loops.length + rocks.length) * 53)
  const ripples = new T.InstancedMesh(wake, foam, loops.length * 2)
  // A camera turn, replay or mirror pass can occur between animation
  // ticks. Give each camera bounds covering every phase of the loops.
  const box = new T.Box3()
  for (const [x,z,w,d] of loops) {
    box.expandByPoint(new T.Vector3(x-w,pondLevel(x),z-d))
    box.expandByPoint(new T.Vector3(x+w,pondLevel(x),z+d))
  }
  for (const [x,z] of rocks) box.expandByPoint(new T.Vector3(x,pondLevel(x),z))
  const bound = box.getBoundingSphere(new T.Sphere())
  bound.radius += .92
  for (const m of [mesh, ripples]) {
    m.boundingSphere = bound
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(m)
  }
  mesh.receiveShadow = true
  const root = new T.Object3D(),
    part = new T.Object3D(),
    color = new T.Color()
  const colors = new Uint32Array(mesh.count)
  let n = 0, painted = false
  function oval(x, y, z, w, h, d, c, yaw = 0, pitch = 0, roll = 0) {
    part.position.set(x, y, z)
    part.scale.set(w, h, d)
    part.rotation.set(pitch, yaw, roll, 'YXZ')
    part.updateMatrix()
    mesh.setMatrixAt(n, part.matrix.premultiply(root.matrix))
    if (colors[n] !== c) {
      colors[n] = c
      mesh.setColorAt(n, color.set(c))
      painted = true
    }
    n++
  }
  function slider(i, t, swimming, detail) {
    const skin = 0x5a6540,
      stripe = 0xbda75b,
      shell = i % 2 ? 0x544a30 : 0x41472a
    root.updateMatrix()
    if (detail < 2) {
      // Keep the same shell and head profiles. The seams and toes are
      // smaller than a pixel before the body itself disappears.
      oval(0, .039, 0, .224, .13, .287, shell)
      oval(0, swimming ? .11 : .139, .352, .078, .067, .104, skin)
      if (detail) for (const s of [-1,1]) for (const v of [-1,1])
        oval(s*.207, -.006, v*.135, .14, .038, .051, skin, s*v*.69, 0, -s*.26)
      return
    }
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
          swimming ? -.036 : -.053,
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
  function upload(attribute, count) {
    // The mesh may have been culled since the last animation tick.
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(0, count*attribute.itemSize)
    attribute.needsUpdate = true
  }
  return (time, eye, zoom, seen) => {
    const dx = eye.x-bound.center.x, dy = (eye.y??0)-bound.center.y, dz = eye.z-bound.center.z
    mesh.visible = ripples.visible = dx*dx + dy*dy + dz*dz < (54 + bound.radius)**2
    if (!mesh.visible) return false
    const detail = (x,z) => {
      const d2 = (x-eye.x)**2 + dy*dy + (z-eye.z)**2
      return d2 < (4.8*zoom)**2 ? 2 : d2 < (18*zoom)**2 ? 1 : 0
    }
    n = 0
    painted = false
    let wakes = 0
    for (const [cx,cz,w,d,i] of loops) {
      const t = time * 0.00018 * (1 + i * 0.1) + i * 2
      const x = cx + w * Math.cos(t),
        z = cz + d * Math.sin(t),
        level = pondLevel(x)
      // Estimated 16–27 cm shells, with the lower carapace submerged.
      const scale = .285 + ((i+4)%6)*.035
      const tier = detail(x,z)
      root.position.set(x, level - .035*scale + .0035*Math.sin(t*11), z)
      root.rotation.set(0,Math.atan2(-w*Math.sin(t), d*Math.cos(t)),0)
      root.scale.setScalar(scale)
      slider(i, t * 2, true, tier)
      if (!tier) continue
      for (let j = 0; j < 2; j++) {
        const age = (time / 3200 + i * 0.36 + j * 0.5) % 1
        const radius = .29*scale + .18*age
        part.rotation.set(-Math.PI / 2, root.rotation.y, 0, 'YXZ')
        part.position.set(
          x - .12 * age * Math.sin(root.rotation.y),
          level + .006,
          z - .12 * age * Math.cos(root.rotation.y),
        )
        part.scale.set(radius, radius * 1.27, 1)
        part.updateMatrix()
        ripples.setMatrixAt(wakes, part.matrix)
        ripples.setColorAt(wakes++, color.setScalar(1 - age))
      }
    }
    for (const [x,z,yaw,i] of rocks) {
      const scale = .315 + ((i*3+4)%5)*.036
      root.position.set(x, pondLevel(x) + .208 + .08*scale, z)
      root.rotation.set(0,yaw,.106,'ZXY')
      root.scale.setScalar(scale)
      slider(i, time * .00041 + i, false, detail(x,z))
    }
    mesh.count = n
    upload(mesh.instanceMatrix, n)
    if (painted) upload(mesh.instanceColor, n)
    ripples.visible = wakes > 0
    ripples.count = wakes
    if (wakes) {
      upload(ripples.instanceMatrix, wakes)
      upload(ripples.instanceColor, wakes)
    }
    return !seen || seen.intersectsSphere(bound)
  }
}
