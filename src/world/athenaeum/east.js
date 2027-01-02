import * as T from 'three'
import { northReturn } from './arcadeRamp'
import { terracePavilion } from './terracePavilion'
import { parkedBike } from '../grounds/parkedBike'
import { facade } from '../kit/campus'
import { bell, drum, pointed } from './athenaeumShapes'
import { capital, gardenWall, patioLamps } from './athenaeumCourt'
import { eastDrive, gardenRoofs, gardenRows, gardenStart, westDrive } from './athenaeumPlan'
import { porch } from './athenaeumPorch'
import { athenaeumGarden, ivy } from './athenaeumPlants'
import { lobby, services } from './studentServicesPlan'
import { chimney, gable, longBalcony, moulding, surround, westClerestory, westLoggia } from './athenaeumWings'
const { PI, sin, cos } = Math
const west = -PI / 2,
  east = PI / 2,
  north = PI,
  south = 0
const plaster = '#f1e7d1',
  trim = '#fcf3dc',
  stone = '#dbbf9e',
  bronze = '#37312c',
  iron = '#272f2c'
const leaf = new T.IcosahedronGeometry(1, 0)

function pane(
  b,
  { box, pt },
  u,
  h,
  w,
  H,
  r = 0.04,
  bars = 1,
  glass = '#3c5b64',
) {
  box(u, h, r, w, H, 0.085, bronze)
  const l = u - w / 2 + 0.063,
    a = h - H / 2 + 0.075,
    f = r + 0.051
  b.quad(
    pt(l, a, f),
    pt(l + w - 0.126, a, f),
    pt(l + w - 0.126, a + H - 0.15, f),
    pt(l, a + H - 0.15, f),
    glass,
    0.56,
  )
  for (let i = 1; i <= bars; i++)
    box(u + w * (i / (bars + 1) - 0.5), h, f + 0.029, 0.046, H, 0.067, iron)
  box(u, h + H * 0.21, f + 0.026, w, 0.045, 0.058, iron)
}

// Open, load-bearing arch with a curved soffit and a projecting stone border.
// The curve is half an ellipse unless another is given (see `pointed`).
export function arch(b, { pt, box, back, fineReturns }, u, spring, rise, radius, top, depth, wall, edge, soffit = '#b79f7f', curve) {
  curve ??= (i, ext) => [(radius + ext) * cos((PI * i) / 24), (rise + ext) * sin((PI * i) / 24)]
  const point = (i, ext = 0, d = 0) => {
    const [along, up] = curve(i, ext)
    return pt(u + along, spring + up, d)
  }
  const cap = (i) => pt(u + curve(i, 0)[0], top, 0)
  for (let i = 0; i < 24; i++) {
    b.quad(point(i), cap(i), cap(i + 1), point(i + 1), wall)
    if (back) {
      const a=point(i,0,-depth),c=point(i+1,0,-depth)
      b.quad(a,[a[0],cap(i)[1],a[2]],[c[0],cap(i+1)[1],c[2]],c,wall)
    }
    b.quad(
      point(i),
      point(i + 1),
      point(i + 1, 0, -depth),
      point(i, 0, -depth),
      soffit,
    )
    b.quad(
      point(i, 0, 0.04),
      point(i + 1, 0, 0.04),
      point(i + 1, 0.17, 0.04),
      point(i, 0.17, 0.04),
      edge,
    )
  }
  // Keep the silhouette, soffit and full stone band in flight. The two
  // four-centimetre lips of a patio arch share a single near range.
  function returns() {
    for (let i = 0; i < 24; i++) {
      b.quad(point(i,.17,.04),point(i+1,.17,.04),point(i+1,.17),point(i,.17),stone)
      b.quad(point(i,0),point(i+1,0),point(i+1,0,.04),point(i,0,.04),trim)
    }
  }
  if (fineReturns) b.fine(returns)
  else returns()
  for (const s of [-1, 1])
    box(u + s * (radius + 0.08), spring + 0.025, 0.02, 0.25, 0.15, 0.23, edge)
}

function parapet(b, x, y, z, w, d, color = plaster) {
  b.box(x, y, z, w + 0.22, 0.18, d + 0.22, color)
  b.box(x, y + 0.11, z, w - 0.41, 0.11, d - 0.41, '#bebcaf')
  for (const s of [-1, 1]) {
    b.box(x + s * (w / 2 - 0.1), y + 0.22, z, 0.19, 0.4, d, trim)
    b.box(x, y + 0.22, z + s * (d / 2 - 0.1), w, 0.4, 0.19, trim)
  }
}

