import {
  pilasters,
  lindeFront,
  lindeFace,
  lindeNorth,
  lindeSouth,
  lindeAxis,
  lindeSill,
  porchTop,
} from '../bridge/bridgePlan'

// West entrance of Linde Hall 037 on the projecting stone front, x=-18.69,
// z=143.18 to 149.20. u runs south and y starts at the portal base.
// Proportions are estimates; the stone mass behind belongs to the caller.
const center = 2.98,
  edge = 6.02,
  top = 5.6
const leaf = 0.82,
  doorHead = 2.3,
  transomHead = 3.15,
  lanternOffset = 1.75,
  lanternY = 3.68
const limestone = '#e3d5bd',
  cream = '#f2e7d1',
  shadow = '#c4b298'
const wood = '#2c211d',
  glass = '#27353c',
  gleam = '#566a72'
const iron = '#2d2a29',
  lamp = '#d9bd82'

function doors(plane, box) {
  for (const side of [-1, 1]) {
    const u = center + (side * leaf) / 2
    box(u, doorHead / 2, leaf, doorHead, 0.03, 0.06, wood)
    plane(u - 0.31, 0.3, 0.62, 1.84, 0.065, glass)
    plane(u - 0.22, 0.42, 0.045, 1.6, 0.068, gleam)
    box(u, 1.22, 0.66, 0.035, 0.072, 0.02, iron)
    box(center + side * 0.09, 1.08, 0.025, 0.38, 0.09, 0.05, '#a98d57')

    const y = (doorHead + transomHead) / 2
    box(u, y, leaf, transomHead - doorHead, 0.03, 0.06, wood)
    plane(u - 0.33, doorHead + 0.09, 0.66, 0.67, 0.065, glass)
    box(u, y, 0.025, 0.67, 0.072, 0.02, iron)
  }
}

function surround(box) {
  // Jambs, stepped architrave and the plain slab reserved for lettering.
  for (const side of [-1, 1]) {
    const u = center + side * (leaf + 0.11)
    box(u, transomHead / 2, 0.22, transomHead, 0.08, 0.16, limestone)
    box(u - side * 0.085, transomHead / 2, 0.05, transomHead, 0.095, 0.19, shadow)
    box(u, 0.15, 0.28, 0.3, 0.11, 0.22, shadow)
  }
  box(center, transomHead + 0.09, 2.08, 0.18, 0.09, 0.18, limestone)
  box(center, transomHead + 0.21, 2.26, 0.06, 0.12, 0.24, cream)
  box(center, 4.02, 2.7, 1.1, 0.03, 0.06, cream)
  box(edge / 2, top - 0.09, edge, 0.18, 0.09, 0.18, limestone)
  box(edge / 2, top - 0.21, edge, 0.06, 0.05, 0.1, shadow)
}

function lantern(box, u) {
  box(u, lanternY, 0.08, 0.72, 0.015, 0.03, iron)
  box(u, lanternY + 0.4, 0.03, 0.03, 0.16, 0.32, iron)
  box(u, lanternY, 0.17, 0.52, 0.3, 0.17, lamp)
  for (const side of [-1, 1])
    for (const out of [0.205, 0.395]) box(u + side * 0.095, lanternY, 0.022, 0.58, out, 0.022, iron)
  for (const side of [-1, 1]) {
    box(u, lanternY + side * 0.3, 0.26, 0.045, 0.3, 0.25, iron)
    box(u, lanternY + side * 0.355, 0.15, 0.07, 0.3, 0.14, iron)
    box(u, lanternY + side * 0.43, 0.035, 0.08, 0.3, 0.035, iron)
  }
}

// A scrolled stone console, built as three widening steps and two curls.
function scroll(box, u) {
  for (const [y, w, h, depth, color] of [
    [4.34, 0.18, 0.14, 0.1, shadow],
    [4.49, 0.24, 0.16, 0.18, limestone],
    [4.66, 0.38, 0.18, 0.28, cream],
  ])
    box(u, y, w, h, depth / 2, depth, color)
  for (const side of [-1, 1]) box(u + side * 0.14, 4.52, 0.08, 0.1, 0.11, 0.22, shadow)
}

export function lindePortal(plane, box) {
  doors(plane, box)
  surround(box)
  for (const side of [-1, 1]) {
    const u = center + side * lanternOffset
    lantern(box, u)
    scroll(box, u)
  }
}

// The GIS outline follows the jambs around the doors. The upper wall
// runs straight behind them, as seen in the two approaches from the west.
export function lindeDeck(p) {
  return [...p.slice(0, 8), [lindeFront, p[8][1]], [lindeFront, p[28][1]], ...p.slice(29)]
}

