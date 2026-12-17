import { cahillBase } from './covered'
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

export function cahill(b, { base: y, h }) {
  // A continuous inset curtain wall leaves a covered passage on the east.
  b.box(-90, y + deck / 2 - 1, 241.5, 66, deck + 2, 30, '#315565')
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2,
      half = i % 2 ? 33 : 15,
      len = i % 2 ? 30 : 66
    const { box } = facade(
      b,
      -90 + half * Math.sin(angle),
      y,
      241.5 + half * Math.cos(angle),
      angle,
    )
    const n = Math.round(len / 1.85)
    for (let j = 0; j <= n; j++)
      box(len * (j / n - 0.5), 1, 0.03, 0.057, 4.94, 0.09, frame)
    for (const v of [0.23, 2.57, 3.32]) box(0, v, 0.03, len, 0.055, 0.09, frame)
  }
  for (const [x, z, X, Z] of cahillBase.blocks.slice(1))
    b.box((x + X) / 2, y + 0.99, (z + Z) / 2, X - x, 4.98, Z - z, '#b7afa1')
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
      4.29,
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
