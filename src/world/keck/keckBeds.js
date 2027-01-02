import { rack } from '../grounds/walkDetails.js'

// Scored stone planter borders flanking the east entry of Keck (#078), after reference C45.

const WEST_X = 58
const DEPTH = 0.27
const PANEL = 1.1
const JOINT = 0.004
const GRADE = 0.031 // fall per metre toward +x (east)
const CAP = 0.05
const BURY = 0.09
const STONE = '#b7b4ab'
const COPING = '#d1d0ca'

// side: direction the wall extends from its front edge along z.
const BEDS = [
  {
    eastX: 66.84,
    frontZ: -77.25,
    side: -1,
    height: 0.69,
    walkZ: -74,
    returnX: 66.68,
    returnEndZ: -80.65,
  },
  {
    eastX: 66.7,
    frontZ: -65.56,
    side: 1,
    height: 0.48,
    walkZ: -68,
    returnX: 66.7 - DEPTH / 2,
    returnEndZ: -63,
  },
]

function frontPieces({ eastX, frontZ, side }) {
  const length = eastX - WEST_X
  const count = Math.round(length / PANEL)
  const w = (length - JOINT * (count - 1)) / count
  return Array.from({ length: count }, (_, i) => ({
    x: WEST_X + w / 2 + i * (w + JOINT),
    z: frontZ + (side * DEPTH) / 2,
    w,
    d: DEPTH,
  }))
}

// Starts at the back face of the front wall so the coping never overlaps.
function returnPiece({ frontZ, side, returnX, returnEndZ }) {
  const startZ = frontZ + side * DEPTH
  return { x: returnX, z: (startZ + returnEndZ) / 2, w: DEPTH, d: Math.abs(returnEndZ - startZ) }
}

function addPiece(b, { x, z, w, d }, bottom, top) {
  const bodyTop = top - CAP
  b.box(x, (bottom + bodyTop) / 2, z, w, bodyTop - bottom, d, STONE)
  b.box(x, top - CAP / 2, z, w, CAP, d, COPING)
  b.contacts.box(x, z, w, d, 0, bottom, top)
}

export function keckBeds(b, g) {
  for (const bed of BEDS) {
    const westTop = g(WEST_X, bed.walkZ) + bed.height
    const topAt = (x) => westTop - GRADE * (x - WEST_X)
    const bottomUnder = ({ x, w }) =>
      Math.min(g(x - w / 2, bed.walkZ), g(x + w / 2, bed.walkZ)) - BURY

    const fronts = frontPieces(bed)
    for (const piece of fronts) addPiece(b, piece, bottomUnder(piece), topAt(piece.x))

    const back = returnPiece(bed)
    addPiece(b, back, bottomUnder(back), topAt(fronts.at(-1).x))
  }
}

// C45 and the two near crowns of LA-B23. Trunks estimated from the
// walk view. Fixed spreads keep them off the wall and preserve the seed.
export function keckTrees(trees, shade) {
  for (const [x, z, h, spread] of [
    [64.2, -80.3, 12.52, 0.79],
    [63.6, -62.5, 10.62, 0.82],
  ]) {
    trees.push([x, z, 0, h, 0, 0, false, spread])
    shade(x, z, h * spread * 0.42, '#34291384', '#31261a38')
  }
}

// The south feet clear the stone by 12 cm. Use one contact for both
// uprights and the two rails, leaving gaps between consecutive racks.
export function keckRacks(b, g) {
  const z = -66.28
  for (let i = 0; i < 6; i++) {
    const x = 62 + i * 0.96,
      y = g(x, z)
    rack(b, g, x, z)
    b.contacts?.box(x, z, 0.062, 1.202, 0, y - 0.095, y + 0.821)
  }
}
