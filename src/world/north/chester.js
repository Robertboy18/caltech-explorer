import { membranes, tileLift } from './northRoofs'
import { hedge } from '../grounds/walkDetails'
import { fireStationContacts, raiseFireRoof } from './fireRoof'

const trim = '#fff7e8',
  plaster = '#f8e9cf',
  metal = '#332e2a',
  glass = '#344454',
  tile = '#ae553c',
  membrane = '#e9e5da',
  flashing = '#cbc6b9',
  seam = '#8d8980',
  wood = '#805036'
const half = Math.PI / 2

// A wall faces local +X. Its window positions run along local Z.
// Plans follow the mapped corners, elevations are photo estimates.
function face(b, x, y, z, a = 0) {
  const cos = Math.cos(a),
    sin = Math.sin(a)
  const point = (d, v, u) => [
    x + d * cos + u * sin,
    y + v,
    z - d * sin + u * cos,
  ]
  const box = (d, v, u, D, H, W, c, rz = 0, rx = 0) =>
    b.box(...point(d, v, u), D, H, W, c, a, rz, rx)
  function opening(
    u,
    base,
    w,
    h,
    arched = false,
    n = 2,
    color = glass,
    frame = metal,
  ) {
    const r = w / 2
    box(0.04, base + h / 2, u, 0.1, h, w, color)
    if (arched) {
      const arc = (i, R, d) =>
        point(
          d,
          base + h + Math.sin((i * Math.PI) / 16) * R,
          u + Math.cos((i * Math.PI) / 16) * R,
        )
      for (let i = 0; i < 16; i++) {
        b.quad(
          arc(i, 0, 0.09),
          arc(i, 0.09 + r, 0.09),
          arc(i + 1, 0.09 + r, 0.09),
          arc(i + 1, 0, 0.09),
          color,
        )
        b.quad(
          arc(i, r, 0.12),
          arc(i, r + 0.1, 0.12),
          arc(i + 1, r + 0.1, 0.12),
          arc(i + 1, r, 0.12),
          frame,
        )
      }
    }
    for (let i = 0; i <= n; i++) {
      const off = (i * w) / n - r,
        H = h + (arched ? Math.sqrt(Math.max(0, r * r - off * off)) : 0)
      box(
        0.12,
        base + H / 2,
        u + off,
        0.064,
        H,
        i === 0 || i === n ? 0.085 : 0.035,
        frame,
      )
    }
    for (let i = 0; i <= (n > 3 ? 4 : 1); i++)
      box(0.12, base + h - (i * h) / 4, u, 0.069, 0.043, w, frame)
    box(0.11, base - 0.06, u, 0.24, 0.12, w + 0.2, trim)
  }
  // With terrain, spread the fall at the toe evenly over the risers.
  function steps(u, n, width, depth, terrain) {
    const [toeX, , toeZ] = point(depth + (n - 1) * 0.35, 0, u),
      toeOffset = terrain ? terrain(toeX, toeZ) - y : 0
    for (let i = 0; i < n; i++) {
      const D = i ? 0.35 : depth,
        H = (n - i) * 0.15 + (toeOffset * i) / n
      b.tread(
        ...point(i ? depth + (i - 0.5) * D : depth / 2, H / 2 - 0.45, u),
        D,
        H + 0.9,
        width,
        '#cfbeaa',
        a,
      )
    }
  }
  function gable(u, w, h, rise, depth) {
    const slope = Math.atan2(rise, w / 2)
    for (const s of [-1, 1]) {
      box(
        -depth / 2,
        h + rise / 2,
        u + (s * w) / 4,
        depth + 0.76,
        0.16,
        Math.hypot(w / 2, rise) + 0.12,
        '#58544f',
        0,
        s * slope,
      )
      box(
        0.39,
        h + rise / 2,
        u + (s * w) / 4,
        0.1,
        0.19,
        Math.hypot(w / 2, rise) + 0.12,
        trim,
        0,
        s * slope,
      )
    }
    for (const d of [0, -depth]) {
      const peak = point(d, h + rise, u),
        left = point(d, h, u - w / 2),
        right = point(d, h, u + w / 2)
      b.quad(left, peak, right, left, plaster)
      b.quad(right, peak, left, right, plaster)
    }
  }
  return { box, opening, steps, point, gable }
}

