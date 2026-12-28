// Wilson Avenue, looking east. The landings follow the fitted walls and
// surveyed grade. Riser counts and the side walls are estimates from
// bfudwF9ideA at 68–84 s. The two wide approaches have central handrails.
const brick = '#a56853'
const stone = '#deceba'
const metal = '#413937'
const cap = '#78604d'

function handrail(b, left, z, run, start, end) {
  for (const [x, y] of [
    [left + 0.03, start],
    [left + run - 0.03, end],
  ]) {
    b.box(x, y + 0.4, z, 0.052, 1.08, 0.052, metal)
  }
  b.box(
    left + run / 2,
    (start + end) / 2 + 0.934,
    z,
    Math.hypot(run, end - start) + 0.05,
    0.058,
    0.066,
    cap,
    0,
    Math.atan2(end - start, run),
  )
}

function cheek(b, x, z, run, foot, top, d) {
  const w = run + 0.04,
    slope = Math.atan2(top - foot, w)
  // The inclined cap hides the seam between sections of the masonry base.
  for (let i = 0; i < 5; i++) {
    const u = (i + 0.5) / 5,
      h = 0.65 + (top - foot) * u
    b.box(x + 0.5 * run + (u - 0.5) * w, foot - 0.49 + h / 2, z, w / 5, h, d, stone)
  }
  b.box(
    x + run / 2,
    (foot + top) / 2 + 0.24,
    z,
    Math.hypot(w, top - foot) + 0.03,
    0.34,
    d + 0.018,
    stone,
    0,
    slope,
  )
  b.contacts?.box(x + run / 2, z, w, d, 0, foot - 0.49, top + 0.57)
}

function flight(b, x, z, width, bottom, top, count, edge, landing, cheeks = false) {
  const mudd = !landing
  const facing = z === 20.35 ? '#bcb6aa' : brick
  const run = mudd ? 2 : count * 0.36
  const tread = mudd ? 0.38 : 0.36
  const rise = (top - bottom) / count
  const centerRail = width > 3.2
  // The same ±offset locates the physical guard and the top rail.
  b.steps.flight(x, z, 1, 0, run, edge * 2 + 0.13, true, { pave: false, centerRail })
  for (let i = 0; i < count; i++) {
    const u = i * tread,
      w = i === count - 1 ? run - u : tread
    const height = mudd ? 0.34 : 1.18
    b.tread(x + u + w / 2, bottom + rise * (i + 1) - height / 2, z, w, height, width, facing)
  }
  if (landing) {
    const depth = landing - x - run
    b.tread(x + run + depth / 2, top - 0.595, z, depth, 1.19, width, '#c8bca9')
  }
  for (const side of [-1, 1]) {
    handrail(b, x, z + side * edge, run, bottom + rise / 2, top + rise / 2)
    if (cheeks) cheek(b, x, z + side * (width / 2 + 0.13), run, bottom, top, 0.26)
  }
  if (centerRail) handrail(b, x, z, run, bottom + rise / 2, top + rise / 2)
}

// The paired crowns and the clear lawn are visible at 68.05 s. Their
// centres follow the survey. Bound the planters by the sides of the steps.
export const churchTrees = [
  [-214.13, 15.25, 0, 11.45],
  [-214.13, 25.45, 3, 11.3],
]
function churchPlanters(b) {
  for (const [x, z] of churchTrees) {
    const top = 3.08,
      foot = 1.57,
      colour = '#e7dfcd'
    b.box(x, (top + foot) / 2, z, 3.87, top - foot, 3.86, colour)
    b.box(x, top + 0.012, z, 3.56, 0.028, 3.54, '#695b47')
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.4,
        r = 1.11 + 0.18 * Math.sin(i * 4)
      b.cyl(
        x + r * Math.cos(angle),
        top + 0.103,
        z + r * Math.sin(angle),
        0.28,
        0.205,
        i % 2 ? '#51612c' : '#556434',
      )
    }
    b.contacts?.box(x, z, 3.87, 3.86, 0, foot, top)
  }
}

export const kerckhoffEntryZ = 64.56
export const kerckhoffSill = 1.38

export function wilsonFlights(b, ground, merkinTop) {
  churchPlanters(b)
  flight(b, -215.15, 20.35, 6, ground(-215.15, 20.35), 2.47, 5, 2.84, -211.82)
  flight(b, -215.55, 42, 5.94, ground(-215.55, 42), merkinTop, 5, 2.81, -211.99, true)
  flight(
    b,
    -214.9,
    kerckhoffEntryZ,
    3.1,
    ground(-214.9, kerckhoffEntryZ),
    kerckhoffSill,
    3,
    1.39,
    -212.17,
  )
  // The last riser meets the graded walk. The first four runs are a
  // little shorter so the pavement stays below the tread tops.
  flight(b, -230, 182.18, 3.8, -0.83, -0.08, 5, 1.835, undefined, true)
}
