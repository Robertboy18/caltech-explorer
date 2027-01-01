// Athenaeum west pavilion, facing the dining terrace. The openings along the
// west wall follow C31 frames 631-636 (2024). The pavement level, joinery
// sections and lamp sizes are estimates.
const WEST = 307.705,
  SOUTH = 62.83,
  PAVEMENT = -0.81
// Everything is set into the wall behind and a little below the pavement.
const EMBED = 0.03,
  FOOT = -0.03
// Heights above the pavement. BURIED ends out of sight inside the fascia.
const BASE = 0.22,
  SILL = 0.94,
  HEAD = 2.85,
  FASCIA = 3.11,
  BURIED = 3.13
// The exposed fascia continues past the turn to the end of the kitchen.
const RETURN_END = 320.59

export const pavilionColors = {
  base: '#e6dac1',
  pier: '#f1e7d1',
  trim: '#fcf3dc',
  green: '#263d31',
  leafGlass: '#304047',
  glass: '#384b51',
  iron: '#272f2c',
  glow: '#ffd696',
}
const { base, pier, trim, green, leafGlass, glass, iron, glow } = pavilionColors

const doorway = [55.4, 58.83],
  leaves = [56.135, 58.185]
const windows = [
  [49.43, 51.5],
  [52.24, 54.6],
  [59.57, 62.09],
]
const southWindow = [308.08, 310.53]
const piers = [51.87, 55, 59.2, 62.46]

// The exposed fascia turns in front of the mapped kitchen. Keep a real
// edge at both returns even where the wall is set forward of the shell.
export function pavilionWalls(box) {
  const bottom = PAVEMENT + FOOT,
    top = PAVEMENT + FASCIA + 0.81
  const north = 49.07,
    west = WEST - 0.15,
    south = SOUTH + 0.15
  box((west + WEST + EMBED) / 2, (north + south) / 2, 0.15 + EMBED, south - north, 0, bottom, top)
  box(
    (west + RETURN_END) / 2,
    (south + SOUTH - EMBED) / 2,
    RETURN_END - west,
    0.15 + EMBED,
    0,
    bottom,
    top,
  )
}

export function terracePavilion(b) {
  if (b.contacts) pavilionWalls(b.contacts.box)
  const box = (x, z, low, high, w, d, color, yaw = 0) =>
    b.box(x, PAVEMENT + (low + high) / 2, z, w, high - low, d, color, yaw)
  const cyl = (x, z, low, high, r, color) =>
    b.cyl(x, PAVEMENT + (low + high) / 2, z, r, high - low, color)
  // Slabs on each wall, from a to c along it and standing out by `front`.
  const west = (a, c, low, high, front, color) =>
    box(WEST + (EMBED - front) / 2, (a + c) / 2, low, high, front + EMBED, c - a, color)
  const south = (a, c, low, high, front, color) =>
    box((a + c) / 2, SOUTH + (front - EMBED) / 2, low, high, c - a, front + EMBED, color)
  // West slabs fill the corner and the south ones butt against them.
  const wrap = (start, low, high, front, color) => {
    west(start, SOUTH + front, low, high, front, color)
    south(WEST + EMBED, RETURN_END, low, high, front, color)
  }

  west(49.12, leaves[0], FOOT, BASE, 0.15, base)
  wrap(leaves[1], FOOT, BASE, 0.15, base)
  wrap(49.07, FASCIA, FASCIA + 0.22, 0.22, trim)
  wrap(49.05, FASCIA + 0.2, FASCIA + 0.81, 0.13, trim)

  // Flat pale wall between the openings.
  for (const [a, c] of [
    [49.13, 49.43],
    [51.5, 52.24],
    [54.6, 55.4],
    [58.83, 59.57],
  ])
    west(a, c, FOOT, BURIED, 0.07, pier)
  west(62.09, SOUTH + 0.07, FOOT, BURIED, 0.07, pier)
  south(WEST + EMBED, southWindow[0], FOOT, BURIED, 0.07, pier)
  south(southWindow[1], RETURN_END, FOOT, BURIED, 0.07, pier)

  for (const [a, c] of windows) {
    frame(west, a, c)
    light(west, a + 0.06, c - 0.06, 2)
  }
  frame(south, ...southWindow)
  light(south, southWindow[0] + 0.06, southWindow[1] - 0.06, 2)
  doors(west)
  for (const z of piers) {
    // The film resolves two shallow diamond patterns per flat pier.
    // Keep the small reveals out of the distance mesh.
    b.fine?.(() => {
      const point = (u, v) => [WEST - 0.083, PAVEMENT + v, z + u]
      for (const low of [0.257, 1.648]) {
        const half = 0.692
        for (const side of [-1, 1]) {
          const u = side * 0.31,
            gap = 0.018
          for (const t of [0, 1]) {
            const y = low + 2 * half * t,
              v = low + half
            b.quad(
              point(0, y),
              point(u, v),
              point(u - side * gap, v),
              point(0, y + (1 - 2 * t) * 0.034),
              '#a29a87',
            )
          }
        }
      }
    })
    lamp(box, cyl, z)
  }
}

