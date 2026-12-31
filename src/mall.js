import { hallArcades, hallBarrier } from './hallArcades'
import { galleryGuards } from './galleryGuards'
import { haleBust } from './world/haleBust'
import { galleryWest, westTile } from './galleryWest'
import { center, z0, level, pitch, radius, spring, galleryBarrier, timber } from './galleryPlan'

export function mallGrade(x, z, h) {
  const dx = Math.abs(x - center)
  if (dx >= 17 || z <= 45 || z >= 62) return h
  const weight = Math.min(1, (17 - dx) / 3, (z - 45) / 4, (62 - z) / 5)
  const slope = Math.min(1, Math.max(0, (53.4 - z) / 3.6))
  return h + weight * (level - 0.6 * slope - h)
}

export function mallBarrier(x, z, height, pad, bottom, top) {
  return hallBarrier(x, z, height, pad, bottom, top) || galleryBarrier(x,z,height,pad)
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
  galleryGuards(b)
  haleBust(b)
  for (let i = -3.5; i <= 3.5; i++) {
    box(i * pitch, 1.25, 0, 0.64, 3.1, 2.3, stone)
    box(i * pitch, 0.19, 0, 0.88, 0.42, 2.59, trim)
    box(i * pitch, spring - 0.06, 0, 0.94, 0.2, 2.64, cap)
  }
  // D124 shows plain stucco from the arches to a slim coping. Only the
  // north face is pictured, so the south face repeats it.
  const head = 4.68,
    coping = 5.15
  for (let i = -3; i <= 3; i++) {
    const arc = (j, r, d) => [
      center + i * pitch + r * Math.cos((j * Math.PI) / 20),
      level + spring + r * Math.sin((j * Math.PI) / 20),
      z0 + d,
    ]
    for (let j = 0; j < 20; j++) {
      // The soffit runs out to the trim and closes the slot behind it.
      b.quad(
        arc(j, radius, -1.16),
        arc(j + 1, radius, -1.16),
        arc(j + 1, radius, 1.16),
        arc(j, radius, 1.16),
        trim,
      )
      for (const s of [-1, 1])
        b.quad(
          arc(j, radius, s * 1.16),
          arc(j + 1, radius, s * 1.16),
          arc(j + 1, 1.83, s * 1.16),
          arc(j, 1.83, s * 1.16),
          stone,
        )
    }
    // Below 45 degrees the wall runs across to the middle of the pier.
    // Above, it runs up to the head. One panel fills each corner.
    for (const d of [-1.15, 1.15])
      for (const side of [-1, 1]) {
        const point = (j) => arc(side > 0 ? j : 20 - j, radius, d),
          across = ([, y, z]) => [center + (i + side / 2) * pitch, y, z],
          up = ([x, , z]) => [x, level + head, z]
        for (let j = 0; j < 10; j++) {
          const a = point(j),
            c = point(j + 1),
            edge = j < 5 ? across : up
          b.quad(a, c, edge(c), edge(a), cap)
        }
        const a = point(5)
        b.quad(a, across(a), up(across(a)), up(a), cap)
      }
  }
  // Half a pier closes each end beyond the last arch.
  for (const side of [-1, 1])
    box(side * (3.5 * pitch + 0.1625), (spring + head) / 2, 0, 0.325, head - spring, 2.3, cap)
  // Timber ends stop inside the stucco.
  for (let i = -13; i <= 13; i++)
    box(i * pitch / 4, timber.y, 0, timber.w, timber.h, timber.d, '#50311f')
  box(0, (head + coping) / 2, 0, 28.6, coping - head, 2.3, cap)
  box(0, (coping + 5.28) / 2, 0, 28.7, 5.28 - coping, 2.64, cap)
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
