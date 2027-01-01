import { hedge } from '../grounds/walkDetails'
// Downs–Lauritsen. Plan extents and paths from Facilities. Bay depths,
// window spacing and bridge levels estimated from October 2026 street views.
const stone = '#e6d4ae',
  panel = '#e7ddcc',
  bronze = '#8b775d',
  glass = '#223353'
const bridge = {
  west: 31.8,
  east: 43.1,
  z: 173.7,
  half: 1.94,
  bottom: 6.54,
  top: 11.36,
}
export const labTrees = [
  [55.5, 185, 3, 7.2],
  [69, 184, 3, 6.3],
  [78, 183, 3, 7],
  [87, 185, 3, 6.7],
  [99, 184, 3, 8],
  [109, 183, 3, 7.6],
]

export function downsObstacle(x, z, y, height, pad) {
  const { west, east, z: center, half, bottom, top } = bridge
  if (
    y !== undefined &&
    x > west &&
    x < east &&
    Math.abs(z - center) < half + pad &&
    y > bottom - 0.35 &&
    y < top + 0.25
  )
    return true
  if (x < 50 || x > 114 || z < 178 || z > 188 || height > 1.2) return false
  return (
    (x > 51.35 - pad &&
      x < 59.4 + pad &&
      z > 181.5 - pad &&
      z < 186.85 + pad) ||
    (x > 64.3 - pad && x < 112 + pad && Math.abs(z - 181) < pad + 0.06) ||
    labTrees.some(([u, v]) => Math.hypot(x - u, z - v) < 0.3 + pad)
  )
}

function connector(b) {
  const { west, east, z, half, bottom, top } = bridge
  const x = (east + west) / 2,
    w = east - west,
    h = top - bottom,
    mid = (top + bottom) / 2
  for(let i=0;i<8;i++)
    b.box(west+(i+.5)*w/8, mid, z, w/8, h, half * 2, glass)
  for (const y of [bottom, top])
    b.box(x, y, z, w, 0.17, half * 2 + 0.13, '#514d48')
  for (const s of [-1, 1]) {
    const face = z + s * (half + 0.025)
    for (let i = 0; i <= 8; i++)
      b.box(west + (i * w) / 8, mid, face, 0.046, h, 0.065, '#313b47')
    for (const y of [bottom + 1, top - 0.77])
      b.box(x, y, face, w, 0.042, 0.055, '#313b47')
  }
}

// The two mapped paths descend by different amounts toward California.
const approaches = [
  [49.3, 3.65, 4],
  [61.74, 4.18, 7],
]
export function downsSteps(b, ground) {
  for (const [x, w, n] of approaches) {
    const top = ground(x, 183.5) + 0.04
    const rise = (top - ground(x, 186.9)) / (n + 1)
    for (let j = 0; j < n; j++)
      b.tread(
        x,
        top - rise * j - 0.26,
        183.5 + (3.4 * (j + 0.5)) / n,
        w,
        0.52,
        3.4 / n + 0.002,
        '#cdc5ba',
      )
    for (const side of [-1, 1]) {
      const u = x + side * (w / 2 - 0.08)
      for (const j of [0, 0.5, 1])
        b.box(
          u,
          top + 0.37 - j * n * rise,
          183.5 + j * 3.4,
          0.05,
          1.06,
          0.05,
          '#46423d',
        )
      b.box(
        u,
        top + 0.9 - (n * rise) / 2,
        185.2,
        0.058,
        0.058,
        Math.hypot(3.4, n * rise),
        '#46423d',
        0,
        0,
        Math.atan((n * rise) / 3.4),
      )
    }
  }
}

