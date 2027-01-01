import { IcosahedronGeometry } from 'three'
import { hedge } from '../grounds/walkDetails'

// Hill Avenue. Plans follow the campus polygons. Heights and details are
// estimated from the November 2026 and July 2022 street views.
const ivory = '#fff4dc',
  wood = '#67412f',
  iron = '#352e2b',
  brick = '#a86147'
const leaf = new IcosahedronGeometry(1, 0)
const sides = [-1, 1]

export function presidentEntry(b, g) {
  const x = 331.25,
    z = -122.55,
    y = g(x + 0.55, z)
  const box = (d, v, u, D, H, W, c) => b.box(x + d, y + v, z + u, D, H, W, c)
  b.tread(x + 0.42, y + 0.065, z, 0.88, 0.15, 2.24, brick)
  box(0.18, 1.02, 0, 0.38, 1.8, 1.64, iron)
  box(0.39, 1.02, 0, 0.05, 1.8, 1.42, '#87472b')
  for (const s of sides) {
    box(0.23, 1.02, s * 0.89, 0.49, 1.8, 0.2, ivory)
    for (const v of [0.61, 1.45]) {
      box(0.425, v, s * 0.32, 0.04, 0.68, 0.51, wood)
      box(0.45, v, s * 0.32, 0.03, 0.59, 0.42, '#995337')
    }
  }
  box(0.49, 1.16, -0.56, 0.11, 0.19, 0.074, '#d7ac61')
  const arc = (i, r, d) => [
    x + d,
    y + 1.92 + Math.sin((i * Math.PI) / 24) * r,
    z + Math.cos((i * Math.PI) / 24) * r,
  ]
  for (let i = 0; i < 24; i++) {
    for (const [r, R, d, c] of [
      [0, 0.71, 0.415, '#87472b'],
      [0.71, 0.79, 0.37, iron],
      [0.79, 0.99, 0.475, ivory],
    ])
      b.quad(arc(i, r, d), arc(i + 1, r, d), arc(i + 1, R, d), arc(i, R, d), c)
    for (const r of [0.79, 0.99])
      b.quad(
        arc(i, r, 0),
        arc(i + 1, r, 0),
        arc(i + 1, r, 0.475),
        arc(i, r, 0.475),
        ivory,
      )
  }
  // Dense clipped street hedge, with a gap either side of the brick walk.
  for (const [start, end] of [
    [-138.6, -123.65],
    [-121.94, -113.45],
  ]) {
    const n = Math.ceil((end - start) / 0.45),
      step = (end - start) / n
    for (let i = 0; i < n; i++) {
      const u = start + (i + 0.5) * step,
        h = g(357.5, u)
      b.box(357.5, h + 1.29, u, 1.76, 2.64, step + 0.01, '#34502b')
      for (const s of sides)
        for (let j = 0; j < 6; j++) {
          const t = i * 27 + j * 9 + s
          b.shape(
            leaf,
            357.5 + s * 0.84,
            h + 0.27 + j * 0.42 + 0.08 * Math.sin(t),
            u + 0.1 * Math.cos(t),
            0.29,
            0.36,
            0.34,
            ['#405f30', '#537339', '#38572b', '#466731'][Math.abs(t) % 4],
            t,
            0.25 * Math.sin(t),
          )
        }
    }
  }
}

export function carriageGarage(b, o, g) {
  const [l, t, r, d] = o.bounds,
    y = g(r + 0.2, (t + d) / 2)
  b.box((l + r) / 2, y + 1.1, (t + d) / 2, r - l, 3.8, d - t, '#e9d7bd')
  for (const s of sides)
    b.box(
      (l + r) / 2 + s * 1.73,
      y + 3.52,
      (t + d) / 2,
      3.68,
      0.18,
      d - t + 0.6,
      wood,
      0,
      -s * 0.31,
    )
  for (let i = 0; i < 3; i++) {
    const z = t + ((i + 0.5) * (d - t)) / 3
    b.box(r + 0.06, y + 1.22, z, 0.14, 2.57, 3, iron)
    for (let j = 0; j < 5; j++)
      b.box(r + 0.15, y + 0.25 + j * 0.48, z, 0.07, 0.454, 2.82, wood)
    for (let j = -2; j <= 2; j++)
      b.box(r + 0.2, y + 2.15, z + j * 0.54, 0.04, 0.29, 0.46, '#344454')
  }
}

