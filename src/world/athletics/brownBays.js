// Deep concrete bays along Brown Gym's north wall (edge 7). LA B23 returns
// put the fascia at z=415.084. Widths are estimated from the door photos.
const wall = 416.24,
  face = 415.08
const east = -75.021,
  west = -109.149 // 1 mm inside the two wall corners
const soffit = 2.73,
  top = 3.35 // the roof sheet is at 3.36
const width = 0.218,
  pitch = 34.13 / 16
const doorX = -78.684
const concrete = '#e6ddca',
  bulb = '#fff8cf'

// One return outside each door jamb, then one in every gap between windows.
const returns = [
  -76.762,
  -80.606,
  ...Array.from({ length: 12 }, (_, i) => -75.02 - (i + 4) * pitch),
]
// The last window leaves 12 cm at the corner, so the end return is narrower.
const endReturn = -109.04

// Each solid as x, z, width, depth, bottom and top. Returns continue below
// grade as far as the building's own walls.
export function brownSolids(base, emit) {
  const back = wall + 0.02
  emit((east + west) / 2, (face + back) / 2, east - west, back - face, base + soffit, base + top)
  // Lap the returns into the beam. Their flush faces share one finish, so
  // the joint stays closed without showing a line.
  const post = (x, w) => emit(x, (face + wall) / 2, w, wall - face, base - 4, base + soffit + 0.02)
  for (const x of returns) post(x, width)
  post((endReturn + west) / 2, endReturn - west)
}

export function brownBays(b, o, ground) {
  brownSolids(o.base, (x, z, w, d, low, high) => {
    // Draw the returns just into the ground. The beam keeps its soffit.
    const grade = Math.min(
      ...[-1, 1].flatMap((s) => [-1, 1].map((t) => ground(x + (s * w) / 2, z + (t * d) / 2))),
    )
    const bottom = Math.max(low, grade - 0.2)
    b.box(x, (bottom + high) / 2, z, w, high - bottom, d, concrete)
    b.contacts?.box(x, z, w, d, 0, low, high)
  })
  // Lens almost flush with the soffit, centered over the sliding doors.
  b.box(doorX, o.base + soffit - 0.001, (face + wall) / 2, 0.24, 0.012, 0.24, bulb)
}
