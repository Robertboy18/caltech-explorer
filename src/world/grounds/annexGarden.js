// Looking south to Gates. The 2023 walk shows two rows with a narrow
// crossing before the second pair. B23 gives the crown heights. Individual
// trunks, species and the two small beds by the terrace are estimates.
export const annexTrees = [
  [-83.81, 7.04, 3, 15.5, 0.012, 0.018, true, 0.68],
  [-83.65, 15.22, 3, 14.1, 0.047, -0.014, false, 0.7],
  [-84.05, 21.93, 3, 13.3, 0.015, 0.025, false, 0.71],
  [-83.66, 28.82, 3, 14.25, -0.035, 0.016, false, 0.68],
  [-68.5, 6.8, 3, 16.4, -0.025, 0.02, false, 0.63],
  [-68.25, 14.82, 3, 14.1, -0.042, 0.008, false, 0.64],
  [-68.38, 22.02, 3, 13.9, 0.016, -0.006, false, 0.64],
  [-68.44, 28.7, 3, 12.7, 0.04, -0.01, false, 0.65],
]

// The crowns overlap down each row and leave a strip of sky above
// the middle bed. Keep the trunk positions and contact axes unchanged.
export function annexCanopy(x, z) {
  if (z < 6 || z > 29 || !annexTrees.some(([a, b]) => a === x && b === z)) return
  const lower = 0.09 + 0.044 * Math.cos(1.9 * z)
  return {
    width: 1.44 + 0.16 * Math.sin(1.7 * z),
    height: 1 + lower,
    offset: -lower,
    bark: [1.49, 1.62, 1.69],
    leaf: [1.57, 1.87, 1.36],
  }
}

const middle = [-80.47, 3.32, -72.84, 24.64]
const beds = [
  middle,
  [-87.91, 3.33, -82.36, 8.1],
  [-87.91, 11.35, -82.36, 24.64],
  [-69.24, 3.33, -64.82, 8.31],
  [-69.24, 11.35, -64.82, 24.64],
  [-85.2, 27.44, -82.42, 29.81],
  [-69.24, 27.44, -66.9, 29.81],
]
export function inAnnexBed(x, z) {
  return beds.some(
    ([left, north, right, south]) => x >= left && x <= right && z >= north && z <= south,
  )
}

export function annexPaving(c, atlas) {
  c.fillStyle = atlas ? '#fff9e9' : '#e1d1bb'
  c.fillRect(-87.98, 3.2, 23.33, 26.75)
  c.fillStyle = atlas ? '#ab835d' : '#90684d'
  for (const [l, t, r, b] of beds) c.fillRect(l, t, r - l, b - t)
}

// Fine blades only. The chip bed and full canopy carry the far view.
// Keep them low through the centre and sparser than the outer tufts.
const blades = ['#c6c86d', '#91ab48', '#d9dc87', '#7f923b', '#abbb66']
export function annexShoots(b, g) {
  b.fine(() => {
    for (const bed of beds) {
      const [l, t, r, d] = bed
      const inner = bed === middle,
        step = inner ? 1.085 : 0.95
      for (let row = t + 0.58; row < d - 0.46; row += step)
        for (let column = l + 0.56; column < r - 0.46; column += step) {
          const a = row * 3.18 + column * 8.73
          const x = column + (inner ? 0.34 : 0.23) * Math.sin(a),
            z = row + (inner ? 0.34 : 0.2) * Math.cos(a * 0.64)
          if (annexTrees.some(([u, v]) => Math.hypot(u - x, v - z) < 0.79)) continue
          const y = g(x, z) - 0.044
          const h = (inner ? 0.238 : 0.342) + 0.05 * Math.cos(4.1 * a)
          for (let i = 0; i < 5; i++) {
            const angle = a + i * 2.4,
              u = Math.cos(angle),
              v = Math.sin(angle)
            const tip = 0.69 * h * (0.72 + 0.25 * Math.sin(i + a))
            const w = inner ? 0.028 : 0.03
            b.vertex(x - v * w, y, z + u * w, blades[i])
            b.vertex(x + v * w, y, z - u * w, blades[i])
            b.vertex(x + u * tip, y + h - tip * 0.32, z + v * tip, blades[i])
          }
        }
    }
  })
}
