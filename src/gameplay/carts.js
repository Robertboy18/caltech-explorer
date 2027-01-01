import { cartModels, rotateWheels } from './cartModel'
import {
  parkingSpots,
  cartHalfLength,
  cartHalfWidth,
  halfTrack,
  cartAxle as axle,
} from './cartStops'
import { cartRolls, bikeRadius } from './motion'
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
  // Two rows of nine rider-sized circles, and one in the middle of each bumper,
  // cover the vehicle but for the very tips of its corners. Wider spacing let
  // thin posts in along the sides, and a single line of samples missed bollards
  // beside the doors and rear bed.
  const end = cartHalfLength - bikeRadius * Math.SQRT1_2
  // The middle probes are set back so that they only reach to the bumpers.
  const middle = cartHalfLength - bikeRadius
  const row = cartHalfWidth / 2
  // So many places along the cart each side of its middle.
  const spaced = (n) => Array.from({ length: 2 * n + 1 }, (_, i) => ((i - n) * end) / n)
  const probed = spaced(4),
    closely = spaced(16)
  const corner = Math.hypot(cartHalfLength, cartHalfWidth)
  // Whether the probes at these places along the cart touch anything, with the
  // two rows drawn in toward the middle by inset.
  function overlaps(x, z, yaw, places = probed, inset = 0) {
    const a = Math.sin(yaw),
      b = Math.cos(yaw)
    const touches = (t, side) => {
      const u = x + a * t + b * side,
        v = z - b * t + a * side
      return parked(u, v, 0.52) || obstacle(u, v, true)
    }
    return places.some(
      (t) =>
        touches(t, inset - row) ||
        touches(t, row - inset) ||
        (Math.abs(t) === end && touches(Math.sign(t) * middle, 0)),
    )
  }
  // The pose moved to, and any headings a turn passes through on the way.
  function swept(x, z, yaw, from, places, inset) {
    const turn = Math.atan2(Math.sin(yaw - from.yaw), Math.cos(yaw - from.yaw))
    const count = Math.ceil((Math.abs(turn) * corner) / 0.36)
    for (let i = 1; i < count; i++)
      if (overlaps(x, z, from.yaw + (turn * i) / count, places, inset)) return true
    return overlaps(x, z, yaw, places, inset)
  }
  // A cart can already be in something: left there by an older build, or with
  // another driven up to it. It may move if that takes it in no deeper, judged
  // by how far the rows must be drawn in to be clear where it is. Driving
  // straight, only the end going first can take in anything more.
  function deeper(x, z, yaw, from) {
    const ahead = (x - from.x) * Math.sin(yaw) - (z - from.z) * Math.cos(yaw)
    const places = yaw === from.yaw ? [Math.sign(ahead) * end] : probed
    for (let cm = 0; cm / 100 < row; cm++)
      if (!overlaps(from.x, from.z, from.yaw, places, cm / 100))
        return swept(x, z, yaw, from, places, cm / 100)
    return true
  }
  // from is the pose being driven out of. It adds the ground under the tyres
  // and the headings a turn passes through.
  function blocked(x, z, yaw, from) {
    if (!from) return overlaps(x, z, yaw)
    if (!cartRolls(ground, from, { x, z, yaw })) return true
    if (!swept(x, z, yaw, from, probed, 0)) return false
    // From clear ground, the first touch stops it. Look closely at where it
    // stands, as a thin post can sit between two probes.
    return !overlaps(from.x, from.z, from.yaw, closely) || deeper(x, z, yaw, from)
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
    detail(position, low, maximum, darkness = 0, braking = false) {
      const range = low ? 46 : 66
      for (const cart of fleet) {
        cart.detail(
          current === cart || maximum ? 0 : cart.position.distanceToSquared(position),
          range,
        )
        const occupied = cart.glass.visible && (cart === current || cart.occupied)
        cart.illuminate(occupied ? darkness : 0, braking && cart === current)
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
