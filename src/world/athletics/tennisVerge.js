// Small fixtures on the verge beside the athletics tennis courts. Positions
// and sizes are estimates from A98, viewed December 2026.
import { hydrant } from '../grounds/westHydrant'

const galvanized = '#989d9b',
  metal = '#c2c5c1'
const gray = '#8d8d88',
  dark = '#393835'
const pale = '#cbcabc',
  lip = '#bfbeb0',
  seam = '#99988b'

export const tennisStop = { x: -37.09, z: 371.49, y: 1.98, size: 0.7, top: 2.32 }

const sign = { x: -37.12, z: 380.12, r: 0.03, h: 2.3 }
// The plates face the driveway (-x), so the walk sees the pole and the backs.
const plate = { x: sign.x - sign.r - 0.006, t: 0.012, w: 0.49 }
const upper = { bottom: 1.72, top: 2.27 }
const lower = { bottom: 1.515, top: 1.695 }

const lamp = { x: -38.86, z: 369.87, w: 1.1, d: 1.04, h: 1.04, r: 0.09, top: 7.8 }
const cap = { r: 0.11, h: 0.08 }

const cabinet = { x: -37.26, z: 398.3, w: 0.83, d: 0.9, h: 1.2 }

// Start below the lowest corner so no edge floats where the verge slopes.
function footing(ground, x, z, w, d) {
  return (
    Math.min(
      ...[-1, 1].flatMap((i) => [-1, 1].map((j) => ground(x + (i * w) / 2, z + (j * d) / 2))),
    ) - 0.1
  )
}
const signFoot = (ground) => footing(ground, sign.x, sign.z, 2 * sign.r, 2 * sign.r)
const lampFoot = (ground) => footing(ground, lamp.x, lamp.z, lamp.w, lamp.d)
const cabinetFoot = (ground) => footing(ground, cabinet.x, cabinet.z, cabinet.w, cabinet.d)

// Takes the box and circle signatures of createContacts. The hydrant
// registers its own contact and is left out here.
export function stopSolids(ground, box, circle) {
  const { x, z, y, size, top } = tennisStop
  const base = ground(x, z)
  circle?.(x, z, 0.085, base - 0.1, base + top)
  box?.(x + 0.049, z, 0.013, size * 0.92, 0, base + y - size * 0.46, base + y + size * 0.46)
}

export function vergeSolids(ground, box, circle) {
  const s = ground(sign.x, sign.z)
  circle(sign.x, sign.z, sign.r, signFoot(ground), s + sign.h)
  box(plate.x, sign.z, plate.t, plate.w, 0, s + lower.bottom, s + upper.top)

  const l = ground(lamp.x, lamp.z)
  box(lamp.x, lamp.z, lamp.w, lamp.d, 0, lampFoot(ground), l + lamp.h)
  circle(lamp.x, lamp.z, lamp.r, l + lamp.h, l + lamp.top - cap.h)
  circle(lamp.x, lamp.z, cap.r, l + lamp.top - cap.h, l + lamp.top)

  const c = ground(cabinet.x, cabinet.z)
  box(cabinet.x, cabinet.z, cabinet.w, cabinet.d, 0, cabinetFoot(ground), c + cabinet.h)
}

export function tennisVerge(b, ground) {
  const block = (x, z, w, d, bottom, top, color) =>
    b.box(x, (bottom + top) / 2, z, w, top - bottom, d, color)
  const post = (x, z, r, bottom, top, color) =>
    b.cyl(x, (bottom + top) / 2, z, r, top - bottom, color)

  const s = ground(sign.x, sign.z)
  post(sign.x, sign.z, sign.r, signFoot(ground), s + sign.h, galvanized)
  for (const { bottom, top } of [upper, lower])
    block(plate.x, sign.z, plate.t, plate.w, s + bottom, s + top, metal)

  // The top of the lamp is hidden in the photo, so it ends in a plain cap.
  const l = ground(lamp.x, lamp.z)
  block(lamp.x, lamp.z, lamp.w, lamp.d, lampFoot(ground), l + lamp.h, gray)
  post(lamp.x, lamp.z, lamp.r, l + lamp.h, l + lamp.top - cap.h, dark)
  post(lamp.x, lamp.z, cap.r, l + lamp.top - cap.h, l + lamp.top, dark)

  // The lip carries the full footprint. The seam faces the walk (+x).
  const c = ground(cabinet.x, cabinet.z)
  const { x, z, w, d, h } = cabinet
  block(x, z, w - 0.03, d - 0.03, cabinetFoot(ground), c + h - 0.04, pale)
  block(x, z, w, d, c + h - 0.04, c + h, lip)
  block(x + w / 2 - 0.015, z, 0.008, 0.012, c + 0.1, c + h - 0.08, seam)

  hydrant(b, ground, -39.8, 368.97)
  if (b.contacts)
    vergeSolids(
      ground,
      (...a) => b.contacts.box(...a),
      (...a) => b.contacts.circle(...a),
    )
}
