import { ShapeUtils, Vector2 } from 'three'
import {
  bay,
  entryZ,
  north,
  south,
  mallDeck,
  coping,
  soffit,
  underside,
  chord,
  panelPitch,
  panelX,
  panelRows,
  panelY,
  span,
  service,
  serviceX,
  pipeRuns,
  crossRuns,
} from './mallDecks'
import { hallEntry } from './baxter'
import { profiles } from '../kit/profiles'
import { ramoStart, ramoFront } from './ramoPlan'
import { ramoWall } from './ramoFront'

const concrete = '#d6cdbb',
  edge = '#eee6d7',
  iron = '#443c33',
  dark = '#372e28'

// B23 shows repeating 3.5 m ramps, a drop of about 90 cm toward the
// south. Leave full aisles for the mechanical enclosures and north well.
function solar(b) {
  const c = Math.cos(panelPitch),
    t = Math.tan(panelPitch),
    depth = chord / c
  for (const z of panelRows) {
    b.box(panelX, panelY, z, span, 0.132, depth, '#253d55', 0, 0, panelPitch)
    for (let j = 0; j <= 15; j++)
      b.box(
        panelX + span * (j / 15 - 0.5),
        panelY + 0.081,
        z,
        0.035,
        0.028,
        depth,
        '#82949d',
        0,
        0,
        panelPitch,
      )
    for (const side of [-1, 1]) {
      const foot = side * 1.21
      b.box(panelX, panelY - foot * t - 0.175, z + foot, span - 0.12, 0.168, 0.154, '#80888a')
      const h = panelY - foot * t - 0.195 - mallDeck
      for (let j = -2; j <= 2; j++)
        b.box(panelX + j * 5.84, mallDeck + h / 2, z + foot, 0.16, h, 0.145, '#8c908d')
      b.box(
        panelX,
        panelY - (side * chord * t) / 2 + 0.03,
        z + (side * chord) / 2,
        span,
        0.112,
        0.048,
        '#b1b7b6',
        0,
        0,
        panelPitch,
      )
    }
    b.box(panelX, panelY + 0.086, z, span, 0.025, 0.047, '#708491', 0, 0, panelPitch)
  }
}

function mechanical(b, o) {
  const west = o.code === '076'
  for (const [x, z, w, d, top] of o.mall.plants) {
    const h = top - mallDeck
    // A square well and the light roof monitor sit between the north rows.
    const well = !west && z < -110
    const y = mallDeck + (well ? 0.18 : h - 0.23)
    b.box(x, (mallDeck + y) / 2, z, w, y - mallDeck, d, well ? '#696660' : '#b6b3a9')
    for (const s of [-1, 1]) {
      b.box(x + s * (w / 2 - 0.145), (y + top) / 2, z, 0.29, top - y, d, '#d3d1c9')
      b.box(x, (y + top) / 2, z + s * (d / 2 - 0.145), w - 0.58, top - y, 0.29, '#cbcac4')
    }
    if (well) {
      b.box(x, mallDeck + 0.29, z, 4.55, 0.21, 4.18, '#954c32')
      b.box(x, mallDeck + 0.6, z, 3.61, 0.42, 3.48, '#a5a29a')
      b.cyl(x, mallDeck + 0.84, z, 1.22, 0.09, '#646e74')
    } else {
      for (let i = 1; i < Math.ceil(d / 2.44); i++)
        b.box(
          x,
          y + 0.045,
          z + d * (i / Math.ceil(d / 2.44) - 0.5),
          w - 0.57,
          0.082,
          0.044,
          '#9b9d9a',
        )
      if (!west && w < 4) {
        b.cyl(x, y + 0.052, z, 1.31, 0.108, '#555c5d')
        b.cyl(x, y + 0.135, z, 0.29, 0.12, '#cdcfc9')
      }
    }
  }
  if (!west) return
  // Elevated ducts clustered along the west edge. Service supports and
  // seam spacings are approximate, only the main runs resolve in the scan.
  for (const [x, z, d] of pipeRuns) {
    const y = mallDeck + 0.84
    b.box(x, y, z, 0.82, 0.79, d, '#afb1ae')
    for (let i = -d / 2 + 0.79; i < d / 2; i += 3.15) {
      b.box(x, y - 0.14, z + i, 0.89, 1.35, 0.086, '#868f91')
    }
  }
  for (const [x, z, w] of crossRuns) b.box(x, mallDeck + 0.815, z, w, 0.81, 0.835, '#c1c0b9')
}