// Facilities control 107 along the north wall. Joinery sizes are estimates.
function northDoor({ box, point }, y, g) {
  const u = -17.71
  const [x, , z] = point(0, 0, u),
    sill = g(x, z) - y
  box(0.04, sill + 1.2, u, 0.1, 2.4, 1.1, wood)
  box(0.1, sill + 1.60, u, 0.03, 1.2, 0.72, glass)
  for (const s of [-1, 1])
    box(0.12, sill + 1.2, u + s * 0.59, 0.064, 2.4, 0.085, metal)
  box(0.12, sill + 2.43, u, 0.069, 0.085, 1.265, metal)
  box(0.096, sill + 1.05, u + 0.45, 0.02, 0.39, 0.087, metal)
  for (const offset of [-0.122, 0.122])
    box(0.14, sill + 1.05 + offset, u + 0.45, 0.086, 0.038, 0.042, flashing)
  box(0.185, sill + 1.05, u + 0.45, 0.039, 0.284, 0.042, flashing)
  // The threshold is let into the ground to cover the slight cross fall.
  box(0.14, sill - 0.04, u, 0.28, 0.16, 1.3, flashing)
}

// Inner and outer sections are [back, front, half-width] on the east face.
function membraneRoof(b, { box, point }, tilePlan, y, H) {
  const { outer, inner, crest, deck } = tilePlan
  const lift = tileLift(tilePlan, y)
  const level = (Y) => Y - y + lift,
    top = level(crest)
  const ring = ([back, front, U], v) => [
    point(back, v, -U),
    point(back, v, U),
    point(front, v, U),
    point(front, v, -U),
  ]
  const eave = ring(outer, H),
    ridge = ring(inner, top),
    foot = ring(inner, level(deck[0][1]))
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    b.quad(eave[i], eave[j], ridge[j], ridge[i], tile)
    if (i % 2) b.quad(ridge[i], ridge[j], foot[j], foot[i], flashing)
  }
  // A shallow tile nose covers the cornice top at the very edge.
  const [back, front, U] = outer
  for (const d of [back + 0.06, front - 0.06])
    box(d, H, 0, 0.12, 0.1, 2 * U, tile)
  for (const s of [-1, 1])
    box((back + front) / 2, H, s * (U - 0.06), front - back - 0.24, 0.1, 0.12, tile)

  // The seam borders the deck in the same plane, so nothing overlaps.
  const [d0, d1] = inner,
    edge = deck[0][0] - deck[1][0]
  const section = [
    ...deck.map(([u, Y]) => [-u, level(Y)]),
    ...[...deck].reverse().map(([u, Y]) => [u, level(Y)]),
  ]
  for (let i = 1; i < section.length; i++) {
    const [u0, v0] = section[i - 1],
      [u1, v1] = section[i]
    const middle = i === 1 || i === section.length - 1 ? seam : membrane
    for (const [l, r, c] of [
      [d0, d0 + edge, seam],
      [d0 + edge, d1 - edge, middle],
      [d1 - edge, d1, seam],
    ])
      b.quad(point(l, v0, u0), point(l, v1, u1), point(r, v1, u1), point(r, v0, u0), c)
    b.quad(point(d0, top, u0), point(d0, top, u1), point(d0, v1, u1), point(d0, v0, u0), flashing)
    b.quad(point(d1, top, u1), point(d1, top, u0), point(d1, v0, u0), point(d1, v1, u1), flashing)
  }
}

