// Polytechnic's underground garage, just west of Wilson. B23 ground returns
// follow two lanes down to a portal. Above them the classifier also picked
// up the upper apron. Keep that transition inside the mapped building.
const gate = -278
const apron = -257
const center = 350.1
const half = 4.62
const ramp = (x) => -2.96 + 0.111 * (Math.max(gate, Math.min(x, apron)) - apron)

export function wilsonGrade(x, z, height) {
  // West walk alongside the second, narrower cutting. Avoid pulling the
  // paving into it when sampling the three-metre terrain triangles.
  if (x >= -296 && x <= -292 && z >= 336 && z <= 357) {
    return -2 + Math.max(0, 341 - z) * 0.01 - Math.max(0, z - 354) * 0.34
  }
  const side = Math.abs(z - center)
  if (x < gate || x > apron || side > half + 0.1) return height
  return ramp(x)
}

export function wilsonDrive(b) {
  const plaster = '#c6baa7',
    stone = '#dfd5c5',
    iron = '#45494a'
  const length = apron - gate
  const solids = b.steps.solids
  // The grille and trim are estimates. The underground space is closed.
  const y = ramp(gate)
  const slope = Math.atan2(ramp(apron) - y, length)
  const mid = (gate + apron) / 2
  // Light concrete and a narrow divider, visible in the 2024 aerial.
  b.box(
    mid,
    (y + ramp(apron)) / 2 - 0.013,
    center,
    length / Math.cos(slope),
    0.058,
    8.94,
    '#aaa9a4',
    0,
    slope,
  )
  b.box(
    mid,
    (y + ramp(apron)) / 2 + 0.03,
    center,
    length / Math.cos(slope),
    0.04,
    0.31,
    '#cec3a7',
    0,
    slope,
  )
  const gateBox = (u, v, w, h, color, d = 0.14, offset = 0) =>
    b.box(gate + offset, y + v, center + u, d, h, w, color)
  gateBox(0, 1.52, 9.45, 3.48, '#24262a', 0.44, -0.12)
  for (let i = -26; i <= 26; i++) gateBox(i * 0.171, 1.41, 0.048, 2.82, iron, 0.07, 0.15)
  for (const v of [0.14, 1.22, 2.72]) gateBox(0, v, 9.1, 0.083, '#66696a', 0.09, 0.19)
  gateBox(0, 3.21, 9.68, 0.82, plaster, 0.9, 0.11)
  gateBox(0, 3.66, 9.81, 0.095, stone, 1, 0.11)
  solids.box(gate + 0.07, center, 1, 9.68, 0, y - 0.18, y + 3.73)
  for (const s of [-1, 1]) {
    const z = center + s * half
    gateBox(s * 4.54, 1.4, 0.35, 3.11, stone, 0.84, 0.13)
    const top = s < 0 ? -1.38 : -2.38
    const end = -2.58
    const angle = Math.atan2(end - top, length)
    const wall = (x, v) => [x, v, z - s * 0.18]
    const face = [
      wall(gate, y - 0.2),
      wall(apron, ramp(apron) - 0.2),
      wall(apron, end),
      wall(gate, top),
    ]
    // The two inner wall faces point toward the road.
    b.quad(...(s === 1 ? face.reverse() : face), plaster)
    const outside = face.map(([x, h]) => [x, h, z + s * 0.18])
    b.quad(...outside.reverse(), plaster)
    b.box(apron, (end + ramp(apron)) / 2, z, 0.06, end - ramp(apron) + 0.075, 0.36, plaster)
    b.box(mid, (top + end) / 2, z, length / Math.cos(angle), 0.13, 0.48, stone, 0, angle)
    for (let i = 0; i < 7; i++) {
      const x = gate + 1.5 + i * 3
      const h = top + ((end - top) * (x - gate)) / length
      solids.box(x, z, 3, 0.48, 0, y - 0.2, h + 0.15)
    }
  }
}
