// Fittings on the walls flanking Linde Hall's recessed north door (#037).
// Positions are campus x, estimated from the B28 camera projection; heights
// are above the door sill. The plaque uses the shared lettering atlas.
const bronze = '#5a4632',
  frosted = '#f4f1e4',
  plaque = '#4a3a2b'
const control = '#1f1d1c',
  steel = '#302f2d',
  glass = '#40505a',
  stone = '#d5c5b1'

// u runs west from each wall's surveyed east end.
const walls = {
  3: { start: 3.26, len: 5.2 },
  7: { start: -3.47, len: 13.56 },
}

function lamp(box, u, sill) {
  box(u, sill + 1.74, 0.28, 0.54, 0.07, 0.14, bronze)
  box(u, sill + 1.74, 0.18, 0.42, 0.155, 0.04, frosted)
}

function casement(box, u, sill) {
  const y = sill + 1.6
  box(u, y, 0.67, 1.02, 0.03, 0.06, steel)
  box(u, y, 0.57, 0.92, 0.07, 0.02, glass)
  box(u, y, 0.045, 0.94, 0.09, 0.02, steel)
  box(u, y + 0.2, 0.59, 0.035, 0.09, 0.02, steel)
  box(u, y - 0.55, 0.77, 0.08, 0.08, 0.16, stone)
}

/**
 * @param {number} i footprint edge index
 * @param {number} len wall length in metres
 * @param {(u: number, v: number, w: number, h: number, d: number,
 *   depth: number, color: string) => void} box wall-relative box
 * @param {number} sill door sill height in wall coordinates
 * @returns {boolean} whether this edge carries fittings
 */
export function lindeFittings(i, len, box, sill) {
  const wall = walls[i]
  if (!wall || Math.abs(len - wall.len) > 0.1) return false
  const u = (x) => wall.start - x
  if (i === 3) {
    lamp(box, u(-0.68), sill)
    box(u(-1.39), sill + 1.63, 0.65, 0.27, 0.025, 0.05, plaque)
    for (const x of [-1.25, -1.01]) box(u(x), sill + 1.03, 0.08, 0.08, 0.025, 0.05, control)
  } else {
    lamp(box, u(-3.91), sill)
    casement(box, u(-5.51), sill)
  }
  return true
}