function hedge(b, ground, x, z, dx, dz, flower) {
  const n = Math.ceil(Math.hypot(dx, dz) / 0.55)
  for (let j = 0; j <= n; j++) {
    const u = x + (dx * j) / n,
      v = z + (dz * j) / n,
      y = ground(u, v),
      a = j * 11.7
    const h = 0.51 + 0.09 * sin(a)
    b.steps?.shrubs?.push([u,y,v,h*2.06,1.3])
    if(flower)b.steps?.blooms?.push([u,y+h*.69,v,h*1.28,.97])
    b.shape(
      leaf,
      u,
      y + h - 0.09,
      v,
      0.62,
      h,
      0.65,
      j % 2 ? '#49602d' : '#52743a',
      a,
      0.16,
    )
    if (flower)
      for (let k = 0; k < 4; k++) {
        b.shape(
          leaf,
          u + 0.32 * cos(a + k * 1.55),
          y + 1.62 * h + sin(k + a) * 0.13,
          v + 0.36 * sin(a + k * 1.55),
          0.095,
          0.08,
          0.088,
          k ? flower : '#f5c18d',
          a,
        )
      }
  }
}

export function bikes(b, ground, x0=240, z0=-97.29) {
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * 0.92,
      z = z0 - 0.28 * sin(i),
      y = ground(x, z)
    if (i < 2) {
      for (const dz of [-.5,.5]) b.cyl(x+.46,y+.38,z0+dz,.034,.84,iron)
      b.box(x+.46,y+.8,z0,.068,.068,1.06,iron)
    }
    const frame = i === 0 ? '#913834' : i === 1 ? '#6f8793' : '#394237'
    parkedBike(b,x,y,z,frame)
  }
}

