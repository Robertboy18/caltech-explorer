import { chair, table, foosball } from '../../interiors/roomFurniture'
import { painted } from '../../interiors/roomKit'
import { roundSet, gardenWindow, sides } from '../../interiors/roomDetails'
import { averyTrusses } from './averyTrusses'
import { averyBalcony } from './averyBalcony'
import { averyCurtain } from './averyCurtain'
import { averyPaving } from './averyFloor'
import { averyHearth, averyGallery } from './averyGallery'
import { averySoffit } from './averySoffit'
import { paintAveryScene } from './averyArt'

// Dining's two setup plans put an octagonal fireplace room north of
// the hall. Fit its southeast glass doors to the corner in averyBay.
// Internal spans and furniture are estimates, in local metres.
export const chamber = { x: 4.38, z: -12.93, r: 4.18 }
const { x: cx, z: cz, r } = chamber
const pi = Math.PI,
  a = r * Math.tan(pi / 8)
const plaster = '#eee6d7',
  trim = '#cbb492',
  iron = '#534e47'
const halfDoor = 0.97,
  head = 2.37

function boundaries(w, d) {
  const upper = cz - r,
    lower = cz + r
  const outline = [
    [-w, d],
    [w, d],
    [w, -d],
    [cx + halfDoor, -d],
    [cx + halfDoor, lower],
    [cx + a, lower],
    [cx + r, cz + a],
    [cx + r, cz - a],
    [cx + a, upper],
    [cx - a, upper],
    [cx - r, cz - a],
    [cx - r, cz + a],
    [cx - a, lower],
    [cx - halfDoor, lower],
    [cx - halfDoor, -d],
    [-w, -d],
  ]
  const outside = (x, z, y) => {
    // A shoulder needs more clearance than a sightline. Only the 6 cm
    // projecting jamb on either side of the wall screens the doorway.
    const margin = y > 0 ? 0.06 : 0.32
    if (z >= -d + margin) return Math.abs(x) > w - 0.35 || z > d - 0.32
    const dx = Math.abs(x - cx),
      dz = Math.abs(z - cz)
    if (z >= lower - margin) return dx > halfDoor - (y > 0 ? 0.03 : 0.25) || y > head
    // Keep the buffer around the other seven walls, including the hearth.
    return Math.max(dx, cz - z, (dx + dz) * Math.SQRT1_2) > r - 0.32
  }
  // Clip the line of sight at both jamb faces. A narrow partition
  // can lie wholly between the normal player-label ray samples.
  const blocksLabelRay = (from, to) => {
    const dz = to.z - from.z
    if (!dz) return false
    for (const z of [-d + 0.06, lower - 0.06]) {
      const t = (z - from.z) / dz
      if (t < 0 || t > 1) continue
      const x = from.x + t * (to.x - from.x),
        y = from.y + t * (to.y - from.y)
      if (Math.abs(x - cx) > halfDoor - 0.03 || y > head) return true
    }
    return false
  }
  const depth = d - upper
  return {
    outside,
    blocksLabelRay,
    extent: [-w, upper, w + cx + r, depth],
    floor: {
      outline,
      glossy: 'coord.y > ' + ((2 * d + 0.12) / depth).toFixed(5),
      light: `
        float edge = exp(-abs(coord.x-.79)*5.);
        vec3 lit = base * (vec3(.69,.608,.54) + daylight*(.27+edge*.38));
        float reflection = .075 + .16*fresnel*fresnel;
      `,
    },
  }
}

