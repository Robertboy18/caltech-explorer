import { cahillBase, cahillEntry } from './covered'
import { facade } from './campus'

const frame = '#231f24'
const clay = ['#ca7660', '#cc7965', '#c87461', '#c9715d']
const deck = cahillBase.clearance

// Facilities outline, omitting the small notches at the glass joints.
// Window runs, offsets and panel courses are estimates from street views.
// Each run is expressed left to right as seen from outside, in percent.
// Cuts give the bottom and top positions and the width in metres.
const faces = [
  {
    start: [-52.92, 221.98],
    low: [
      [0, 12],
      [30, 94],
    ],
    high: [
      [0, 18],
      [27, 94],
    ],
    cuts: [
      [21, 24, 1.35],
      [80, 80, 0.08],
    ],
    shades: [
      [0, 20, 0],
      [50, 95, 1],
    ],
  },
  {
    start: [-82.79, 225.16],
    low: [
      [0, 50],
      [55, 73],
      [87, 94],
    ],
    high: [
      [0, 31],
      [36, 46],
      [52, 61],
      [64, 78],
      [89, 100],
    ],
    cuts: [
      [5, 30, 0.17],
      [52, 57, 1.08],
      [70, 75, 0.14],
      [82, 83, 1.36],
    ],
    shades: [
      [12, 40, 1],
      [6, 23, 0],
      [62, 78, 0],
      [85, 95, 0],
    ],
  },
  {
    start: [-125.23, 223.52],
    low: [[9, 95]],
    high: [
      [0, 12],
      [18, 96],
    ],
    cuts: [[43, 39, 0.1]],
    shades: [
      [15, 96, 1],
      [21, 94, 3],
      [7, 51, 0],
    ],
  },
  {
    start: [-125.18, 258.78],
    low: [
      [4, 39],
      [48, 98],
    ],
    high: [
      [3, 53],
      [64, 96],
    ],
    cuts: [
      [42, 46, 1.5],
      [61, 78, 0.15],
    ],
    shades: [
      [4, 39, 1],
      [64, 96, 3],
    ],
  },
  {
    start: [-102.3, 257.15],
    low: [
      [1, 48],
      [51, 94],
    ],
    high: [
      [4, 46],
      [56, 97],
    ],
    cuts: [
      [49, 51, 1.45],
      [87, 71, 0.16],
    ],
    shades: [
      [8, 45, 3],
      [58, 94, 1],
    ],
  },
  {
    start: [-56.61, 259.49],
    low: [
      [3, 34],
      [38, 72],
      [85, 100],
    ],
    high: [
      [4, 32],
      [38, 79],
      [87, 100],
    ],
    cuts: [
      [42, 34, 0.12],
      [76, 35, 0.22],
    ],
    shades: [
      [2, 36, 1],
      [37, 80, 3],
      [68, 99, 0],
      [2, 22, 0],
    ],
  },
]

function entrance(b, ceiling) {
  const { floor, door, back, glass } = cahillEntry
  const height = ceiling - floor,
    steel = '#43454a',
    aluminum = '#bdc1bc'
  // Dark grid soffit and the flanged steel beam over the open edge.
  const length = -53.9 - back,
    mid = back + length / 2
  b.box(mid, ceiling - 0.04, 228.72, length, 0.08, 4.65, '#322e2c')
  for (let i = 0; i <= 24; i++)
    b.box(
      back + (i * length) / 24,
      ceiling - 0.09,
      228.72,
      0.028,
      0.025,
      4.56,
      '#686462',
    )
  for (let i = 0; i <= 7; i++)
    b.box(mid, ceiling - 0.093, 226.51 + i * 0.63, length, 0.027, 0.032, steel)
  for (const x of [-66.5, -62.85, -59.2, -55.55])
    b.cyl(x, ceiling - 0.111, 228.73, 0.092, 0.022, '#fff0bc')
  b.box(mid, ceiling - 0.2, 226.58, length, 0.34, 0.087, steel)
  for (const v of [0.08, 0.37])
    b.box(mid, ceiling - v, 226.58, length, 0.052, 0.47, steel)
  for (const [x, z, X, Z] of cahillBase.blocks.slice(2, 4)) {
    b.box(
      (x + X) / 2,
      floor + height / 2 - 0.23,
      (z + Z) / 2,
      X - x,
      height - 0.34,
      Z - z,
      '#bdb8b1',
    )
    b.box(
      (x + X) / 2,
      ceiling - 0.425,
      (z + Z) / 2,
      X - x + 0.04,
      0.065,
      Z - z + 0.04,
      steel,
    )
  }
  b.box(back + 0.21, floor + height / 2, 228.58, 0.42, height, 4.81, '#b5b2a9')
  const { box } = facade(b, door, floor, glass, Math.PI)
  // Paired aluminium storefront doors, narrow sidelights and pull bars.
  box(0, 1.27, 0.065, 3.24, 2.54, 0.1, aluminum)
  for (const s of [-1, 1]) {
    box(s * 0.53, 1.31, 0.125, 0.93, 2.21, 0.04, '#344454')
    box(s * 1.328, 1.31, 0.125, 0.45, 2.21, 0.04, '#415c6b')
    box(s * 0.53, 0.129, 0.154, 1.01, 0.17, 0.028, '#989894')
    box(s * 0.15, 1.11, 0.24, 0.043, 0.5, 0.045, steel)
    for (const h of [0.89, 1.33])
      box(s * 0.15, h, 0.18, 0.046, 0.046, 0.16, steel)
  }
  box(0, 1.23, 0.132, 0.017, 2.45, 0.03, frame)
  box(0, 2.55, 0.12, 3.28, 0.095, 0.18, aluminum)
}