// The 2026 Facilities layer shows two dark top openings on each tall
// Chester cabinet. Roof and casing heights come from northRoofs.
export function chesterPlant(b, {tile,lift}) {
  const { x,z,angle,deck,plant } = tile
  const { box,point } = face(b,x,lift,z,angle)
  const bottom = deck.at(-1)[1] - .02
  for (const [l,r,t,d,h] of plant) {
    const c = (l+r)/2, m = (t+d)/2, w = r-l, depth = d-t
    const vent = h>15 && w>2
    const top = vent ? h-.04 : h
    box(c,(bottom+top-.09)/2,m,w-.05,top-bottom-.09,depth-.05,'#939793')
    box(c,top-.045,m,w,.09,depth,'#d0d1ca')
    if (vent) for (const offset of [-.69,.69]) {
      const a=c-.86, v=m+offset
      const p=i=>point(a+.51*Math.cos(i*Math.PI/4),h,v+.51*Math.sin(i*Math.PI/4))
      // Recesses are visible straight down. Blade counts are unresolved.
      for (let i=0;i<8;i+=2)
        b.quad(point(a,h,v),p(i+2),p(i+1),p(i),'#525a59')
    }
  }
}

export function chester(b, o, g) {
  if (o.code === '011') return cottage(b, g)
  const imss = o.code === '010',
    { x, z, angle: a, height: H } = membranes[o.code]
  const y = g(x + 2, z),
    D = imss ? 31 : 46.94,
    W = imss ? 33.24 : 13.6
  const { box, opening, steps, point } = face(b, x, y, z, a)
  box(-D / 2, H / 2 - 1, 0, D, H + 2, W, plaster)
  box(-D / 2, H - 0.08, 0, D + 1.62, 0.23, W + 1.62, trim)
  membraneRoof(b, { box, point }, membranes[o.code], y, H)
  for (const s of [-1, 1]) {
    const side = face(b, ...point(-D / 2, 0, (s * W) / 2), a - s * half)
    const back = face(
      b,
      ...point(s === 1 ? 0 : -D, 0, 0),
      s === 1 ? a : a + Math.PI,
    )
    if (imss) {
      for (let j = -3; j <= 3; j++) {
        back.opening(
          s === 1
            ? [-14, -10.45, -3.01, 1.34, 5.69, 10.04, 14.39][j + 3]
            : j * 4.48,
          1.06,
          2.34,
          2.31,
          true,
          6,
          glass,
          '#7f8276',
        )

        side.opening(j * 4.14, 1.06, 2.34, 2.31, true, 6, glass, '#7f8276')
      }
    } else {
      side.box(0.055, 5.43, 0, 0.14, 0.2, D, '#decbb3')
      for (let j = -6; j <= 6; j++) {
        // The north campus door takes the place of one lower window.
        if (s < 0 && j === -5) northDoor(side, y, g)
        else
          side.opening(
            j * 3.48,
            1.59,
            j === -6 || j === 6 ? 0.95 : 1.35,
            2.12,
            Math.abs(j) === 6,
          )
        side.opening(j * 3.48, 5.63, 2.18, 1.69, false, 4)
      }
      for (let j = -1; j <= 1; j++) back.opening(j * 3.02, 5.65, 2.48, 1.67)
      if (s < 0)
        for (let j = -1; j <= 1; j++) back.opening(j * 3.45, 1.59, 1.35, 2.12)
    }
  }
  if (imss) {
    const u = -6.62
    opening(u, 0.9, 1.87, 2.32, true, 2, wood, '#ba9771')
    steps(u, 6, 2.81, 1.28)
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 10; i++)
        box(
          0.3 + i * 0.25,
          1.35 - Math.max(0, i - 4) * 0.12,
          u + s * 1.32,
          0.04,
          0.95,
          0.04,
          metal,
        )
      box(0.78, 1.83, u + s * 1.32, 1.06, 0.05, 0.05, metal)
      box(2.05, 1.47, u + s * 1.32, 1.7, 0.05, 0.05, metal, -0.45)
    }
    hedge(b, g, 57.94, -425.31, 0, 19.98, 1.68)
    hedge(b, g, 57.94, -436.65, 0, 5.97, 1.47)
  } else {
    opening(4.32, 1.74, 0.69, 1.75, true)
    opening(0.45, 1.05, 1.92, 2.56)
    for (const s of [-1, 1]) {
      opening(0.45 + s * 1.51, 1.05, 0.62, 2.56, false, 1)
      box(1.22, 1.06, 0.45 + s * 1.47, 0.87, 1.86, 0.77, trim)
      box(1.22, 3.21, 0.45 + s * 1.47, 0.075, 2.54, 0.075, metal)
      box(1.22, 4.55, 0.45 + s * 1.47, 0.24, 0.38, 0.24, '#e2bd82')
      box(1.22, 4.79, 0.45 + s * 1.47, 0.34, 0.1, 0.34, metal)
    }
    for (let i = -5; i <= 5; i++)
      for (let j = 0; j < 5; j++)
        box(
          0.04,
          3.82 + j * 0.33,
          0.45 + i * 0.33,
          0.09,
          0.314,
          0.314,
          (i + j) % 2 ? '#d6a07b' : trim,
        )
    steps(0.45, 7, 2.02, 1.6, g)
    hedge(b, g, 13, -375.96, 38, -1.47, 0.82)
  }
}

