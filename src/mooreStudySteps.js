// The eastern approach to Bechtel. GIS path 693 and paving 1323,
// three risers in the 2024 tour at 1208 s. B23 puts the foot and
// upper landing at about 3.49 and 3.94 m. Runs and offsets are estimates.
const toe = -270.96,
  x = 104.44,
  width = 3.58,
  count = 3,
  run = 1.28 / count
const low = 3.49,
  rise = 0.15,
  cap = low + rise * count
const foot = 3.22

// The mesh is linear between the toe, first inset and final riser.
function support(d) {
  if (d <= 0) return low
  if (d <= run) return low + ((rise - 0.026) * d) / run
  if (d <= run * count) return low + rise * (d / run) - 0.026
  return cap - 0.026 * Math.max(0, 1 - (d - run * count) / 0.16)
}

// A local inset beneath the flight. Keep the gravel at tread ends near
// step height and return to the original mesh along the border. Flatten
// the head first, so the lateral path doesn't inherit the approach slope.
export const studySupport = {
  left: 100,
  right: 109,
  north: -276,
  south: -264,
  xs: [x - width / 2 - 0.03, x + width / 2 + 0.03],
  zs: [toe + 0.12, toe, toe - run, toe - 2 * run, toe - 3 * run, toe - 3 * run - 0.16],
  height(u, z, elevation) {
    const original = elevation(u, z),
      d = toe - z
    if (z >= -267) return Math.min(original, 3.467)
    if (d < run * count + 0.16) return support(d)
    if (z <= -273) return original
    return cap
  },
}

// A 12.5 cm room cell can straddle a riser. Share the exact boundaries
// for replacement arrivals, including the flat strip just before the toe.
export function studyLevel(u, z) {
  const d = toe - z
  if (d < -0.1 || d > count * run + 0.1 || Math.abs(u - x) > width / 2 + 0.08) return
  if (Math.abs(u - x) > width / 2 + 1e-9) return support(d)
  return low + Math.min(count, 1 + Math.floor((d + 1e-9) / run)) * rise
}

export function studySteps(b) {
  for (let i = 0; i < count; i++) {
    const top = low + (i + 1) * rise
    b.tread(x, (top + foot) / 2, toe - (i + 0.5) * run, width, top - foot, run, '#c8c1b5')
  }
}
