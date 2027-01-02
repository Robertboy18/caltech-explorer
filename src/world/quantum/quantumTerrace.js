// Café sets on the terrace: small light-grey chairs around pale round tables.
// Sizes are estimates from a 2021 campus photo and recent aerials, not measurements.
// The umbrella shafts, shades, ground, rails and collision belong to the caller.

const TABLE_COLOUR = 0xe4e2da
const CHAIR_COLOUR = 0xb9bcbc

const TABLE_TOP_Y = 0.72
const TABLE_TOP_THICKNESS = 0.04
const TABLE_LONG = 0.8
const TABLE_SHORT = 0.52

const CHAIR_DISTANCE = 0.72
const SEAT_SIZE = 0.42
const SEAT_Y = 0.45
const SEAT_THICKNESS = 0.05
const LEG_SIZE = 0.08
const BACK_HEIGHT = 0.41
const BACK_THICKNESS = 0.05

// Outward directions from the table. Each set leaves a different side open.
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]]
const CHAIRS_PER_TABLE = 3

function tableTop(b, x, floor, z) {
  const y = floor + TABLE_TOP_Y
  // Two crossed slabs read as a round top; the slight thickness step avoids flicker.
  b.box(x, y, z, TABLE_LONG, TABLE_TOP_THICKNESS, TABLE_SHORT, TABLE_COLOUR)
  b.box(x, y, z, TABLE_SHORT, TABLE_TOP_THICKNESS - 0.004, TABLE_LONG, TABLE_COLOUR)
}

function chair(b, x, floor, z, [dx, dz]) {
  const cx = x + dx * CHAIR_DISTANCE
  const cz = z + dz * CHAIR_DISTANCE
  const legHeight = SEAT_Y - SEAT_THICKNESS / 2
  b.box(cx, floor + legHeight / 2, cz, LEG_SIZE, legHeight, LEG_SIZE, CHAIR_COLOUR)
  b.box(cx, floor + SEAT_Y, cz, SEAT_SIZE, SEAT_THICKNESS, SEAT_SIZE, CHAIR_COLOUR)

  const backOffset = (SEAT_SIZE - BACK_THICKNESS) / 2
  b.box(
    cx + dx * backOffset,
    floor + SEAT_Y + (SEAT_THICKNESS + BACK_HEIGHT) / 2,
    cz + dz * backOffset,
    dx ? BACK_THICKNESS : SEAT_SIZE,
    BACK_HEIGHT,
    dz ? BACK_THICKNESS : SEAT_SIZE,
    CHAIR_COLOUR,
  )
}

export function terraceFurniture(b, floor, tables) {
  tables.forEach(([x, z], index) => {
    tableTop(b, x, floor, z)
    for (let i = 0; i < CHAIRS_PER_TABLE; i += 1) {
      chair(b, x, floor, z, SIDES[(index + i) % SIDES.length])
    }
  })
}
