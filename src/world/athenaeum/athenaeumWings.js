// Window stonework, the open west ends, the cross gable and the long south
// balcony of the Athenaeum. Positions along the walls follow the mapped
// footprint. Depths and heights are estimates from the 2010 west-lawn
// photograph and the 2024 walking-tour photograph.
import { northReturn } from './arcadeRamp'
import { facade } from '../kit/campus'
import { drum, rect, stroke } from './athenaeumShapes'
const { PI, atan2, cos, hypot, sin } = Math
const plaster = '#f1e7d1',
  trim = '#fcf3dc',
  timber = '#4d3826',
  soffit = '#3d2c20',
  iron = '#272f2c',
  tile = '#b15e40'
export const stonework = '#c2b7a2',
  moulding = '#cfc5b0'

// Wide dressed stone around a window. The first floor also has a hood.
export function surround(b, f, u, level, w, h, hood) {
  const top = level + h / 2
  for (const s of [-1, 1]) {
    const inner = u + (s * w) / 2,
      outer = inner + s * 0.2
    rect(b, f, inner, level - h / 2, outer, top + 0.2, 0.14, stonework)
    b.quad(
      f.pt(outer, level - h / 2, 0),
      f.pt(outer, level - h / 2, 0.14),
      f.pt(outer, top + 0.2, 0.14),
      f.pt(outer, top + 0.2, 0),
      stonework,
    )
  }
  const half = w / 2 + 0.2
  rect(b, f, u - half, top + 0.01, u + half, top + 0.21, 0.14, stonework)
  b.quad(f.pt(u - half, top + 0.21, 0), f.pt(u + half, top + 0.21, 0),
    f.pt(u + half, top + 0.21, 0.14), f.pt(u - half, top + 0.21, 0.14), stonework)
  if (hood) f.box(u, top + 0.39, 0.16, w + 0.62, 0.11, 0.32, moulding)
}

// Lawn views show a single grille below each loggia, partly behind the
// planting. Keep the broad band of bare plaster above its stone hood.
function lawnCasement(b, x, y, z) {
  const f = facade(b, x, y, z, -PI / 2)
  surround(b, f, 0, 3.34, 2.08, 2.6)
  f.box(0, 2, 0.17, 2.68, 0.14, 0.4, trim)
  f.box(0, 4.87, 0.13, 2.6, 0.1, 0.3, moulding)
  f.box(0, 3.34, 0.04, 2.08, 2.6, 0.1, soffit)
  rect(b, f, -0.96, 2.12, 0.96, 4.56, 0.1, '#262727')
  b.fine(() => {
    for (let i = -4; i <= 4; i++)
      stroke(b, f, [i * 0.24, 2.08], [i * 0.24, 4.6], 0.036, 0.15, iron)
    for (const v of [2.2, 2.77, 3.34, 3.91, 4.48])
      stroke(b, f, [-1, v], [1, v], 0.04, 0.16, iron)
  })
  b.contacts?.box(x - 0.18, z, 0.38, 2.68, 0, y + 1.93, y + 2.07)
  b.contacts?.box(x - 0.08, z, 0.16, 2.48, 0, y + 2.07, y + 4.84)
  b.contacts?.box(x - 0.14, z, 0.28, 2.6, 0, y + 4.82, y + 4.92)
}

