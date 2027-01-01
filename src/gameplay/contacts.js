import { bounds, inside } from './geo'

// Campus coordinates in metres. Keep the vertical interval separate from the
// footprint so bridges, raised landings and the path below can share a cell.
export function createContacts() {
  const cells = new Map()
  const walls = []
  const cell = (value) => Math.floor(value / 8)
  const key = (i, j) => i * 4096 + j
  function insert(shape, rx, rz) {
    for (let i = cell(shape.x - rx); i <= cell(shape.x + rx); i++)
      for (let j = cell(shape.z - rz); j <= cell(shape.z + rz); j++) {
        const id = key(i, j)
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id).push(shape)
      }
  }
  function circle(x, z, radius, bottom, top, meta) {
    insert({ x, z, radius, bottom, top, meta }, radius, radius)
  }
  function box(x, z, width, depth, yaw, bottom, top, meta) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      w = width / 2,
      d = depth / 2
    const shape = { x, z, c, s, w, d, bottom, top, meta }
    insert(shape, Math.abs(c) * w + Math.abs(s) * d, Math.abs(s) * w + Math.abs(c) * d)
    return shape
  }

  // Opt in only continuous, opaque faces. A post, handrail or a bench
  // blocks the player but should not flash a distant landmark on and off.
  function wall(...args) {
    walls.push(box(...args))
  }

  // Clip the camera-to-label segment against the local axes of the
  // few walls outside building footprints. A stepped ray skips thin rims.
  function blocksView(eye, target) {
    let start, end
    function clip(origin, direction, low, high) {
      if (Math.abs(direction) < 1e-9) return origin >= low && origin <= high
      const a = (low - origin) / direction,
        b = (high - origin) / direction
      start = Math.max(start, Math.min(a, b))
      end = Math.min(end, Math.max(a, b))
      return start <= end
    }
    const dx = target.x - eye.x,
      dy = target.y - eye.y,
      dz = target.z - eye.z
    for (const { x, z, w, d, c, s, bottom, top } of walls) {
      start = 0
      end = 1
      const a = eye.x - x,
        b = eye.z - z
      if (
        clip(eye.y, dy, bottom, top) &&
        clip(a * c - b * s, dx * c - dz * s, -w, w) &&
        clip(a * s + b * c, dx * s + dz * c, -d, d) &&
        start > 0 &&
        end < 1
      )
        return true
    }
    return false
  }
  // An edge-only obstacle still lets a visitor land in it from flight.
  // Test the actual interior, including concavities. The segment boxes
  // cover contact by the rounded player footprint before its center enters.
  function polygon(ring, bottom, top, rim = 0, meta) {
    const [l, t, r, d] = bounds(ring)
    insert({ x: (l + r) / 2, z: (t + d) / 2, ring, bottom, top, meta }, (r - l) / 2, (d - t) / 2)
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [u, v] = ring[(i + 1) % ring.length]
      wall(
        (x + u) / 2,
        (z + v) / 2,
        Math.hypot(u - x, v - z) + rim,
        2 * rim,
        Math.atan2(z - v, u - x),
        bottom,
        top,
        meta,
      )
    }
  }
  // A thin, inclined canopy. Its three anchors define the plane, and its
  // curved perimeter is shared with the mesh. A solid prism here would
  // block a camera flying below the high end, even in the open centre.
  function canopy([a, b, c], perimeter) {
    const u = b[0] - a[0], v = b[2] - a[2]
    const f = c[0] - a[0], g = c[2] - a[2]
    const det = u * g - f * v
    if (Math.abs(det) < 1e-8) return
    const dx = ((b[1] - a[1]) * g - (c[1] - a[1]) * v) / det
    const dz = ((c[1] - a[1]) * u - (b[1] - a[1]) * f) / det
    const slope = Math.hypot(dx, dz)
    const [l, t, r, d] = bounds(perimeter)
    const low = Math.min(a[1], b[1], c[1]) - .015
    const high = Math.max(a[1], b[1], c[1]) + .015
    function touches(x, z, radius, bottom, top) {
      const y = a[1] + dx * (x - a[0]) + dz * (z - a[2])
      const reach = slope * radius + .015
      if (top < y - reach || bottom > y + reach) return false
      if (inside(perimeter, x, z)) return true
      // The camera centre can lie just beyond a curved fabric edge.
      for (let i = 0, j = perimeter.length - 1; i < perimeter.length; j = i++) {
        const p = perimeter[j], q = perimeter[i]
        const vx = q[0] - p[0], vz = q[1] - p[1]
        const wx = x - p[0], wz = z - p[1]
        const along = Math.min(1, Math.max(0, (wx * vx + wz * vz) / (vx * vx + vz * vz)))
        if ((wx - along * vx) ** 2 + (wz - along * vz) ** 2 <= radius * radius) return true
      }
      return false
    }
    insert({ x: (l + r) / 2, z: (t + d) / 2, touches, bottom: low, top: high },
      (r - l) / 2, (d - t) / 2)
  }

  function contact(x, z, radius, bottom, top, ignoreMeta) {
    for (let i = cell(x - radius); i <= cell(x + radius); i++)
      for (let j = cell(z - radius); j <= cell(z + radius); j++) {
        const near = cells.get(key(i, j))
        if (!near) continue
        for (const shape of near) {
          if (
            top <= shape.bottom ||
            bottom >= shape.top ||
            (ignoreMeta !== undefined && shape.meta === ignoreMeta)
          )
            continue
          const a = x - shape.x,
            b = z - shape.z
          if (shape.radius !== undefined) {
            if (a * a + b * b <= (shape.radius + radius) ** 2) return shape
          } else if (shape.ring) {
            if (inside(shape.ring, x, z)) return shape
          } else if (shape.touches) {
            if (shape.touches(x, z, radius, bottom, top)) return shape
          } else {
            // Inverse of Three's rotation about Y, including rounded corners
            // for the player's circular cross section.
            const u = Math.max(0, Math.abs(a * shape.c - b * shape.s) - shape.w)
            const v = Math.max(0, Math.abs(a * shape.s + b * shape.c) - shape.d)
            if (u * u + v * v <= radius * radius) return shape
          }
        }
      }
  }
  function hits(x, z, radius, bottom, top, ignoreMeta) {
    return !!contact(x, z, radius, bottom, top, ignoreMeta)
  }
  // A location saved before a post or tree was modelled can put the
  // visitor inside it. Report its upper edge so flight can clear it.
  function contactTop(x, z, radius, bottom, top) {
    const y = contact(x, z, radius, bottom, top)?.top
    if (Number.isFinite(y)) return y
  }
  return { circle, box, polygon, canopy, wall, hits, contactTop, blocksView }
}
