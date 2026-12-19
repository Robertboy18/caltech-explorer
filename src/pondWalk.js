import { ShapeUtils, Vector2 } from 'three'

// Facilities polygons at the two south corners. The northbound approach
// from the ponds is about 0.8 m above datum, the soil about a metre higher.
const east = 1.905,
  west = 2.083
export function planterLevel([[x, z]]) {
  if (x === -1.51 && z === -42.26) return east
  if (x === -45.23 && z === -42.4) return west
}

// Below the eave, B23 shows the southern wall meeting the poster pier.
export function planterRing(ring) {
  if (planterLevel(ring) !== east) return ring
  return [ring[0], ring[1], [-6.99, -35.65], [0.513, -35.65], [0.513, -38.99], [-0.43, -38.98]]
}

export function raisedCorner(b, ring, soil) {
  ring=planterRing(ring)
  const triangles = ShapeUtils.triangulateShape(
    ring.map(([x, z]) => new Vector2(x, z)),
    [],
  )
  for (const triangle of triangles) {
    for (let j = 2; j >= 0; j--) {
      const [x, z] = ring[triangle[j]]
      b.vertex(x, soil, z, '#574534', 0.84)
    }
  }
  // The walls retain a flat bed. Terrain continues to slope down
  // behind them, so the exposed face grows taller toward the pond.
  const top = soil + 0.138
  b.contacts.polygon(ring, top - 2, top, 0.103)
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i],
      [X, Z] = ring[(i + 1) % ring.length]
    const a = (x + X) / 2,
      c = (z + Z) / 2,
      w = Math.hypot(X - x, Z - z),
      yaw = Math.atan2(z - Z, X - x)
    b.box(a, top - 1, c, w + 0.026, 2, 0.186, '#c8bfb2', yaw)
    b.box(a, top - 0.047, c, w + 0.052, 0.098, 0.206, '#e4dccd', yaw)
  }
}

// Centers estimated from B23 clusters at 4–15 m, the two planted islands
// and the walk past the ponds. Preserve both the cycleway and the diagonal
// paved connection to San Pasqual. Final column controls crown width.
export const pondGrove = [
  [-14.53, -27.41, 3, 6.96, 1.18],
  [-14.54, -13.87, 3, 6.29, 1.24],
  [-32.41, -27.8, 3, 8.53, 1.16],
  [-31.75, -20.08, 3, 7.385, 1.05],
  [-30.78, -14.32, 3, 7.69, 1.17],
  [-31.33, -8.97, 3, 7.28, 1.22],
  [-4.45, -13.37, 3, 6.695, 1.24],
  [-14.18, -1.16, 3, 7.9, 1.41],
  [-4.6, -1.81, 3, 7.64, 1.47],
  [2.49, -3.52, 3, 6.79, 1.15],
  [1.48, -20.46, 0, 15.92, 1.19],
  [-2.87, -37.24, 3, 6.32, 1.21],
  [-43.85, -17.11, 0, 21.57, 0.97],
  [-47.14, -11.38, 0, 22.47, 0.85],
  [-40.295, -5.11, 0, 22.305, 0.93],
]
export function mallTreeHeight(x, z, ground) {
  if (z >= -42.25 && z < -36.77) {
    if (x >= -6.9 && x < -2) return east
    if (x >= -44 && x < -39.31) return west
  }
  return ground(x, z)
}

// A curved curb beneath the olive where three paths meet (8:19).
// Fit the corners between the mapped walk widths, leaving the raised
// edge low enough to step across. This island isn't in the GIS bed layer.
export const oliveIsland = [
  [-7.69, -18.36],
  [-7.58, -18.83],
  [-7.27, -19.11],
  [-6.86, -19.23],
  [-6.45, -19.17],
  [-6.02, -18.93],
  [0.81, -13.82],
  [1.064, -13.5],
  [1.12, -13.17],
  [1.02, -12.85],
  [0.84, -12.657],
  [0.52, -12.48],
  [-6.27, -10.34],
  [-6.74, -10.312],
  [-7.175, -10.335],
  [-7.54, -10.67],
  [-7.716, -11.26],
]
export function oliveMulch(ctx) {
  ctx.beginPath()
  for (const [x, z] of oliveIsland) ctx.lineTo(x, z)
  ctx.closePath()
  ctx.fillStyle = '#755b45'
  ctx.fill()
}