// The fascia spans across the indentations in the GIS footprint.
// The central band over each concrete fold has eight recessed panels.
export function hallCanopy(b, o) {
  const { west, east } = o.mall,
    width = east - west,
    d = south - north,
    cx = (west + east) / 2,
    cz = (north + south) / 2
  b.box(cx, (mallDeck + underside) / 2, cz, width - 0.52, mallDeck - underside, d - 0.52, '#d0cfc5')
  const h = coping - soffit,
    mid = (coping + soffit) / 2
  for (const end of [north + 0.161, south - 0.161]) {
    b.box(cx, mid, end, width, h, 0.322, concrete)
  }
  for (const s of [-1, 1]) {
    const x = s === -1 ? west : east
    b.box(x - s * 0.161, mid, cz, 0.322, h, d - 0.644, concrete)
    b.box(x - s * 0.15, coping - 0.026, cz, 0.357, 0.064, d, edge)
    for (let i = -4; i < 8; i++) {
      const z = entryZ + (i + 0.5) * bay
      // A shadow line and eight relief strips. Paint the inset on one
      // sheet so the grooves stay legible far across the lawn.
      const panel = (u, y, w, H, r, color) => {
        const p = (a, j) => [x + s * r, y + (j * H) / 2, z - s * (u + (a * w) / 2)]
        b.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), color)
      }
      panel(0, mid, 4.51, h - 0.267, 0.012, '#766d60')
      for (let j = 0; j < 8; j++)
        panel((j - 3.5) * 0.556, mid - 0.026, 0.49, h - 0.354, 0.031, '#c3baac')
      const first = b.count
      // Outline of the coffer just above the solid V. Scale the taper
      // to each eave's depth. Keep the valleys between bays in shadow.
      const face = o.code === '076' ? (s > 0 ? -45.56 : -66.14) : s > 0 ? 18.26 : -1.16
      const reach = (x - face) * s + 0.72
      const soff = (u, y, t) => [x - s * t, y, z + s * u]
      const p = (u, t) => soff(u, soffit, t)
      function rib(u, t, v, f) {
        const a = p(u, t),
          c = p(v, f)
        b.quad(a, c, soff(v, underside + 0.006, f), soff(u, underside + 0.006, t), '#d9c9ab')
      }
      for (const side of [-1, 1]) {
        rib(side * 2.238, 0.31, side * 2.238, reach * 0.69)
        rib(side * 2.238, reach * 0.69, 0, reach)
      }
      if ((s === 1) === (o.code === '076')) {
        b.uplight?.(first, (X) => 0.17 + 0.42 * Math.min(1, Math.abs(X - x) / reach))
      }
    }
  }
  // Small floodlight housings punctuate the parapet in the dusk photo.
  // The wash itself is baked into the wall vertices.
  const dir = o.code === '076' ? 1 : -1,
    lip = (dir === 1 ? east : west) - dir * 0.193
  for (let j = -2; j <= 4; j++) {
    const z = entryZ + j * 2 * bay
    b.box(lip, coping + 0.087, z, 0.073, 0.175, 0.076, '#5a6060')
    b.box(lip, coping + 0.212, z, 0.195, 0.164, 0.233, '#4b5354', 0, dir * 0.34)
    b.box(lip + dir * 0.084, coping + 0.242, z, 0.041, 0.139, 0.202, '#9caaa6', 0, dir * 0.34)
  }
  mechanical(b, o)
  if (o.code === '077') solar(b)
}

