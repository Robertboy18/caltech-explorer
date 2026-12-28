import {
  spaldingRim as rim,
  northStep as north,
  middleStep as middle,
  southStep as south,
  spaldingTiers,
  eave,
} from './spaldingPlan'

// Each rectangle is a contiguous field on the Facilities orthophoto.
// The narrow return and short stop rows leave the maintenance cuts open.
// [support, west, north, east, south, columns, rows]. Tilt is estimated.
const fields = [
  [rim, -212.46, 222.47, -202.21, 228.22, 5, 5],
  [rim, -212.46, 228.22, -208.36, 230.53, 2, 2],
  [rim, -212.33, 233.44, -204.19, 237.02, 4, 3],
  [rim, -208.23, 232.32, -204.19, 233.44, 2, 1],
  [rim, -212.59, 242.9, -194.27, 245.22, 9, 2],
  [rim, -204.39, 240.59, -194.41, 242.9, 5, 2],
  [rim, -200.36, 238.41, -196.32, 240.59, 2, 2],
  [north, -189.38, 223.59, -173.11, 225.97, 8, 2],
  [north, -189.38, 225.97, -177.21, 229.41, 6, 3],
  [north, -175.09, 225.97, -173.11, 229.41, 1, 3],
  [middle, -199.43, 231.99, -173.04, 235.5, 13, 3],
  [middle, -189.31, 230.87, -173.04, 231.99, 8, 1],
  [middle, -189.31, 235.5, -181.18, 236.62, 4, 1],
  [south, -192.82, 238.41, -180.51, 240.65, 6, 2],
  [rim, -164.11, 223.46, -160.01, 230.53, 2, 6],
  [rim, -168.21, 230.53, -160.01, 239.93, 4, 8],
  [rim, -176.35, 239.93, -160.01, 242.31, 8, 2],
  [rim, -178.46, 242.31, -160.01, 245.75, 9, 3],
]

export function spaldingRoof(b) {
  b.box(
    -186.4,
    (rim.deck + eave) / 2,
    234.04,
    rim.r - rim.l,
    rim.deck - eave,
    rim.d - rim.t,
    '#e6dfd0',
  )
  for (const { l, t, r, d, deck } of spaldingTiers) {
    b.box((l + r) / 2, (rim.deck + deck) / 2, (t + d) / 2, r - l, deck - rim.deck, d - t, '#dedcd4')
  }

  for (const [roof, l, t, r, d, n, m] of fields) {
    const w = (r - l) / n,
      h = (d - t) / m
    // One carrier for the whole field replaces an individual slab per module.
    const y = roof.top - 0.09
    b.box((l + r) / 2, y - 0.126, (d + t) / 2, r - l - 0.012, 0.13, d - t - 0.014, '#a7a9a8')
    for (const side of [-1, 1]) {
      const x = (l + r) / 2 + side * (r - l) * 0.42
      const height = y - 0.15 - roof.deck
      b.box(
        x,
        roof.deck + height / 2 - 0.01,
        (t + d) / 2,
        0.09,
        height + 0.02,
        d - t - 0.23,
        '#757677',
      )
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        b.box(
          l + (i + 0.5) * w,
          y,
          t + (j + 0.5) * h,
          w - 0.055,
          0.078,
          h - 0.055,
          (i + j * 5) % 7 ? '#32445a' : '#38485b',
          0,
          0,
          0.085,
        )
      }
  }
}