export function studentServices(b, o, ground) {
  const y = o.base,
    { center, rows, pane: H, footing, capDepth } = services,
    z = center.z
  const solid = ({ rect: [l, t, r, d], bottom, top, color }) =>
    b.box((l + r) / 2, (bottom + top) / 2, (t + d) / 2, r - l, top - bottom, d - t, color)
  function wing({ name, rect, cap, roof }) {
    const [l, t, r, d] = rect,
      x = (l + r) / 2,
      v = (t + d) / 2,
      wall = '#f6f4ec'
    solid({ rect, bottom: footing, top: roof - .1, color: wall })
    solid({ rect: cap, bottom: roof - capDepth, top: roof, color: wall })
    const tiers = name === 'north' ? rows.north : rows.other
    for (const [X, Z, a, L] of [[l, v, west, d - t], [r, v, east, d - t], [x, t, north, r - l], [x, d, south, r - l]]) {
      const { box } = facade(b, X, y, Z, a)
      // Ten narrower bays run down the entrance wall, numbered from the north.
      const entrance = name === 'north' && a === west
      const n = entrance ? 10 : Math.round(L / 3.83)
      for (let i = 0; i < n; i++) {
        const u = entrance ? -130.275 + 3.45 * i - Z : L * ((i + .5) / n - .5)
        for (const [j, h] of tiers.entries()) {
          // The door takes the two lowest bays under its canopy.
          if (!j && entrance && (i === 4 || i === 5)) continue
          box(u, h, .041, 1.5, H, .12, bronze)
          box(u, h, .12, 1.39, H - .12, .05, '#344454')
          box(u, h - .03, .16, 1.4, .035, .04, iron)
          box(u, h - H / 2 - .51, .098, 1.53, .98, .19, '#e5d9ca')
          box(u, h + H / 2 + .06, .115, 1.6, .12, .28, wall)
        }
      }
      if (entrance) {
        // Two glazed bays under one canopy, divided by a pale pier. The
        // northern pair of leaves opens onto the path.
        const u = -114.87 - Z
        box(u, 1.52, .08, 6.64, 3.08, .18, bronze)
        for (const s of [-1, 1]) {
          box(u - 1.69 + s * .62, 1.46, .2, 1.2, 2.9, .09, '#243440')
          box(u - 1.69 + s * .08, 1.4, .27, .05, .6, .07, '#c7b08a')
          box(u + 1.69 + s * .52, 1.5, .25, .06, 2.96, .07, iron)
        }
        box(u + 1.69, 1.5, .2, 3.1, 2.96, .08, '#243440')
        box(u - 1.69, 2.61, .27, 2.5, .06, .07, iron)
        box(u + 1.69, 2.61, .27, 3.1, .06, .07, iron)
        box(u, 1.54, .25, .3, 3.08, .14, wall)
        box(u, 3.16, .965, 6.74, .16, 2.09, wall)
      }
    }
  }
  for (const part of services.wings) wing(part)
  for (const part of services.screens) solid(part)
  solid(services.stair)
  solid(services.neck)
  for (const part of services.bay) solid(part)
  for (const h of rows.other.slice(1)) {
    b.box(250.48, y + h, -52.67, 1.5, 1.7, .13, '#344454')
    b.box(253.03, y + h, -51.66, 2.8, 1.7, .13, '#344454')
  }
  b.box(center.x, (y - 0.73 + center.slab) / 2, z, 24.09, center.slab - y + 0.73, 8.62, '#eadbc2')
  parapet(b, center.x, center.slab, z, center.w, center.d, stone)
  // The original residences are linked by a taller, glazed portal. Its upper
  // sill lines up with the windows beside it and the frieze meets the parapet.
  const head = center.slab - y,
    lower = [3.14, 5.56],
    upper = [(head + 5.495) / 2, head - 7.145]
  for (const [x, a, depth] of [
    [246.36, west, 5.93],
    [273.21, east, 7.86],
  ]) {
    const f = facade(b, x, y, z, a),
      { box } = f
    for (let s of [-1, 1]) {
      box(s * 4.045, (head - 0.315) / 2, -0.67, 0.59, head + 0.315, 1.55, stone)
      box(s * 2.13, (head - 0.89) / 2, -0.28, 0.42, head - 0.74, 0.61, '#e6cdaf')
      // The link covers the rest of the southwest return.
      const short = a === west && s > 0
      for (const [j, [h, tall]] of [lower, upper].entries()) {
        pane(b, f, s * 3.05, h, 1.61, tall, -0.34, 1, '#243440')
        const g = facade(
          b,
          short ? 248.1 : x + (a === west ? 1 : -1) * depth * 0.51,
          y,
          z + s * 4.32,
          s < 0 ? north : south,
        )
        pane(b, g, 0, h, short ? 2.3 : depth - 0.97, tall, 0.039, short ? 1 : j ? 3 : 2, '#344454')
      }
    }
    pane(b, f, 0, upper[0], 3.96, upper[1], -0.34, 4, '#28424b')
    pane(b, f, 0, 5.395, 3.96, 1.05, -0.32, 3, '#344454')
    box(0, 6.12, -0.12, 8.28, 0.48, 0.53, stone)
    box(0, head - 0.4325, -0.11, 8.75, 0.865, 0.52, stone)
    for (let k of [-1, 1]) {
      box(k * 1.76, 1.86, -0.18, 0.38, 4.12, 0.6, '#e5d6c1')
      // Carry the arch wall across to the posts, above each pier.
      box(k * 1.755, 4.41, -0.21, 0.33, 1.04, 0.4, stone)
    }
    arch(b, f, 0, 3.71, 0.55, 1.59, 4.93, 1.27, stone, trim)
    box(0, 4.93, -0.17, 3.84, 0.14, 0.42, trim)
    box(0, 2.16, -1.22, 3.4, 4.57, 0.23, '#392e24')
    for (let s of [-1, 1]) {
      pane(b, f, s * 0.72, 1.66, 1.4, 3.18, -1.05, 0, '#243440')
      box(s * 0.175, 1.32, -0.91, 0.05, 0.63, 0.09, '#c7b08a')
    }
    box(0, 0.025, -0.24, 3.32, 0.15, 2.24, '#c0b49c')
  }
  glassLobby(b)

  bikes(b, ground)
}

// The pointed, glazed lobby at 45 degrees. Floor bands are estimates.
function glassLobby(b) {
  const { x, z, reach, band, sill, eave, apex } = lobby
  const square = (radius, low, high, color) =>
    b.box(x, (low + high) / 2, z, radius * Math.SQRT2, high - low, radius * Math.SQRT2, color, PI / 4)
  square(reach, services.footing, sill, '#415c6b')
  for (const level of [3.5, 6.1]) square(reach + .05, level - .09, level + .09, trim)
  square(band, sill, eave, trim)
  const points = [[x + band, z], [x, z + band], [x - band, z], [x, z - band]]
  points.forEach(([u, v], i) => {
    const [U, V] = points[(i + 1) % 4]
    b.quad([u, eave, v], [U, eave, V], [x, apex, z], [x, apex, z], '#cfd3cf', .9)
  })
}

