import { bounds, inside } from '../../engine/polygons'

// Planting beds 893 and 894 in the Facilities survey, west of Hameetman.
// Match all four limits so a neighboring contour can't pick up the style.
const contours = [
  { box: [107.42, 52.71, 111.38, 61.17], fringed: true },
  // The hydrant stands in this one. Restyle its plants without adding more.
  { box: [110.11, 62.32, 115.71, 65.63], fringed: false },
]
const crosswalk = [61, 62]
// Widest half-span of the shared sprig, per metre of its nominal height.
export const reach = 1.41
const spill = 0.2,
  smallest = 0.2

export function marketBeds(surfaces) {
  return contours.flatMap(({ box, fringed }) =>
    surfaces
      .filter(
        ([k, ring]) =>
          k === 'Planting beds' && bounds(ring).every((v, i) => Math.abs(v - box[i]) < 0.006),
      )
      .map(([, ring, ...holes]) => ({ box, fringed, ring, holes })),
  )
}

function contains({ box: [l, t, r, d], ring, holes }, x, z) {
  return (
    x >= l &&
    x <= r &&
    z >= t &&
    z <= d &&
    inside(ring, x, z) &&
    !holes.some((hole) => inside(hole, x, z))
  )
}

export function edgeDistance(ring, x, z) {
  return Math.min(
    ...ring.map(([a, c], i) => {
      const [A, C] = ring[(i + 1) % ring.length],
        u = A - a,
        v = C - c
      const t = Math.max(0, Math.min(1, ((x - a) * u + (z - c) * v) / (u * u + v * v || 1)))
      return Math.hypot(x - a - u * t, z - c - v * t)
    }),
  )
}

// West and east limits of the contour at one point along the walk.
function span(ring, z) {
  const xs = ring.flatMap(([a, c], i) => {
    const [A, C] = ring[(i + 1) % ring.length]
    return c > z === C > z ? [] : [a + ((A - a) * (z - c)) / (C - c)]
  })
  return [Math.min(...xs), Math.max(...xs)]
}

// Yellow-green blades around the edge and low, dark mounds in the middle.
// Species and exact colours are estimates.
const blade = (x, z) => ({
  tint: [
    1.42 + 0.15 * Math.sin(x * 7 + z * 5),
    1.91 + 0.24 * Math.sin(z * 9),
    0.58 + 0.1 * Math.cos(x * 5 + z * 3),
  ],
  rise: 1.71 + 0.29 * Math.sin(z * 4 + x),
})
const mound = (x, z) => ({
  tint: [
    0.56 + 0.08 * Math.sin(x * 5 + z * 3),
    0.71 + 0.08 * Math.cos(z * 7 + x),
    0.28 + 0.025 * Math.sin(x * 9),
  ],
  rise: 0.78,
})

// Shrink a plant that would reach over the path or into the crosswalk.
function fit(ring, [x, y, z, h, style]) {
  const [north, south] = crosswalk
  const clear = z < (north + south) / 2 ? north - z : z - south
  const size = Math.min(h, clear / reach, (edgeDistance(ring, x, z) + spill) / reach)
  return size < smallest ? null : [x, y, z, size, style]
}

function restyle({ ring }, [x, y, z, h]) {
  return fit(
    ring,
    edgeDistance(ring, x, z) < 0.6
      ? [x, y, z, 0.27 + 0.22 * (h - 0.33), blade(x, z)]
      : [x, y, z, 0.42 + 0.43 * (h - 0.33), mound(x, z)],
  )
}

// Overlapping blades follow the west edge, with a looser row on the east.
function fringe(bed, kept, ground, blocked) {
  const {
      ring,
      box: [, top],
    } = bed,
    spots = []
  for (let i = 0; top + 0.3 + i * 0.36 < crosswalk[0] - 0.3; i++) {
    const z = top + 0.3 + i * 0.36,
      [west, east] = span(ring, z)
    const h = 0.31 + 0.08 * Math.sin(i * 1.9),
      inset = h * reach - 0.1
    spots.push([west + inset, z, h])
    if (i % 5 === 1 && east - west > 1.6) spots.push([east - inset, z, h])
    // Preserve an irregular dark centre where the sparse seed grid has gaps.
    if (i % 3 === 2 && east - west > 1.84)
      spots.push([
        (west + east) / 2 + 0.125 * Math.sin(i),
        z,
        0.58 + 0.081 * Math.cos(i * 5.2),
        mound,
      ])
  }
  return spots
    .filter(
      ([x, z]) =>
        contains(bed, x, z) &&
        !blocked(x, z) &&
        kept.every(([u, , v]) => Math.hypot(x - u, z - v) >= 0.28),
    )
    .map(([x, z, h, species = blade]) =>
      fit(ring, [x, ground(x, z), z, h, { ...species(x, z), turn: (x * 3 + z * 2.4) % 6.28 }]),
    )
    .filter(Boolean)
}

function paint(ctx, beds, plants) {
  // Leave a trace of the tree shade already baked into the raster.
  ctx.fillStyle = '#6d4c35e6'
  for (const { ring, holes } of beds) {
    ctx.beginPath()
    for (const [start, ...rest] of [ring, ...holes]) {
      ctx.moveTo(...start)
      for (const point of rest) ctx.lineTo(...point)
    }
    ctx.fill('evenodd')
  }
  ctx.fillStyle = '#2a260f4a'
  for (const [x, , z, h] of plants) {
    ctx.beginPath()
    ctx.arc(x, z, h * 0.61, 0, Math.PI * 2)
    ctx.fill()
  }
}

// Seeded plants keep their place in each tile, even when hidden, so every
// other bed draws the same random numbers. Added plants go at the end.
export function plantMarket(tiles, surfaces, ground, ctx, blocked) {
  const beds = marketBeds(surfaces)
  if (!beds.length) return tiles
  const kept = []
  const result = { ...tiles }
  // Only these two 65 m tiles intersect the contours.
  for (const key of ['1,0', '1,1']) {
    if (!tiles[key]) continue
    result[key] = tiles[key].map((sample) => {
      const bed = sample && beds.find((bed) => contains(bed, sample[0], sample[2]))
      if (!bed) return sample
      const plant = restyle(bed, sample)
      if (plant) kept.push(plant)
      return plant
    })
  }
  const extra = beds
    .filter((bed) => bed.fringed)
    .flatMap((bed) => fringe(bed, kept, ground, blocked))
  for (const plant of extra) {
    const key = Math.floor(plant[0] / 65) + ',' + Math.floor(plant[2] / 65)
    ;(result[key] ??= []).push(plant)
  }
  paint(ctx, beds, [...kept, ...extra])
  return result
}

// Rotation, tint and vertical stretch of one sprig. Added plants carry their
// own values and must not advance the shared sequence.
export function plantLook(sample, rand) {
  const own = sample?.[4]
  if (own?.turn !== undefined) return own
  const turn = rand() * 6.28
  const tint = [0.83 + rand() * 0.36, 0.82 + rand() * 0.31, 0.71 + rand() * 0.69]
  return { turn, tint, rise: 1.22, ...own }
}