function frontage(b) {
  const concrete = '#c6c2b8',
    metal = '#989894'
  // Retaining wall follows the California Boulevard planting strip.
  b.box(-89.42, -2.88, 216.95, 69.64, 4.1, 0.28, concrete)
  b.box(-124.1, -2.88, 220.25, 0.28, 4.1, 6.6, concrete)
  b.box(-61.75, -1.12, 216.795, 13.55, 0.36, 0.034, '#d8dedb')
  for (let x = -123; x < -55; x += 3.4) {
    b.box(x, -1.32, 216.798, 0.018, 0.98, 0.028, '#95918b')
    for (const dx of [0.42, 2.98])
      b.box(x + dx, -1.51, 216.8, 0.046, 0.046, 0.03, frame)
  }
  function rail(x, z, angle, len, top, base) {
    const { box } = facade(b, x, top, z, angle),
      n = Math.ceil(len / 1.23)
    for (let j = 0; j <= n; j++)
      box((len * j) / n, -base / 2, 0, 0.045, base, 0.045, metal)
    for (const v of [0, -base + 0.13])
      box(len / 2, v, 0, len, 0.053, 0.063, metal)
  }
  b.box(-54.75, -3.51, 221.695, 0.17, 3.18, 9.49, concrete)
  b.box(-61.575, -3.51, 226.44, 13.65, 3.18, 0.17, concrete)
  rail(-124.1, 216.95, -Math.PI / 2, 6.6, -0.17, 0.66)
  rail(-54.75, 216.95, -Math.PI / 2, 9.49, -0.86, 1.06)
  rail(-68.4, 226.44, 0, 13.65, -0.86, 1.06)
}

