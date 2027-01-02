import { lowDeck } from './brownePlan'

const bronze = '#322e2b',
  cap = '#e2cdb2',
  fascia = '#b6957f',
  joint = '#dfbfa0',
  soffit = '#ecdac4',
  conduit = '#ac8a74',
  enamel = '#e4e2d8'

// West return in the 2024 film, fitted to the B23 roof. Bounds use the same
// coordinates as browneWest, with heights above the west terrace.
export const returnRoof = {
  minX: 156.71,
  maxX: 159.82,
  minY: 3.35,
  maxY: lowDeck,
  minZ: 19.53,
  maxZ: 25.55,
}
// Slightly below the main deck, since the lip tucks 1 cm into its south wall.
export const returnLip = {
  minX: 159.82,
  maxX: 170.31,
  minY: 3.35,
  maxY: 4.25,
  minZ: 25.05,
  maxZ: 25.91,
}
export const returnCondenser = {
  minX: 159.355,
  maxX: 159.795,
  minY: 0.18,
  maxY: 0.76,
  minZ: 22.765,
  maxZ: 23.715,
}

const span = (b, x0, x1, y0, y1, z0, z1, color) =>
  b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, color)

// Layers meet at their edges instead of overlapping, so no faces coincide.
function eave(b) {
  const { minX, maxX, minY, maxY, minZ, maxZ } = returnRoof
  const west = minX + 0.04,
    south = maxZ - 0.03
  span(b, minX, maxX, maxY - 0.07, maxY, minZ, maxZ, cap)
  span(b, minX + 0.015, maxX, maxY - 0.12, maxY - 0.07, minZ, maxZ - 0.015, bronze)
  span(b, west, west + 0.15, minY, maxY - 0.12, minZ, south - 0.15, fascia)
  span(b, west, maxX, minY, maxY - 0.12, south - 0.15, south, fascia)
  span(b, west + 0.15, maxX, 3.4, 3.5, minZ, south - 0.15, soffit)
  // Continue the 2.341 m joint spacing from the west front.
  for (const z of [21.805, 24.146])
    span(b, west - 0.015, west + 0.02, minY + 0.02, maxY - 0.14, z - 0.019, z + 0.019, joint)
  for (const z of [20.8, 22.5, 24.2]) {
    b.cyl(158.3, 3.405, z, 0.105, 0.03, bronze)
    b.cyl(158.3, 3.395, z, 0.075, 0.03, '#ffe4a8')
  }
}

// The full fascia depth also closes the exposed end of the west eave.
function southLip(b) {
  const { minX, maxX, minY, maxY, minZ, maxZ } = returnLip
  const face = maxZ - 0.04
  span(b, minX, maxX, maxY - 0.07, maxY, minZ, maxZ, cap)
  span(b, minX, maxX, maxY - 0.12, maxY - 0.07, minZ, maxZ - 0.015, bronze)
  span(b, minX, maxX, minY, maxY - 0.12, face - 0.15, face, fascia)
  span(b, minX, maxX, 3.4, maxY - 0.12, minZ, face - 0.15, soffit)
}

// Positions along the wall are estimates. Backs are set 1 cm into the wall.
function services(b) {
  const back = returnRoof.maxX + 0.01
  span(b, 159.77, back, 2.578, 2.622, 19.62, 24.9, conduit)
  for (const z of [19.644, 24.876])
    span(b, 159.773, back, 2.622, 3.41, z - 0.022, z + 0.022, conduit)
  span(b, 159.77, back, 1.6, 2.578, 22.178, 22.222, conduit)
  span(b, 159.7, back, 1.15, 1.6, 22.03, 22.37, '#b9ab98')
}

function condenser(b) {
  const { minX, maxX, minY, maxY, minZ, maxZ } = returnCondenser
  span(b, minX + 0.03, maxX, minY, maxY, minZ, maxZ, enamel)
  // The feet reach just below the gravel.
  for (const z of [minZ + 0.16, maxZ - 0.16])
    span(b, minX + 0.07, maxX - 0.04, -0.05, minY, z - 0.04, z + 0.04, bronze)

  const y = (minY + maxY) / 2,
    z = (minZ + maxZ) / 2 - 0.12,
    r = 0.24
  const rim = (i) => {
    const angle = (i * Math.PI) / 8
    return [minX + 0.01, y + r * Math.sin(angle), z + r * Math.cos(angle)]
  }
  for (let i = 0; i < 16; i += 2)
    b.quad([minX + 0.01, y, z], rim(i), rim(i + 1), rim(i + 2), '#3b3d3c')
  b.fine(() => {
    for (const v of [-0.16, -0.08, 0, 0.08, 0.16]) {
      const half = Math.sqrt(r * r - v * v)
      span(b, minX, minX + 0.012, y + v - 0.006, y + v + 0.006, z - half, z + half, enamel)
    }
  })
}

export function returnContacts(contacts) {
  for (const { minX, maxX, minZ, maxZ, minY, maxY } of [returnRoof, returnLip, returnCondenser])
    contacts.box((minX + maxX) / 2, (minZ + maxZ) / 2, maxX - minX, maxZ - minZ, 0, minY, maxY)
}

export function browneReturn(b) {
  if (b.contacts) returnContacts(b.contacts)
  eave(b)
  southLip(b)
  services(b)
  condenser(b)
}
