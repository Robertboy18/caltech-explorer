// Rooftop equipment above the southern roof of Charles Arms (#025), from survey
// B23. Absolute metres. The roof slab, walls, parapet and stairs live elsewhere.
//
// Bounds and top heights are fitted to the survey. Slab thicknesses,
// supports, insets and colours are estimates.

export const southDeck = 10.23
// Parts run slightly into whatever they meet, so no two faces share a plane.
const BITE = 0.05

const PALE = 0xdcd9d0
const SIDE = 0xbdbab1
const RIB = 0xaaa79e
const STEEL = 0x8d908f

// `posts` gives the outer post faces in plan. The overhead slab reaches north
// over the taller rear wing (z < 127.36), so its posts stay south of z 127.6.
const CAPPED = {
  x0: -125.4,
  x1: -121.9,
  z0: 129.1,
  z1: 135.5,
  top: 13.13,
  thick: 0.18,
  hex: PALE,
  body: { inset: 0.25, bottom: 10.75, ribs: 5, ribWidth: 0.12, ribProud: 0.07 },
  posts: { x0: -124.95, x1: -122.35, z0: 129.6, z1: 135, nx: 2, nz: 3, size: 0.24 },
}
const STRIP = {
  x0: -130,
  x1: -126,
  z0: 130.15,
  z1: 131.55,
  top: 12.89,
  thick: 0.12,
  hex: PALE,
  posts: { x0: -129.8, x1: -126.2, z0: 130.3, z1: 131.4, nx: 3, nz: 2, size: 0.1 },
}
const OVERHEAD = {
  x0: -126.2,
  x1: -120.98,
  z0: 126.97,
  z1: 128.6,
  top: 16.2,
  thick: 0.18,
  hex: PALE,
  posts: { x0: -126.1, x1: -121.12, z0: 127.65, z1: 128.52, nx: 4, nz: 2, size: 0.12 },
}
const GROUPS = [CAPPED, STRIP, OVERHEAD]

export const crownPanels = GROUPS.map(({ x0, x1, z0, z1, top }) => [x0, x1, z0, z1, top])
export const armsCrownPeak = Math.max(...GROUPS.map((g) => g.top))

/** Top of the equipment at (x, z), or null where there is none. */
export function armsCrownHeight(x, z) {
  const group = GROUPS.find((g) => x >= g.x0 && x <= g.x1 && z >= g.z0 && z <= g.z1)
  return group ? group.top : null
}

// Box from its extents rather than its centre.
function span(b, x0, x1, y0, y1, z0, z1, hex) {
  b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, hex)
}

// Near edges of `n` parts of width `size`, evenly spaced between two outer faces.
const spaced = (from, to, n, size) =>
  Array.from({ length: n }, (_, i) => from + ((to - from - size) * i) / (n - 1))

function drawPosts(b, { x0, x1, z0, z1, nx, nz, size }, underside) {
  for (const x of spaced(x0, x1, nx, size)) {
    for (const z of spaced(z0, z1, nz, size)) {
      span(b, x, x + size, southDeck - BITE, underside + BITE, z, z + size, STEEL)
    }
  }
}

// Inset sides under the pale cap, with upright ribs on the south face only.
function drawBody(b, group) {
  const { inset, bottom, ribs, ribWidth, ribProud } = group.body
  const x0 = group.x0 + inset
  const x1 = group.x1 - inset
  const south = group.z1 - inset
  const underCap = group.top - group.thick
  span(b, x0, x1, bottom, underCap + BITE, group.z0 + inset, south, SIDE)
  for (const x of spaced(x0 + inset, x1 - inset, ribs, ribWidth)) {
    span(
      b,
      x,
      x + ribWidth,
      bottom + BITE,
      underCap + BITE / 2,
      south - BITE,
      south + ribProud,
      RIB,
    )
  }
}

export function armsCrown(b) {
  for (const group of GROUPS) {
    const underside = group.top - group.thick
    span(b, group.x0, group.x1, underside, group.top, group.z0, group.z1, group.hex)
    if (group.body) drawBody(b, group)
    drawPosts(b, group.posts, group.body ? group.body.bottom : underside)
  }
}