// South end of the Behavioral Biology building. The lecture directions
// show four tall lights in a single projecting opening. The angled side
// panels and recessed returns read as solid concrete in that photograph.
function biologyWindow(b, len, face, box) {
  const center = len / 2,
    module = 1.244,
    w = 4 * module
  box(center, 7.125, w + 0.36, 13.91, 0.216, 0.465, concrete)
  face(center - w / 2, 0.211, w, 13.65, 0.459, dark)
  for (let i = -2; i < 2; i++) {
    const start = center + i * module
    for (const [base, h] of [
      [0.247, 2.026],
      [2.411, 3.267],
      [5.816, 3.223],
      [9.179, 3.287],
      [12.614, 1.157],
    ]) {
      face(start + 0.06, base, module - 0.12, h, 0.479, '#384447')
      box(start + module / 2, base + h * 0.59, module - 0.086, 0.045, 0.495, 0.051, iron)
    }
  }
  for (let i = -2; i <= 2; i++) {
    box(center + i * module, 7.049, 0.125, 13.607, 0.521, 0.152, iron)
    box(center + i * module, 7.049, 0.078, 13.607, 0.619, 0.071, edge)
  }
  for (const y of [2.343, 5.746, 9.11, 12.543])
    box(center, y, w + 0.07, 0.092, 0.489, 0.068, '#514942')
  b.steps.solids.box(-55.925, -35.659, w + 0.39, 0.69, 0, 0.118, 14.094)
}

// Each repeated concrete fold consists of two slanted faces. The short
// facet between folds is a tall slot of dark-framed glazing.
function wall(b, o, [x, z], [X, Z], low = false, entrance = false, ramo = -1) {
  const len = Math.hypot(X - x, Z - z)
  if (!len) return
  const t = (X - x) / len,
    r = (Z - z) / len,
    yaw = Math.atan2(-r, t)
  const point = (u, y, s) => [x + t * u - r * s, y, z + r * u + t * s]
  function face(u, y, w, h, s, color, glow, shade = 1) {
    b.quad(
      point(u, y, s),
      point(u + w, y, s),
      point(u + w, y + h, s),
      point(u, y + h, s),
      color,
      shade,
      glow,
    )
  }
  function box(u, y, w, h, s, d, c) {
    b.box(...point(u, y, s), w, h, d, c, yaw)
  }
  function shape(corners, s, color, glow, shade = 1) {
    b.quad(...corners.map(([u, y]) => point(u, y, s)), color, shade, glow, false)
  }
  const west = o.code === '076',
    bayFace =
      Math.abs(Z - z) > 1 &&
      (west
        ? Math.min(x, X) > -46.7 || Math.max(x, X) < -65.46
        : Math.max(x, X) < 0.65 || Math.min(x, X) > 17.39)
  const mallSide = bayFace && (west ? x > -50 : x < 2)
  const slot = bayFace && Math.abs(X - x) < 0.22 && len > 1.52 && len < 2.15
  const top = low ? service : 14.224,
    color = profiles[o.code].wall
  if (low) {
    face(0, -1.64, len, top + 1.64, 0, color, 0, 0.55)
    box(len / 2, top - 0.096, len + 0.055, 0.21, 0.021, 0.15, edge)
    return
  }
  const start = b.count
  const rows = mallSide ? [-2, 2.38, 4.74, 7.9, 10.18, 11.84, 12.98, top] : [-2, 2.38, top]
  for (let j = 1; j < rows.length; j++) {
    face(0, rows[j - 1], len, rows[j] - rows[j - 1], 0, slot ? dark : color, 0, j === 1 ? 0.43 : 1)
  }
  if (mallSide && !slot) {
    b.uplight?.(start, (_, y, Z) => {
      const q = (Z - entryZ) / bay,
        distance = bay * (q - Math.floor(q) - 0.5)
      return 0.015 + 0.92 / (1 + 0.18 * distance ** 2 + 0.166 * (y - 13.13) ** 2)
    })
  }
  if (!west && ramo>=0 && ramo<ramoFront.length-1) {
    ramoWall(b,ramo,len,face,box)
    return
  }
  if (west && z > -39.5 && Z > -39.5) {
    if (z > -36 && Z > -36) biologyWindow(b, len, face, box)
    else {
      for (const y of [2.46, 5.94, 9.58, 13.12])
        face(0,y,len,.029,.007,'#a08f7f')
    }
    return
  }
  if (entrance) {
    biologyDoors(len, slot, face, box)
    const d = slot ? 0.266 : 0.176
    const [u, , v] = point(len / 2, 2.47, d / 2)
    b.steps.solids.box(u, v, len, d, yaw, 2.36, 5.94)
    // Glass fills all three folds, so skip the regular wall and slot trim.
    biologyTransoms(b, len, slot, top, face, box, shape)
    return
  }
  if (len < 1.36) return
  if (!slot) {
    face(0, 9.58, len, 0.023, 0.017, '#aa9881')
    face(0, 5.94, len, 0.023, 0.017, '#aa9881')
    face(0, 13.12, len, 0.053, 0.021, '#817261')
    if (bayFace) return
  }
  const count = slot ? 1 : Math.max(1, Math.round(len / 4.3))
  const startY = 2.56,
    floor = 3.62
  for (let j = 0; j < count; j++) {
    const u = ((j + 0.5) * len) / count,
      w = slot ? len - 0.23 : Math.min(len - 0.31, 1.14)
    face(u - w / 2, -0.24, w, 13.9, 0.019, dark)
    for (const side of [-1, 1])
      box(u + side * (w / 2 + 0.011), 7.45, 0.134, 12.23, 0.139, 0.385, concrete)
    for (let k = 0; k < 3; k++) {
      const y = startY + k * floor
      face(u - w / 2 + 0.079, y, w - 0.158, floor - 0.48, 0.037, '#384447')
      box(u, y + 1.04, w, 0.073, 0.064, 0.044, iron)
      face(u - w / 2, y + floor - 0.45, w, 0.32, 0.056, '#514337')
    }
    face(u - w / 2 + 0.079, 0.13, w - 0.158, 2.15, 0.034, '#384447', 0)
    box(u, 7.49, 0.044, 12.25, 0.082, 0.058, iron)
  }
}

