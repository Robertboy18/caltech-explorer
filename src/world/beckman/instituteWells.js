import { inside } from '../../engine/polygons'

// LA B23 and the Facilities aerial show a stepped membrane deck set into
// each end of the Institute roof. Heights and outlines are campus metres.
export const wellDeck = 15.2
const outline = [
  [-24.8, 34.1],
  [24.8, 34.1],
  [24.8, 21.72],
  [12.42, 21.72],
  [6.2, 15.5],
  [-6.2, 15.5],
  [-12.42, 21.72],
  [-24.8, 21.72],
]
// Triangles between the eight corners, so no floor edge splits a return.
const faces = [
  [0, 1, 3],
  [0, 3, 6],
  [0, 6, 7],
  [1, 2, 3],
  [3, 4, 5],
  [3, 5, 6],
]

// Turn the north end through 180 degrees to keep the same winding.
export const instituteWells = [-1, 1].map((end) =>
  outline.map(([u, v]) => [-131 + end * u, -166.11 + end * v]),
)

// Plan sizes and lid heights are estimated from the aerial.
export const housings = [
  { x: -141, z: -192, w: 4.2, d: 4.4, top: 16.85 },
  { x: -131, z: -192, w: 3, d: 3.8, top: 16.45 },
  { x: -120, z: -192, w: 4.8, d: 4.6, top: 17.05 },
  { x: -141, z: -140, w: 4.6, d: 4.2, top: 16.7 },
  { x: -131, z: -140, w: 2.8, d: 3.6, top: 16.4 },
  { x: -120, z: -140, w: 4.4, d: 4.8, top: 16.95 },
]

// Cut the roof sheet only. The courtyard rings also build walls and contacts.
export const roofCuts = (holes) => [...instituteWells, ...holes]

export function wellHeight(x, z) {
  if (!instituteWells.some((ring) => inside(ring, x, z))) return
  const unit = housings.find(
    (o) => Math.abs(x - o.x) <= o.w / 2 && Math.abs(z - o.z) <= o.d / 2,
  )
  return unit?.top ?? wellDeck
}

// Outlines a sightline has to split at: the walls and the lid edges.
export const wellSections = [
  ...instituteWells,
  ...housings.map(({ x, z, w, d }) =>
    [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2]]),
]

const nearEdge = (ring, x, z, pad) => ring.some(([a, c], i) => {
  const [A, C] = ring[(i + 1) % ring.length], u = A - a, v = C - c
  const t = Math.max(0, Math.min(1, ((x - a) * u + (z - c) * v) / (u * u + v * v)))
  return Math.hypot(x - a - t * u, z - c - t * v) <= pad
})

// A thin margin inside the walls and around the lids, so a flyer cannot
// settle against a face. The rim is the flight height of the roof around.
export function wellContact(x, z, bottom, top, rim, pad = .12) {
  const ring = instituteWells.find((ring) => inside(ring, x, z))
  if (!ring || top <= wellDeck) return
  if (bottom < rim + .45 && nearEdge(ring, x, z, pad)) return rim
  const unit = housings.find(
    (o) => Math.abs(x - o.x) <= o.w / 2 + pad && Math.abs(z - o.z) <= o.d / 2 + pad,
  )
  if (unit && bottom < unit.top + .45) return unit.top
}

export function roofWells(b, top, membrane) {
  for (const ring of instituteWells) {
    for (const face of faces)
      for (const i of face) b.vertex(ring[i][0], wellDeck, ring[i][1], membrane)
    // Each return faces into the well and shares its head with the roof cut.
    ring.forEach(([x, z], i) => {
      const [X, Z] = ring[(i + 1) % ring.length]
      b.quad([X, wellDeck, Z], [x, wellDeck, z], [x, top, z], [X, top, Z], '#eee8db')
    })
  }
}

export function wellHousings(b) {
  for (const { x, z, w, d, top } of housings) {
    // Sink the base below the membrane and lap the lid to avoid shared planes.
    const foot = wellDeck - 0.03,
      head = top - 0.05
    b.box(x, (foot + head) / 2, z, w - 0.12, head - foot, d - 0.12, '#cec7b6')
    b.box(x, top - 0.06, z, w, 0.12, d, '#dcd9cf')
  }
}
