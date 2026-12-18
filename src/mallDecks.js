// LA B23 returns, relative to the simulator's 231.98 m datum. The two
// canopies have almost identical levels. The folded walls below them have
// quite different footprints. Equipment envelopes are rounded estimates.
export const mallDeck = 14.78,
  underside = 14.22,
  soffit = 13.54,
  coping = 15.18,
  service = 5.24
export const panelRows = [
  -121.19, -104.85, -99.93, -85.07, -80.27, -75.38, -70.52, -65.63, -56.14, -51.39, -46.55, -41.64,
  -36.89,
]
export const panelX = 11.82,
  span = 24.88,
  panelPitch = 0.268,
  panelY = 15.948,
  chord = 3.53
export const bay = 7.31,
  entryZ = -94.37
// x, z, width, depth and highest solid surface, including the screen.
export const halls = {
  '076': {
    west: -71.15,
    east: -39.42,
    peak: 18.78,
    plants: [
      [-52.35, -105.44, 12.25, 24.0, 18.51],
      [-51.2, -88.42, 10.05, 10.04, 18.41],
      [-59.69, -91.46, 7.38, 8.32, 18.78],
      [-61.84, -61.3, 7.12, 11.23, 17.78],
      [-62.61, -45.12, 6.22, 3.1, 17.59],
      [-59.48, -79.24, 9.14, 3.8, 17.52],
    ],
  },
  '077': {
    west: -3.74,
    east: 27.21,
    peak: 18.55,
    plants: [
      [10.11, -93.11, 3.81, 4.61, 18.55],
      [7.98, -89.52, 7.86, 2.55, 17.11],
      [18.12, -93.31, 4.14, 3.76, 16.03],
      [9.04, -111.81, 8.36, 8.12, 15.82],
    ],
  },
}
export const north = -124.52,
  south = -32.98

export const pipeRuns = [
  [-66.45, -98.49, 38.54],
  [-64.95, -101.82, 29.1],
  [-43.78, -80.1, 79.53],
  [-66.06, -55.74, 30.55],
]
export const crossRuns = [
  [-54.9, -119.25, 22.85],
  [-61.7, -106.91, 7.93],
  [-60.12, -82.55, 13.74],
  [-54.55, -41.35, 22.93],
]

// The west service area is within the mapped ring from vertex 61 to
// 79. The upper storeys turn due south before the taper on the north.
export const serviceX = -66.46
export function aboveServiceWing(o, x, z) {
  return o.code === '076' && z < o.p[79][1] && (x < serviceX || (x <= o.p[61][0] && z < o.p[61][1]))
}
// Expand the mechanical plan once. Overlapping enclosures use the taller
// elevation. A nonzero pitch is a plane falling towards positive z.
const equipment = {
  '076': [
    ...halls['076'].plants,
    ...pipeRuns.map(([x, z, d]) => [x, z, 0.89, d, mallDeck + 1.375]),
    ...crossRuns.map(([x, z, w]) => [x, z, w, 0.836, mallDeck + 1.22]),
  ],
  '077': [
    ...halls['077'].plants,
    ...panelRows.map((z) => [panelX, z, span, chord, panelY + 0.073, Math.tan(panelPitch)]),
  ],
}

function edgeDistance({ west, east }, x, z) {
  return Math.min(x - west, east - x, z - north, south - z)
}

export function deckHeight(o, x, z, eye = Infinity) {
  if (eye < soffit && aboveServiceWing(o, x, z)) return service
  const edge = edgeDistance(o.mall, x, z)
  if (edge < 0) return service
  if (edge < 0.41) return coping
  let y = mallDeck
  for (const [u, v, w, d, top, pitch = 0] of equipment[o.code]) {
    if (Math.abs(u - x) <= w / 2 && Math.abs(v - z) <= d / 2) y = Math.max(y, top + pitch * (v - z))
  }
  return y
}
export function inSlab(o, x, z, y) {
  const { west, east } = o.mall
  return (
    y >= soffit &&
    x >= west &&
    x <= east &&
    z >= north &&
    z <= south &&
    y < deckHeight(o, x, z) + 0.45
  )
}

// Clip sightlines to the roof even outside the footprint used for
// pedestrians. Low views through the open air under an eave stay clear.
export function crossesHall(o, eye, dx, dy, dz, start, end) {
  if (eye.y + Math.max(0, dy) < soffit) return false
  const { west, east, peak } = o.mall
  let a = start,
    b = end
  function clip(p, q, low, high) {
    if (!q) return p >= low && p <= high
    const l = (low - p) / q,
      r = (high - p) / q
    a = Math.max(a, Math.min(l, r))
    b = Math.min(b, Math.max(l, r))
    return a < b
  }
  if (
    !clip(eye.x, dx, west, east) ||
    !clip(eye.z, dz, north, south) ||
    !clip(eye.y, dy, soffit, peak + 0.45)
  )
    return false
  if (eye.y + Math.min(a * dy, b * dy) < mallDeck + 0.45) return true
  const enter = a,
    exit = b
  // Limit this interval to the height of the coping. A straight segment
  // touches the perimeter if either endpoint lies outside the inset.
  if (
    clip(eye.y, dy, soffit, coping + 0.45) &&
    (edgeDistance(o.mall, eye.x + a * dx, eye.z + a * dz) < 0.41 ||
      edgeDistance(o.mall, eye.x + b * dx, eye.z + b * dz) < 0.41)
  )
    return true
  for (const [x, z, w, d, top, pitch = 0] of equipment[o.code]) {
    a = enter
    b = exit
    if (clip(eye.x, dx, x - w / 2, x + w / 2) && clip(eye.z, dz, z - d / 2, z + d / 2)) {
      const slope = dy + pitch * dz
      if (eye.y + pitch * (eye.z - z) + Math.min(a * slope, b * slope) < top + 0.45) return true
    }
  }
  return false
}