// Straight ridges and four separate pitches instead of a fan across the courtyard.
function tileRoof(b, x, y, z, w, d, rise) {
  const W = w * 0.5 + 0.46,
    D = d * 0.5 + 0.46,
    k = Math.min(W, D) * 0.87
  const a = [x - W, y, z - D],
    c = [x + W, y, z - D],
    e = [x + W, y, z + D],
    g = [x - W, y, z + D]
  const L = W > D ? W - k : 0,
    H = D > W ? D - k : 0
  const i = [x - L, y + rise, z - H],
    j = [x + L, y + rise, z - H],
    m = [x + L, y + rise, z + H],
    n = [x - L, y + rise, z + H]
  for (const [A, B, C, D, color] of [
    [a, c, j, i, '#b86548'],
    [c, e, m, j, '#b4654a'],
    [e, g, n, m, '#bf694c'],
    [g, a, i, n, '#b15e40'],
  ]) {
    if (C[0] === D[0] && C[2] === D[2]) {
      for (const p of [A, B, C]) b.vertex(...p, color)
    } else b.quad(A, B, C, D, color, 0.84)
  }
  b.box(x, y - 0.09, z, 2 * W, 0.18, 2 * D, '#75482f')
  b.box(x, y - 0.22, z, w + 0.4, 0.15, d + 0.4, trim)
  b.box(x, y + rise, z, 2 * L + 0.22, 0.17, 2 * H + 0.22, '#d27b50')
  for (const [A, B] of [
    [a, i],
    [c, j],
    [e, m],
    [g, n],
  ]) {
    const dx = B[0] - A[0],
      dz = B[2] - A[2]
    b.box(
      A[0] + dx / 2,
      y + rise / 2,
      A[2] + dz / 2,
      Math.hypot(dx, dz, rise),
      0.105,
      0.15,
      '#cb714d',
      Math.atan2(-dz, dx),
      Math.atan2(rise, Math.hypot(dx, dz)),
    )
  }
}

// Dressed voussoirs, seen as a row of teeth just outside the arch moulding.
function teeth(b, f, u, spring, curve) {
  const at = (i) => {
    const [along, up] = curve(i, 0.22)
    return [u + along, spring + up]
  }
  let length = 0
  for (let i = 0; i < 24; i++) {
    const [a, c] = at(i),
      [d, e] = at(i + 1)
    length += Math.hypot(d - a, e - c)
  }
  // The south approach shows triangular cuts, darkest at the inner edge.
  const n = Math.round(length / .218)
  const corner = (i, depth, light) => {
    const [x, h] = curve(24 * i / n, depth)
    b.vertex(...f.pt(u + x, spring + h, .044), '#a88f71', light)
  }
  b.fine(() => {
    for (let i = 0; i < n; i++) {
      corner(i + .08, .174, .55)
      corner(i + .5, .354, 1.14)
      corner(i + .92, .174, .55)
    }
  })
}

// Round stone support with a leafed capital, in place of a square pier.
function column(b, { pt, box }, u, foot, spring) {
  const [x, y, z] = pt(u, 0, -0.34),
    neck = spring - 0.55
  b.shape(drum, x, y + (foot + neck) / 2, z, 0.2, neck - foot, 0.2, '#cfc5b0')
  b.shape(drum, x, y + foot + 0.08, z, 0.27, 0.16, 0.27, '#c2b7a2')
  b.shape(bell, x, y + neck + 0.19, z, 0.22, 0.38, 0.22, '#c2b7a2')
  for (let k = 0; k < 6; k++) {
    const a = (k * PI) / 3
    b.box(x + 0.27 * sin(a), y + neck + 0.17, z + 0.27 * cos(a), 0.12, 0.26, 0.05, '#cfc5b0', a, 0, 0.28)
  }
}