function islandCurb(b, ground) {
  for (const [i, [x, z]] of oliveIsland.entries()) {
    const [u, v] = oliveIsland[(i + 1) % oliveIsland.length]
    const length = Math.hypot(v - z, u - x),
      n = Math.ceil(length / 0.85)
    for (let j = 0; j < n; j++) {
      const a = x + ((u - x) * (j + 0.5)) / n,
        c = z + ((v - z) * (j + 0.5)) / n
      const yaw = Math.atan2(z - v, u - x)
      const dx = (u - x) / (2 * n),
        dz = (v - z) / (2 * n)
      const low = ground(a - dx, c - dz),
        high = ground(a + dx, c + dz)
      const rise = high - low
      b.box(
        a,
        (low + high) / 2,
        c,
        Math.hypot(length / n, rise) + 0.021,
        0.159,
        0.16,
        '#b2a99a',
        yaw,
        Math.atan2(rise, length / n),
      )
    }
  }
}

// Low groundcover along the edges of the narrow beds at 7:51 and
// broad, shallow beds underneath the trees opposite the path junction.
export function walkPlanting(b, ground) {
  islandCurb(b, ground)
  // The small round bin against the planter in both entrance photographs.
  const rimX = -6.45,
    rimZ = -35.176,
    rimY = ground(rimX, rimZ)
  b.cyl(rimX, rimY + 0.306, rimZ, 0.231, 0.646, '#95897b')
  b.cyl(rimX, rimY + 0.595, rimZ, 0.253, 0.095, '#524b42')
  b.cyl(rimX, rimY + 0.682, rimZ, 0.274, 0.083, '#bead9a')
  b.cyl(rimX, rimY + 0.744, rimZ, 0.217, 0.042, '#cdbba8')
  b.contacts.circle(rimX, rimZ, 0.274, rimY - 0.026, rimY + 0.765)
  for (const [x, z, n, dx, dz, h] of [
    [-6.412, -56.01, 32, -0.005, 0.413, 0.24],
    [-6.15, -53.927, 26, -0.005, 0.413, 0.205],
    [-6.148, -67.74, 19, -0.008, 0.421, 0.24],
    [-5.59, -68.03, 19, -0.012, 0.417, 0.237],
    [-6.91, -18.35, 16, 0.425, 0.327, 0.36],
    [-7.027, -17.94, 22, 0.008, 0.317, 0.294],
    [-6.375, -10.986, 18, 0.353, -0.107, 0.33],
    [-6.672, -17.57, 8, 0.39, 0.36, 0.321],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = x + i * dx + 0.19 * Math.sin(3.71 * i + z),
        c = z + i * dz + 0.11 * Math.cos(i * 5.72)
      b.steps.shrubs.push([
        a,
        ground(a, c) - 0.063,
        c,
        h + 0.061 * Math.cos(i * 4 + x),
        (z > -20 ? 0.526 : 0.41) + 0.065 * Math.sin(i * 1.72),
      ])
    }
  }
  // Slatted bin beside the second olive. Keep the adjacent lane open.
  const x = -12.348,
    z = -13.291,
    y = ground(x, z)
  b.cyl(x, y + 0.43, z, 0.253, 0.81, '#222529')
  b.cyl(x, y + 0.841, z, 0.31, 0.062, '#27282a')
  b.cyl(x, y + 0.875, z, 0.24, 0.018, '#0d1112')
  for (let i = 0; i < 21; i++) {
    const t = (i * 2 * Math.PI) / 21
    b.box(
      x + Math.sin(t) * 0.267,
      y + 0.445,
      z + Math.cos(t) * 0.267,
      0.059,
      0.74,
      0.033,
      '#3b3732',
      t,
      0,
      0.041,
    )
  }
  b.contacts.circle(x, z, 0.311, y - 0.043, y + 0.891)
}
