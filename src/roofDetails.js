import { firestoneBanks } from './flightLabPlan'
import { inside } from './geo'

// Low solar arrays visible in the campus aerial. Bounds in campus metres
// are estimates, not panel inventories. The last field is the deck offset
// where a roof changes level. See docs/exteriors.md for the comparisons.
export const arrays = {
  '016': [
    [110, -243, 154, -239],
    [111, -221, 157, -218],
    [120, -236, 140, -231],
    [129, -229, 141, -225],
  ],
  '021': [
    [-214, 144, -205, 159],
    [-208, 137, -202, 141],
  ],
  '022': [
    [-225, 465, -220, 481],
    [-226, 500, -221, 527, -5.25],
    [-215, 500, -210, 527, -5.25],
  ],
  '024': [[-162.4, 135, -159.2, 151]],
  '031': [
    [-61.5, 21, -57, 28],
    [-56, 20, -50, 29],
    [-61.5, 32, -50, 51],
  ],
  '033E': [
    [-63, 146, -52, 163],
    [-53, 152, -50, 163],
  ],
  '033W': [
    [-105, 144, -100, 163],
    [-100, 152, -92, 163],
    [-99, 145, -94, 149],
  ],
  '034': [[-87, 129, -69, 136]],
  '047': [
    [46, 165, 64, 175],
    [66, 165, 83, 175],
    [86, 165, 106, 175],
  ],
  '049': [
    [122, 125, 136, 155],
    [124, 158, 136, 171],
  ],
  '050': firestoneBanks,
  '095': [
    [91, -150, 105, -146],
    [94, -145, 108, -138],
    [106, -152, 113, -145],
  ],
}

export function panelBanks(o) {
  const rows = []
  for (const [l, t, r, d, dz = 0] of arrays[o.code] || []) {
    const n = Math.max(1, Math.round((d - t) / 1.24)),
      m = Math.max(1, Math.round((r - l) / 1.73))
    const w = (r - l) / m,
      h = (d - t) / n
    for (let i = 0; i < n; i++) {
      const z = t + (i + 0.5) * h
      for (let j = 0; j < m; j++) {
        const x = l + (j + 0.5) * w
        if (
          [-1, 1].every((u) =>
            [-1, 1].every((v) => {
              const a = x + u * w * 0.5,
                b = z + v * h * 0.5
              return inside(o.p, a, b) && !o.holes.some((hole) => inside(hole, a, b))
            }),
          )
        )
          rows.push({ x, z, w, h, y: (o.lab?.fields[0].deck ?? o.base + o.h) + dz, i, j })
      }
    }
  }
  return rows
}

export function roofDetails(b, o) {
  for (const { x, z, w, h, y, i, j } of panelBanks(o)) {
    // Rake each row to the south. The two blue half-modules share one back
    // plate even at flight altitude. The light frame between them is narrower
    // than a distant pixel, so only nearby views draw it. The plate is just
    // light enough to keep a faint grid farther off without sparkling.
    b.box(x, y + 0.265, z, w - 0.015, 0.077, h - 0.043, '#546a7b', 0, 0, 0.105)
    b.fine(() => {
      const W = (w - 0.015) / 2,
        H = (h - 0.043) / 2
      b.quad(
        [x - W, y + 0.313 + 0.105 * H, z - H],
        [x + W, y + 0.313 + 0.105 * H, z - H],
        [x + W, y + 0.313 - 0.105 * H, z + H],
        [x - W, y + 0.313 - 0.105 * H, z + H],
        '#a7b3b7',
      )
      // The north and south edges are what show from the ground.
      const low = y + 0.2263,
        high = y + 0.3037,
        rake = 0.105 * H,
        out = H + 0.006
      b.quad(
        [x - W, low - rake, z + out], [x + W, low - rake, z + out],
        [x + W, high - rake, z + out], [x - W, high - rake, z + out],
        '#a7b3b7',
      )
      b.quad(
        [x + W, low + rake, z - out], [x - W, low + rake, z - out],
        [x - W, high + rake, z - out], [x + W, high + rake, z - out],
        '#a7b3b7',
      )
    })
    const shade = (i + 3 * j) % 7 ? '#344859' : '#3b5060'
    for (const u of [-1, 1]) {
      const X = x + (u * (w - 0.09)) / 4,
        W = w / 4 - 0.031,
        H = h / 2 - 0.061
      b.quad(
        [X - W, y + 0.322 + 0.105 * H, z - H],
        [X + W, y + 0.322 + 0.105 * H, z - H],
        [X + W, y + 0.322 - 0.105 * H, z + H],
        [X - W, y + 0.322 - 0.105 * H, z + H],
        shade,
        0.94,
      )
    }
    if (j % 2 === 0) b.box(x, y + 0.11, z, w * 0.73, 0.23, 0.085, '#777b79')
  }

  // Braun has a broad, flat central membrane behind a sloping clay
  // perimeter. Moore has tile on the south wing only, beside the dish.
  const y = o.base + o.h
  if (o.code === '075') {
    const corners = [
      [-213.5, -77.2],
      [-179.6, -77.2],
      [-179.6, -8.7],
      [-213.5, -8.7],
    ]
    const inset = [
      [-206, -69.7],
      [-187, -69.7],
      [-187, -16.2],
      [-206, -16.2],
    ]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const edge = (k) => [corners[k][0], y + 0.17, corners[k][1]]
      const top = (k) => [inset[k][0], y + 1.13, inset[k][1]]
      b.quad(edge(i), edge(j), top(j), top(i), '#aa583a', 0.86)
      b.quad(top(i), top(j), [inset[j][0], y, inset[j][1]], [inset[i][0], y, inset[i][1]], '#bfa88e')
    }
  }
  if (o.code === '093') {
    for (const side of [-1, 1]) {
      const z = -219.94 + side * 7.04
      b.quad(
        [36.96, y + 0.27, z],
        [75.15, y + 0.27, z],
        [72, y + 1.91, -219.94],
        [40, y + 1.91, -219.94],
        '#a45235',
        0.85,
      )
      const a = side < 0 ? 36.96 : 75.15
      b.quad(
        [a, y + 0.27, -227],
        [a, y + 0.27, -212.9],
        [side < 0 ? 40 : 72, y + 1.91, -219.94],
        [a, y + 0.27, -227],
        '#ac5737',
      )
    }
    b.box(56, y + 1.91, -219.94, 32, 0.14, 0.19, '#be6f49')
  }
}
