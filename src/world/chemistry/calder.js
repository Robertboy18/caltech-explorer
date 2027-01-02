import { calderRelief } from './calderRelief'

// The walking tour places three arched windows above San Pasqual Walk.
// The footprint fixes the span. Clearance and relief are approximations.
const center = -112.76,
  half = 3.12,
  soffit = 3.8
export function underCalder(o, x, z, y) {
  return (
    o.code === '030' && Math.abs(x - center) < half && z > 19.2 && z < 27.2 && y < o.base + soffit
  )
}

// The north pairs follow the campus walk at 839 s. Fittings and heights are estimates.
function northDoors(box, x) {
  const frame = '#2a2624',
    glass = '#282d30',
    silver = '#c6c8c4'
  const top = 2.815,
    transom = top * 0.29,
    head = top - 0.05 - transom
  box(x, head + transom / 2, 19.22, 1.91, transom, 0.15, glass)
  for (const side of [-1, 1]) {
    const leaf = x + side * 0.48
    box(leaf, (head + 0.19) / 2, 19.22, 0.79, head - 0.23, 0.15, glass)
    for (const dx of [-0.43, 0.43]) box(leaf + dx, head / 2, 19.1375, 0.09, head, 0.025, frame)
    box(leaf, 0.1, 19.1375, 0.77, 0.2, 0.025, frame)
    box(leaf, head - 0.045, 19.1375, 0.77, 0.09, 0.025, frame)
    // A vertical grip on two short returns reads as a loop.
    const pull = x + side * 0.05
    box(pull, 1.1, 19.0825, 0.025, 0.3, 0.025, silver)
    for (const dy of [-0.1375, 0.1375]) box(pull, 1.1 + dy, 19.1125, 0.025, 0.025, 0.035, silver)
  }
}

export function calderBridge(b, o) {
  const stone = '#e4d8c5',
    trim = '#fbf1dc',
    bronze = '#3c3633',
    pane = '#526070'
  const box = (x, y, z, w, h, d, c) => b.box(center + x, o.base + y, z, w, h, d, c)
  // The triangulated building roof covers this span. Keep the infill below it.
  const height = o.h - soffit - 0.12
  box(0, soffit + height / 2, 23.19, 12.42, height, 7.86, stone)
  for (const side of [-1, 1]) {
    box(side * 4.74, soffit / 2 - 1, 23.19, 3.24, soffit + 2, 7.86, stone)
    for (const z of [20.6, 23.19, 25.78]) {
      box(side * half, 1.35, z, 0.08, 2.97, 2.02, bronze)
      for (const dz of [-0.46, 0.46]) box(side * (half - 0.05), 1.45, z + dz, 0.04, 2.6, 0.87, pane)
    }
    for (const z of [19.22, 27.16]) {
      box(side * 4.7, 1.35, z, 2.06, 2.93, 0.13, bronze)
      // The north leaves are built by northDoors.
      if (z < 23.19) continue
      for (const dx of [-0.47, 0.47]) box(side * 4.7 + dx, 1.42, z, 0.83, 2.55, 0.15, pane)
    }
    northDoors(box, side * 4.7)
    // Plaque backing on the inner jamb, its north face proud of the pier.
    box(side * 3.4, 1.8, 19.255, 0.39, 0.13, 0.05, '#2b2624')
  }
  for (const [z, dir] of [
    [19.26, -1],
    [27.12, 1],
  ]) {
    const face = (x, y, w, h, d, c) => box(x, y, z + (dir * d) / 2, w, h, d, c)
    face(0, 12.89, 12.68, 0.26, 0.37, trim)
    face(0, 12.55, 12.54, 0.12, 0.23, trim)
    if (dir < 0)
      for (const side of [-1, 1]) {
        const middle = side * 1.935
        face(middle, 7.76, 0.69, 4.99, 0.192, stone)
        face(middle, 10.09, 0.93, 0.13, 0.318, trim)
        face(middle, 9.943, 0.836, 0.134, 0.297, '#d2bea0')
        face(middle, 9.619, 0.444, 0.442, 0.25, '#bfaa8f')
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4
          face(middle + 0.117 * Math.sin(a), 9.619 + 0.128 * Math.cos(a), 0.078, 0.082, 0.286, trim)
        }
      }
    for (const x of [-3.87, 0, 3.87]) {
      const radius = 1.59,
        spring = 10.12,
        sill = 5.27
      face(x, (spring + sill) / 2, 2 * radius, spring - sill, 0.06, pane)
      const point = (i, r, d) => [
        center + x + r * Math.cos((i * Math.PI) / 24),
        o.base + spring + r * Math.sin((i * Math.PI) / 24),
        z + dir * d,
      ]
      for (let i = 0; i < 24; i++) {
        b.quad(
          point(i, 0, 0.06),
          point(i, radius, 0.06),
          point(i + 1, radius, 0.06),
          point(i + 1, 0, 0.06),
          pane,
        )
        b.quad(
          point(i, radius, 0.17),
          point(i, radius + 0.17, 0.17),
          point(i + 1, radius + 0.17, 0.17),
          point(i + 1, radius, 0.17),
          trim,
        )
      }
      for (const u of [-0.53, 0.53]) {
        const h = spring - sill + Math.sqrt(radius ** 2 - u ** 2)
        face(x + u, sill + h / 2, 0.056, h, 0.105, bronze)
      }
      for (let i = 1; i <= 5; i++) face(x, sill + i * 0.96, radius * 2, 0.052, 0.1, bronze)
      face(x, sill, 3.51, 0.15, 0.26, trim)
      for (const s of [-1, 1]) {
        face(x + s * 1.68, 7.69, 0.18, 4.83, 0.17, trim)
        face(x + s * 1.68, spring, 0.39, 0.22, 0.29, trim)
      }
      if (dir < 0)
        calderRelief(b, 1 - Math.sign(x), center + x, o.base + spring, z, radius, Math.PI)
    }
  }
}
