import { cahillBase, cahillEntry, lightWell, glassAt } from './cahillPlan'
import { neutralWash } from '../../engine/lighting'
import { roofYard } from './cahillRoof'
import { facade } from '../kit/campus'

const frame = '#231f24'
const clay = ['#c56952', '#cf715a', '#c5654e', '#c36854']
const deck = cahillBase.clearance

// Facilities outline, omitting the small notches at the glass joints.
// Window runs, offsets and panel courses are estimates from street views.
// Each run is expressed left to right as seen from outside, in percent.
// Cuts give the bottom and top positions, width in metres and optional
// first panel course. The second north slot runs down to the deck.
// Shade levels count the two sills and heads, then the roof edge.
const faces = [
  {
    start: [-52.92, 221.98],
    low: [
      [0, 12],
      [32, 80.7],
      [87.7, 100],
    ],
    high: [
      [0, 18],
      [27, 80.7],
      [87.7, 100],
    ],
    cuts: [
      [21, 24, 1.35, 2],
      [70, 70, 0.08],
      // Facilities vertices (-77.05, 224.54) and (-79.10, 224.76).
      [84.2, 84.2, 2.06],
    ],
    shades: [
      [8, 20, 1],
      [49, 69.6, 0],
      [70.4, 80.7, 0],
      [87.7, 99.8, 0],
      [27, 51, 3],
      [38, 80.7, 4],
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
      [3, 63],
      [68, 86],
      [94, 100],
    ],
    high: [
      [4, 59],
      [64, 89],
      [94, 100],
    ],
    cuts: [
      [68, 59, 0.12],
      [88, 61, 0.25],
    ],
    shades: [
      [2, 36, 0],
      [83, 97, 0],
      [2, 64, 1],
      [65, 76, 1],
      [63, 69, 2],
      [3, 45, 3],
      [64, 89, 3],
    ],
  },
]

// Fold one clay course out over a flat soffit. Both ends of each fold are
// visible on the approach. The back is embedded in the panel or its reveal.
function fold(b, pt, yaw, left, right, level, atHead) {
  const rise = 0.44,
    back = 0.05,
    tip = 0.76,
    y = atHead ? level : level - rise
  const backL = pt(left, y, back),
    backR = pt(right, y, back),
    tipL = pt(left, y, tip),
    tipR = pt(right, y, tip),
    topL = pt(left, y + rise, back),
    topR = pt(right, y + rise, back)
  b.quad(backL, backR, tipR, tipL, '#a95441')
  b.quad(tipL, tipR, topR, topL, clay[0])
  for (const p of [backL, tipL, topL, backR, topR, tipR]) b.vertex(...p, frame)

  // Follow the pitched face with narrow strips. Each encloses at most
  // 55 mm of air above it and stops exactly at the flat underside.
  const solids = b.steps?.solids
  if (!solids) return
  const slices = 8, depth = (tip - back) / slices
  for (let i = 0; i < slices; i++) {
    const [x, bottom, z] = pt((left + right) / 2, y, back + (i + .5) * depth)
    solids.box(x, z, right - left, depth, yaw, bottom, bottom + rise * (1 - i / slices))
  }
}

