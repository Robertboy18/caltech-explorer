// Low-sided solids and flat strips for the Athenaeum's small details. They
// merge into the building batch, so they add no meshes or draw calls.
import * as T from 'three'

export const drum = new T.CylinderGeometry(1, 1, 1, 10),
  bell = new T.CylinderGeometry(1.5, 1, 1, 10),
  hex = new T.CylinderGeometry(1, 1, 1, 6),
  cone = new T.ConeGeometry(1, 1, 6)

// A two-centred pointed arch over the half span `radius`, no lower than that.
// i runs 0..24 from one springing over the point to the other, and ext moves
// the curve outwards. Returns [along, up] from the middle of the springing line.
export function pointed(radius, rise) {
  const c = (rise * rise - radius * radius) / (2 * radius)
  return (i, ext = 0) => {
    const R = radius + c + ext,
      a = (Math.acos(c / R) * (i <= 12 ? i : 24 - i)) / 12
    return [(i <= 12 ? 1 : -1) * (R * Math.cos(a) - c), R * Math.sin(a)]
  }
}

// A flat bar between two points of a wall plane, r metres proud of it.
export function stroke(b, { pt }, [u, v], [U, V], width, r, color) {
  const length = Math.hypot(U - u, V - v)
  const x = ((U - u) / length) * width * 0.5,
    y = ((V - v) / length) * width * 0.5
  b.quad(
    pt(u - x + y, v - y - x, r),
    pt(U + x + y, V + y - x, r),
    pt(U + x - y, V + y + x, r),
    pt(u - x - y, v - y + x, r),
    color,
  )
}

export function rect(b, { pt }, u, v, U, V, r, color) {
  b.quad(pt(u, v, r), pt(U, v, r), pt(U, V, r), pt(u, V, r), color)
}