// Dark green joinery around one opening, with a solid apron under the sill.
function frame(wall, a, c) {
  wall(a - 0.01, c + 0.01, FOOT, BURIED, 0.05, green)
  wall(a + 0.01, c - 0.01, HEAD, HEAD + 0.06, 0.11, green)
  wall(a, a + 0.06, FOOT, BURIED, 0.105, green)
  wall(c - 0.06, c, FOOT, BURIED, 0.105, green)
}

function light(wall, a, c, bars = 0) {
  wall(a, c, SILL, HEAD, 0.07, glass)
  wall(a - 0.05, c + 0.05, SILL - 0.06, SILL, 0.125, green)
  for (let i = 1; i <= bars; i++) {
    const u = a + ((c - a) * i) / (bars + 1)
    wall(u - 0.0225, u + 0.0225, SILL - 0.02, HEAD + 0.02, 0.09, green)
  }
}

// Paired leaves reaching the pavement, with a fixed sidelight on each side.
function doors(wall) {
  const [a, c] = doorway,
    [l, r] = leaves,
    middle = (l + r) / 2
  frame(wall, a, c)
  light(wall, a + 0.06, l - 0.075)
  light(wall, r + 0.075, c - 0.06)
  wall(l - 0.075, l - 0.005, FOOT, BURIED, 0.13, green)
  wall(r + 0.005, r + 0.075, FOOT, BURIED, 0.13, green)
  for (const [u, v] of [
    [l, middle - 0.005],
    [middle + 0.005, r],
  ]) {
    wall(u, v, FOOT, HEAD - 0.01, 0.08, green)
    wall(u + 0.15, v - 0.15, 0.3, 2.68, 0.1, leafGlass)
    wall(u + 0.02, v - 0.02, 0.92, 1, 0.12, green)
  }
  for (const s of [-1, 1]) {
    const u = middle + s * 0.075
    wall(u - 0.02, u + 0.02, 1.06, 1.42, 0.15, iron)
  }
}

// Bell shade hung from a short arm, clear of heads on the terrace.
function lamp(box, cyl, z) {
  const x = WEST - 0.4
  box(WEST - 0.084, z, 2.58, 2.78, 0.047, 0.1, iron)
  box(WEST - 0.245, z, 2.66, 2.7, 0.316, 0.04, iron)
  cyl(x, z, 2.55, 2.68, 0.025, iron)
  cyl(x, z, 2.5, 2.57, 0.055, iron)
  cyl(x, z, 2.43, 2.51, 0.085, iron)
  cyl(x, z, 2.36, 2.44, 0.13, iron)
  cyl(x, z, 2.345, 2.375, 0.09, glow)
}