// The 2010 photograph and the west-lawn tours show an open, three-bay
// top floor with a glazed opening behind each bay.
export function westLoggia(b, l, back, t, d, y, h, roof) {
  const deep = back - l,
    D = d - t,
    x = l + deep / 2,
    z = (t + d) / 2,
    ledge = h - 2.9,
    head = h - 0.66
  if (d===87.69) northReturn(b, l, back, t, d, y-2, y+ledge, plaster)
  else b.box(x, y + (ledge - 2) / 2, z, deep, ledge + 2, D, plaster)
  lawnCasement(b, l, y, z)
  b.box(l - 0.02, y + ledge - 0.05, z, 0.3, 0.18, D + 0.28, trim)
  for (const edge of [t, d]) b.box(x, y + ledge - 0.05, edge, deep, 0.18, 0.26, trim)
  const front = l + 0.31
  for (const Z of [t + 0.31, d - 0.31]) {
    b.box(front, y + (ledge + head) / 2, Z, 0.62, head - ledge, 0.62, plaster)
    b.box(front, y + ledge + 0.1, Z, 0.7, 0.14, 0.7, trim)
    b.box(front, y + head - 0.16, Z, 0.76, 0.14, 0.76, trim)
  }
  for (let k = 1; k < 3; k++) {
    const Z = t + (D * k) / 3
    b.shape(drum, front, y + (ledge + head) / 2, Z, 0.17, head - ledge, 0.17, trim)
    b.box(front, y + ledge + 0.09, Z, 0.44, 0.1, 0.44, trim)
    b.box(front, y + head - 0.07, Z, 0.46, 0.14, 0.46, trim)
  }
  b.box(front, y + head + 0.11, z, 0.3, 0.22, D, timber)
  for (const Z of [t + 0.31, d - 0.31]) b.box(x, y + head + 0.11, Z, deep, 0.2, 0.26, timber)
  b.box(x, y + h - 0.52, z, deep + 0.32, 0.05, D + 0.3, soffit)
  for (let k = 0; k <= 10; k++)
    b.box(l - 0.26, y + h - 0.46, t + 0.15 + (k * (D - 0.3)) / 10, 0.52, 0.13, 0.11, timber)
  roof(b, x, y + h - 0.2, z, deep, D, 0.7)
  const f = facade(b, back, y, z, -PI / 2)
  for (const s of [-1, 0, 1]) {
    const u = s * D * 0.28
    f.box(u, ledge + 0.95, 0.02, 1.28, 1.9, 0.08, soffit)
    rect(b, f, u - 0.55, ledge + 0.1, u + 0.55, ledge + 1.82, 0.07, '#344454')
    stroke(b, f, [u, ledge + 0.1], [u, ledge + 1.82], 0.07, 0.09, soffit)
    surround(b, f, u, ledge + 0.95, 1.28, 1.9)
  }
}

// LA-B23 returns put the west eave near x 329.6, 15.1 m above the
// club datum. Fit the five stepped lights to the existing vestibule span.
// The short hip is an estimate confined to that span, leaving the plain
// hip on the adjoining east block intact.
export function westClerestory(b, y, roof) {
  const x = 331.52, z = 95.5, width = 2.96, depth = 15.6
  const f = facade(b, x - width / 2, y, z, -PI / 2)
  b.box(x, y + 13.15, z, width, 3.9, depth, plaster)
  b.contacts?.wall(x, z, width, depth, 0, y + 11.2, y + 15.1)
  for (let i = -2; i <= 2; i++) {
    const u = i * 2.2
    rect(b, f, u - 0.91, 13.24, u + 0.91, 14.27, 0.025, soffit)
    rect(b, f, u - 0.7, 14.26, u + 0.7, 14.52, 0.03, soffit)
    // The dark pane and its shorter side lights share one unlit finish.
    for (const [l, r, h] of [[-0.65, 0.65, 14.47], [-0.86, -0.65, 14.22], [0.65, 0.86, 14.22]])
      b.quad(f.pt(u + l, 13.3, 0.04), f.pt(u + r, 13.3, 0.04),
        f.pt(u + r, h, 0.04), f.pt(u + l, h, 0.04), '#262727', 1, 0)
    b.fine(() => {
      for (const du of [-0.43, 0, 0.43])
        stroke(b, f, [u + du, 13.3], [u + du, 14.46], 0.04, 0.055, iron)
    })
    f.box(u, 13.22, 0.055, 1.9, 0.07, 0.15, moulding)
  }
  for (let i = -12; i <= 12; i++)
    f.box(i * 0.62, 14.79, 0.21, 0.09, 0.16, 0.44, timber)
  roof(b, x, y + 15.1, z, width, depth, 0.55)
  // Four nested slabs follow the hip from the overhanging fascia to
  // the ridge, so flight can skim the eaves without entering the cap.
  for (let i = 0; i < 4; i++) {
    const inset = 0.42 * i
    b.contacts?.box(x, z, width + 0.92 - 2 * inset, depth + 0.92 - 2 * inset, 0,
      y + 14.72, y + 15.1 + (i + 1) * 0.16)
  }
}

