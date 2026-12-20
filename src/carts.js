import * as T from 'three'
import { batchParts } from './bike'
import { parkingSpots } from './cartStops'
export { parkingSpots }

function model(shared) {
  const body = new T.Scene(),
    cube = new T.BoxGeometry(),
    tire = new T.CylinderGeometry(1, 1, 1, 18)
  const orange = 0xed591a,
    black = 0x22242a,
    metal = 0x505661,
    seat = 0x403a39
  function piece(x, y, z, w, h, d, color, geometry = cube) {
    const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ color }))
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    body.add(mesh)
    return mesh
  }
  piece(0, 0.38, 0, 1.34, 0.22, 2.79, orange)
  piece(0, 0.61, -1.08, 1.31, 0.37, 0.64, orange)
  piece(0, 0.59, 0.81, 1.32, 0.35, 1.13, orange)
  piece(0, 0.81, 0.24, 1.21, 0.14, 0.6, seat)
  piece(0, 1.01, 0.52, 1.21, 0.42, 0.11, seat)
  piece(0, 0.79, 1, 1.23, 0.05, 0.63, metal)
  piece(0, 1.98, 0, 1.47, 0.11, 2.88, orange)
  piece(0, 0.48, -1.41, 1.42, 0.12, 0.1, black)
  piece(0, 0.64, 1.39, 0.47, 0.15, 0.03, 0xf4dfc1)
  const column = piece(0, 0.83, -0.71, 0.06, 0.68, 0.06, black)
  column.rotation.x = 0.46
  const wheel = piece(
    0,
    1.1,
    -0.53,
    1,
    1,
    1,
    black,
    new T.TorusGeometry(0.18, 0.023, 6, 20),
  )
  wheel.rotation.x = -0.82
  wheel.name = 'steering wheel'
  column.name = 'steering column'
  for (const s of [-1, 1]) {
    piece(s * 0.47, 0.66, -1.41, 0.23, 0.13, 0.04, 0xffefbd)
    piece(s * 0.5, 0.65, 1.39, 0.19, 0.12, 0.04, 0xc5200c)
    piece(s * 0.62, 0.91, 0.99, 0.05, 0.21, 0.75, orange)
    for (const t of [-1, 1]) {
      piece(s * 0.626, 1.32, t * 1.23, 0.046, 1.27, 0.047, metal)
      piece(
        s * 0.59,
        0.278,
        t * 0.91,
        0.28,
        0.218,
        0.28,
        black,
        tire,
      ).rotation.z = Math.PI / 2
      piece(
        s * 0.706,
        0.278,
        t * 0.91,
        0.145,
        0.017,
        0.145,
        0xb6b6ae,
        tire,
      ).rotation.z = Math.PI / 2
    }
  }
  batchParts(body, new Set(shared ? [column] : []))
  body.traverse((o) => {
    if (o.isMesh) o.receiveShadow = o.castShadow = true
  })
  return body
}

export function carts(scene, ground, obstacle, shared = false) {
  const template = model(shared)
  function pose(cart, x, z, yaw) {
    const a = Math.sin(yaw) * 0.91,
      b = Math.cos(yaw) * 0.91
    const front = ground(x + a, z - b),
      rear = ground(x - a, z + b)
    cart.yaw = yaw
    cart.position.set(x, (front + rear) / 2, z)
    cart.rotation.set(Math.atan2(front - rear, 1.82), -yaw, 0, 'YXZ')
  }
  const fleet = parkingSpots.map(([x, z, yaw]) => {
    const cart = template.clone()
    pose(cart, x, z, yaw)
    cart.parkedShadow = true
    scene.add(cart)
    return cart
  })
  let current = null, shadowMoved = false
  function parked(x, z, pad = 0.22, y) {
    return fleet.some((c) => {
      if (c === current) return false
      // Include the lower edge of the chase view above the 2 m roof.
      if (y !== undefined && (y < c.position.y || y > c.position.y + 2.62)) return false
      const dx = x - c.position.x,
        dz = z - c.position.z
      if (Math.abs(dx) > 3 || Math.abs(dz) > 3) return false
      const a = Math.sin(c.yaw),
        b = Math.cos(c.yaw)
      return (
        Math.abs(dx * b + dz * a) < 0.73 + pad &&
        Math.abs(dx * a - dz * b) < 1.43 + pad
      )
    })
  }
  function blocked(x, z, yaw) {
    const a = Math.sin(yaw),
      b = Math.cos(yaw)
    for (const t of [-1, 0, 1]) {
      const u = x + a * t,
        v = z - b * t
      if (parked(u, v, 0.66) || obstacle(u, v, true)) return true
    }
    return false
  }
  function nearest(p) {
    let best = null,
      d = 3.7
    for (const c of fleet) {
      const r = Math.hypot(c.position.x - p.x, c.position.z - p.z)
      if (r < d) {
        best = c
        d = r
      }
    }
    return best
  }
  function leave(p) {
    if (!current) return
    const {
      position: { x, z },
      yaw,
    } = current
    current = null
    if (Math.hypot(x - p.x, z - p.z) > 1) return
    for (const offset of [
      0,
      Math.PI,
      0.5,
      -0.5,
      Math.PI + 0.5,
      Math.PI - 0.5,
      Math.PI / 2,
      -Math.PI / 2,
    ]) {
      const r = Math.abs(Math.cos(offset)) < 0.1 ? 2.1 : 1.45
      const u = x + r * Math.cos(yaw + offset),
        v = z + r * Math.sin(yaw + offset)
      if (!parked(u, v) && !obstacle(u, v, false)) {
        p.x = u
        p.z = v
        return
      }
    }
  }
  return {
    // A room can temporarily take over the same cars used for collision,
    // then put the solo fleet back where the visitor left it.
    get models() { return fleet },
    place(index, {x, z, yaw}) {
      const cart = fleet[index]
      if (cart.parkedShadow && (cart.position.x !== x || cart.position.z !== z || cart.yaw !== yaw))
        shadowMoved = true
      pose(cart, x, z, yaw)
    },
    parked,
    blocked,
    leave,
    nearest,
    get active() {
      return current
    },
    enter(cart, p) {
      current = cart
      Object.assign(p, {
        x: cart.position.x,
        z: cart.position.z,
        yaw: cart.yaw,
        pitch: 0.065,
        orbit: 0,
        arm: undefined,
      })
    },
    update(p) {
      if (current) pose(current, p.x, p.z, p.yaw)
      // The outdoor shadow is cached for tens of metres. Redraw it once
      // on taking or returning a vehicle, never for every wheel rotation.
      let changed = shadowMoved
      shadowMoved = false
      for (const cart of fleet) {
        const parked = cart !== current && !cart.occupied
        if (parked === cart.parkedShadow) continue
        changed = true
        cart.parkedShadow = parked
        cart.traverse(o => {
          if (o.isMesh && !o.material.transparent) o.castShadow = parked
        })
      }
      return changed
    },
  }
}