function loggia(b, x, y, z, a, w, n, spring, rise, h, base = -.8) {
  const f = facade(b, x, y, z, a),
    { box } = f
  const bay = (w - 0.65) / n
  for (let i = 0; i <= n; i++) {
    const u = bay * (i - n / 2)
    box(u, (h + base) / 2, -0.34, 0.65, h - base, 0.68, plaster)
    box(u, 0.49, -0.34, 0.84, 1.19, 0.86, '#ded3be')
    box(u, 1.13, -0.34, 0.91, 0.14, 0.94, trim)
    box(u, spring - 0.07, -0.34, 0.79, 0.22, 0.82, trim)
    if (i < n) arch(b, f, u + bay / 2, spring, rise, (bay - 0.65) / 2, h, 0.68, plaster, trim)
  }
  box(0, h + 0.09, -0.31, w + 0.12, 0.19, 0.83, trim)
}

// The 2024 booklet shows the narrow south arch. Moving past the palm in
// the drive footage reveals the third opening along the west flank.
function porteCochere(b, y) {
  const spring = 4.22,
    h = 7.38
  // A broad stretch of wall with its plinth and the two impost mouldings.
  function pier({ box }, u, w) {
    box(u, (h - 0.8) / 2, -0.34, w, h + 0.8, 0.68, plaster)
    box(u, 0.49, -0.34, w + 0.14, 1.19, 0.82, '#ded3be')
    box(u, 1.13, -0.34, w + 0.2, 0.14, 0.88, trim)
    box(u, spring - 0.07, -0.34, w + 0.14, 0.22, 0.82, trim)
    box(u, spring - 0.32, -0.34, w + 0.08, 0.07, 0.76, trim)
  }
  function bay(f, u, radius, rise) {
    const curve = pointed(radius, rise)
    // The inner face closes the wall above the arch, seen from in the porch.
    arch(b, { ...f, back: true }, u, spring, rise, radius, h, 0.68, plaster, '#c4baa6', '#b9ad97', curve)
    teeth(b, f, u, spring, curve)
  }
  const front = facade(b, 321, y, 127.35, south)
  bay(front, 0, 1.8, 2.15)
  for (const s of [-1, 1]) {
    pier(front, s * 3.265, 2.93)
    b.contacts?.box(321 + s * 3.265, 127.01, 2.93, 0.68, 0, y - 0.8, y + h)
  }
  front.box(0, h + 0.09, -0.31, 9.58, 0.19, 0.83, trim)
  for (const [x, t, s] of [[316.27, west, 1], [325.72, east, -1]]) {
    const f = facade(b, x, y, 120.4, t),
      at = (z) => s * (z - 120.4)
    pier(f, at(114.445), 2.01)
    pier(f, at(126.01), 1.32)
    b.contacts?.box(x + s * 0.34, 126.01, 0.68, 1.32, 0, y - 0.8, y + h)
    const { columns, openings, radius } = t === west ? westDrive : eastDrive
    for (const z of columns) {
      const u = at(z), X = x + s * 0.34
      f.box(u, (h + spring) / 2, -0.34, 0.65, h - spring, 0.68, plaster)
      f.box(u, 0.49, -0.34, 0.84, 1.19, 0.86, '#ded3be')
      f.box(u, 1.13, -0.34, 0.91, 0.14, 0.94, trim)
      f.box(u, spring - 0.07, -0.34, 0.79, 0.22, 0.82, trim)
      column(b, f, u, 1.2, spring)
      // The east pier remains on its original building collision axis.
      if (t === west) {
        b.contacts?.box(X, z, 0.94, 0.91, 0, y - 0.1, y + 1.2)
        b.contacts?.circle(X, z, 0.2, y + 1.2, y + spring - 0.55)
        b.contacts?.box(X, z, 0.82, 0.79, 0, y + spring - 0.55, y + h)
      }
    }
    for (const z of openings) bay(f, at(z), radius, t === west ? 1.72 : 2.65)
    f.box(at(120.395), h + 0.09, -0.31, 14.03, 0.19, 0.83, trim)
  }
}