export function downs(b, { base, h }, ground) {
  const center = 169.65
  b.box(79.28, base + h / 2 - 1, center, 72.56, h + 2, 15.1, stone)
  b.box(79.28, base + h, center, 72.64, 0.14, 15.19, panel)
  function ribbons(box, left, n, depth) {
    const width = n * 1.75, x = left + width / 2
    for (const y of [6.83, 11.2, 15.57]) {
      box(x, y, depth, width, 1.21, 0.07, bronze)
      for (const sign of [-1, 1])
        box(x, y + sign * 0.61, depth + .24, width + 0.23, 0.105, 0.66, stone)
      for (let i = 0; i < n; i++) {
        const u = left + i * 1.75
        box(u + 0.875, y, depth + .06, 1.52, 0.98, 0.1, glass)
        box(u + 0.875, y, depth + .12, 0.05, 0.98, 0.05, '#bbb6a7')
        box(u, y, depth + .23, 0.11, 1.18, 0.61, stone)
      }
      box(left + width, y, depth + .23, 0.11, 1.18, 0.61, stone)
    }
  }
  // Estimate end runs from the long-side module, clear of the west link.
  for (const side of [-1, 1]) {
    const end = side < 0 ? 43 : 115.56
    const box = (u, y, d, w, H, D, c) =>
      b.box(end + side * d, base + y, center + u, D, H, w, c)
    ribbons(box, -6.125, side < 0 ? 4 : 7, .045)
  }
  for (const s of [-1, 1]) {
    const box = (x, y, d, w, H, D, c) =>
      b.box(x, base + y, center + s * (7.55 + d), w, H, D, c)
    for (const y of [4.5, 8.87, 13.24, 17.61])
      box(79.28, y, 0.025, 72.56, 0.095, 0.09, '#b1a185')
    // Stagger the narrow raised ribs in the textured concrete piers.
    for (const [start, end] of [
      [43, 49],
      [70, 76],
      [106, 115.56],
    ]) {
      for (let i = 0; start + i * 0.24 < end - 0.09; i++) {
        for (let j = 0; j < 9; j++) {
          const t = (i * 7 + j * 13) % 11
          box(
            start + 0.1 + i * 0.24,
            0.4 + j * 1.96 + t * 0.075,
            0.043,
            0.105,
            0.62 + 0.104 * t,
            0.093,
            stone,
          )
        }
      }
    }
    for (const [left, n] of [
      [49, 12],
      [76, 17],
    ]) {
      const width = n * 1.75,
        x = left + width / 2
      box(x, (4.5 + h) / 2, 0.69, width, h - 4.5, 1.42, panel)
      box(x, 4.48, 0.76, width + 0.19, 0.23, 1.56, '#c2b599')
      for (let i = 1; i < n; i++)
        box(
          left + i * 1.75,
          (h + 4.5) / 2,
          1.406,
          0.018,
          h - 4.5,
          0.02,
          '#b4aa9a',
        )
      ribbons(box, left, n, 1.44)
    }
    for (const x of [49.35, 100.3]) {
      const floor = ground(x, center + s * 7.55) - base
      box(x, floor + 1.38, 0.065, 3.29, 2.76, 0.12, '#e3e0d7')
      for (const k of [-1, 1]) {
        box(x + k * 0.54, floor + 1.4, 0.14, 0.99, 2.49, 0.08, '#253039')
        box(x + k * 1.34, floor + 1.4, 0.14, 0.46, 2.49, 0.08, '#293b46')
        box(x + k * 0.14, floor + 1.14, 0.23, 0.046, 0.49, 0.08, bronze)
      }
      box(x, floor + 1.12, 0.2, 3.25, 0.047, 0.05, panel)
    }
  }
  connector(b)
  const rail = '#373737'
  for (let x = 65; x <= 111; x += 2) {
    const y = ground(x, 181)
    b.box(x, y + 0.43, 181, 0.047, 1.28, 0.055, rail)
    for (let j = 0; j < 5; j++)
      b.box(x, y + 0.24 + j * 0.2, 181, 2.03, 0.04, 0.04, rail)
  }
  for (const [x, w] of [
    [52.57, 2.44],
    [58.18, 2.44],
  ]) {
    const y = ground(x, 185)
    hedge(b, () => y + 1.03, x, 182.1, 0, 4.05, 0.58)
    b.box(x, y - 0.03, 184.18, w, 1.96, 5.34, '#c6bca9')
    b.box(x, y + 0.98, 184.18, w + 0.14, 0.16, 5.46, panel)
  }
}