// Walking Through Caltech at 6:55. Metal double doors and dark
// sidelights below the central slot, flush with the folded bay.
function biologyDoors(len, leaves, face, box) {
  const metal = '#c8bca7',
    glass = '#333842',
    mid = len / 2
  face(0, 2.29, len, 3.65, 0.026, dark)
  face(0.065, 4.797, len - 0.13, 1.065, 0.062, '#393635', 0.079)
  // Two leaves in the middle bay, one broad pane in each side light.
  for (const s of leaves ? [-1, 1] : [0]) {
    const u = mid + (s * len) / 4,
      w = (leaves ? mid : len) - 0.111
    if (leaves) {
      face(u - w / 2, 2.623, w, 0.701, 0.068, glass, 0.122)
      face(u - w / 2, 3.453, w, 1.219, 0.068, glass, 0.122)
      box(u, 2.539, mid, 0.176, 0.111, 0.112, metal)
      box(u, 3.382, mid, 0.142, 0.111, 0.112, metal)
      box(u, 3.407, mid - 0.19, 0.044, 0.232, 0.043, '#989894')
      for (const side of [-1, 1]) box(u + side * 0.329, 3.407, 0.049, 0.047, 0.19, 0.105, '#989894')
      face(u - 0.126, 3.851, 0.252, 0.32, 0.079, '#e2ddce')
      for (let i = 0; i < 4; i++) face(u - 0.098, 4.083 - i * 0.038, 0.185, 0.011, 0.092, '#9a9884')
    } else {
      face(u - w / 2, 2.476, w, 2.216, 0.062, glass, 0.079)
      box(u, 3.337, len, 0.058, 0.098, 0.087, metal)
    }
  }
  if (leaves) box(mid, 3.603, 0.089, 2.27, 0.103, 0.103, metal)
  for (const y of [4.736, 5.907]) box(mid, y, len, 0.096, 0.102, 0.128, metal)
}

