// The raised main section of Moore's south front, between the two arched
// portals. Window levels follow the south approach footage. Recess depths,
// balcony width, cornice depth and rail height are estimates.
import { facade } from '../kit/campus'
import {
  ends,
  edge,
  angle,
  len,
  centers,
  every,
  tall,
  cornice,
  coping,
  balcony,
  rail,
  balconies,
} from './mooreSouthPlan'

const stone = '#e3d5bc',
  trim = '#f1e4cd',
  gray = '#b7afa2',
  charcoal = '#393a3d',
  steel = '#454345',
  glass = '#28313d'

const rows = [
  { y: 5.64, w: 1.6, h: 1.71 },
  { y: 10.04, w: 1.58, h: 1.62 },
  { y: 14, w: 1.69, h: 1.79 },
]
const recess = 0.28
const joint = { inset: 0.05, w: 0.03, d: 0.035 }
const belt = { bottom: 8.41, top: 8.47 }
const sill = ({ y, h }) => y - h / 2
const head = ({ y, h }) => y + h / 2

// Every level has the same number of cuts, so neighbouring strips share all
// of their vertices even where the window widths differ by a few centimetres.
function cuts(w) {
  const { inset, d } = joint,
    inner = inset + joint.w
  return [
    [0, 0],
    [inset, 0],
    [inset, -d],
    [inner, -d],
    [inner, 0],
    ...centers.flatMap((u) => [
      [u - w / 2, 0],
      [u + w / 2, 0],
    ]),
    [len - inner, 0],
    [len - inner, -d],
    [len - inset, -d],
    [len - inset, 0],
    [len, 0],
  ]
}

// Height, window width, depth and the bays left open above each level.
function levels(foot) {
  const [lower, middle, upper] = rows
  return [
    [foot, lower.w, 0, []],
    [sill(lower), lower.w, 0, every],
    [head(lower), lower.w, 0, []],
    [belt.bottom, lower.w, 0, []],
    [belt.bottom, lower.w, -joint.d, []],
    [belt.top, lower.w, -joint.d, []],
    [belt.top, lower.w, 0, []],
    [sill(middle), middle.w, 0, every],
    [head(middle), middle.w, 0, []],
    [balcony.floor, upper.w, 0, tall],
    [sill(upper), upper.w, 0, every],
    [head(upper), upper.w, 0, []],
    [cornice.bottom, upper.w, 0, []],
  ]
}

function wall(b, pt, foot) {
  const strips = levels(foot)
  for (let i = 0; i < strips.length - 1; i++) {
    const [v, w, r, open] = strips[i],
      [V, W, R] = strips[i + 1]
    const low = cuts(w),
      high = cuts(W)
    for (let k = 0; k < low.length - 1; k++) {
      if (open.includes((k - 5) / 2)) continue
      const corners = [
        [low[k][0], v, Math.min(r, low[k][1])],
        [low[k + 1][0], v, Math.min(r, low[k + 1][1])],
        [high[k + 1][0], V, Math.min(R, high[k + 1][1])],
        [high[k][0], V, Math.min(R, high[k][1])],
      ]
      // The sides of a joint vanish where the belt crosses it.
      if (new Set(corners.map(String)).size < 4) continue
      const shade = corners.some((p) => p[2] < 0) ? 0.72 : 1
      b.quad(...corners.map((p) => pt(...p)), stone, shade)
    }
  }
}

function sash(b, { pt, box }, fine, row, j) {
  const u = centers[j],
    { y, w } = row,
    top = head(row),
    bottom = row === rows[2] && tall.includes(j) ? balcony.floor : sill(row)
  const l = u - w / 2,
    r = u + w / 2
  // Clockwise from the sill, darkest where the stone meets the glass.
  const ring = [
    [l, bottom],
    [l, top],
    [r, top],
    [r, bottom],
  ]
  ring.forEach((p, k) => {
    const q = ring[(k + 1) % 4]
    b.quad(
      pt(...p, -recess - 0.02),
      pt(...q, -recess - 0.02),
      pt(...q, 0),
      pt(...p, 0),
      stone,
      0.62,
    )
  })
  b.quad(
    pt(l, bottom, -recess),
    pt(r, bottom, -recess),
    pt(r, top, -recess),
    pt(l, top, -recess),
    glass,
    1,
    0,
  )
  fine(() => {
    box(u, (bottom + top) / 2, -recess + 0.03, 0.055, top - bottom, 0.07, steel)
    box(u, y, -recess + 0.025, w, 0.05, 0.06, steel)
  })
}

function railing(box, u) {
  const side = balcony.half - rail.inset,
    front = balcony.d - rail.inset,
    reach = front - rail.w / 2
  for (const v of [balcony.floor + 0.1, rail.top - rail.h / 2]) {
    box(u, v, front, 2 * side + rail.w, rail.h, rail.w, charcoal)
    for (const s of [-1, 1]) box(u + s * side, v, reach / 2, rail.w, rail.h, reach, charcoal)
  }
  const h = rail.top - rail.h - balcony.floor,
    v = balcony.floor + h / 2
  for (let n = -7; n <= 7; n++) box(u + (n * side) / 7, v, front, 0.022, h, 0.022, charcoal)
  for (const s of [-1, 1])
    for (let n = 1; n <= 5; n++) box(u + s * side, v, n * 0.14, 0.022, h, 0.022, charcoal)
}

// A thin lip over one full-width taper. The wall closes the back.
function ledge(b, { pt, box }, fine, u) {
  const { half, d, foot, lip, floor } = balcony
  const section = (s) =>
    [
      [foot, 0],
      [lip, d],
      [floor, d],
      [floor, 0],
    ].map((p) => pt(u + s * half, ...p))
  const l = section(-1),
    r = section(1)
  b.quad(l[0], r[0], r[1], l[1], stone, 0.82)
  b.quad(l[1], r[1], r[2], l[2], stone)
  b.quad(l[2], r[2], r[3], l[3], stone)
  b.quad(l[0], l[1], l[2], l[3], stone, 0.9)
  b.quad(r[1], r[0], r[3], r[2], stone, 0.9)
  fine(() => railing(box, u))
}

export function mooreElevation(b, o) {
  const face = facade(b, ends[0], 0, edge, angle)
  const { pt, box } = face
  const fine = (draw) => (b.fine ? b.fine(draw) : draw())
  wall(b, pt, o.base - 4)
  for (const row of rows) for (const j of every) sash(b, face, fine, row, j)
  for (const u of balconies) ledge(b, face, fine, u)
  // The slab reaches behind the wall to close the break in the stone.
  const back = 0.06
  box(
    len / 2,
    (cornice.bottom + cornice.top) / 2,
    (cornice.d - back) / 2,
    len,
    cornice.top - cornice.bottom,
    cornice.d + back,
    gray,
  )
  b.quad(
    pt(0, cornice.top, 0),
    pt(len, cornice.top, 0),
    pt(len, coping.bottom, 0),
    pt(0, coping.bottom, 0),
    trim,
  )
  // The raised parapet reaches back from the cornice toward the tile.
  box(
    len / 2,
    (coping.bottom + coping.top) / 2,
    (coping.d - 0.33) / 2,
    len,
    coping.top - coping.bottom,
    coping.d + 0.33,
    trim,
  )
}
