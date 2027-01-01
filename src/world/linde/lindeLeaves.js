// Glazed double doors in the narrow north recess of Linde Hall. The layout
// follows B28-29. All sizes are photographic estimates. y is the floor and
// east is the sign of u toward campus east.
const frame = '#262120',
  glass = '#384a53',
  metal = '#a4a596'
const height = 2.15,
  inset = 0.04,
  jamb = 0.04,
  gap = 0.012,
  stile = 0.07
const bottom = 0.04,
  top = 2.1

export function lindeLeaves(box, len, y, east) {
  const mid = len / 2,
    width = len - 2 * inset
  const leaf = (width - 2 * jamb - gap) / 2,
    tall = top - bottom
  // The black backing starts just inside the plaster and forms the jambs.
  box(mid, y + height / 2, width, height, 0.03, 0.1, frame)
  for (const side of [-1, 1]) {
    const u = mid + (side * (gap + leaf)) / 2
    box(u, y + (top + bottom) / 2, leaf - 0.08, tall - 0.08, 0.085, 0.03, glass)
    for (const edge of [-1, 1])
      box(u + (edge * (leaf - stile)) / 2, y + (top + bottom) / 2, stile, tall, 0.094, 0.048, frame)
    // Rails and glazing bars sit slightly behind the stile faces.
    for (const [v, h] of [
      [bottom + 0.09, 0.18],
      [0.62, 0.045],
      [1.07, 0.045],
      [1.52, 0.045],
      [top - 0.04, 0.08],
    ])
      box(u, y + v, leaf - 2 * stile, h, 0.091, 0.042, frame)
    const pull = mid + side * 0.045
    box(pull, y + 1.12, 0.026, 0.5, 0.135, 0.022, metal)
    for (const v of [0.92, 1.32]) box(pull, y + v, 0.02, 0.03, 0.12, 0.04, metal)
  }
  // A short crosspiece links the two pulls.
  box(mid, y + 1, 0.09, 0.03, 0.13, 0.02, metal)
  const plate = mid + east * (gap / 2 + leaf - stile / 2)
  for (const v of [0.42, 0.68]) box(plate, y + v, 0.06, 0.13, 0.125, 0.02, metal)
}