// Local elevations share the door threshold datum. Front faces look east.
export function hillHouse(b, o, g) {
  const einstein = o.code === '007',
    alumni = o.code === '097'
  const [l, t, r, d] = o.bounds
  const north = !!o.code && !einstein && !alumni
  const y = north
    ? g(r + 0.6, (t + d) / 2)
    : einstein
      ? g(342.4, -217)
      : alumni
        ? g(340, -235.2)
        : g(342, -278.4)
  const roof =
    {
      '071': '#615e54',
      '070': '#ae553c',
      '098': '#737773',
      '067': '#788777',
      390: '#695042',
    }[o.code] || (alumni ? '#918c81' : '#795c4b')
  const frame = north && o.code !== '009' ? ivory : einstein ? '#725139' : iron
  const box = (x, v, z, D, H, W, c, ...angles) =>
    b.box(x, y + v, z, D, H, W, c, ...angles)
  const point = (x, v, z) => [x, y + v, z]
  function sash(x, v, z, w, h, angle = 0) {
    const bar = (a, j, depth, W, H, c) =>
      box(
        x + depth * Math.cos(angle) + a * Math.sin(angle),
        v + j,
        z - depth * Math.sin(angle) + a * Math.cos(angle),
        0.065,
        H,
        W,
        c,
        angle,
      )
    bar(0, 0, 0.06, w + 0.18, h + 0.17, frame)
    bar(0, 0, 0.11, w, h, '#344454')
    for (let i = -1; i <= 1; i++) {
      bar((i * w) / 4, 0, 0.16, 0.04, h, frame)
      bar(0, (i * h) / 4, 0.16, w, 0.042, frame)
    }
    bar(0, -h / 2 - 0.11, 0.17, w + 0.34, 0.115, ivory)
  }
  function entry(x, z, base, pair) {
    const w = pair ? 1.94 : 1.2
    box(x + 0.06, base + 1.16, z, 0.16, 2.43, w + 0.28, frame)
    for (const s of pair ? sides : [0]) {
      const u = z + (s * w) / 4,
        W = pair ? w / 2 : w
      box(x + 0.16, base + 1.11, u, 0.095, 2.22, W - 0.04, wood)
      box(x + 0.22, base + 1.47, u, 0.05, 1.22, W - 0.22, '#344454')
      box(x + 0.24, base + 1.47, u, 0.05, 0.05, W - 0.2, wood)
      box(x + 0.23, base + 0.45, u, 0.07, 0.57, W - 0.22, '#503121')
      box(
        x + 0.3,
        base + 1,
        u - (s || 1) * (W / 2 - 0.11),
        0.08,
        0.3,
        0.055,
        '#d8ad62',
      )
    }
  }
  function steps(x, z, w) {
    for (let i = 0; i < 3; i++)
      b.tread(
        x + (i ? 0.845 + i * 0.35 : 0.51),
        y - 0.27 - i * 0.075,
        z,
        i ? 0.35 : 1.02,
        1.44 - i * 0.15,
        w,
        brick,
      )
  }
  function ridge(back, front, start, end, eave, rise) {
    const mid = (back + front) / 2,
      half = (front - back) / 2 + 0.32
    for (const s of sides) {
      box(
        mid + (s * half) / 2,
        eave + rise / 2,
        (start + end) / 2,
        Math.hypot(half, rise) + 0.12,
        0.18,
        end - start + 0.6,
        roof,
        0,
        -s * Math.atan2(rise, half),
      )
      const z = s < 0 ? start : end
      const peak = point(mid, eave + rise, z)
      b.quad(point(back, eave, z), point(front, eave, z), peak, peak, ivory)
    }
  }
  function gable(x, z, w, eave, rise, depth, color) {
    const half = w / 2
    for (const s of sides) {
      const peak = point(x, eave + rise, z),
        angle = s * Math.atan2(rise, half)
      b.quad(point(x, eave, z), point(x, eave, z + s * half), peak, peak, color)
      const len = Math.hypot(half, rise) + 0.44
      box(
        x - depth / 2,
        eave + rise / 2,
        z + (s * half) / 2,
        depth + 0.55,
        0.17,
        len,
        roof,
        0,
        0,
        angle,
      )
      box(
        x + 0.3,
        eave + rise / 2,
        z + (s * half) / 2,
        0.12,
        0.15,
        len,
        color === brick ? wood : ivory,
        0,
        0,
        angle,
      )
    }
  }
  // Follow the stepped walls on the side and rear, including the north drive.
  const plaster =
    o.code === '390' ? '#e6be70' : o.code === '098' ? '#f1deb4' : ivory
  const eave = north
    ? o.code === '009'
      ? 3.02
      : 6.22
    : einstein
      ? 5.86
      : alumni
        ? 5.48
        : 3.65
  o.p.forEach(([x, z], i) => {
    const [X, Z] = o.p[(i + 1) % o.p.length],
      len = Math.hypot(X - x, Z - z)
    const a = Math.atan2(x - X, z - Z)
    const wall = (bottom, top, c) =>
      box(
        (x + X) / 2,
        (bottom + top) / 2,
        (z + Z) / 2,
        0.16,
        top - bottom,
        len + 0.04,
        c,
        a,
      )
    wall(-1, 3, north ? plaster : alumni ? ivory : brick)
    wall(3, eave, plaster)
    if (Math.cos(a) > 0.9 || (o.code === '390' && Math.sin(a) > 0.9)) return
    const n = Math.floor(len / 2.96)
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n
      for (const v of eave > 5 ? [1.65, 4.37] : [1.65])
        sash(x + (X - x) * f, v, z + (Z - z) * f, 1.27, 1.51, a)
    }
  })
  if (north)
    return northHill({
      b,
      g,
      o,
      y,
      box,
      point,
      sash,
      steps,
      ridge,
      gable,
      roof,
      plaster,
      eave,
    })
  if (einstein) {
    ridge(329, 341.98, t, d, eave, 3.03)
    const z = -216.94
    box(342.13, 4.44, z, 0.76, 2.9, 4.24, brick)
    gable(342.51, z, 4.24, eave, 2.68, 6.6, brick)
    for (let i = -2; i <= 2; i++) {
      const h = 2.92 + 2.62 - Math.abs(i) * 1.23
      box(342.55, 3 + h / 2, z + i * 0.98, 0.15, h, 0.15, wood)
    }
    for (const s of sides)
      box(342.58, 6.45, z + s * 0.68, 0.16, 0.14, 2.09, wood, 0, 0, -s * 0.84)
    box(342.53, 3, z, 0.24, 0.22, 4.3, wood)
    box(342.52, 5.8, z, 0.21, 0.18, 4.3, wood)
    sash(342.61, 4.55, z, 1.68, 1.42)
    entry(341.93, z, 0, false)
    for (const [x, u] of [
      [341.84, -212.86],
      [341.8, -221.11],
    ]) {
      for (const v of [1.7, 4.56]) sash(x, v, u, 1.92, 1.48)
      box(x + 0.17, 3, u, 0.45, 0.16, 3.83, wood)
    }
    // Covered side entrance alongside the drive.
    entry(341.8, -223.24, 0, false)
    box(342.36, 2.79, -223.32, 1.51, 0.23, 2.14, wood)
    for (const s of sides)
      box(342.91, 1.33, -223.32 + s * 0.88, 0.16, 2.72, 0.16, wood)
    for (let i = 0; i < 8; i++) {
      const u = -212.7 - i * 1.11
      b.shape(
        leaf,
        344.35,
        g(344.35, u) + 0.56,
        u,
        0.84,
        0.82,
        0.83,
        i % 2 ? '#668039' : '#587130',
        i,
      )
    }
  } else if (alumni) {
    ridge(327.7, 337, t, d, eave, 2.2)
    box(337.87, 4.24, -242.22, 3.8, 2.52, 11.11, ivory)
    gable(339.8, -241.85, 11.15, eave, 2.97, 8.55, ivory)
    for (let i = 0; i < 24; i++)
      box(
        339.87,
        3 + i * 0.18,
        -242.22,
        0.028,
        0.018,
        Math.min(11.1, (8.4 - 3 - i * 0.18) * 3.6),
        '#cfc6ae',
      )
    for (const u of [-239.2, -243.83]) {
      sash(339.87, 1.65, u, 1.94, 2.03)
      for (const s of sides)
        box(340, 1.65, u + s * 1.32, 0.12, 2.17, 0.48, iron)
    }
    sash(339.88, 5.06, -241.85, 1.63, 2.01)
    for (let j = 0; j < 6; j++)
      box(339.91, 6.88 + j * 0.09, -241.85, 0.12, 0.058, 0.63, frame)
    sash(336.99, 4.45, -234.49, 1.85, 1.61)
    entry(336.99, -234.65, 0.45, true)
    b.tread(338.22, y - 0.27, -234.65, 2.48, 1.44, 3.96, brick)
    steps(339.43, -234.65, 2.96)
    box(338.57, 3.17, -234.65, 3.51, 0.28, 4.76, ivory)
    for (const s of sides) {
      const u = -234.65 + s * 1.74
      for (const off of [-0.17, 0.17])
        box(339.21, 1.74, u + off, 0.23, 2.65, 0.14, ivory)
      for (let j = 0; j < 10; j++)
        box(339.21, 0.61 + j * 0.25, u, 0.14, 0.04, 0.37, ivory)
      const v = -234.65 + s * 1.39
      for (const x of [339.58, 340.85]) box(x, 0.8, v, 0.045, 1.25, 0.045, iron)
      box(340.2, 1.36, v, 1.38, 0.05, 0.05, iron, 0, 0.21)
    }
    hedge(b, g, 340.91, -245, 0, 6.9, 0.64)
  } else {
    ridge(l, r, t, d, eave, 4.34)
    // Two adjoining clipped gables above the brick base.
    for (const z of [-274.8, -270.35]) {
      const p = (u, v) => point(r + 0.09, v, z + u)
      b.quad(p(-2.23, 3.4), p(2.23, 3.4), p(2.23, 5.94), p(-2.23, 5.94), ivory)
      b.quad(
        p(-2.23, 5.94),
        p(2.23, 5.94),
        p(1.45, 7.08),
        p(-1.45, 7.08),
        ivory,
      )
      for (const s of sides) {
        box(
          r - 3.46,
          6.51,
          z + s * 1.84,
          7.29,
          0.13,
          1.46,
          wood,
          0,
          0,
          s * 0.97,
        )
        box(r - 2, 4.69, z + s * 2.22, 4.14, 2.5, 0.08, ivory)
      }
      const peak = point(r - 2.13, 8, z)
      b.quad(p(-1.48, 7.08), p(1.48, 7.08), peak, peak, roof)
      for (const s of sides)
        b.quad(
          p(s * 1.48, 7.08),
          peak,
          point(r - 7, 8, z),
          point(r - 7, 7.08, z + s * 1.48),
          roof,
        )
      box(r + 0.15, 7.08, z, 0.21, 0.13, 3, iron)
      box(r + 0.15, 6.76, z, 0.11, 0.29, 0.32, iron)
      sash(r + 0.12, 5.14, z, 1.36, 1.75)
      sash(r + 0.04, 1.63, z, 1.74, 1.92)
    }
    box(r - 2.3, 4.24, -265.92, 3.98, 2.4, 3.45, ivory)
    box(r - 2.3, 5.51, -265.92, 4.48, 0.18, 3.89, roof)
    sash(r - 0.29, 4.46, -265.92, 1.45, 1.48)
    sash(r + 0.05, 1.61, -265.85, 1.7, 1.76)
    entry(r + 0.06, -278.56, 0.45, false)
    steps(r, -278.56, 2.12)
    gable(r + 0.83, -278.56, 2.59, 2.93, 0.87, 2.05, brick)
    for (const s of sides)
      box(r + 0.77, 1.46, -278.56 + s * 1.14, 0.35, 3, 0.31, brick)
    hedge(b, g, 356.94, -280.87, 0, 22.86, 0.9)
    hedge(b, g, 343.43, -276.47, 0, 11.67, 1.52)
  }
}

