// Estimated risers between the surveyed sidewalk and brick walk.
const x = 154.45,
  foot = 187.55,
  run = 3.6,
  width = 4.5
const low = -5.04,
  rise = 1.24,
  count = 8
export function dabneyGrade(u, z, h) {
  const edge = Math.min(u - 149.5, 159.5 - u, z - 177, 192 - z)
  if (edge <= 0) return h
  const t = Math.min(1, edge / 2.6)
  const level = low + rise * Math.max(0, Math.min(1, (foot - z) / run))
  return h + (level - h) * t * t * (3 - 2 * t)
}

export function dabneySteps(b) {
  const iron = '#18191b'
  b.steps.flight(x, foot, 0, -1, run, width, true, { pave: false })
  for (let i = 0; i < count; i++) {
    const top = low + (rise * (i + 1)) / count
    const z = foot - (run * (i + 0.5)) / count
    b.tread(x, top - 0.13, z, width, 0.26, run / count, '#d8c9b8')
    b.box(x, top - 0.026, z + run / count / 2, width, 0.052, 0.04, '#eee1cf')
  }
  for (const side of [-1, 1]) {
    const u = x + side * (width / 2 - 0.065)
    for (let i = 0; i <= 4; i++)
      b.cyl(
        u,
        low + (rise * i) / 4 + 0.49,
        foot - (run * i) / 4,
        0.032,
        1.04,
        iron,
      )
    b.box(
      u,
      low + rise / 2 + 1,
      foot - run / 2,
      0.065,
      0.065,
      Math.hypot(run, rise) + 0.1,
      iron,
      0,
      0,
      Math.atan2(rise, run),
    )
  }
}