// Features of the Athenaeum beyond the repeated wing bays. y is its base.
function clubDetails(b, y) {
  // The south face windows, repeated on the two upper walls facing the court,
  // each above one of the courtyard doors, which stand 3.36 m apart. The 2010
  // photograph shows one more beside each west loggia. No photograph covers
  // the rest of these two walls, so their placing is an estimate.
  const doors = [-2, -1, 0, 1, 2].map((i) => 316 + i * 3.36)
  for (const [wall, angle, h] of [[87.69, south, 11.33], [103.3, north, 11.56]])
    for (const x of [307, ...doors]) {
      const f = facade(b, x, y, wall, angle)
      pane(b, f, 0, h - 1.85, 1.45, 1.96, 0.035, 1, '#415c6b')
      f.box(0, h - 2.866, 0.17, 1.68, 0.13, 0.39, moulding)
      surround(b, f, 0, h - 1.85, 1.45, 1.96)
    }
  // The string course runs back along both returns under those windows.
  for (const [wall, angle, h] of [[87.69, south, 11.33], [103.3, north, 11.56]])
    facade(b, 315.17, y, wall, angle).box(0, h - 2.95, 0.115, 25.66, 0.19, 0.32, trim)
  chimney(b, 306.4, y + 11.33, 80.2)
  // Small framed window and broad ivy column on the lower wing's deep south
  // return, beside the recessed arcade.
  const corner = facade(b, 303.8, y, 85.25, south)
  pane(b, corner, 0, 3.35, 0.8, 0.8, 0.035, 1, '#364543')
  corner.box(0, 2.9, 0.1, 1.2, 0.12, 0.22, moulding)
  surround(b, corner, 0, 3.35, 0.8, 0.8)
  ivy(b, facade(b, 306.15, y, 85.25, south), 0, 1.2, 7.88, 2.3, true)
  // Two columns on the south face, west of the porte cochère: a narrow one by
  // the corner and a broader one beside the balcony.
  ivy(b, facade(b, 302.95, y, 113.41, south), 0, 0.3, 9.6, 0.8)
  ivy(b, facade(b, 306.35, y, 113.41, south), 0, 0.3, 9.4, 1.9)
  const lawn = facade(b, 302.37, y, 108.355, west)
  for (const u of [-1.55, 1.55]) ivy(b, lawn, u, 1.45, 4.73, 0.88)
  // The oblique drive view shows three doors over three small windows
  // under just two top-floor openings. The spacing is an estimate.
  const balcony = facade(b, 310.195, y, 113.41, south)
  for (const u of [-2, 0, 2]) {
    pane(b, balcony, u, 5.67, 1.27, 2.88, 0.035, 2, '#364543')
    surround(b, balcony, u, 5.67, 1.27, 2.88, true)
    balcony.box(u, 4.194, 0.17, 1.5, 0.13, 0.39, moulding)
    pane(b, balcony, u, 2.48, 1.08, 1.21, 0.08, 2, '#364543')
  }
  longBalcony(b, 307.09, 313.3, y + 4.23, 113.41)
  // The south hip it meets rises 1.93 m from the eave at z 113.87.
  gable(b, 321, y, 113.41, 11.56, { rise: 1.93, eave: 113.87, z: 108.36 })
  const front = facade(b, 321, y, 113.93, south)
  pane(b, front, 0, 10.21, 1.45, 1.7, 0.035, 2, '#415c6b')
  front.box(0, 9.3, 0.12, 1.75, 0.13, 0.3, moulding)
  surround(b, front, 0, 10.21, 1.45, 1.7, true)
}

// Plan centre, size and height of the service blocks behind the Athenaeum.
const serviceBlocks = [
  [314.15, 55.97, 12.89, 13.72, 5.94],
  [325.48, 60.25, 9.8, 13.47, 5.41],
  [329.3, 70.87, 16.48, 7.94, 5.93],
]
// Keep the former fourth block free of generated trees. It is an open
// garden path in C31, with no roof in the survey.
const unplanted = [...serviceBlocks,[316.12,69.1,10.27,12.77]]
export const onServiceRoof = (x, z) => unplanted.some(([u, v, w, d]) =>
  Math.abs(x - u) <= w / 2 && Math.abs(z - v) <= d / 2)