// Below the cantilever the paired doors and corner glazing are
// shared with the furnished lobby. Keep the remaining shell in the tile.
function podium(b, y) {
  const { floor, back, east } = cahillEntry,
    ceiling = y + deck
  const high = ceiling - floor
  const shadow = '#312e2d',
    aluminum = '#8e918f',
    pier = '#c3bdae'
  const zEnd = cahillEntry.screen
  function wall(x, z, X, Z, face) {
    const l = Math.hypot(X - x, Z - z),
      { box } = facade(b, (x + X) * 0.5, y, (z + Z) * 0.5, face)
    box(0, deck / 2 - 1, -0.052, l, deck + 2, 0.095, '#315565')
    const n = Math.round(l / 1.84)
    for (let j = 0; j <= n; j++)
      box(l * (j / n - 0.5), deck / 2 - 1, 0.034, 0.061, deck + 2, 0.085, frame)
    for (const v of [0.04, 1.15, deck - 0.62]) box(0, v, 0.041, l, 0.045, 0.055, frame)
  }
  wall(-123, 256.5, east, 256.5, 0)
  wall(east, zEnd, east, 256.5, Math.PI / 2)
  wall(-123, 226.5, back, 226.5, Math.PI)
  wall(-123, 226.5, -123, 256.5, -Math.PI / 2)
  // Ground screen behind the display, also visible while detail streams.
  b.box((-67.23 + east) / 2, ceiling - high / 2, zEnd + 0.12, east + 67.23, high, 0.22, '#878b87')
  b.box((back + east) / 2, ceiling - high / 2, 244.57, east - back, high, 0.22, '#878b87')
  const lit = b.count
  b.box(back + 0.11, ceiling - high / 2, 230.7, 0.22, high, 9.51, '#cdc9bf')
  b.box(back + 0.23, floor + 0.075, 230.7, 0.03, 0.15, 9.51, aluminum)
  for (const [x, z, X, Z] of cahillBase.blocks.slice(2)) {
    const bottom = floor - 2.95
    b.box((x + X) / 2, (bottom + ceiling) / 2, (z + Z) / 2, X - x, ceiling - bottom, Z - z, pier)
    b.box((x + X) / 2, ceiling - 0.043, (z + Z) / 2, X - x + 0.02, 0.068, Z - z + 0.02, shadow)
  }
  b.uplight?.(lit, (x, y, z) =>
    neutralWash(z < 236 && x >= back - 0.07 ? 0.087 + Math.max(0, y + 2) * 0.103 : 0),
  )
  const soffit = b.count
  // Subdivide the gridded steel soffit in a 1.24 m module. Offset the
  // underside behind the folded edge so it follows the survey taper.
  const at = (x) => 224.54 - (x + 77.05) * 0.1064
  const X = -53.98
  const limit = 231.63
  const n = 20
  for (let i = 0; i < n; i++) {
    const x = back + ((X - back) * (i + 0.5)) / n
    const mid = (limit + at(x)) / 2,
      run = limit - at(x)
    b.box(x, ceiling - 0.069, mid, (X - back) / n, 0.098, run, '#626966')
    b.box(x, ceiling - 0.14, mid, 0.026, 0.044, run, aluminum)
    if (i % 3 === 1)
      for (const z of [226.04, 228.78]) {
        if (z > glassAt(x) - 0.5) continue
        b.box(x, ceiling - 0.144, z, 0.407, 0.039, 0.407, '#373b3b')
        b.cyl(x, ceiling - 0.168, z, 0.149, 0.028, '#fff0bc')
      }
  }
  for (let v = 224.97; v < limit; v += 1.21)
    b.box((back + X) / 2, ceiling - 0.141, v, X - back, 0.046, 0.027, aluminum)
  for (let i = 0; i < 6; i++) {
    const x = back + 5 + 3 * i
    b.box(x, ceiling - 0.135, at(x) + 0.27, 3, 0.058, 0.051, shadow, 0.106)
  }
  b.uplight?.(soffit, (x) => {
    const step = (X - back) / n
    const cycle = (Math.PI * (x - back - 1.5 * step)) / (3 * step)
    return neutralWash(0.43 + 0.46 * Math.cos(cycle) ** 2)
  })
}

