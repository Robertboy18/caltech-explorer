// Low west wing of 049, in campus metres. Cover heights are medians from
// LA-B23. Colours are estimates.
export const lowSeam = 122.84
const stepZ = 163.5,
  flatY = 3.82
const eave = 2.79,
  eaveX = 115.9,
  rake = 0.164
const clay = '#a45235',
  membrane = '#cfc8b8',
  wall = '#e5dac5'

const leanTop = (x) => eave + rake * (x - eaveX)
const flatTop = () => flatY
export const stripY = (x, z) => (z < stepZ ? leanTop(x) : flatY)

// Point on edge p-q where one coordinate (0 for x, 1 for z) reaches a value.
function cut(p, q, axis, value) {
  const t = (value - p[axis]) / (q[axis] - p[axis])
  return p.map((v, i) => (i === axis ? value : v + t * (q[i] - v)))
}

const at = ([x, z], height) => [x, height(x), z]
const triangle = (b, p, q, r, color) => b.quad(p, q, r, p, color)

// Points follow the outline, so walls face out and fans face up.
function walls(b, points, bottom, top) {
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i]
    b.quad(at(p, bottom), at(q, bottom), at(q, top), at(p, top), wall)
  }
}

function fan(b, hub, points, height, color) {
  for (let i = 1; i < points.length; i++)
    triangle(b, at(hub, height), at(points[i - 1], height), at(points[i], height), color)
}

// Draws the wing and returns the outline left for the taller zone. Its first
// edge is the seam, already closed here above the low cover.
export function lowCover(b, o) {
  const p = o.p
  const floor = () => o.base - 4,
    upper = () => o.base + o.h
  const north = cut(p.at(-1), p[0], 0, lowSeam)
  const west = cut(p[4], p[5], 1, stepZ)
  const east = [lowSeam, stepZ]
  // The rake climbs past the flat cover just before it reaches the seam.
  const level = [eaveX + (flatY - eave) / rake, stepZ]
  // Only a hub between the two jogs sees the whole lean-to outline.
  const hub = [lowSeam, (p[2][1] + p[3][1]) / 2]
  const lean = [north, ...p.slice(0, 5), west]

  walls(b, lean, floor, leanTop)
  walls(b, [west, ...p.slice(5, 10)], floor, flatTop)
  walls(b, [north, hub, east], leanTop, upper)
  walls(b, [east, p[9]], flatTop, upper)

  fan(b, hub, [...lean, level, east], leanTop, clay)
  // The recess corner sees both the strip and its narrow south stub.
  fan(b, p[8], [p[9], east, level, west, ...p.slice(5, 8)], flatTop, membrane)

  // The step faces north below the flat cover, then south above it.
  triangle(b, at(west, leanTop), at(west, flatTop), at(level, flatTop), wall)
  triangle(b, at(level, flatTop), at(east, flatTop), at(east, leanTop), wall)

  return [north, ...p.slice(9)].map((point) => [...point])
}

// LA-B23 shows a recessed main deck between the two rims, with a
// single raised service housing on the south-east side.
export const solarDeck = 10.25
const rim = 11.09
const housing = [132.7, 152.7, 137.5, 170.2]
const hatches = [
  [129.73, 133.48],
  [129.72, 165.19],
]
// Raised centres of the two end walls. The side returns stop much lower.
export const northScreen = 12.61
const southScreen = 12.36
const caps = [
  // west, east, z, top
  [122.86, 126.4, 175.99, rim],
  [126.4, 136.46, 175.735, southScreen],
  [136.46, 140.47, 175.99, rim],
  [122.85, 126.34, 122.255, rim],
  [126.34, 136.4, 122.55, northScreen],
  [136.4, 140.46, 122.255, rim],
]

export function synchrotronHeight(x, z) {
  if (x < lowSeam) return stripY(x, z)
  if (z > 175.4 || z < 122.9) {
    for (const [l, r, v, y] of caps) {
      if (x >= l && x <= r && Math.abs(z - v) < 0.35) return y
    }
  }
  if (z > 176.36) return solarDeck
  if (z > 175.4) return rim
  if (x < 123.36 || x > 139.73 || z < 122.9) return rim
  const [l, t, r, d] = housing
  if (x >= l && x <= r && z >= t && z <= d) return 11.75
  for (const [u, v] of hatches) if (Math.abs(x - u) < 0.85 && Math.abs(z - v) < 1.04) return 11.03
  return solarDeck + 0.4
}