// y is the eave. The shaft starts below the hip roof, which stands 0.4 to
// 0.7 m above the eave here.
export function chimney(b, x, y, z) {
  const cap = y + 2.7
  b.box(x, y + 1.45, z, 0.9, 2.5, 0.7, plaster)
  b.box(x, cap, z, 1.08, 0.13, 0.88, trim)
  for (const s of [-1, 1]) b.box(x + s * 0.34, cap + 0.29, z, 0.14, 0.46, 0.64, plaster)
  b.box(x, cap + 0.27, z, 0.56, 0.4, 0.5, soffit)
  for (const s of [-1, 1])
    b.quad(
      [x + s * 0.54, cap + 0.51, z - 0.44],
      [x + s * 0.54, cap + 0.51, z + 0.44],
      [x, cap + 0.87, z + 0.44],
      [x, cap + 0.87, z - 0.44],
      trim,
    )
  for (const s of [-1, 1]) {
    const Z = z + s * 0.38
    for (const p of [[x - 0.45, cap + 0.53, Z], [x + 0.45, cap + 0.53, Z], [x, cap + 0.83, Z]])
      b.vertex(...p, plaster)
  }
}

// A shallow south-facing gable over the porch roof, on the door axis
// (position estimated). Its front stands just beyond the main eave and its
// wall runs down into the porch roof.
export function gable(b, x, y, z, h, ridge) {
  const half = 3.6,
    shoulder = y + h + 0.35,
    apex = y + h + 1.9,
    front = z + 0.52,
    foot = y + h - 3.86
  b.box(x, (foot + shoulder) / 2, z + 0.26, 2 * half, shoulder - foot, 0.52, plaster)
  for (const p of [[x - half, shoulder, front], [x + half, shoulder, front], [x, apex, front]])
    b.vertex(...p, plaster)
  const slope = atan2(apex - shoulder, half),
    length = hypot(half + 0.3, apex - shoulder + 0.13)
  for (const s of [-1, 1]) {
    const X = x + (s * (half + 0.3)) / 2,
      Y = (apex + shoulder) / 2
    b.box(X, Y + 0.02, front - 0.05, length, 0.14, 0.34, trim, 0, -s * slope)
    b.box(X, Y + 0.16, front - 0.1, length, 0.14, 0.56, tile, 0, -s * slope)
    // Tile the short roof back to where it meets the south pitch.
    const E = x + s * (half + 0.3),
      low = shoulder + 0.12
    const rise = (low - y - h) / ridge.rise
    b.quad(
      [E, low, front],
      [x, apex + 0.17, front],
      [x, apex + 0.17, ridge.z],
      [E, low, ridge.eave - rise * (ridge.eave - ridge.z)],
      '#b4654a',
    )
  }
  b.box(x, apex + 0.22, (front + ridge.z) / 2, 0.2, 0.14, front - ridge.z, '#d27b50')
}

// One iron balcony on scrolled brackets across three first-floor doors.
export function longBalcony(b, x0, x1, sill, z) {
  const x = (x0 + x1) / 2,
    w = x1 - x0,
    out = 0.9
  const f = facade(b, x, sill, z, 0)
  f.box(0, -0.05, out / 2, w, 0.09, out + 0.08, '#3a403c')
  f.box(0, 0.98, out, w, 0.06, 0.06, iron)
  f.box(0, 0.13, out, w, 0.04, 0.04, iron)
  for (const s of [-1, 1]) {
    f.box((s * w) / 2, 0.98, out / 2, 0.05, 0.06, out, iron)
    f.box((s * w) / 2, 0.49, out, 0.055, 0.98, 0.055, iron)
  }
  for (let i = 1; i < w / 0.18; i++) {
    const u = -w / 2 + i * 0.18
    stroke(b, f, [u, 0], [u, 0.96], 0.028, out, iron)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      c = ((i + 1) * PI) / 4
    stroke(b, f, [0.3 * cos(a), 0.56 + 0.3 * sin(a)], [0.3 * cos(c), 0.56 + 0.3 * sin(c)], 0.04, out + 0.01, iron)
  }
  for (const u of [-w / 2 + 0.35, -0.85, 0.85, w / 2 - 0.35]) {
    f.box(u, -0.45, 0.04, 0.07, 0.74, 0.05, iron)
    b.box(x + u, sill - 0.4, z + 0.34, 0.055, 0.055, 0.82, iron, 0, 0, -0.78)
    f.box(u, -0.66, 0.15, 0.06, 0.12, 0.2, iron)
  }
}
