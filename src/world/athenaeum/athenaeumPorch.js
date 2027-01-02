// The Athenaeum entrance inside the porte cochère, after the doorway view in
// Caltech's 2016 self-guided tour booklet. Widths and heights are scaled from
// that photograph, so treat them as estimates. The porch floor is at y.
import { facade } from '../kit/campus'
import { stairAxis, westDrive } from './athenaeumPlan'
import { bell, cone, drum, hex, rect, stroke } from './athenaeumShapes'
import { IcosahedronGeometry } from 'three'
const { PI, atan2, cos, sin } = Math
const leaf = new IcosahedronGeometry(1, 0)
const plaster = '#f1e7d1',
  trim = '#fcf3dc',
  paving = '#dfcfb4',
  iron = '#272f2c',
  bronze = '#37312c',
  stone = '#b9aa8d',
  light = '#c9bb9e',
  ink = '#5b4b38',
  white = '#ece6d8',
  hole = '#3b342b',
  glow = '#ffd696',
  oak = '#3a2619'

// Stroke endpoints in a unit box, for the carved name and date.
const C = [[1, 0.85, 0.65, 1], [0.65, 1, 0.2, 0.85], [0.2, 0.85, 0, 0.5],
  [0, 0.5, 0.2, 0.15], [0.2, 0.15, 0.65, 0], [0.65, 0, 1, 0.15]]
const letters = {
  A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.36, 0.8, 0.36]],
  C,
  D: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 1, 0.7], [1, 0.7, 1, 0.3],
    [1, 0.3, 0.6, 0], [0.6, 0, 0, 0]],
  E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.8, 0.5], [0, 0, 1, 0]],
  H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]],
  M: [[0, 0, 0, 1], [0, 1, 0.5, 0.3], [0.5, 0.3, 1, 1], [1, 1, 1, 0]],
  N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]],
  T: [[0, 1, 1, 1], [0.5, 0, 0.5, 1]],
  V: [[0, 1, 0.5, 0], [0.5, 0, 1, 1]],
  X: [[0, 0, 1, 1], [0, 1, 1, 0]],
  '.': [[0.45, 0.04, 0.55, 0.04]],
}
function carve(b, f, text, v, w, h, gap, thick, r) {
  let u = -(text.length * (w + gap) - gap) / 2
  for (const c of text) {
    for (const [x, y, X, Y] of letters[c])
      stroke(b, f, [u + x * w, v - h / 2 + y * h], [u + X * w, v - h / 2 + Y * h], thick, r, ink)
    u += w + gap
  }
}

function tympanum(b, f, spring, radius) {
  const at = (i, R, r) => f.pt(R * cos((PI * i) / 16), spring + R * sin((PI * i) / 16), r)
  for (let i = 0; i < 16; i++) {
    for (const p of [f.pt(0, spring, 0.18), at(i, radius - 0.2, 0.18), at(i + 1, radius - 0.2, 0.18)])
      b.vertex(...p, light)
    b.quad(at(i, radius - 0.2, 0.25), at(i, radius, 0.25), at(i + 1, radius, 0.25), at(i + 1, radius - 0.2, 0.25), stone)
    b.quad(at(i, radius, 0.25), at(i, radius, -0.05), at(i + 1, radius, -0.05), at(i + 1, radius, 0.25), stone)
    stroke(b, f,
      [(radius - 0.14) * cos((PI * (i + 0.5)) / 16), spring + (radius - 0.14) * sin((PI * (i + 0.5)) / 16)],
      [(radius - 0.06) * cos((PI * (i + 0.5)) / 16), spring + (radius - 0.06) * sin((PI * (i + 0.5)) / 16)],
      0.075, 0.262, ink)
  }
}