// Lower edge, treetop slope, tint at the upper edge, and multiplier
// for the lower edge in linear light. Fade into the next tint without
// drawing additional frames or lighting the mullions.
const reflections = [
  [5.955, 0, '#28313d', .73],
  [7.28, 0.29, '#323e4d', .61],
  [8.21, 0.17, '#3c4b5d', .67],
  [9.58, 0, '#485a6f', .68],
  [11.16, 0, '#3d4c5e', 1.38],
  [12.31, 0, '#303c4c', 1.61],
  [13.13, 0],
]

// Video bfudwF9ideA at 265.7 s shows glass up to the eave in all three
// folds, with pendants and paired lights behind it. Heights follow the
// existing floor lines. The lamp sizes and positions are estimates.
function biologyTransoms(b, len, middle, top, face, box, shape) {
  const mid = len / 2,
    // Reverse the middle slope so the tree line meets at both folds.
    lean = middle ? -1 : 1
  face(0, 5.94, len, top - 5.94, 0.026, dark)
  for (let i = 1; i < reflections.length; i++) {
    const [low, a, tint, shade] = reflections[i - 1],
      [high, c] = reflections[i]
    shape(
      [
        [0.06, low - lean * a],
        [len - 0.06, low + lean * a],
        [len - 0.06, high + lean * c],
        [0.06, high - lean * c],
      ],
      0.052,
      tint,
      0.079,
      shade,
    )
  }
  // The three dark pendants are BELOW the first crossbar. The warm
  // paired strips are visible farther back, just over the door heads.
  const lights = b.count
  for (const y of [4.942, 5.062])
    face(mid - len * .41, y, len * .82, .064, .076, '#d6c1aa', undefined, .66)
  b.uplight?.(lights, (_, y) => y < 5 ? 0.42 : 0.57)
  const lamp = '#201e20'
  face(mid - 0.011, 5.618, 0.022, 0.255, 0.091, lamp, 0)
  face(mid - 0.114, 5.224, 0.228, 0.394, 0.091, lamp, 0)
  shape(
    [
      [mid - 0.079, 5.19],
      [mid + 0.079, 5.19],
      [mid + 0.114, 5.224],
      [mid - 0.114, 5.224],
    ],
    0.091,
    '#181b1d',
    0,
  )
  face(mid - .078, 5.245, .042, .357, .104, '#494646', 0, .59)
  face(mid + .034, 5.231, .06, .38, .099, '#272328', 0, .72)
  face(mid - .072, 5.198, .144, .017, .105, '#81766e', 0)
  for (const u of [0.03, len - 0.03]) box(u, 7.8, 0.104, 10.66, 0.109, 0.126, iron)
  for (const y of [9.58, 13.08]) box(mid, y, len, 0.1, 0.102, 0.128, iron)
}

function lowWing(b, o) {
  const wing = o.p.slice(61, 80)
  for (const tri of ShapeUtils.triangulateShape(
    wing.map((v) => new Vector2(...v)),
    [],
  )) {
    for (const i of tri) {
      const [x, z] = wing[i]
      b.vertex(x, service, z, '#b6afa2')
    }
  }
  for (let i = 61; i < 79; i++) wall(b, o, o.p[i], o.p[i + 1], true)
}

export function mallHall(b, o) {
  hallCanopy(b, o)
  const west = o.code === '076'
  if (west) lowWing(b, o)
  else hallEntry(b, o)
  const p = o.p
  for (let i = 0; i < p.length; i++) {
    if (!west && (i === 16 || i === 17)) continue
    if (west && i >= 61 && i < 79) {
      if (i === 61) {
        const a = [serviceX, p[61][1]],
          c = [serviceX, p[79][1]]
        wall(b, o, p[61], a)
        wall(b, o, a, c)
        wall(b, o, c, p[79])
      }
      continue
    }
    wall(b, o, p[i], p[(i + 1) % p.length], false, west && i >= 44 && i <= 46, i - ramoStart)
  }
}