function portal({ box, w, d, h }) {
  const middle = -(d - cz - r) / 2
  const wall = (l, bottom, u, top) =>
    box((l + u) / 2, (bottom + top) / 2, middle, u - l, top - bottom, 0.2, plaster)
  wall(-w - 0.1, 0, cx - halfDoor, h)
  wall(cx + halfDoor, 0, w + 0.1, h)
  wall(cx - halfDoor, head, cx + halfDoor, h)
  // The south facet continues just past the eastern dining wall.
  wall(w + 0.1, 0, cx + a + 0.04, h)
  for (const s of sides) box(cx + s * (halfDoor + 0.013), head / 2, middle, 0.084, head, 0.32, trim)
  box(cx, head + 0.042, middle, 2 * halfDoor + 0.11, 0.084, 0.32, trim)
  // Screen housing and two original paintings on the high end wall.
  box(-0.39, 5.91, -d + 0.18, 5.98, 0.183, 0.36, '#ded4c0')
  box(-0.39, 5.806, -d + 0.25, 5.65, 0.042, 0.082, iron)
  for (const x of [-3.76, 1.97]) {
    box(x, 1.77, -d + 0.046, 1.44, 1.01, 0.079, '#815938', 'wood')
    box(x, 1.77, -d + 0.094, 1.34, 0.91, 0.025, '#a69c74')
    for (let j = 0; j < 6; j++)
      box(
        x - 0.54 + j * 0.212,
        1.78 + 0.092 * Math.sin(3 * j + x),
        -d + 0.115,
        0.198,
        0.62 + 0.18 * Math.cos(j + x),
        0.018,
        ['#be753a', '#505c53', '#744135', '#8ca694', '#dfaa59', '#894f45'][j],
      )
  }
}

function fireplace(k) {
  // Scale the arch, flue, monitor and surrounds together on the west facet.
  const f = k.fixture(cx - r, cz, pi / 2),
    s = 0.71
  const scaled =
    (draw) =>
    (x, y, z, w, h, d, ...rest) =>
      draw(x * s, y * s, z * s, w * s, h * s, d * s, ...rest)
  const pieces = {
    w: a / s,
    d: 0,
    h: k.h / s,
    box: scaled(f.box),
    drum: scaled(f.drum),
    solid: (x, z, w, d) => f.solid(x * s, z * s, w * s, d * s),
  }
  averyHearth(pieces)
  averyGallery(pieces)
}

function tvRoom(k) {
  const { box, h } = k
  // The ceiling corners extend behind the chamfered walls.
  box(cx, h + 0.071, cz, 2 * r, 0.142, 2 * r, plaster)
  let painting
  for (let j = -3; j <= 3; j++) {
    const yaw = (j * pi) / 4,
      x = cx - r * Math.sin(yaw),
      z = cz - r * Math.cos(yaw)
    const f = k.fixture(x, z, yaw)
    f.box(0, h / 2, -0.095, 2 * a + 0.122, h, 0.19, plaster)
    if (j === 2) continue // fireplace
    const art = j === 1
    const width = art || j === 3 ? 0 : 1.81
    for (const s of sides) {
      const inside = width / 2,
        strip = a - inside - 0.04
      f.box(s * (inside + strip / 2), 0.081, 0.028, strip, 0.162, 0.065, '#594e40')
      f.box(s * (inside + strip / 2), 1.015, 0.048, strip, 0.076, 0.094, trim)
    }
    if (art) {
      painting = f.panel(0, 1.88, 0.034, 2.82, 1.234, painted(768, 336, paintAveryScene))
      const d = r - 0.725
      foosball(k, cx - d * Math.sin(yaw) + 0.2, cz - d * Math.cos(yaw) - 0.2, yaw, '#767b80')
    } else if (j === 3) {
      // This diagonal is blank on both layout drawings.
      f.box(-0.63, 1.99, 0.082, 0.199, 0.278, 0.125, '#ffe199', 'light')
    } else {
      if (j === -3) {
        // The exterior glazing faces southeast over the umbrella terrace.
        gardenWindow(
          k,
          x + 0.062 * Math.sin(yaw),
          z + 0.062 * Math.cos(yaw),
          yaw,
          width,
          0.09,
          2.34,
          2,
          iron,
          1,
        )
        for (const s of sides) f.box(s * 0.445, 0.99, 0.195, 0.789, 0.051, 0.056, trim, 'metal')
      } else {
        // The adjoining passages are not surveyed. Keep the doors closed.
        f.box(0, 1.17, 0.025, width, 2.34, 0.075, iron)
        for (const s of sides) {
          f.box(s * 0.442, 1.15, 0.079, 0.86, 2.285, 0.046, '#e2d5bb')
          f.box(s * 0.442, 1.01, 0.119, 0.71, 0.044, 0.046, iron, 'metal')
        }
      }
      f.box(0, 2.39, 0.085, width + 0.19, 0.093, 0.17, trim)
      for (const s of sides) {
        f.box(s * (width / 2 + 0.056), 1.17, 0.085, 0.103, 2.34, 0.17, trim)
        f.box(s * 1.39, 1.99, 0.082, 0.199, 0.278, 0.125, '#ffe199', 'light')
      }
    }
  }
  averySoffit(k, cx, cz, r)
  fireplace(k)
  // Keep the center accessible from the hall. The plans show buffet
  // tables for events only. Use small café clusters from the Housing view.
  for (const [dx, dz] of [
    [-2.05, 1.92],
    [-0.56, -2.09],
    [1.91, -1.52],
    [1.92, 0.99],
  ])
    roundSet(k, cx + dx, cz + dz, 0.83, 3, '#c99b67', '#79807a', true)
  return (day) => painting.material.color.setScalar(0.38 + 0.42 * day)
}