function surroundings(b, f, y) {
  // Paired oak leaves under the stone lintel.
  f.box(0, 2.77, 0.02, 2.2, 3.06, 0.06, oak)
  for (const s of [-1, 1]) {
    f.box(s * 0.55, 2.77, 0.06, 1.04, 3.0, 0.07, '#432b1c')
    for (const v of [1.95, 3.35]) rect(b, f, s * 0.2, v - 0.48, s * 0.9, v + 0.48, 0.105, oak)
    f.box(s * 0.1, 2.5, 0.13, 0.05, 0.42, 0.07, '#c29d57')
    f.box(s * 1.24, 2.77, 0.1, 0.28, 3.06, 0.26, stone)
    f.box(s * 1.62, 2.77, 0.02, 0.46, 3.06, 0.14, stone)
    // Freestanding columns with leafed capitals.
    const x = 321 + s * 1.62,
      z = 113.46 + 0.3
    f.box(s * 1.62, 1.39, 0.3, 0.48, 0.3, 0.46, light)
    b.shape(drum, x, y + 2.76, z, 0.19, 2.44, 0.19, light)
    b.shape(bell, x, y + 4.09, z, 0.18, 0.3, 0.18, stone)
    for (const k of [-1, 1]) f.box(s * 1.62 + k * 0.11, 4.08, 0.47, 0.1, 0.2, 0.05, light)
    f.box(s * 1.62, 4.27, 0.3, 0.52, 0.09, 0.5, light)
    // Finials stand on the ends of the cornice.
    const u = s * 1.75
    f.box(u, 5.42, 0.24, 0.34, 0.2, 0.34, stone)
    b.shape(hex, 321 + u, y + 5.64, z - 0.06, 0.14, 0.25, 0.14, light)
    b.shape(hex, 321 + u, y + 5.82, z - 0.06, 0.07, 0.13, 0.07, stone)
    b.shape(cone, 321 + u, y + 6.18, z - 0.06, 0.12, 0.62, 0.12, stone)
  }
  f.box(0, 4.41, 0.2, 3.92, 0.2, 0.42, light)
  f.box(0, 4.84, 0.15, 3.82, 0.66, 0.34, stone)
  f.box(0, 5.24, 0.24, 4.2, 0.15, 0.56, light)
  for (let i = -8; i <= 8; i++) rect(b, f, i * 0.23 - 0.05, 5.08, i * 0.23 + 0.05, 5.16, 0.45, light)
  carve(b, f, 'ATHENAEVM', 4.82, 0.22, 0.32, 0.095, 0.045, 0.335)
  tympanum(b, f, 5.32, 1.5)
  carve(b, f, 'A.D.', 6.04, 0.13, 0.19, 0.06, 0.028, 0.19)
  carve(b, f, 'MCMXXX', 5.71, 0.135, 0.2, 0.055, 0.028, 0.19)
}

// Hexagonal iron and glass lantern, centred at x, y, z.
function lantern(b, x, y, z, r, h) {
  const from = b.count
  b.shape(hex, x, y, z, r * 0.88, h, r * 0.88, glow)
  for (const s of [-1, 1]) b.shape(hex, x, y + (s * h) / 2, z, r, 0.07, r, iron)
  for (let k = 0; k < 6; k += 2) {
    const a = (k * PI) / 3 + PI / 6
    b.box(x + r * 0.88 * sin(a), y, z + r * 0.88 * cos(a), 0.035, h, 0.035, iron, a)
  }
  b.shape(cone, x, y + h / 2 + r * 0.45, z, r * 1.1, r * 0.8, r * 1.1, bronze)
  b.shape(cone, x, y - h / 2 - r * 0.38, z, r * 0.62, r * 0.68, r * 0.62, bronze, 0, PI)
  // Otherwise the pool bake lights the fitting and leaves a dark square below.
  ;(b.unlit ??= []).push([from, b.count])
}

// Square white screens pierced by rows of small openings.
function screen(b, f, u, v) {
  f.box(u, v, 0.02, 1.15, 1.6, 0.1, white)
  for (const s of [-1, 1]) {
    f.box(u + s * 0.61, v, 0.03, 0.07, 1.74, 0.12, light)
    f.box(u, v + s * 0.835, 0.03, 1.29, 0.07, 0.12, light)
  }
  for (let i = -2; i <= 2; i++)
    for (let j = -3; j <= 3; j++) {
      const X = u + i * 0.22,
        V = v + j * 0.22,
        a = 0.092
      b.quad(f.pt(X - a, V, 0.075), f.pt(X, V - a, 0.075), f.pt(X + a, V, 0.075), f.pt(X, V + a, 0.075), hole)
    }
}

