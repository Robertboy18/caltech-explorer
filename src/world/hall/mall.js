import { hallArcades, hallBarrier } from './hallArcades'
import { galleryGuards } from './galleryGuards'
import { haleBust } from './haleBust'
import { galleryWest, westTile } from './galleryWest'
import { center, z0, level, pitch, radius, spring, galleryBarrier, timber, walls, head, coping, top } from './galleryPlan'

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
  for (const [north, south] of walls) arcadeWall(b, north, south)
  // D124 and the film show plain stucco from the arches to a slim coping.
  // Only the north face is pictured, so the south face repeats it.
  const [front, back] = [walls[0][0], walls[1][1]],
    middle = (front + back) / 2,
    deep = back - front
  const ceiling = timber.y + timber.h / 2,
    // Both reach 1 cm into the walls so that no two faces share a plane.
    inner = walls[1][0] - walls[0][1] + 0.02
  // A flat ceiling spans the gallery, and a wall closes each end.
  box(0, (ceiling + head) / 2, timber.z, 28.6, head - ceiling, inner, cap)
  for (const side of [-1, 1])
    box(side * 3.5 * pitch, (ceiling - 0.3) / 2, timber.z, 0.64, ceiling + 0.3, inner, stone)
  // Timber ends stop inside the stucco.
  for (let i = -13; i <= 13; i++)
    box(i * pitch / 4, timber.y, timber.z, timber.w, timber.h, timber.d, '#50311f')
  box(0, (head + coping) / 2, middle, 28.6, coping - head, deep, cap)
  box(0, (coping + top) / 2, middle, 28.7, top - coping, deep + 0.34, cap)
}

// One arcade wall between the faces north and south of the gallery's line.
function arcadeWall(b, north, south) {
  const stone = '#e6d5b9',
    trim = '#c7ae8c',
    cap = '#f5e7d1'
  const z = (north + south) / 2,
    depth = south - north
  const box = (x, y, w, h, d, c) =>
    b.box(center + x, level + y, z0 + z, w, h, d, c)
  for (let i = -3.5; i <= 3.5; i++) {
    box(i * pitch, 1.25, 0.64, 3.1, depth, stone)
    box(i * pitch, 0.19, 0.88, 0.42, depth + 0.29, trim)
    // The film shows a thin moulding at the springing.
    box(i * pitch, spring - 0.06, 0.82, 0.15, depth + 0.2, cap)
  }
  for (let i = -3; i <= 3; i++) {
    const arc = (j, r, d) => [
      center + i * pitch + r * Math.cos((j * Math.PI) / 20),
      level + spring + r * Math.sin((j * Math.PI) / 20),
      z0 + d,
    ]
    const faces = [north - 0.01, south + 0.01]
    // Every sheet faces out of its wall, or the sunlit side turns chequered.
    const sheet = (flip, p, q, r, s, color) =>
      flip ? b.quad(q, p, s, r, color) : b.quad(p, q, r, s, color)
    for (let j = 0; j < 20; j++) {
      // The soffit runs out to the trim and closes the slot behind it.
      b.quad(
        arc(j, radius, faces[0]),
        arc(j + 1, radius, faces[0]),
        arc(j + 1, radius, faces[1]),
        arc(j, radius, faces[1]),
        trim,
      )
      for (const d of faces)
        sheet(
          d > north,
          arc(j, radius, d),
          arc(j + 1, radius, d),
          arc(j + 1, 1.83, d),
          arc(j, 1.83, d),
          stone,
        )
    }
    // Below 45 degrees the wall runs across to the middle of the pier.
    // Above, it runs up to the head. One panel fills each corner.
    for (const d of [north, south])
      for (const side of [-1, 1]) {
        const point = (j) => arc(side > 0 ? j : 20 - j, radius, d),
          across = ([, y, z]) => [center + (i + side / 2) * pitch, y, z],
          up = ([x, , z]) => [x, level + head, z]
        const mirrored = (side > 0) === (d > north)
        for (let j = 0; j < 10; j++) {
          const a = point(j),
            c = point(j + 1),
            edge = j < 5 ? across : up
          sheet(mirrored, a, c, edge(c), edge(a), cap)
        }
        const a = point(5)
        sheet(!mirrored, a, across(a), up(across(a)), up(a), cap)
      }
  }
  // Half a pier closes each end beyond the last arch.
  for (const side of [-1, 1])
    box(side * (3.5 * pitch + 0.1625), (spring + head) / 2, 0.325, head - spring, depth, cap)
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
