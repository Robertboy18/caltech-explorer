import { cartModels, rotateWheels } from './cartModel'
import {
  parkingSpots,
  cartHalfLength,
  cartHalfWidth,
  halfTrack,
  cartAxle as axle,
} from './cartStops'
export { parkingSpots }

export function carts(scene, ground, obstacle, shared = false) {
  const make = cartModels(shared)
  function pose(cart, x, z, yaw, external = false) {
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    const a = sin * axle,
      b = cos * axle
    const u = cos * halfTrack,
      v = sin * halfTrack
    // Fit one plane through the four tyre contacts. Pitch alone leaves
    // the uphill wheels and their shadows below a sloping pavement.
    const fl = ground(x + a - u, z - b - v),
      fr = ground(x + a + u, z - b + v)
    const rl = ground(x - a - u, z + b - v),
      rr = ground(x - a + u, z + b + v)
    const pitch = Math.atan2(fl + fr - rl - rr, 4 * axle)
    const slope = (fr + rr - fl - rl) / (4 * halfTrack)
    const bank = Math.atan(slope * Math.cos(pitch))
    if (cart.yaw !== undefined) {
      const dx = x - cart.position.x,
        dz = z - cart.position.z
      const distance = dx * sin - dz * cos
      const delta = yaw - cart.yaw
      const roll = external && dx * dx + dz * dz >= 25 ? 0 : distance
      rotateWheels(cart, roll, Math.atan2(Math.sin(delta), Math.cos(delta)))
    }
    cart.yaw = yaw
    cart.position.set(x, (fl + fr + rl + rr) / 4, z)
    cart.rotation.set(pitch, -yaw, bank, 'YXZ')
  }
  const fleet = parkingSpots.map(([x, z, yaw], i) => {
    const cart = make(i)
    pose(cart, x, z, yaw)
    cart.parkedShadow = true
    scene.add(cart)
    return cart
  })
  let current = null,
    shadowMoved = false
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
        Math.abs(dx * b + dz * a) < cartHalfWidth + pad &&
        Math.abs(dx * a - dz * b) < cartHalfLength + pad
      )
    })
  }
  // Two rows of five 52 cm circles cover the entire vehicle. The furthest
  // corner of a cell is hypot(.365,.358) < .52 m from its probe. A single
  // line of samples missed bollards alongside the doors and the rear bed.
  const rows = [-cartHalfWidth / 2, cartHalfWidth / 2]
  function blocked(x, z, yaw) {
    const a = Math.sin(yaw),
      b = Math.cos(yaw)
    for (let i = -2; i <= 2; i++) {
      const t = (2 * i * cartHalfLength) / 5
      for (const side of rows) {
        const u = x + a * t + b * side,
          v = z - b * t + a * side
        if (parked(u, v, 0.52) || obstacle(u, v, true)) return true
      }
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
      const r = Math.abs(Math.cos(offset)) < 0.1 ? cartHalfLength + 0.67 : 1.45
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
    get models() {
      return fleet
    },
    place(index, { x, z, yaw }) {
      const cart = fleet[index]
      if (cart.parkedShadow && (cart.position.x !== x || cart.position.z !== z || cart.yaw !== yaw))
        shadowMoved = true
      pose(cart, x, z, yaw, true)
    },
    detail(position, low, maximum, darkness = 0) {
      const range = low ? 46 : 66
      for (const cart of fleet) {
        cart.detail(
          current === cart || maximum ? 0 : cart.position.distanceToSquared(position),
          range,
        )
        cart.lights.visible = !!(
          darkness &&
          cart.glass.visible &&
          (cart === current || cart.occupied)
        )
        if (cart.lights.visible) cart.lights.material.opacity = darkness
      }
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
        // Look over the roof and leave clearance for the next parked
        // cart behind us, including in a narrow portrait viewport.
        pitch: -0.105,
        orbit: 0,
        arm: undefined,
      })
    },
    update(p, passenger = false) {
      // A passenger follows the pose already applied by the peer. A
      // second stationary sample here would straighten the front wheels.
      if (current && !passenger) pose(current, p.x, p.z, p.yaw)
      // The outdoor shadow is cached for tens of metres. Redraw it once
      // on taking or returning a vehicle, never for every wheel rotation.
      let changed = shadowMoved
      shadowMoved = false
      for (const cart of fleet) {
        const parked = cart !== current && !cart.occupied
        if (parked === cart.parkedShadow) continue
        changed = true
        if (parked) rotateWheels(cart, 0, 0)
        cart.parkedShadow = parked
        cart.traverse((o) => {
          if (o.isMesh && !o.material.transparent) o.castShadow = parked
        })
      }
      return changed
    },
  }
}