// Hill and Del Mar, estimated from the 2019, 2022 and 2025 views.
function northHill({
  b,
  g,
  o,
  y,
  box,
  point,
  sash,
  steps,
  ridge,
  gable,
  roof,
  plaster,
  eave,
}) {
  const [l, t, r, d] = o.bounds,
    green = '#406847'
  function hip(L, T, R, D, rise) {
    const corners = [
      [L, T],
      [R, T],
      [R, D],
      [L, D],
    ]
    const mid = (L + R) / 2,
      inset = Math.min((R - L) / 2, (D - T) / 2)
    const top = corners.map(([x, z]) =>
      point(
        x === L ? L + inset : R - inset,
        eave + rise,
        z === T ? T + inset : D - inset,
      ),
    )
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      b.quad(
        point(corners[i][0], eave, corners[i][1]),
        top[i],
        top[j],
        point(corners[j][0], eave, corners[j][1]),
        roof,
      )
    }
    box(
      mid,
      eave - 0.06,
      (T + D) / 2,
      R - L,
      0.17,
      D - T,
      o.code === '071' ? green : ivory,
    )
  }
  function door(x, z, color, base = 0.45) {
    box(x + 0.1, base + 1.14, z, 0.15, 2.39, 1.42, iron)
    box(x + 0.2, base + 1.11, z, 0.09, 2.22, 1.23, color)
    for (const s of sides)
      for (const v of [0.39, 1.14, 1.87]) {
        box(x + 0.25, base + v, z + s * 0.28, 0.036, 0.59, 0.46, color, 0.0)
        box(x + 0.28, base + v, z + s * 0.28, 0.04, 0.5, 0.37, color)
      }
    box(x + 0.34, base + 1, -0.51 + z, 0.09, 0.19, 0.074, '#ae854c')
  }
  function columns(x, z, offset, base, top, color) {
    for (const s of sides) {
      const u = z + s * offset
      b.cyl(x, y + (base + top) / 2, u, 0.135, top - base, color)
      for (const v of [base + 0.09, top - 0.09]) {
        box(x, v, u, 0.42, 0.18, 0.42, color)
        b.cyl(x, y + v + (v < 1 ? 0.12 : -0.12), u, 0.18, 0.09, color)
      }
    }
  }
  function bush(x, z, w, h) {
    for (let i = 0; i < 8; i++)
      b.shape(
        leaf,
        x + w * 0.41 * Math.cos(i * 2.4),
        g(x, z) + h * 0.48,
        z + w * 0.41 * Math.sin(i * 2.4),
        w * 0.77,
        h * (0.48 + 0.09 * Math.sin(i)),
        w * 0.73,
        ['#3f572e', '#51703a', '#46652b'][i % 3],
        i,
      )
  }
  if (o.code === '071') {
    hip(l - 0.56, t - 0.68, r + 0.73, d + 0.68, 2.1)
    const z = -303.57
    for (const [x, u, w] of [
      [339.74, z, 1.89],
      [339.34, -300.69, 1.08],
      [339.34, -298.64, 1.08],
      [339.34, -296.57, 1.08],
      [339.73, -291.65, 2.1],
    ]) {
      for (const v of u === z ? [4.98] : [1.68, 4.98]) {
        box(x + 0.1, v, u, 0.14, 2.04, w + 0.32, green)
        sash(x + 0.17, v, u, w, 1.76)
      }
    }
    steps(r, z, 2.03)
    door(r, z, green)
    for (const u of [z, -291.65]) {
      box(r + 0.52, 3.34, u, 1.43, 0.17, 2.82, green, 0, 0.24)
      for (const s of sides)
        box(r + 0.36, 2.99, u + s * 1.02, 0.91, 0.13, 0.14, green, 0, 0.62)
    }
    for (const u of [-301.6, -299.67, -297.68]) bush(340.56, u, 0.51, 5.64)
    b.cyl(344.9, g(344.9, -301.6) + 4, -301.6, 0.051, 8, '#dad7c7')
    hedge(b, g, 342.5, -302.08, 14.1, 0, 0.52, '#fff5e6')
    hedge(b, g, 342.8, -301.39, 10.5, 0, 0.56, '#ae2836')
    hedge(b, g, 342.5, -305.09, 14, 0, 0.62)
  } else if (o.code === '070') {
    hip(l - 0.45, t - 0.38, r + 0.45, d + 0.48, 1.45)
    const z = -319.89
    steps(r, z, 2.38)
    door(r, z, '#975032')
    columns(r + 0.84, z, 0.98, 0.45, 3.08, ivory)
    box(r + 0.6, 3.18, z, 1.59, 0.26, 2.81, ivory)
    for (const s of sides) {
      box(r + 0.23, 2.26, z + s * 0.86, 0.23, 0.39, 0.15, iron)
      box(r + 0.36, 2.26, z + s * 0.86, 0.07, 0.24, 0.096, '#eedba7')
    }
    for (let i = 0; i < 24; i++) {
      const p = (j, R) =>
        point(
          r + 0.1,
          5.24 + R * Math.cos((j * Math.PI) / 12),
          -322.23 + R * 0.78 * Math.sin((j * Math.PI) / 12),
        )
      b.quad(p(i, 0), p(i, 0.37), p(i + 1, 0.37), p(i + 1, 0), iron)
    }
    for (const u of [-316.07, -313.18])
      for (const v of [1.67, 4.83]) sash(339.46, v, u, 1.28, 1.77)
    hedge(b, g, 341.92, -322.72, 0, 1.05, 2.55)
    hedge(b, g, 341, -310.51, 15.6, 0, 0.95)
  } else if (o.code === '009') {
    ridge(328.85, 334.46, t, -327.96, eave, 2.59)
    gable(338.92, -330.61, 5.29, eave, 2.47, 30.12, ivory)
    box(321.7, 3, -331.4, 26.44, 0.22, 6.91, roof)
    sash(r + 0.06, 1.72, -330.6, 3.07, 1.25)
    const z = -334.79
    door(334.48, z, wood, 0)
    gable(335.95, z, 2.57, 2.67, 1.14, 3.61, ivory)
    for (const s of sides)
      box(335.95, 1.35, z + 1.09 * s, 0.45, 2.74, 0.36, ivory)
    box(335.93, 2.64, z, 0.54, 0.21, 2.55, ivory)
    sash(334.52, 1.68, -338.23, 2.83, 1.29)
    hedge(b, g, 335.18, -340.09, 0, 3.64, 0.68)
    for (const u of [-336.67, -339.93]) bush(335.05, u, 0.36, 2.69)
  } else if (o.code === '098') {
    hip(l - 0.52, t - 0.46, r + 0.55, d + 0.54, 1.88)
    const z = -361.96
    steps(336.22, z, 1.98)
    door(336.27, z, ivory)
    columns(337, z, 0.87, 0.45, 2.97, ivory)
    gable(337.29, z, 2.04, 2.94, 0.65, 1.29, ivory)
    box(337, 2.94, z, 1.49, 0.14, 2.24, ivory)
    sash(336.28, 4.94, z, 1.27, 1.58)
    for (const [x, u] of [
      [336.28, -358.82],
      [336.28, -355.86],
      [336.28, -353.11],
      [338.34, -365.62],
    ]) {
      for (const v of [1.73, 4.89]) sash(x, v, u, 1.51, 1.66)
    }
    hedge(b, g, 356.33, -360.65, 0, 13.61, 0.85)
    hedge(b, g, 356.33, -369.4, 0, 6.15, 0.82)
    hedge(b, g, 337.43, -360.14, 0, 7.54, 1.34)
    for (let i = 0; i < 4; i++) bush(346 + 2 * i, -367 + i * 0.49, 1.06, 1.64)
  } else if (o.code === '067') {
    ridge(327.41, 338.36, t, d, eave, 2.37)
    box(325.05, 6.18, -395.93, 5.69, 0.26, 7.18, roof)
    const z = -390.23
    for (const s of sides) {
      for (const offset of [3.4, 6.91])
        for (const v of [1.91, 5.04]) {
          const u = z + s * offset
          sash(r + 0.04, v, u, 1.32, 1.65)
          for (const side of sides)
            box(r + 0.17, v, u + side * 1.03, 0.14, 1.83, 0.61, green)
        }
      sash(r + 0.04, 5.32, z + s * 0.72, 0.93, 1.12)
      box(r + 0.19, 1.56, z + s * 0.86, 0.12, 2.16, 0.32, '#344454')
      hedge(b, g, 340.06, z + s * 2.26, 0, s * 5.1, 1.43)
    }
    box(r + 0.31, 4.52, z, 0.59, 0.13, 3.02, ivory)
    steps(r, z, 3.79)
    door(r, z, ivory)
    columns(r + 0.78, z, 1.39, 0.45, 3.32, ivory)
    for (let i = -10; i <= 10; i++) {
      const u = i * 0.19
      box(
        r + 0.58,
        3.62 - 0.101 * u * u,
        z + u,
        1.45,
        0.29,
        0.206,
        ivory,
        0,
        0,
        0.2 * u,
      )
    }
  } else {
    // Student and Family Engagement has a window bay toward Del Mar.
    hip(l - 0.92, t - 0.93, r + 0.94, d + 0.91, 2.04)
    for (const s of sides) {
      sash(r + 0.05, 1.83, -426.34 + s * 1.34, 1.47, 1.79)
      for (let j = -1; j <= 1; j++)
        sash(r + 0.05, 4.86, -426.34 + s * 2.49 + j * 0.89, 0.55, 1.38)
    }
    for (const v of [1.68, 4.99]) sash(333.3, v, -432.42, 1.19, 1.36)
    for (const [x, z] of [
      [336.53, -430.73],
      [332.08, -434.3],
      [326.28, -434.56],
    ]) {
      for (const v of [1.88, 5.13]) sash(x, v, z, 1.31, 1.52, Math.PI / 2)
    }
    const x = 329.03
    box(x, 1.18, -434.69, 4.08, 3.97, 1.44, plaster)
    const peak = point(x, 4.39, -435.43)
    b.quad(
      point(x - 2.04, 3.14, -435.43),
      peak,
      peak,
      point(x + 2.04, 3.14, -435.43),
      plaster,
    )
    for (const s of sides)
      box(x + s * 1.02, 3.77, -434.68, 2.82, 0.14, 2.04, roof, 0, -s * 0.55)
    sash(x, 1.94, -435.47, 2.64, 1.65, Math.PI / 2)
    sash(x, 5.23, -434.65, 2.19, 1.19, Math.PI / 2)
    hedge(b, g, 329.51, -435.89, 4.85, 0.38, 1.51)
    for (const [X, Z, W] of [
      [342, -425, 2.21],
      [340, -430, 1.66],
      [349, -432, 2.27],
      [353, -432, 2.53],
      [345, -420, 0.83],
    ])
      bush(X, Z, W, W * 1.26)
    for (let i = 0; i < 64; i++) {
      const X = 325 + i * 0.31
      b.box(X, g(X, -413) + 0.68, -413, 0.297, 1.48, 0.13, '#966c48')
    }
    // Low timber pickets follow the planting strip inside the Del Mar walk.
    for (let i = 0; i < 142; i++) {
      const X = 322.26 - i * 0.153,
        Z = -433.66 + i * 0.0584,
        Y = g(X, Z)
      const c = ['#b3835d', '#ac7958', '#b98962'][i % 3]
      b.box(X, Y + 0.42, Z, 0.153, 0.87, 0.065, c, 0.365)
      b.box(X, Y + 0.865, Z, 0.116, 0.034, 0.065, c, 0.365)
      if (i % 12 === 0)
        b.box(X + 0.04, Y + 0.41, Z + 0.09, 0.1, 0.91, 0.1, wood, 0.365)
    }
    hedge(b, g, 303, -425.16, 14.86, -5.64, 1.07)
    // South porch faces the side drive.
    box(328.04, 3.04, -418.94, 4.76, 0.28, 2.42, plaster)
    for (const s of sides)
      box(328.04 + s * 1.87, 1.4, -418.06, 0.49, 3.04, 0.49, plaster)
    box(328.04, 1.21, -419.78, 1.38, 2.51, 0.21, wood)
  }
}
