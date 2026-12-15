import { wellBarrier } from './labCourt'
import { courtBarrier } from './athletics'
import { plazaBarrier } from './plazas'
import { student, schedule, haunt } from './students'
import { fieldBarrier } from './fields'
import * as T from 'three'
import { occupied } from './geo'
import { parkingBarrier } from './parking'
import { tennisBarrier } from './tennis'
import { deckBarrier } from './aquatics'
import { mallBarrier } from './mall'

// Use straight stretches of footway so a walker never cuts across a bend.
export function walkingRoutes(data, ground, wet) {
  const routes = []
  const clear = (near, x, z) =>
    !ground.railBlocked?.(x, z, 0.31) &&
    !plazaBarrier(x, z, 0, 0.35) &&
    !courtBarrier(x, z, 0, 0.35) &&
    !fieldBarrier(x, z, 0, 0.45) &&
    !wet(x, z, 0.55) &&
    !occupied(near, x, z) &&
    !wellBarrier(x,z,0,.45) &&
    !mallBarrier(x, z, 0, 0.55) &&
    !parkingBarrier(x, z, 0, 0.55) &&
    !tennisBarrier(x, z, 0) &&
    !deckBarrier(x, z, 0, 0.55)
  for (const [points, , kind] of data.paths) {
    if (kind !== 'footway') continue
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i]
      const length = Math.hypot(X - x, Z - z)
      if (length < 13 || Math.abs(x) > 325 || z < -350 || z > 480) continue
      const dx = (X - x) / length,
        dz = (Z - z) / length
      const near = data.buildings.filter(
        ({ bounds: [l, t, r, b] }) =>
          l <= Math.max(x, X) + 1 &&
          r >= Math.min(x, X) - 1 &&
          t <= Math.max(z, Z) + 1 &&
          b >= Math.min(z, Z) - 1,
      )
      let y = ground(x, z),
        ok = true
      for (let t = 0; t <= length; t += 0.5) {
        const a = x + t * dx,
          c = z + t * dz,
          h = ground(a, c)
        if (
          Math.abs(h - y) > 0.17 ||
          !clear(near, a, c) ||
          !clear(near, a + dz * 0.45, c - dx * 0.45) ||
          !clear(near, a - dz * 0.45, c + dx * 0.45)
        ) {
          ok = false
          break
        }
        y = h
      }
      if (ok) routes.push({ x, z, dx, dz, length })
    }
  }
  return routes
}

export function walkers(scene, data, ground, wet) {
  let seed = 3621
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const ghosts = haunt(scene)
  const people = [],
    pick = (a) => a[Math.floor(random() * a.length)]
  const routes = walkingRoutes(data, ground, wet)
  // A short crossing on the lower mall gives new visitors someone to meet.
  routes.unshift({ x: -25, z: -26, dx: 1, dz: 0, length: 6 })
  for (const r of routes) {
    const a = r.x + (r.dx * r.length) / 2,
      c = r.z + (r.dz * r.length) / 2
    if (people.some((p) => Math.hypot(p.a - a, p.c - c) < 35)) continue
    people.push({
      ...student(people.length),
      ...r,
      a,
      c,
      phase: random() * 2,
      speed: 1.04 + random() * 0.45,
      size: 0.89 + random() * 0.2,
      skin: pick([0x633928, 0x99583e, 0xbc7951, 0xe3a675, 0xf4c5a2]),
      hair: pick([0x261b18, 0x453125, 0xc79352, 0x161619, 0x948883]),
      shirt: pick([0xf47731, 0x447e89, 0x873858, 0xe4bb54, 0x5063a3, 0xeee5d1]),
      pants: pick([0x304461, 0x3e393c, 0x706653]),
      long: random() < 0.36,
      pack: random() < 0.65,
    })
    if (people.length === 80) break
  }
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshStandardMaterial({ roughness: 0.94 }),
    people.length * 16,
  )
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  scene.add(mesh)
  const root = new T.Object3D(),
    part = new T.Object3D(),
    color = new T.Color()
  let count = 0
  function oval(x, y, z, w, h, d, c, angle = 0) {
    part.position.set(x, y, z)
    part.scale.set(w, h, d)
    part.rotation.x = angle
    part.updateMatrix()
    mesh.setMatrixAt(count, part.matrix.premultiply(root.matrix))
    mesh.setColorAt(count++, color.set(c))
  }
  const shifts = [0, 1, 2, 3].map((shift) =>
    people.map((_, i) => people[(i + shift * 11) % people.length]),
  )
  return (time, eye, low, hour, player, button) => {
    const period = schedule(hour),
      targets = []
    let closest = 6.5,
      friend = null,
      active = false
    count = 0
    for (const p of people) {
      const { x, z, dx, dz, length } = shifts[period][p.id]
      const { skin, hair, shirt, pants, size } = p
      const step = time * 0.001 * p.speed,
        t = (step / (length - 2) + p.phase) % 2
      const u = 1 + (1 - Math.abs(1 - t)) * (length - 2)
      const X = x + dx * u,
        Z = z + dz * u
      if (Math.hypot(eye.x - X, eye.z - Z) > (low ? 48 : 98)) continue
      const distance = Math.hypot(X - player.x, Z - player.z)
      if (distance < closest) {
        closest = distance
        friend = p
      }
      if (distance < 22) active = true
      if (period === 3 && distance < 35)
        targets.push({ x: X, y: ground(X, Z), z: Z, distance })
      const swing = Math.sin(step * 4.6)
      root.position.set(X, ground(X, Z) + 0.025 * Math.abs(swing), Z)
      root.rotation.y = Math.atan2(dx, dz) + (t > 1 ? Math.PI : 0)
      root.scale.setScalar(size)
      root.updateMatrix()
      oval(0, 1.12, 0, 0.235, 0.39, 0.165, shirt)
      oval(0, 1.58, 0.02, 0.146, 0.18, 0.155, skin)
      oval(0, 1.68, -0.015, 0.16, 0.115, 0.167, hair)
      if (p.long) oval(0, 1.5, -0.108, 0.165, 0.244, 0.105, hair)
      if (p.pack) oval(0, 1.14, -0.17, 0.19, 0.265, 0.11, 0x33364a)
      for (const s of [-1, 1]) {
        const f = s * swing
        oval(s * 0.11, 0.47, f * 0.14, 0.092, 0.444, 0.105, pants, -f * 0.35)
        oval(s * 0.11, 0.08, f * 0.28 + 0.05, 0.092, 0.076, 0.16, 0xe5e2da)
        oval(s * 0.238, 1.18, -f * 0.056, 0.079, 0.21, 0.084, shirt, f * 0.32)
        oval(s * 0.24, 0.91, -f * 0.15, 0.057, 0.18, 0.065, skin, f * 0.32)
      }
    }
    ghosts(
      time,
      targets.sort((a, b) => a.distance - b.distance),
      eye,
    )
    if (button.hidden === !!friend) button.hidden = !friend
    if (friend && button.textContent !== 'Talk to ' + friend.name + ' · T')
      button.textContent = 'Talk to ' + friend.name + ' · T'
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    return { friend, active: active || targets.length > 0 }
  }
}