export function cahill(b, { base: y, h }) {
  const { back, glass, door } = cahillEntry
  for (const [x, z, X, Z] of cahillBase.blocks.slice(0, 2))
    b.box(
      (x + X) / 2,
      y + deck / 2 - 1,
      (z + Z) / 2,
      X - x,
      deck + 2,
      Z - z,
      '#315565',
    )
  for (const [x, z, angle, len] of [
    [-90, 256.5, 0, 66],
    [-57, (glass + 256.5) / 2, Math.PI / 2, 256.5 - glass],
    [(-123 + back) / 2, 226.5, Math.PI, 123 + back],
    [-123, 241.5, -Math.PI / 2, 30],
    [(back - 57) / 2, glass, Math.PI, -57 - back],
  ]) {
    const { box, pt } = facade(b, x, y, z, angle)
    const n = Math.round(len / 1.85)
    for (let j = 0; j <= n; j++) {
      const u = len * (j / n - 0.5)
      if (z === glass && Math.abs(pt(u, 0, 0)[0] - door) < 1.64) continue
      box(u, deck / 2 - 1, 0.029, 0.057, deck + 2, 0.075, frame)
    }
    for (const v of [0.23, 2.16, deck - 0.46])
      box(0, v, 0.03, len, 0.049, 0.055, frame)
  }
  entrance(b, y + deck)
  frontage(b)
  for (const [x, z, X, Z] of cahillBase.blocks.slice(5))
    b.box(
      (x + X) / 2,
      y + deck / 2 - 1,
      (z + Z) / 2,
      X - x,
      deck + 2,
      Z - z,
      '#b7afa1',
    )
  for (const x of [-110, -80]) {
    for (const s of [-1, 1]) {
      b.box(x + s * 0.56, y + 1.26, 256.57, 1.12, 2.52, 0.08, frame)
      b.box(x + s * 0.56, y + 1.26, 256.63, 1.01, 2.34, 0.05, '#344454')
      b.box(x + s * 0.11, y + 1.12, 256.7, 0.04, 0.61, 0.055, '#b1b6b4')
    }
  }
  faces.forEach(({ start: [x, z], low, high, cuts, shades }, i) => {
    const [X, Z] = faces[(i + 1) % faces.length].start
    const { pt, box } = facade(b, x, y, z, Math.atan2(z - Z, X - x))
    const len = Math.hypot(X - x, Z - z),
      unit = len / 100
    const center = (v) => [-90, y + v, 241]
    b.quad(pt(0, h, 0), pt(len, h, 0), center(h), center(h), '#99948d')
    b.quad(pt(len, deck, 0), pt(0, deck, 0), center(deck), center(deck), frame)
    box(len / 2, (deck + h) / 2, -0.05, len, h - deck, 0.1, frame)
    // The terracotta skirt deepens toward the corner above the east rail.
    if (i === 0 || i === 5) {
      const run = i === 0 ? 7 : 5.4
      for (let j = 0; j < 4; j++) {
        const a = (i === 0 ? 0 : len - run) + (j * run) / 4 + 0.014,
          c = a + run / 4 - 0.028
        const lip = (u) => deck - 0.54 * (1 - (i === 0 ? u : len - u) / run)
        b.quad(
          pt(a, lip(a), 0.14),
          pt(c, lip(c), 0.14),
          pt(c, deck, 0.14),
          pt(a, deck, 0.14),
          clay[j],
        )
      }
    }
    // Glazed vertical breaks sit behind the projecting terracotta.
    for (const [a, c, w] of cuts)
      if (w > 1)
        b.quad(
          pt(a * unit - w / 2, deck, 0.02),
          pt(a * unit + w / 2, deck, 0.02),
          pt(c * unit + w / 2, h, 0.02),
          pt(c * unit - w / 2, h, 0.02),
          '#527483',
        )
    const rows = [
      deck,
      4.65,
      5.12,
      6.29,
      6.78,
      7.43,
      8.19,
      8.7,
      9.87,
      10.52,
      11.14,
      h,
    ]
    for (let j = 0; j < rows.length - 1; j++) {
      const bottom = rows[j] + 0.02,
        top = rows[j + 1] - (j === 4 || j === 9 ? 0.085 : 0.02)
      const windows = j === 2 ? low : j === 7 ? high : []
      let left = 0
      for (const [a, c] of [...windows, [100, 100]]) {
        const end = a * unit
        // Vary the joint spacing and shear panels at each diagonal reveal.
        const count = Math.max(
          1,
          Math.round((end - left) / (3.5 + (j % 3) * 0.48)),
        )
        for (let k = 0; k < count; k++) {
          const l = left + ((end - left) * k) / count + 0.017,
            r = left + ((end - left) * (k + 1)) / count - 0.017
          if (r <= l) continue
          let spans = [[l, l, r, r]]
          for (const [from, to, w] of cuts) {
            const at = (v) =>
              unit * (from + ((to - from) * (v - deck)) / (h - deck))
            const p = at(bottom),
              q = at(top)
            spans = spans
              .flatMap(([a, b, c, d]) => [
                [a, b, Math.min(c, p - w / 2), Math.min(d, q - w / 2)],
                [Math.max(a, p + w / 2), Math.max(b, q + w / 2), c, d],
              ])
              .filter(([a, b, c, d]) => c > a || d > b)
          }
          for (const [a, b0, c, d] of spans) {
            const depth = 0.14 + 0.018 * ((k + j) % 3)
            b.quad(
              pt(a, bottom, depth),
              pt(Math.max(a, c), bottom, depth),
              pt(Math.max(b0, d), top, depth),
              pt(b0, top, depth),
              clay[(j + k + i) % 4],
            )
          }
        }
        if (c > a) {
          const w = (c - a) * unit,
            n = Math.ceil(w / 3.2)
          for (let m = 0; m < n; m++)
            box(
              end + ((m + 0.5) * w) / n,
              (top + bottom) / 2,
              0.052,
              w / n - 0.06,
              top - bottom,
              0.052,
              '#182c50',
            )
        }
        left = c * unit
      }
    }
    for (const [a, c, line] of shades) {
      const v = [5.12, 6.29, 8.7, 9.87][line]
      box(((a + c) * unit) / 2, v, 0.44, (c - a) * unit, 0.105, 0.83, '#a95441')
      box(
        ((a + c) * unit) / 2,
        v + 0.025,
        0.86,
        (c - a) * unit,
        0.18,
        0.05,
        clay[0],
      )
    }
  })
}