function frontage(b) {
  const concrete = '#c6c2b8',
    metal = '#adb1ad'
  const { back, floor } = cahillEntry
  const { west, east, north, south } = lightWell,
    mid = (west + east) / 2
  b.box(mid, -2.88, north, east - west + 0.27, 4.1, 0.28, concrete)
  b.box(west, -2.88, 220.25, 0.28, 4.1, 6.6, concrete)
  for (let x = west + 1; x < east - 0.2; x += 3.4) {
    b.box(x, -1.32, north - 0.148, 0.015, 0.98, 0.027, '#95918b')
    for (const dx of [-0.42, 0.42])
      b.box(x + dx, -1.52, north - 0.15, 0.036, 0.036, 0.026, '#68675e')
  }
  // A subdivided wash avoids lighting the entire street wall uniformly.
  const wash = b.count
  for (let i = 0; i < 60; i++) {
    const x = east - i * 0.266
    const quad = (u, v) => [u, v, north - 0.146]
    b.quad(quad(x, -2), quad(x - 0.266, -2), quad(x - 0.266, -0.836), quad(x, -0.836), concrete)
  }
  b.uplight?.(wash, (x, y) => {
    const fall = Math.max(0, 1 - Math.abs(x - east + 8.14) / 8.2)
    const pattern = 0.335 + 0.315 * Math.cos(((x - east + 1.18) * 2 * Math.PI) / 1.33)
    return Math.min(1, fall * 8) * (y < -1 ? 0.5 + pattern : 0.19 + 0.13 * pattern)
  })
  function rail(x, z, angle, len, top, height) {
    const { box } = facade(b, x, top, z, angle),
      n = Math.ceil(len / 1.46)
    for (let i = 0; i <= n; i++) box((i * len) / n, -height / 2, 0, 0.047, height, 0.046, metal)
    for (const v of [0, -height + 0.091]) box(len / 2, v, 0, len, 0.052, 0.064, metal)
    if (x === west)
      for (let j = 1; j < 4; j++)
        box(len / 2, (-(height - 0.095) * j) / 4, 0, len, 0.012, 0.012, '#848785')
  }
  const h = 2.93
  b.box(east, floor - h / 2, (north + south) * 0.5, 0.18, h, south - north, concrete)
  b.box((back + east) * 0.5, floor - h / 2, south, east - back, h, 0.18, '#718881')
  rail(west, north, -Math.PI / 2, 6.6, -0.17, 0.66)
  const first = b.count
  rail(east, north, -Math.PI / 2, south - north, floor + 1.07, 1.07)
  rail(back, south, 0, east - back, floor + 1.07, 1.07)
  b.uplight?.(first, (_, y, z) =>
    neutralWash(0.12 + 0.28 * Math.max(0, (z - north) / (south - north))),
  )
}
export function cahill(b, { base: y, h, p }) {
  podium(b, y)
  frontage(b)
  roofYard(b)
  // Each north notch has four Facilities vertices. The outer glass closes
  // the recess at the deck, leaving the approach and light well open below.
  // Use the surveyed rear corners since they flare past the front panes.
  for (const i of [1, 5]) b.steps?.solids?.polygon(p.slice(i, i + 4), y + deck, y + h, .03)
  for (const x of [-110, -80]) {
    for (const s of [-1, 1]) {
      b.box(x + s * 0.56, y + 1.26, 256.57, 1.12, 2.52, 0.08, frame)
      b.box(x + s * 0.56, y + 1.26, 256.63, 1.01, 2.34, 0.05, '#344454')
      b.box(x + s * 0.11, y + 1.12, 256.7, 0.04, 0.61, 0.055, '#b1b6b4')
    }
  }
  faces.forEach(({ start: [x, z], low, high, cuts, shades }, i) => {
    const [X, Z] = faces[(i + 1) % faces.length].start
    const yaw = Math.atan2(z - Z, X - x)
    const { pt, box } = facade(b, x, y, z, yaw)
    const len = Math.hypot(X - x, Z - z),
      unit = len / 100
    const center = (v) => [-90, y + v, 241]
    b.quad(pt(0, h, 0), pt(len, h, 0), center(h), center(h), '#99948d')
    b.quad(pt(len, deck, 0), pt(0, deck, 0), center(deck), center(deck), frame)
    box(len / 2, (deck + h) / 2, -0.05, len, h - deck, 0.1, frame)
    box(len / 2, h + 0.106, -0.077, len, 0.256, 0.135, '#b9ada1')
    box(len / 2, h + 0.259, -0.073, len + 0.05, 0.062, 0.184, '#e0dacf')
    const first = b.count
    // The two runs meet at an acute corner. Terminate the outer faces at
    // the mitre, rather than at the centerline of the black backing.
    const corner = i === 0 || i === 5
    function endPoint(s, v, d) {
      const bevel = d * 1.228
      if (i === 0 && s < 0.025) s = -bevel + 0.004
      if (i === 5 && s > len - 0.025) s = len + bevel - 0.004
      return pt(s, v, d)
    }
    // The terracotta skirt deepens toward the corner above the east rail.
    if (i === 0 || i === 5) {
      const run = i === 0 ? 7 : 5.4
      for (let j = 0; j < 4; j++) {
        const a = (i === 0 ? 0 : len - run) + (j * run) / 4 + 0.014,
          c = a + run / 4 - 0.028
        const lip = (u) => deck - 0.46 * (1 - (i === 0 ? u : len - u) / run)
        b.quad(
          endPoint(a, lip(a), 0.155),
          endPoint(c, lip(c), 0.155),
          endPoint(c, deck + 0.012, 0.155),
          endPoint(a, deck + 0.012, 0.155),
          clay[j],
        )
      }
    }
    // Glazed vertical breaks sit behind the projecting terracotta.
    for (const [a, c, w] of cuts) {
      if (w <= 1) continue
      const pane = 0.02
      b.quad(
        pt(a * unit - w / 2, deck, pane),
        pt(a * unit + w / 2, deck, pane),
        pt(c * unit + w / 2, h, pane),
        pt(c * unit - w / 2, h, pane),
        '#40505a',
      )
    }
    // From Caltech's NE photo, the two ribbons occupy about 28–41% and
    // 66–79% of the height between the tapered tip and the parapet.
    const rows = corner
      ? [deck, 4.63, 5.33, 5.89, 7.02, 7.53, 8.13, 8.58, 9.16, 10.31, 10.93, 11.55, h]
      : [deck, 4.65, 5.12, 6.29, 6.78, 7.43, 8.19, 8.7, 9.87, 10.52, 11.14, h]
    const lower = corner ? 3 : 2,
      upper = corner ? 8 : 7
    for (let j = 0; j < rows.length - 1; j++) {
      const bottom = rows[j] + (corner ? (j === 0 ? 0 : 0.012) : 0.02),
        top = rows[j + 1] - (corner ? 0.012 : j === 4 || j === 9 ? 0.085 : 0.02)
      const windows = j === lower ? low : j === upper ? high : []
      let left = 0
      for (const [a, c] of [...windows, [100, 100]]) {
        const end = a * unit
        // Vary the joint spacing and shear panels at each diagonal reveal.
        const count = Math.max(1, Math.round((end - left) / (3.5 + (j % 3) * 0.48)))
        for (let k = 0; k < count; k++) {
          const l = left + ((end - left) * k) / count + 0.017,
            r = left + ((end - left) * (k + 1)) / count - 0.017
          if (r <= l) continue
          let spans = [[l, l, r, r]]
          for (const [from, to, w, start = 0] of cuts) {
            if (j < start) continue
            const at = (v) => unit * (from + ((to - from) * (v - deck)) / (h - deck))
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
            const depth = corner ? 0.155 : 0.14 + 0.018 * ((k + j) % 3)
            b.quad(
              endPoint(a, bottom, depth),
              endPoint(Math.max(a, c), bottom, depth),
              endPoint(Math.max(b0, d), top, depth),
              endPoint(b0, top, depth),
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
              '#27343b',
            )
        }
        left = c * unit
      }
    }
    const levels = [rows[lower], rows[lower + 1], rows[upper], rows[upper + 1], h]
    for (const [a, c, line] of shades) {
      const v = levels[line]
      if (corner) {
        fold(b, pt, yaw, a * unit, c * unit, v, line === 1 || line === 3)
        continue
      }
      box(((a + c) * unit) / 2, v, 0.44, (c - a) * unit, 0.105, 0.83, '#a95441')
      box(((a + c) * unit) / 2, v + 0.025, 0.86, (c - a) * unit, 0.18, 0.05, clay[0])
    }
    if (corner)
      b.uplight?.(first, (u, v, w, r) => {
        const d = Math.max(0, 1 - Math.max(w - 224, 0) / 12)
        return r < 0.1
          ? 0
          : neutralWash(
              d * Math.min(1, r * 5) * (0.068 + 0.285 * Math.max(0, 1 - (v - y - deck) / 4.85)),
            )
      })
    if (i === 0) {
      // The vertical clerestory ends two courses above the lower edge.
      // A short metal return for each leaf follows the slanted reveals.
      const slot = b.count
      const center = (h) => unit * (21 + (3 * (h - deck)) / (rows.at(-1) - deck))
      for (const [v, V] of [
        [rows[2], rows[lower + 1]],
        [rows[lower + 1] + 0.25, h - 0.09],
      ]) {
        b.quad(
          pt(center(v) - 0.561, v, 0.058),
          pt(center(v) + 0.561, v, 0.058),
          pt(center(V) + 0.561, V, 0.058),
          pt(center(V) - 0.561, V, 0.058),
          '#a6c6cd',
        )
        for (const side of [-1, 1]) {
          const a = center(v) + side * 0.58,
            c = center(V) + side * 0.58
          b.quad(
            pt(a, v, 0.08),
            pt(a + side * 0.057, v, 0.081),
            pt(c + side * 0.057, V, 0.081),
            pt(c, V, 0.08),
            '#393834',
          )
        }
      }
      b.uplight?.(slot, (x, y, z, r) => neutralWash(r < 0.1 ? 0.42 : 1.91))
    }
  })
}