export function lindeWest(b, o) {
  const y = o.base + o.h,
    start = 127.23,
    end = 166.4,
    mid = (start + end) / 2
  const wall = '#e8ddca',
    cut = '#c3b49f',
    glint = '#93a9aa',
    bronze = '#2e2e28'
  function plane(x, low, z, w, h, color) {
    b.quad(
      [x, low, z],
      [x, low, z + w],
      [x, low + h, z + w],
      [x, low + h, z],
      color,
      0.83,
      color === glass ? 0.42 : undefined,
    )
  }
  function trim(z, v, w, h, out, d, color) {
    b.box(lindeFront - out, v, z, d, h, w, color)
  }
  // Recessed fields bounded by pilasters with crowned shields. The centre
  // pane behind the porch is visible above the low stone parapet.
  plane(lindeFront, -3, start, end - start, y + 3, wall)
  // Meet the surveyed north corner at -17.03 behind the first pilaster.
  b.box(-17.022, (y - 3) / 2, start + 0.058, 0.146, y + 3, 0.12, wall)
  trim(mid, y - 0.61, end - start, 0.16, 0.11, 0.25, cut)
  for (let j = -3; j <= 3; j++) {
    const z = lindeAxis + j * 5.26
    const single = Math.abs(j) === 3,
      w = single ? 0.89 : 2.21
    for (const v of [1.57, 5.25, 11.53]) {
      if (j === 0 && v < 6) continue
      trim(z, v, 4.13, 0.078, 0.052, 0.13, cut)
      trim(z, v + 0.071, 4.13, 0.066, 0.071, 0.16, limestone)
    }
    for (const [v, h] of [
      [2.43, 1.95],
      [5.75, 1.53],
      [9.06, 1.53],
    ]) {
      if (j === 0 && v < 3) continue
      const low = j === 0 ? Math.max(porchTop, v) : v
      const H = h + v - low
      trim(z, low + H / 2, w + 0.12, H + 0.12, 0.021, 0.047, bronze)
      plane(lindeFront - 0.055, low, z - w / 2, w, H, glint)
      trim(z, low + H * 0.81, w, 0.055, 0.083, 0.043, bronze)
      trim(z, low - 0.092, w + 0.25, 0.09, 0.087, 0.18, limestone)
      if (!single) trim(z, low + H / 2, 0.135, H, 0.084, 0.04, bronze)
      for (const s of single ? [0] : [-1, 1])
        trim(z + s * w * 0.25, low + H / 2, 0.041, H, 0.084, 0.04, bronze)
    }
  }
  for (const z of pilasters) {
    trim(z, y / 2 - 0.3, 1.08, y + 0.6, 0.1, 0.24, wall)
    trim(z, y - 0.54, 1.19, 0.145, 0.18, 0.3, limestone)
    for (const s of [-1, 1])
      b.box(
        lindeFront - 0.28,
        y - 0.28,
        z + 0.254 * s,
        0.26,
        0.174,
        0.657,
        limestone,
        Math.PI / 2,
        -s * 0.46,
      )
    trim(z, y - 0.96, 0.51, 0.5, 0.25, 0.114, limestone)
    b.box(lindeFront - 0.248, y - 1.19, z, 0.13, 0.39, 0.39, limestone, Math.PI / 2, Math.PI / 4)
    trim(z, y - 1, 0.23, 0.13, 0.318, 0.041, cut)
  }
  const depth = lindeFront - lindeFace,
    center = (lindeNorth + lindeSouth) / 2
  b.box(lindeFace + depth / 2, (porchTop - 1) / 2, center, depth, porchTop + 1, edge, '#d6cabc')
  b.box(lindeFace + depth / 2, porchTop - 0.089, center, depth + 0.22, 0.178, edge + 0.22, shadow)
  for (const u of [0.17, edge - 0.17]) {
    b.box(lindeFace - 0.04, 2.69, lindeNorth + u, 0.116, 5.48, 0.32, limestone)
    b.box(lindeFace - 0.062, 5.39, lindeNorth + u, 0.187, 0.14, 0.5, cream)
  }
  lindePortal(
    (u, v, w, h, s, color) => plane(lindeFace - s, lindeSill + v, lindeNorth + u, w, h, color),
    (u, v, w, h, s, d, color) =>
      b.box(lindeFace - s, lindeSill + v, lindeNorth + u, d, h, w, color),
  )
}