function cottage(b, g) {
  const y = g(93, -398)
  const { box, opening, steps, gable } = face(b, 94, y, -398, Math.PI)
  box(-7, 1.17, 0, 14, 4.46, 9.5, plaster)
  gable(0, 9.5, 3.4, 2.81, 14)
  box(0.39, 5.56, 0, 0.13, 0.12, 2.21, trim)
  box(0.39, 5.89, 0, 0.13, 0.68, 0.12, trim)
  for (const s of [-1, 1]) {
    opening(s * 2.92, s === 1 ? 1.31 : 0.94, 2.56, 1.55, false, 4, glass, trim)
    const side = face(b, 101, y, -398 + s * 4.75, -s * half)
    for (let i = -2; i <= 2; i++)
      side.opening(i * 2.58, 1.41, 1.14, 1.48, false, 2, glass, trim)
    face(b, 108, y, -398).opening(
      s * 2.9,
      1.15,
      2.55,
      1.6,
      false,
      4,
      glass,
      trim,
    )
  }
  box(0.44, 1.49, -0.57, 1, 3.56, 2.44, plaster)
  const porch = face(b, 93.05, y, -397.43, Math.PI)
  porch.gable(0, 2.44, 3.26, 0.89, 1.15)
  porch.opening(0, 0.6, 1.09, 1.96, true, 1, wood, wood)
  porch.steps(0, 4, 2.36, 1.23)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++)
      porch.box(
        0.32 + i * 0.19,
        1.12 - Math.max(0, i - 5) * 0.095,
        s * 1.13,
        0.031,
        1,
        0.031,
        metal,
      )
    porch.box(0.77, 1.62, s * 1.13, 1.01, 0.04, 0.04, metal)
    porch.box(1.69, 1.41, s * 1.13, 0.98, 0.04, 0.04, metal, -0.46)
  }
  for (let i = 0; i < 7; i++)
    box(
      0.12 + i * 0.1,
      3.34 - 0.015 * i * i,
      2.92,
      0.16,
      0.11,
      3.04,
      '#183e39',
      -0.23 * i,
    )
  hedge(b, g, 90, -399.35, 0, -3.22, 1)
  hedge(b, g, 91, -395.53, 0, 2.1, 0.83)
  // Del Mar side behind the stepped block wall.
  for (let i = 0; i < 46; i++) {
    const x = 92 + i * 0.5,
      z = -383.42 - i * 0.152,
      h = i < 4 ? 0.49 : i < 19 ? 0.84 : 1.64
    b.box(x, g(x, z) + h / 2 - 0.05, z, 0.517, h + 0.1, 0.27, '#dfdbcb', 0.295)
    b.box(x, g(x, z) + h + 0.04, z, 0.524, 0.09, 0.32, trim, 0.295)
  }
  hedge(b, g, 92, -385.64, 20, -6.08, 3.39)
  hedge(b, g, 90, -387, 9, -2.7, 2.56)
}