function hallTables(k) {
  const oak = '#a56434'
  // Additional places between the rounds. Leave a cross aisle through
  // the northern bay so the fireplace room can be reached from the door.
  for (const s of sides)
    for (const z of [-0.84, 3.18]) {
      const x = s * 1.49
      table(k, x, z, 1.32, 0.84, 0.756, oak)
      for (const j of sides)
        for (const end of sides)
          chair(k, x + j * 0.33, z + end * 0.73, end > 0 ? pi : 0, '#af804d', true)
    }
  roundSet(k, 0, -6.46, 1.42, 6, '#b88857', oak, true)
}

export function avery(k) {
  const { w, h, d, box } = k
  const rows = [-4.86, -0.84, 3.18, 7.2],
    left = -3.15,
    right = 5.51
  averyTrusses(k, rows, left, right)
  averyBalcony(k, rows, left)
  averyCurtain(k, rows, right)
  // Run the ridge and the purlins through each built-up truss.
  for (const j of [-3, -2, -1, 0, 1, 2, 3]) {
    const x = (left + right) / 2 + 1.08 * j,
      y = 7.975 - Math.abs(j) * 0.344
    box(x, y, 0, j ? 0.158 : 0.27, j ? 0.183 : 0.239, d * 2, '#875338', 'wood')
  }
  for (const s of sides)
    for (const z of [-6.87, -2.86, 1.17, 5.2])
      roundSet(k, s * 3.15, z, 1.14, 4, '#c29260', '#a56434', true)
  portal(k)
  hallTables(k)
  const light = tvRoom(k)
  return {
    light,
    ...boundaries(w, d),
    spawn: { x: -0.64, z: 5.22, yaw: 0.21, pitch: 0.124 },
    paint(c) {
      // Quiet woven carpet in the hall. A dark metal sill separates it
      // from the smaller square stones in the TV room.
      c.fillStyle = '#817462'
      c.fillRect(-w, -d, 2 * w, 2 * d)
      c.fillStyle = '#a8997a50'
      for (let j = 0; j < (2 * d) / 0.48; j++) c.fillRect(-w, -d + j * 0.48, w * 2, 0.017)
      for (let i = 0; i < (2 * w) / 0.48; i++) c.fillRect(-w + i * 0.48, -d, 0.015, d * 2)
      c.fillStyle = '#635144'
      c.fillRect(cx - halfDoor, -d - 0.205, halfDoor * 2, 0.21)
      c.save()
      c.translate(cx, cz)
      averyPaving(c, r, r)
      c.restore()
    },
  }
}