export function synchrotron(b, o, ground) {
  const main = { ...o, h: solarDeck - o.base }
  main.p = lowCover(b, main)
  const plaster = '#dfd4bd',
    cap = '#f0e7d2'
  // Cap each recessed centre separately. Do not span the returns with
  // the nominal building height, which would leave a high fin in flight.
  const run = caps[0][2] - caps[3][2]
  const mid = (caps[0][2] + caps[3][2]) / 2
  for (const [x, w] of [
    [123.09, 0.49],
    [140.12, 0.64],
  ]) {
    b.box(x, (rim - 0.088 + solarDeck) / 2, mid, w, rim - 0.088 - solarDeck, run - 0.56, plaster)
    b.box(x, rim - 0.044, mid, w + 0.045, 0.088, run - 0.68, cap)
  }
  for (const [l, r, v, y] of caps) {
    const h = y - 0.12 - solarDeck
    b.box((l + r) / 2, solarDeck + h / 2, v, r - l, h, 0.56, plaster)
    b.box((l + r) / 2, y - 0.06, v, r - l, 0.12, 0.68, cap)
  }
  // Fold the flashing against the taller wall along the rake.
  const lap = leanTop(lowSeam)
  b.box(lowSeam - 0.018, lap + 0.105, 142.83, 0.055, 0.225, 41.325, '#a48668')
  b.box(lowSeam - 0.09, lap - 0.01, 142.83, 0.165, 0.064, 41.32, '#9e7456')

  const [l, t, r, d] = housing
  b.box((l + r) / 2, 10.95, (t + d) / 2, r - l, 1.4, d - t, '#b8b5ae')
  b.box((l + r) / 2, 11.7, (t + d) / 2, r - l + 0.035, 0.1, d - t + 0.035, '#e8e6df')
  for (const [x, z] of hatches) {
    b.box(x, 10.55, z, 1.52, 0.6, 1.9, '#a9afa3')
    b.box(x, 10.935, z, 1.57, 0.17, 1.98, '#8cab9c')
    b.fine(() => {
      for (let i = -1; i <= 1; i++) b.box(x, 11.023, z + i * 0.48, 1.56, 0.02, 0.05, '#d6ddcc')
    })
  }
  westDoors(b, o.serviceDoors ?? serviceDoors(ground))
  return main
}

// Keep the two service doors and their lintels below the new rake.
export function serviceDoors(ground) {
  return [
    [115.36, 133.72],
    [115.65, 156.12],
  ]
    .map(([x, z]) => {
      const base = ground(x - 0.65, z)
      const height = Math.min(3.58, leanTop(x) - base - 0.64)
      return { x, z, base, height }
    })
    .filter(({ height }) => height >= 1)
}

// The loading hoods project beyond the survey wall. The underside is
// clear for a low flight. The shallow pilasters reach down to grade.
export function serviceProjection(o, x, z, bottom, top) {
  if (x >= 140.4 && x <= 140.9 && z >= 121.95 && z <= 176.31 && bottom < rim) {
    const wall = 140.53 + ((z - 176.31) * 0.07) / 54.36
    if (x <= wall + 0.32) return rim
  }
  if (x < 114.51 || x > 115.65 || !o.serviceDoors) return
  for (const door of o.serviceDoors) {
    const left = door.x - x
    const span = Math.abs(z - door.z)
    const cap = door.base + door.height
    if (left < 0 || left > 0.78 || span > 1.8 || bottom >= cap + 0.24) continue
    if (top > cap + 0.06) return cap + 0.24
    if (left < 0.253 && span < 1.56 && top > door.base) return cap
  }
}

function westDoors(b, doors) {
  for (const { x, z, base, height } of doors) {
    b.box(x - 0.045, base + height / 2, z, 0.16, height, 3.07, '#625b50')
    b.box(x - 0.155, base + height / 2, z, 0.09, height - 0.06, 2.76, '#a5a092')
    b.box(x - 0.33, base + height + 0.15, z, 0.72, 0.18, 3.4, '#82796a')
    b.fine(() => {
      for (let n = 1; n < 14; n++)
        b.box(x - 0.207, base + (height * n) / 14, z, 0.028, 0.025, 2.76, '#746e63')
    })
  }
}

// Breaks in the PV pattern leave space for two green hatches. Estimated
// module pitches and counts from the overhead view.
export const moduleWidth = 2.03,
  rowDepth = 1.19
const field = (start, i, j, rows, cols) => [
  124.05 + j * moduleWidth,
  start + i * rowDepth,
  124.05 + (j + cols) * moduleWidth,
  start + (i + rows) * rowDepth,
]
export const synchrotronPanels = [
  field(124.68, 0, 2, 3, 5),
  field(124.68, 3, 1, 3, 6),
  field(124.68, 6, 4, 3, 3),
  field(124.68, 9, 0, 14, 7),
  field(152.91, 0, 0, 9, 3),
  field(152.91, 9, 0, 1, 2),
  field(152.91, 11, 1, 1, 1),
  field(152.91, 12, 0, 3, 3),
  field(152.91, 15, 0, 2, 4),
  field(152.91, 17, 0, 1, 1),
  field(152.91, 17, 3, 1, 1),
]
