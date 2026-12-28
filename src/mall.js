import { hallArcades, hallBarrier } from './hallArcades'
import { galleryWest, westTile } from './galleryWest'

// South end of Beckman Mall. Keep the two side walks and pool axis open.
// Bay spacing is estimated from the gap between the surveyed footprints.
const center = -32.5,
  z0 = 55,
  level = 1.36,
  pitch = 3.86
const radius = 1.61,
  spring = 2.79
export function mallGrade(x, z, h) {
  const dx = Math.abs(x - center)
  if (dx >= 17 || z <= 45 || z >= 62) return h
  const weight = Math.min(1, (17 - dx) / 3, (z - 45) / 4, (62 - z) / 5)
  const slope = Math.min(1, Math.max(0, (53.4 - z) / 3.6))
  return h + weight * (level - 0.6 * slope - h)
}

export function mallBarrier(x, z, height, pad, bottom, top) {
  if (hallBarrier(x, z, height, pad, bottom, top)) return true
  if (
    Math.abs(z - z0) > 1.32 + pad ||
    Math.abs(x - center) > 14.35 + pad ||
    height > 5.28
  )
    return false
  const u = Math.abs(x - center - pitch * Math.round((x - center) / pitch))
  return (
    Math.abs(x - center) >= 3 * pitch + radius - pad ||
    (u + pad) ** 2 + Math.max(0, height - spring) ** 2 >= radius ** 2
  )
}

export function mallArcade(b) {
  hallArcades(b)
  const stone = '#e6d5b9',
    trim = '#c7ae8c',
    cap = '#f5e7d1'
  const box = (x, y, z, w, h, d, c) =>
    b.box(center + x, level + y, z0 + z, w, h, d, c)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      b.tread(
        center + side * 2 * pitch,
        level - 0.55 + i * 0.15,
        z0 - 4.75 + i * 0.9,
        3.38,
        0.24,
        0.92,
        side < 0 ? westTile : stone,
      )
  }
  galleryWest(b)
  for (let i = -3.5; i <= 3.5; i++) {
    box(i * pitch, 1.25, 0, 0.64, 3.1, 2.3, stone)
    box(i * pitch, 0.19, 0, 0.88, 0.42, 2.59, trim)
    box(i * pitch, spring - 0.06, 0, 0.94, 0.2, 2.64, cap)
  }
  for (let i = -3; i <= 3; i++) {
    const arc = (j, r, d) => [
      center + i * pitch + r * Math.cos((j * Math.PI) / 20),
      level + spring + r * Math.sin((j * Math.PI) / 20),
      z0 + d,
    ]
    for (let j = 0; j < 20; j++) {
      b.quad(
        arc(j, radius, -1.15),
        arc(j + 1, radius, -1.15),
        arc(j + 1, radius, 1.15),
        arc(j, radius, 1.15),
        trim,
      )
      for (const s of [-1, 1]) {
        const a = arc(j, radius, s * 1.15),
          c = arc(j + 1, radius, s * 1.15)
        b.quad(
          a,
          c,
          [c[0], level + 4.73, c[2]],
          [a[0], level + 4.73, a[2]],
          stone,
        )
        b.quad(
          arc(j, radius, s * 1.16),
          arc(j + 1, radius, s * 1.16),
          arc(j + 1, 1.83, s * 1.16),
          arc(j, 1.83, s * 1.16),
          j % 2 ? cap : '#d9c4a5',
        )
      }
    }
    box(i * pitch, 4.56, 0, 0.24, 0.34, 2.39, cap)
  }
  for (let i = -3.5; i <= 3.5; i++)
    box(i * pitch, 3.75, 0, 0.65, 1.96, 2.3, stone)
  for (let i = -13; i <= 13; i++)
    box(i * pitch / 4, 4.29, 0, .17, .24, 2.32, '#50311f')
  box(0, 4.77, 0, 28.6, 0.18, 2.66, trim)
  box(0, 5, 0, 28.6, 0.31, 2.32, stone)
  box(0, 5.2, 0, 28.7, 0.16, 2.64, cap)
}

// Resolve the low court, the crosswalk at the lily ponds and the climb
// to the auditorium separately. The lawn and paths share one slope.
export function northGrade(x, z, h) {
  if (z > 26 || z < -130 || x < -46 || x > 2) return h
  const mix = Math.min(
    1,
    (26 - z) / 12,
    (x + 46) / 6,
    (2 - x) / 6,
    (z + 130) / 4,
  )
  const clamp = (t) => Math.min(1, Math.max(0, t))
  // Surveyed paths on the east and west sides of the grove diverge
  // by ~60 cm. They come to a common grade north of the two planters.
  const west = clamp((-x - 10) / 26)
  const grove = 0.11 + 0.56 * west
  const pond = 0.665 + 0.14 * west
  const lawn =
    0.32 +
    (grove - 0.32) * clamp((12 - z) / 12) +
    (pond - grove) * clamp((-z - 15) / 13) +
    (0.815 - pond + 0.045 * west) * clamp((-z - 28) / 7) +
    (0.48 - 0.045 * west) * clamp((-z - 35) / 7) +
    0.195 * clamp((-z - 42) / 18) +
    0.95 * clamp((-z - 60) / 63) +
    0.2 * clamp((-z - 123) / 7)
  const grade = h + mix * (lawn - h)
  // West of the Mall the side walks meet the top of the three steps
  // at Behavioral Biology. Keep the rise under the front treads. B23
  // gives ~2.44 on the apron vs ~2.0 at the foot on the east.
  if (x < -39.92 && Math.abs(z + 94.525) < 11) {
    const across = clamp((-39.92 - x) / 1.2) * clamp((x + 46) / .9)
    const end = clamp((11 - Math.abs(z + 94.525)) / 5.4)
    return grade + across * end * (2.437 - grade)
  }
  return grade
}
