// AWS lab upper south rear glass strip and its sunshade, from a 2021 photo and a
// recent overhead. Plan and height values are estimates, not measurements.
// The facade faces +z. Heights are world elevations; the caller handles terrain.

const FRAME = '#263440'
const GLASS = '#28424b'
const BLADE = '#15191c'

const WEST_X = 269.98
const STEP_X = 275.36
const EAST_X = 287.5
const WEST_SILL_Y = 9.77
const EAST_SILL_Y = 8.71
const HEAD_Y = 12.56
const WALL_Z = -337.22
const OUTER_Z = -336.58

const RAIL = 0.1
const JAMB = 0.06
const MULLION = 0.05
const BLADE_DEPTH = 0.54
const BLADE_HEIGHT = 0.09
const BLADE_LEVELS = [10.35, 11.14, 11.93]

// 14 upright bays, with the step in the sill landing on a jamb.
const WEST_BAYS = 4
const EAST_BAYS = 10
const WEST_PITCH = (STEP_X - WEST_X) / WEST_BAYS
const EAST_PITCH = (EAST_X - STEP_X) / EAST_BAYS
// Mid-bay, so the brackets never share a face with a mullion.
const SUPPORT_X = [
  WEST_X + 1.5 * WEST_PITCH,
  ...[0.5, 3.5, 6.5, 9.5].map((bay) => STEP_X + bay * EAST_PITCH),
]

/** @param {(x: number, y: number, z: number, width: number, height: number, depth: number, color: string) => void} box */
export function quantumSunshade(box) {
  // Takes edge extents and passes the callback a centre and size.
  const span = (x0, x1, y0, y1, z0, z1, color) => box(
    (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, color,
  )
  const glass = (x0, x1, sill) => span(
    x0, x1, sill + 0.05, HEAD_Y - 0.05, WALL_Z + 0.005, WALL_Z + 0.035, GLASS,
  )
  const rail = (x0, x1, y) => span(x0, x1, y, y + RAIL, WALL_Z + 0.015, WALL_Z + 0.11, FRAME)
  const jamb = (x, sill) => span(
    x - JAMB / 2, x + JAMB / 2, sill + 0.01, HEAD_Y - 0.01, WALL_Z + 0.01, WALL_Z + 0.12, FRAME,
  )
  const mullion = (x, sill) => span(
    x - MULLION / 2, x + MULLION / 2, sill + 0.04, HEAD_Y - 0.06,
    WALL_Z + 0.02, WALL_Z + 0.09, FRAME,
  )

  // The panes stop inside the step jamb, clear of the sill ends.
  glass(WEST_X + 0.01, STEP_X - 0.01, WEST_SILL_Y)
  glass(STEP_X + 0.01, EAST_X - 0.01, EAST_SILL_Y)

  // Rails end inside the jambs.
  rail(WEST_X + JAMB / 2, EAST_X - JAMB / 2, HEAD_Y - RAIL)
  rail(WEST_X + JAMB / 2, STEP_X, WEST_SILL_Y)
  rail(STEP_X, EAST_X - JAMB / 2, EAST_SILL_Y)

  jamb(WEST_X + JAMB / 2, WEST_SILL_Y)
  jamb(STEP_X, EAST_SILL_Y)
  jamb(EAST_X - JAMB / 2, EAST_SILL_Y)

  for (let bay = 1; bay < WEST_BAYS; bay += 1) mullion(WEST_X + bay * WEST_PITCH, WEST_SILL_Y)
  for (let bay = 1; bay < EAST_BAYS; bay += 1) mullion(STEP_X + bay * EAST_PITCH, EAST_SILL_Y)

  for (const y of BLADE_LEVELS) {
    box(
      (WEST_X + EAST_X) / 2, y, OUTER_Z - BLADE_DEPTH / 2,
      EAST_X - WEST_X - 0.04, BLADE_HEIGHT, BLADE_DEPTH, BLADE,
    )
  }

  // Each support is a top arm from the wall and a post tying the three blades.
  for (const x of SUPPORT_X) {
    span(x - 0.025, x + 0.025, 12, 12.06, WALL_Z + 0.01, OUTER_Z - 0.14, BLADE)
    span(x - 0.035, x + 0.035, 10.28, 12.03, OUTER_Z - 0.18, OUTER_Z - 0.1, BLADE)
  }
}