export function fireStation(b, g) {
  const y = g(279, -408)
  const { box, opening } = face(b, 274, y, -407.78, half)
  box(-13.62, 2.14, 0.87, 27.26, 6.98, 28.46, trim)
  box(-13.7, 2, -16.19, 22.48, 6.66, 5.74, trim)
  box(-13.7, 2, 16.35, 20.46, 6.67, 2.58, trim)
  box(-13.6, 5.77, -0.72, 29.94, 0.28, 39.4, '#564234')
  box(-13.6, 5.99, -0.72, 28.51, 0.19, 38.06, '#acada8')
  raiseFireRoof(b)
  if (b.contacts?.box) fireStationContacts(b.contacts, y)
  box(0.03, 4.53, -7.81, 0.13, 2.12, 10.91, '#64717f')
  for (const u of [-11, -6, -3.86]) {
    face(b, 274, y, -407.86, half).opening(
      u,
      3.6,
      u === -11 ? 1.01 : 2,
      1.85,
      false,
      4,
    )
    opening(u, 0.39, 1.05, 1.89)
  }
  for (const s of [-1, 1]) {
    const side = face(b, 291.66, y, -394)
    if (s === 1)
      for (let j = -2; j <= 2; j++)
        for (const v of [0.67, 3.58])
          side.opening(j * 3.89, v, 1.78, 1.71, false, 4)
    const x = 278.83 + s * 2.38
    b.cyl(x, y + 5.43, -409.13, 0.053, 11.14, '#aaa9a0')
    b.box(x, y + 0.24, -409.13, 0.47, 0.57, 0.47, trim)
  }
  // West public entrance. The timber canopy stands on eight masonry piers.
  const west = face(b, 254.94, y, -394.08, Math.PI)
  west.box(0.02, 4.68, 0, 0.11, 1.99, 22.47, '#667584')
  west.box(0.14, 3.49, 0, 0.36, 0.58, 22.61, trim)
  west.box(0.46, 5.54, 0, 1.19, 0.21, 23.72, '#804e35')
  for (const u of [-8.4, -2.8, 2.8, 8.4]) {
    west.box(0.12, 4.62, u, 0.15, 1.89, 1.85, trim)
    face(b, 254.73, y, -394.08 - u, Math.PI).opening(
      0,
      3.77,
      1.32,
      1.64,
      false,
      4,
    )
  }
  for (const u of [-9.9, -7.5, -5.45, -1.85, 6.91, 9.57])
    west.opening(u, 0.84, 1.13, 1.69, false, 4)
  west.opening(3.65, 0.49, 3.89, 2.08, false, 6)
  west.box(0.17, 1.25, 5.01, 0.12, 2.53, 1.18, metal)
  west.box(0.25, 1.33, 5.01, 0.06, 2.19, 0.98, glass)
  west.box(2.46, 2.96, 0, 0.24, 0.24, 22.91, metal)
  for (let i = -20; i <= 20; i++)
    west.box(1.55, 3.15, i * 0.575, 3.31, 0.19, 0.085, '#48332a')
  for (let i = 0; i < 8; i++) {
    const u = (i - 3.5) * 3
    west.box(2.46, 1.03, u, 0.72, 2.79, 0.69, trim)
    west.box(2.46, 2.64, u, 0.32, 0.51, 0.34, metal)
    west.box(1.57, 2.86, u, 3.25, 0.21, 0.21, metal)
  }
  // Three sectional doors share the surveyed 14.32 m apron.
  for (let j = -1; j <= 1; j++) {
    const u = 4.83 + j * 4.77
    box(0.04, 2.06, u, 0.14, 4.21, 4.42, metal)
    for (let i = 0; i < 8; i++)
      box(0.15, 0.256 + i * 0.51, u, 0.11, 0.498, 4.21, '#a5aaa9')
    face(b, 274, y, -407.96, half).opening(
      u,
      1.04,
      4.06,
      2.02,
      false,
      4,
      glass,
      '#b9bdbc',
    )
    for (const s of [-1, 1])
      box(0.27, 2.1, u + s * 2.27, 0.55, 4.32, 0.22, trim)
    face(b, 278.83 + j * 4.77, y, -380.51, -half).opening(
      0,
      0.06,
      4.12,
      3.89,
      false,
      4,
    )
  }
  hedge(b, g, 261.3, -409.13, 8.11, 0, 1.13)
}
