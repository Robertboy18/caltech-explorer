// Caltech Avery Dining Hall roof timbers. Reference: the January 2023 dining
// hall photo in The Tech (Ravery 3). All dimensions are estimates from it.
const OAK = '#a36d45',
  MAHOGANY = '#855039',
  IRON = '#27231f',
  IVORY = '#ffeac0'
const BEARING = 6.13 // top of the pier capitals
const CHORD_TOP = BEARING + 0.36
const APEX = 7.82
const LAMP_BOTTOM = 4.8

// A timber in the x-y plane, running from a lower x to a higher x.
function strut(k, z, [x0, y0], [x1, y1], thickness, depth, color) {
  const length = Math.hypot(x1 - x0, y1 - y0),
    roll = Math.atan2(y1 - y0, x1 - x0)
  k.box((x0 + x1) / 2, (y0 + y1) / 2, z, length, thickness, depth, color, 'wood', 0, 0, roll)
}

// Built-up tie beam: proud lower and upper mouldings around a deep core.
function tieBeam(k, z, start, end) {
  const x = (start + end) / 2,
    length = end - start
  k.box(x, BEARING + 0.03, z, length, 0.06, 0.34, MAHOGANY, 'wood')
  k.box(x, BEARING + 0.18, z, length, 0.24, 0.3, OAK, 'wood')
  k.box(x, CHORD_TOP - 0.03, z, length, 0.06, 0.34, MAHOGANY, 'wood')
}

// Double corbel steps and the bolted strap at one mortise. `inward` is +1 or -1.
function bearing(k, z, pier, inward) {
  k.box(pier + inward * 0.425, BEARING - 0.11, z, 0.85, 0.22, 0.28, OAK, 'wood')
  k.box(pier + inward * 0.25, BEARING - 0.33, z, 0.5, 0.22, 0.24, MAHOGANY, 'wood')
  const x = pier + inward * 0.45
  k.box(x, BEARING + 0.185, z, 0.09, 0.398, 0.36, IRON, 'metal')
  for (const face of [-1, 1])
    k.box(x, BEARING + 0.18, z + face * 0.19, 0.065, 0.065, 0.03, IRON, 'metal')
}

// King post with paired rafters and braces forming the open roof triangles.
function roofFrame(k, z, left, right) {
  const mid = (left + right) / 2,
    foot = CHORD_TOP + 0.01
  const feet = [left + 0.25, right - 0.25]
  strut(k, z, [feet[0], foot], [mid, APEX], 0.19, 0.22, OAK)
  strut(k, z, [mid, APEX], [feet[1], foot], 0.19, 0.22, OAK)
  k.box(mid, (CHORD_TOP + 7.98) / 2, z, 0.22, 7.98 - CHORD_TOP, 0.24, MAHOGANY, 'wood')
  const braceFoot = [mid, CHORD_TOP + 0.08],
    braceHead = (end) => [(mid + end) / 2, (foot + APEX) / 2]
  strut(k, z, braceHead(feet[0]), braceFoot, 0.14, 0.18, OAK)
  strut(k, z, braceFoot, braceHead(feet[1]), 0.14, 0.18, OAK)
  k.box(mid, CHORD_TOP + 0.09, z, 0.27, 0.18, 0.27, IRON, 'metal')
  for (const face of [-1, 1])
    k.box(mid, CHORD_TOP + 0.09, z + face * 0.145, 0.065, 0.065, 0.03, IRON, 'metal')
}

// Narrow metal lantern with an ivory centre, on a rigid stem.
function lantern(k, x, z) {
  const glowBottom = LAMP_BOTTOM + 0.04,
    glowTop = glowBottom + 0.44,
    capTop = glowTop + 0.05
  k.box(x, (capTop + BEARING) / 2, z, 0.035, BEARING - capTop, 0.035, IRON, 'metal')
  k.box(x, glowTop + 0.025, z, 0.23, 0.05, 0.23, IRON, 'metal')
  k.box(x, glowBottom + 0.22, z, 0.15, 0.44, 0.15, IVORY, 'light')
  for (const dx of [-0.084, 0.084])
    for (const dz of [-0.084, 0.084])
      k.box(x + dx, glowBottom + 0.22, z + dz, 0.022, 0.44, 0.022, IRON, 'metal')
  k.box(x, LAMP_BOTTOM + 0.02, z, 0.21, 0.04, 0.21, IRON, 'metal')
}

/**
 * Exposed trusses spanning from the west gallery piers to the east pilasters.
 * @param {{ w: number, box: Function }} k room kit; w is the room half-width
 * @param {number[]} rows truss centre z coordinates
 * @param {number} left west pier centre x
 * @param {number} right east pilaster centre x
 */
export function averyTrusses(k, rows, left, right) {
  const start = Math.max(left - 0.25, -k.w),
    end = Math.min(right + 0.25, k.w)
  for (const z of rows) {
    tieBeam(k, z, start, end)
    bearing(k, z, left, 1)
    bearing(k, z, right, -1)
    roofFrame(k, z, left, right)
    for (const t of [0.29, 0.71]) lantern(k, left + (right - left) * t, z)
  }
}
