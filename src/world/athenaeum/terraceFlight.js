// Athenaeum north terrace flight (C31, 620.02). Four equal rises climbing
// north. Positions are fitted, not measured.
const stone = '#ede5da',
  riser = '#c9c4bc',
  iron = '#222526'

const x = 298,
  width = 2.25,
  base = -1.4,
  rise = 0.1425
// Each nose, then the back of the deeper top tread, which finishes flush
// with the terrace inset.
const edges = [67.75, 67.375, 67, 66.625, 66.125]
const slab = 0.06,
  recess = 0.023,
  height = 0.8

export function terraceFlight(b) {
  treads(b)
  for (const u of [296.94, 299.06]) rail(b, u)
}

function treads(b) {
  const { solids } = b.steps,
    count = edges.length - 1
  for (let i = 0; i < count; i++) {
    const front = edges[i],
      back = edges[i + 1],
      top = base + (i + 1) * rise
    b.tread(x, top - slab / 2, (front + back) / 2, width, slab, front - back, stone)
    // Set each riser back under its nose, meeting the next one without a slot.
    const south = front - recess,
      north = i === count - 1 ? back : back - recess
    b.box(
      x,
      top - (height + slab) / 2,
      (south + north) / 2,
      width,
      height - slab,
      south - north,
      riser,
    )
    // Stop the contact below the tread so bike wheels clear each nose.
    solids.box(x, (front + back) / 2, width, front - back, 0, top - height, top - 0.35)
  }
}

// Film at 624 s shows flat returns at each end with a sloping grip.
function rail(b, u) {
  const upper = base + 4 * rise + 0.925,
    lower = base + 0.925
  const start = 66.125,
    end = 68.125,
    lip = 66.5,
    toe = 67.75
  for (const [z, foot, top] of [
    [start + 0.025, base + 4 * rise, upper],
    [lip, base + 4 * rise, upper],
    [toe, base, lower],
    [end - 0.025, base, lower],
  ])
    b.box(u, (foot + top) / 2, z, 0.05, top - foot, 0.05, iron)
  const length = toe - lip
  b.box(u, upper, (start + lip) / 2, 0.05, 0.05, lip - start, iron)
  b.box(
    u,
    (upper + lower) / 2,
    (lip + toe) / 2,
    0.05,
    0.05,
    Math.hypot(length, upper - lower),
    iron,
    0,
    0,
    Math.atan2(upper - lower, length),
  )
  b.box(u, lower, (toe + end) / 2, 0.05, 0.05, end - toe, iron)
  b.steps.solids.wall(u, (start + end) / 2, 0.05, end - start, 0, base, upper + 0.025)
}

// Keep the measured north and south landings continuous with the main grid.
// Two short rows support the flight without roughening the east branch.
export const terraceSupport = {
  left: 295,
  right: 310,
  north: 65,
  south: 73,
  xs: [296.8125, 299.1875],
  zs: [66.125, 67.75],
  height(x, z, at) {
    const terrace = base + rise * 4
    if (x <= 299.19) {
      if (z >= 67.75) return base - 0.012 * Math.max(0, z - 71)
      // The visible noses project just above the underlying slope.
      return base + (terrace - base) * Math.min(1, (67.75 - z) / 1.625)
    }
    const branch = base + 0.044 * (x - 298)
    if (z <= 70) return terrace + Math.min(1, Math.max(0, (z - 66.125) / 2.75)) * (branch - terrace)
    const raw = at(x, z)
    return raw + Math.min(1, (73 - z) / 2.25) * (branch - raw)
  },
}