export function athenaeum(b, o, ground) {
  const y = o.base
  function wing(l, r, t, d, h, rise, sides, open = false) {
    const x = (l + r) / 2,
      z = (t + d) / 2,
      w = r - l,
      D = d - t
    // An open end stops three metres short for its top loggia.
    const back = open ? l + 3 : l
    if (open && d === 87.69) northReturn(b, back, r, t, d, y - 2, y + h, plaster)
    else b.box((back + r) / 2, y + h / 2 - 1, z, r - back, h + 2, D, plaster)
    tileRoof(b, (back + r) / 2, y + h, z, r - back, D, rise)
    if (open) westLoggia(b, l, back, t, d, y, h, tileRoof)
    for (const [X, Z, angle, L] of [
      [r, z, east, D],
      [x, t, north, w],
      [x, d, south, w],
    ]) {
      if (!sides.includes(angle)) continue
      const f = facade(b, X, y, Z, angle),
        { box } = f
      const n = Math.round(L / 3.99)
      box(0, 2, 0.03, L, 0.26, 0.12, '#d9cdb6')
      // Level with the west loggia's ledge, directly under the top windows.
      box(0, h - 2.95, 0.115, L, 0.19, 0.32, trim)
      for (let k = 0; k < n; k++) {
        let u = L * ((k + 0.5) / n - 0.5)
        if (angle === south && X + u > 315 && X + u < 327) continue
        // The lower two rows at the long balcony are laid out together.
        const long = angle === south && (k === 1 || k === 2)
        const balcony = k % 4 === 1
        for (let j = long ? 1 : 0; j < 2; j++) {
          // The loggia takes the place of the westmost top window.
          if (open && j && (angle === south || angle === north) &&
            (angle === north ? X - u : X + u) < back + 0.6) continue
          const H = j === 0 && balcony ? 2.88 : 1.96
          const level = h - 1.85 - 3.58 * (1 - j) - (H - 1.96) / 2
          pane(
            b,
            f,
            u,
            level,
            1.45,
            H,
            0.035,
            2,
            ['#415c6b', '#364543', '#344454'][(k + j) % 3],
          )
          box(u, level - H / 2 - 0.036, 0.17, 1.68, 0.13, 0.39, moulding)
          surround(b, f, u, level, 1.45, H, !j)
          if (!j && balcony) {
            const v = level - H / 2
            box(u, v - 0.04, 0.42, 2.27, 0.19, 1.02, trim)
            for (const s of [-1, 1]) {
              box(u + 0.78 * s, v - 0.28, 0.32, 0.21, 0.37, 0.66, stone)
              box(u + 1.04 * s, v + 0.72, 0.46, 0.05, 0.06, 0.94, iron)
            }
            box(u, v + 0.72, 0.91, 2.14, 0.053, 0.054, iron)
            for (let m = -5; m <= 5; m++)
              box(u + 0.207 * m, v + 0.36, 0.91, 0.027, 0.75, 0.033, iron)
          }
        }
        if (!long) pane(b, f, u, 2.48, 1.08, 1.21, 0.08, 2, '#364543')
      }
      for (let k = 0; k < Math.round(L / 0.62); k++)
        box(
          -L / 2 + 0.3 + k * 0.62,
          h - 0.33,
          0.18,
          0.12,
          0.16,
          0.44,
          '#897655',
        )
    }
  }
  // Only the two outer wings have the open loggia facing the west lawn.
  wing(302.34, 349.28, 74.77, 87.69, 11.33, 2.19, [north, east], true)
  wing(302.37, 349.31, 103.3, 113.41, 11.56, 1.93, [south, east], true)
  clubDetails(b, y)
  // West garden. The upper floor spans the recessed inner vestibule.
  wing(333,349.28,87.69,103.3,11.32,2.43,[east])
  const floor=-.67
  for(const s of [-1,1]){
    b.box(330.5,floor+2.25,95.5+s*4.58,5.04,5.5,6.47,plaster)
    const side=facade(b,316,floor,95.5+s*7.79,s>0?north:south)
    // The two western jambs meet the pier and oak door. Keep those
    // openings off the column collars and the ramp's high turn.
    if (s < 0) pane(b,facade(b,310.5,floor,85.25,south),0,1.35,1.55,2.54,.035,3,'#415c6b')
    pane(b,facade(b,313.78,floor,s<0 ? 87.69 : 103.3,s<0 ? south : north),
      0,2.02,1.68,3.8,.035,3,'#415c6b')
    for(let i=0;i<=2;i++) pane(b,side,-s*i*3.36,2.02,1.68,3.8,.09,3,'#415c6b')
  }
  b.box(330.5,floor+6.60,95.5,5.03,5.18,15.6,plaster)
  westClerestory(b, y, tileRoof)
  // The west arcade and its steps stand back on the mapped outline, which
  // steps in to x 308.9 between the two wings.
  for(let i=0;i<5;i++)
    b.tread(307.1+i*.4,floor-.6-(4-i)*.15,95.5,.402,1.2,15.6,stone)
  b.tread(320.95,floor-.55,95.5,24.1,1.1,15.6,'#d7b699')
  for(const { x, bays, pitch } of gardenRows){
    const f = { ...facade(b, x - .27, floor, 95.5, west), fineReturns: true }
    for(let i=0;i<=bays;i++){
      const z=gardenStart+i*pitch
      b.cyl(x,floor+1.54,z,.19,3.08,stone)
      b.fine(() => capital(b, x, floor, z))
      b.beam(x,floor+3.86,z,.54,1.64,.43,plaster)
      if(i<bays) arch(b,f,(i+.5-bays/2)*pitch,3.05,1.15,pitch/2-.21,4.68,.54,plaster,trim)
    }
  }
  for(const x of gardenRoofs){
    b.box(x,floor+4.72,95.5,3.98,.25,15.6,trim)
    tileRoof(b,x,floor+4.86,95.5,3.85,15.6,.51)
    patioLamps(b, x, floor)
  }
  // Paired panelled oak leaves at the south end of the Olive Walk arcade.
  const oak=facade(b,310.9,floor,103.28,north)
  oak.box(0,1.5,.04,2.56,3.04,.17,'#432619')
  for(const s of [-1,1]){
    oak.box(.57*s,1.43,.15,1.1,2.84,.1,'#895131')
    for(const v of [.67,2.06]){
      oak.box(.57*s,v,.21,.87,1.14,.04,'#62371f')
      oak.box(.57*s,v,.24,.72,.98,.04,'#81482a')
    }
    oak.box(.12*s,1.23,.29,.055,.44,.09,'#c29d57')
  }
  gardenWall(b, floor, arch)
  for(const s of [-1,1]){
    const door=facade(b,328.68,floor,95.5+s*1.31,s>0?north:south)
    door.box(0,1.37,0,1.35,2.74,.12,bronze)
    door.box(0,1.41,.07,1.19,2.49,.05,'#415c6b')
    for(let j=1;j<5;j++) door.box(0,.53*j,.11,1.25,.05,.04,bronze)
  }
  // Low flat-roofed kitchen and service spaces facing the tennis courts.
  for (const [x, z, w, d, h] of serviceBlocks) {
    b.box(x, y + h / 2 - 1, z, w, h + 2, d, '#e0d5ba')
    parapet(b, x, y + h, z, w, d)
    for (const s of [-1, 1]) {
      b.box(
        x + s * 2.45,
        y + h + 0.63,
        z + s * 2.12,
        2.37,
        1.07,
        2.76,
        '#b8b6aa',
      )
      b.cyl(x + s * 2.45, y + h + 1.17, z + s * 2.12, 0.84, 0.07, '#777975')
    }
    if (x === 314.15) terracePavilion(b)
    const f = facade(b, x, y, z - d / 2, north)
    for (let k = -1; k <= 1; k++)
      pane(b, f, k * 2.33, 3.08, 1.46, 1.63, 0.064, 1, '#42525c')
  }
  porteCochere(b, y)
  b.box(321, y + 7.43, 120.36, 9.47, 0.29, 13.99, plaster)
  tileRoof(b, 321, y + 7.76, 120.36, 9.47, 13.99, 1.22)
  porch(b, y)
  // The paired flower beds end before the drive crosses under the arches.
  for (const x of [313.35, 328.37]) {
    hedge(b, ground, x, 117, 0, 2.7, '#bd3432')
    hedge(b, ground, x - 1, 118, 0, 1.7, '#f16655')
  }
  hedge(b, ground, 300.5, 104, 0, 11, '#ca4343')
  athenaeumGarden(b, ground)
}

export function southBalcony(b,o){
  const y=o.base+3.79
  b.box(217.3,y,167,10.6,.22,2.24,plaster)
  loggia(b,217.3,y,168.12,south,10.6,4,2.86,.95,4.04,0)
  tileRoof(b,217.3,y+4.2,167,10.68,2.42,.35)
  for(let i=0;i<4;i++){
    const x=217.3+(i-1.5)*2.4875
    b.box(x,y+.8,167.91,2.18,.13,.26,stone)
    for(let k=0;k<8;k++) b.cyl(x-.82+k*.235,y+.42,167.91,.064,.68,'#a66247')
  }
}