// A landing with a pierced stone balustrade before the door. The steps rise
// behind it from either side (seen at the east; mirrored at the west).
function balustrade(b, y) {
  function step(x,z,w,h,d,color) {
    b.box(x, y + h/2, z, w, h, d, color)
    b.steps?.add?.(x, y + h/2, z, w, h, d, color)
  }
  step(321,114.6,8.18,1.24,2.5,trim)
  b.contacts?.box(321,115.7,5.2,.3,0,y-.11,y+2.3)
  const tilt = atan2(1.24, 2.24)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      step(stairAxis(s), 117.92 - .32*i, 1.28, .177*(i+1), .34, paving)
    const x = 321 + s * 2.83
    b.contacts?.box(x,116.97,.055,2.56,0,y-.1,y+2.20)
    b.box(x, y + 1.55, 116.97, 0.055, 0.055, 2.56, iron, 0, 0, tilt)
    for (const [z, floor] of [[118.02, 0.17], [116.97, 0.71], [115.92, 1.24]]) {
      const grip = 1.55 + (116.97 - z) * Math.tan(tilt)
      b.box(x, y + (floor + grip - .01) / 2, z, .05, grip - floor + .01, .05, iron)
    }
  }
  b.box(321, y + 2.22, 115.7, 5.2, 0.16, 0.3, white)
  b.box(321, y + 1.3, 115.7, 5.2, 0.13, 0.26, white)
  for (const z of [115.66, 115.76]) {
    const f = facade(b, 321, y, z, 0)
    for (let k = -11; k <= 8; k++)
      for (const s of [-1, 1]) {
        // Cut each diagonal at the end posts.
        const u = k * 0.3 + 0.06,
          a = Math.max(0, -2.55 - u),
          c = Math.min(0.78, 2.55 - u)
        if (c <= a) continue
        stroke(b, f, [s * (u + a), 1.36 + a], [s * (u + c), 1.36 + c], 0.075, 0, white)
      }
  }
  for (const s of [-1, 1]) {
    const x = 321 + s * 2.75
    b.contacts?.box(x,115.87,.56,.85,0,y-.1,y+2.43)
    b.box(x, y + 1.76, 115.72, 0.42, 1.06, 0.44, white)
    b.box(x, y + 2.35, 115.72, 0.56, 0.13, 0.58, trim)
    for (const [v, w] of [[2.14, 0.3], [1.86, 0.18], [1.48, 0.28]])
      b.box(x, y + v, 115.98, w, 0.18, 0.09, light)
    // Stone planter with a clipped shrub at the foot of each post.
    b.box(x, y + 0.7, 116.08, 0.56, 1.4, 0.3, trim)
    b.box(x, y + 1.57, 116.1, 0.56, 0.34, 0.42, '#4a4d47')
    b.shape(cone, x, y + 2.02, 116.1, 0.19, 0.58, 0.19, '#3f5a2c')
  }
}

export function porch(b, y) {
  const f = facade(b, 321, y, 113.46, 0)
  surroundings(b, f, y)
  for (const s of [-1, 1]) {
    const u = s * 2.3
    // The arm rests on the lantern's cap.
    f.box(u, 3.845, 0.19, 0.055, 0.055, 0.4, iron)
    f.box(u, 3.66, 0.0, 0.13, 0.68, 0.06, iron)
    lantern(b, 321 + u, y + 3.37, 113.82, 0.21, 0.55)
    screen(b, f, s * 3.25, 3.75)
  }
  balustrade(b, y)

  // Dark coffered timber ceiling and the large hanging lantern.
  b.box(321, y + 7.26, 120.36, 9.3, 0.05, 13.8, '#4a3424')
  for (let k = 0; k < 6; k++) b.box(321, y + 7.17, 113.6 + k * 2.706, 9.3, 0.16, 0.22, '#63492f')
  for (const u of [-3.1, -1.03, 1.03, 3.1]) b.box(321 + u, y + 7.18, 120.36, 0.18, 0.14, 13.8, '#63492f')
  b.shape(hex, 319.1, y + 6.66, 118.9, 0.025, 1.1, 0.025, iron)
  lantern(b, 319.1, y + 5.5, 118.9, 0.35, 0.7)

  // The two low flower walls end at the last column. The southern bay is open.
  for (const center of westDrive.openings.slice(0, 2)) {
    const width = 2 * westDrive.radius
    b.box(316.61, y + 0.44, center, 0.42, 1.12, width, plaster)
    b.box(316.61, y + 1.04, center, 0.56, 0.1, width, trim)
    b.contacts?.box(316.61, center, 0.56, width, 0, y - 0.12, y + 1.09)
    for (const side of [-1, 1]) {
      const z = center + side * 0.65
      b.contacts?.circle(316.61, z, .24, y + 1.09, y + 1.68)
      b.shape(hex, 316.61, y + 1.23, z, 0.17, 0.28, 0.17, '#a55d3d')
      b.shape(leaf, 316.61, y + 1.46, z, 0.24, 0.17, 0.24, '#486532', side)
      b.shape(leaf, 316.51, y + 1.61, z + 0.05, 0.09, 0.07, 0.09, side > 0 ? '#c4324a' : '#f2e9da', side)
    }
  }
}
