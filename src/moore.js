import { mooreEave } from './mooreRoof'
import { mooreArcade, arcadeLid } from './mooreWalk'
import { jets } from './flow'
import { facade } from './campus'
import { grasses, teakFrame, teakTop } from './commons'

// Facilities path limits. Nineteen estimated bays put the central opening
// on the approach from Moore Walk, with a square crossing at either end.
const { left, right, axis, pitch, bays, deck, rim } = mooreArcade
const stone = '#e3d5bc',
  trim = '#f1e4cd',
  steel = '#454345',
  wood = '#986239'
const sides = [-1, 1]
// Outside face of the timber doors, proud of the surveyed wall by 40 cm.
export const mooreDoor = { x: 55.88, z: -227.74 }
export function mooreBarrier(x, z, h, pad) {
  // Three open faces of the projecting south porch.
  if (z > -213.4 && z < -209.3 + pad && Math.abs(x - 55.88) < 2.72 + pad) {
    const offset = Math.abs(x - 55.88)
    return (h > 3.87 && h < 8.2) || (offset > 1.72 - pad && (z > -210.16 - pad || z < -212.68 + pad))
  }
  if (x < 17 || x > 95 || z < -250 || z > -227) return false
  if (h < 2.5 && Math.abs(x - mooreDoor.x) < 2.46 + pad && z > mooreDoor.z - pad) return true
  if (h < 1.5 && Math.abs(z + 229.65) < 0.21 + pad && Math.abs(Math.abs(x - 55.88) - 2.54) < 0.21 + pad)
    return true
  const roof = arcadeLid(x,z,pad)
  if (roof !== undefined) {
    const d = Math.abs(x - left - pitch * Math.round((x - left) / pitch))
    const cross = Math.abs(Math.abs(z - axis) - 2)
    if (h > roof + .12) return false
    if (h > 4.1) return true
    if (cross < 0.36 + pad && (d < 0.38 + pad || (2 - d) ** 2 + Math.max(0, h - 2.22) ** 2 > 1.62 ** 2))
      return true
    if (
      h < 1 &&
      [28.1, 40.1, 72.1, 84.1].some((u) => Math.abs(x - u) < 1.25 + pad) &&
      Math.abs(z - axis - 1.04) < 0.37 + pad
    )
      return true
  }
  if (h < 1.2 && Math.abs(z + 237.4) < 1.84 + pad && ((x < 44.3 && x > 42) || (x > 67.36 && x < 70)))
    return true
  return false
}

function arcade(b, ground) {
  const y = ground(56, axis)
  // Two faces and a curved soffit, leaving the full arch clear below.
  function opening(x, z, a) {
    const { pt } = facade(b, x, y, z, a)
    for (let j = 0; j < 20; j++) {
      const edge = (i, r, top = false) => {
        const t = (i * Math.PI) / 20
        return pt(1.62 * Math.cos(t), top ? 4.56 : 2.22 + 1.62 * Math.sin(t), r)
      }
      for (const r of [-0.35, 0.35])
        b.quad(edge(j, r), edge(j, r, true), edge(j + 1, r, true), edge(j + 1, r), stone)
      b.quad(edge(j, -0.35), edge(j, 0.35), edge(j + 1, 0.35), edge(j + 1, -0.35), '#c8ae88')
    }
  }
  b.box(56.1, y + deck - .125, axis, 76.76, .25, 4.7, stone)
  for(const side of sides) b.box(56.1, y + (rim + deck)/2, axis + 2*side, 76.76, rim-deck, .69, stone)
  for (let i = 0; i <= bays; i++) {
    const x = left + pitch * i
    b.box(x, y + 4.17, axis, 0.33, 0.44, 4, '#cabea4')
    for (const s of sides) {
      const z = axis + s * 2
      b.box(x, y + 1.81, z, 0.76, 5.5, 0.7, stone)
      b.box(x, y + 2.04, z, 0.87, 0.17, 0.82, stone)
      b.box(x, y + 2.2, z, 0.99, 0.15, 0.94, trim)
      b.box(x, y + 2.84, z - s * 0.41, 0.28, 0.19, 0.19, trim)
      if (i < bays) opening(x + pitch / 2, z, 0)
    }
    if (i <= 1 || i >= bays - 1) opening(x, axis, Math.PI / 2)
  }
  for (const x of [28.1, 40.1, 72.1, 84.1]) {
    const z = axis + 1.04,
      h = ground(x, z)
    b.cyl(x, h + 0.73, z, 0.41, 0.055, teakTop)
    b.cyl(x, h + 0.36, z, 0.036, 0.72, teakFrame)
    b.cyl(x, h + 0.04, z, 0.24, 0.06, teakFrame)
    for (const s of sides) {
      const u = x + s * 0.79
      b.box(u, h + 0.44, z, 0.41, 0.048, 0.44, teakTop)
      for (const k of sides) {
        b.box(u, h + 0.22, z + k * 0.19, 0.033, 0.61, 0.033, teakFrame, 0, k * 0.72)
        b.box(u + s * 0.2, h + 0.63, z + k * 0.19, 0.03, 0.48, 0.03, teakFrame)
      }
      for (const v of [0.76, 0.85]) b.box(u + s * 0.2, h + v, z, 0.038, 0.054, 0.42, teakTop)
    }
  }
}

// The rear wall of the central U, as seen through the arcade from Moore Walk.
// Sizes are estimated from walking footage.
function rearSashes(len, plane, box, upper) {
  for (let j = 0; j < 8; j++) {
    const u = ((j + 0.5) * len) / 8
    const upright = upper && j > 1 && j < 6
    const w = upright ? 0.9 : 0.84,
      h = upright ? 2.1 : w,
      v = upper ? (upright ? 10.28 : 10.59) : 5.9
    box(u, v, w + 0.16, h + 0.16, 0.032, 0.08, trim)
    plane(u - w / 2, v - h / 2, w, h, 0.081, '#53606c')
    box(u, v, 0.044, h, 0.118, 0.05, steel)
    box(u, v, w, 0.042, 0.115, 0.04, steel)
    box(u, v - h / 2 - 0.08, w + 0.24, 0.08, 0.09, 0.24, '#baae98')
    if (!upright) continue
    box(u, v - 0.44, w + 0.14, 0.05, 0.25, 0.06, steel)
    for (let n = -2; n <= 2; n++) box(u + n * 0.23, v - 0.74, 0.032, 0.6, 0.25, 0.04, steel)
  }
}

// The north court has a clerestory above both rows of sashes. The four
// groups and broad piers are visible from the opposite side of Moore Walk.
function clerestory(len, plane, box, deck) {
  const pier = 1.68,
    group = (len - 5 * pier) / 4
  // Close the setback to the taller tiled strip behind the glazing.
  box(len / 2, deck + mooreEave / 2, len, mooreEave, -.23, .46, stone)
  box(len / 2, deck + .16, len - 0.1, .22, .2, .4, trim)
  for (let i = 0; i < 5; i++) {
    const u = pier / 2 + i * (group + pier)
    box(u, deck + 1.6, pier, 2.56, .14, .28, trim)
    box(u, deck + 2.37, pier + .1, .1, .16, .4, '#d5c5aa')
  }
  for (let i = 0; i < 4; i++) {
    const start = pier + i * (group + pier), width = group - .12
    const mid = start + group/2
    plane(start + .06, deck + .39, width, 1.82, .081, '#53606c')
    for (let n = -1; n <= 1; n++)
      box(mid + (n * width) / 4, deck + 1.3, .06, 1.82, .115, .05, steel)
    box(mid, deck + 2.24, group, .1, .09, .2, '#887b70')
  }
}

// Low tiled coping resting on the parapet trim, with a rib for each tile run.
function tileCoping(top, len, box) {
  const tile = '#a8553d'
  box(len / 2, top + 0.07, len, 0.16, 0.08, 0.46, tile)
  const ribs = Math.round(len / 0.9)
  for (let n = 0; n < ribs; n++)
    box(((n + 0.5) * len) / ribs, top + 0.175, 0.13, 0.07, 0.08, 0.48, '#94452f')
}

// Repeat the courtyard glazing around the entire perimeter. The corner returns carry
// upper doorways reached by the two flights flanking the fanlight.
export function mooreWall(o, i, len, plane, box) {
  const exterior = i < 5 || i > 13
  plane(0, -4, len, o.h + 4, 0, stone)
  box(len / 2, o.h - 0.43, len, 0.54, 0.08, 0.23, '#b7afa2')
  box(len / 2, o.h - 0.08, len, 0.14, 0.13, 0.32, trim)
  if (len < 3) return true
  if (i === 9) {
    rearSashes(len, plane, box, false)
    rearSashes(len, plane, box, true)
    clerestory(len, plane, box, o.h)
    tileCoping(o.h + mooreEave, len, box)
    return true
  }
  const flank = i === 6 || i === 12
  const count = exterior ? Math.round(len / 3.7) : flank ? 4 : 5
  for (let j = 0; j < count; j++) {
    const u = ((j + 0.5) * len) / count
    for (let k = 0; k < 3; k++) {
      if (i === 1 && k < 2 && Math.abs(u - len / 2) < 2.72) continue
      const balcony =
        k === 2 &&
        (exterior
          ? count >= 4 && (j % 5 === 1 || j % 5 === 2) && j < count - 1
          : j === 1 || j === 2)
      const door = flank && (i === 6 ? j === 3 : j === 0) && k !== 2
      const height = door ? 2.7 : balcony ? 2.34 : 1.72
      const v = door ? k * 3.98 + 1.34 : k === 2 ? 10.32 : 1.81 + k * 3.75
      box(u, v, 1.79, height + 0.15, 0.032, 0.08, '#423b37')
      plane(u - 0.81, v - height / 2, 1.62, height, 0.081, '#53606c')
      box(u, v, 0.044, height, 0.118, 0.05, steel)
      box(u, v, 1.62, 0.042, 0.115, 0.04, steel)
      box(u, v - height / 2 - 0.053, 1.83, 0.072, 0.09, 0.255, '#baae98')
      if (balcony) {
        box(u, v - 0.45, 1.8, 0.05, 0.22, 0.06, steel)
        for (let n = -6; n <= 6; n++) box(u + n * 0.14, v - 0.81, 0.026, 0.74, 0.22, 0.04, steel)
      }
    }
  }
  return true
}

function portal(b, y) {
  const { pt, box } = facade(b, 55.88, y, -227.34, Math.PI)
  const slate = '#979594'
  box(0, 1.25, 0.15, 3.22, 2.5, 0.19, '#292421')
  for (const s of sides) {
    box(s * 1.99, 1.31, 0.22, 0.85, 2.78, 0.46, slate)
    box(s * 2, 2.69, 0.24, 0.96, 0.18, 0.58, '#c4c1b9')
    box(s * 2, 2.85, 0.53, 0.41, 0.18, 0.29, '#4b7964')
    box(s * 2, 2.996, 0.54, 0.587, 0.117, 0.367, '#3b6655')
    box(s * 0.54, 1.25, 0.29, 1.05, 2.5, 0.1, wood)
    for (let j = 0; j < 5; j++)
      for (const k of sides)
        box(s * 0.54 + k * 0.235, 0.29 + j * 0.49, 0.35, 0.35, 0.354, 0.04, '#392f29')
    for (let k = 0; k <= 5; k++) box(s * 1.33, 0.49 * k, 0.32, 0.52, 0.052, 0.08, wood)
    box(s * 0.106, 1.11, 0.401, 0.036, 0.372, 0.06, '#c89c63')
    box(s * 1.549, 1.24, 0.33, 0.051, 2.48, 0.067, wood)
    for (let k = 0; k < 3; k++)
      box(s * (1.61 + 0.115 * k), 1.25, 0.46 - 0.09 * k, 0.13, 2.52, 0.13, slate)
  }
  const p = (i, r, d) => pt(r * Math.cos((i * Math.PI) / 32), 2.49 + r * Math.sin((i * Math.PI) / 32), d)
  for (let j = 0; j < 32; j++) {
    b.quad(pt(0, 2.49, 0.225), p(j, 1.62, 0.225), p(j + 1, 1.62, 0.225), pt(0, 2.49, 0.225), '#292421')
    for (const [r, d, w, color] of [
      [1.04, 0.32, 0.065, wood],
      [1.55, 0.32, 0.055, wood],
      [1.6, 0.47, 0.13, slate],
      [1.73, 0.39, 0.12, '#807e79'],
      [1.85, 0.31, 0.44, slate],
    ])
      b.quad(p(j, r, d), p(j + 1, r, d), p(j + 1, r + w, d), p(j, r + w, d), color)
    if (j % 2 === 0)
      b.quad(p(j, 1.06, 0.33), p(j, 1.56, 0.33), p(j + 0.39, 1.56, 0.33), p(j + 0.39, 1.06, 0.33), wood)
  }
  box(0, 4.49, 0.4, 0.72, 0.85, 0.25, '#a4a09a')
}

function stairs(b, y, s) {
  const z = -228.61
  const lamp = (x, v) => {
    b.box(x, v + 0.69, z - 1.04, 0.41, 1.38, 0.42, stone)
    b.box(x, v + 1.52, z - 1.04, 0.28, 0.28, 0.28, '#d1e3cd')
    for (const side of sides)
      for (const back of sides)
        b.box(x + side * 0.14, v + 1.52, z - 1.04 + back * 0.14, 0.036, 0.3, 0.036, '#335c4d')
    b.box(x, v + 1.68, z - 1.04, 0.402, 0.068, 0.402, '#335c4d')
  }
  const at = (u) => 55.88 + s * u
  lamp(at(2.54), y)
  for (let j = 0; j < 24; j++) {
    const u = 2.75 + j * 0.369 + (j >= 12 ? 1.42 : 0)
    const h = ((j + 1) * 3.98) / 24
    b.tread(at(u), y + h / 2 - 0.25, z, 0.372, h + 0.5, 2.2, stone)
    b.box(at(u), y + h - 0.015, z - 1.118, 0.372, 0.042, 0.081, '#b9ae9c')
    b.box(at(u), y + h + 0.38, z - 1.03, 0.372, 0.81, 0.17, stone)
    if (j % 3 === 0) b.box(at(u), y + h + 0.84, z - 1.16, 0.04, 0.48, 0.04, steel)
  }
  for (const k of [0, 1]) {
    const x = at(4.78 + k * 5.85)
    b.box(x, y + 1.9 + k * 1.99, z - 1.03, 4.87, 0.075, 0.26, '#bbaf9f', 0, s * 0.422)
    for (const dz of [-1.16, 0.89])
      b.box(x, y + 2.1 + k * 1.99, z + dz, 4.91, 0.066, 0.068, steel, 0, s * 0.422)
    const u = k ? 13.15 : 7.7,
      h = y + 1.99 * (k + 1)
    b.tread(at(u), h - 0.95, z, k ? 0.66 : 1.46, 1.9, 2.2, stone)
    b.box(at(u), h + 0.46, z - 1.17, k ? 0.66 : 1.5, 0.98, 0.49, stone)
    lamp(at(u), h)
  }
  for (let j = 0; j < 4; j++) {
    const x = at(7.56 + j * 1.3)
    b.box(x, y + 0.78, z - 1.128, 1.16, 1.49, 0.047, '#373230')
    for (const d of sides) b.box(x, y + 0.78, z - 1.17, 0.045, 1.81, 0.04, steel, 0, d * 0.64)
  }
}

function fountain(b, x, y, z, s, scene) {
  const tile = '#548e91'
  for (const [r, h, v, c] of [
    [1.56, 0.32, 0.15, tile],
    [1.58, 0.1, 0.33, '#294762'],
    [1.6, 0.1, 0.43, '#91beb4'],
    [1.44, 0.03, 0.49, '#47828b'],
  ])
    b.cyl(x, y + v, z, r, h, c)
  b.box(x - s * 0.43, y + 1.43, z, 0.41, 2.3, 1.47, tile)
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 8; j++)
      b.box(
        x - s * 0.2,
        y + 0.81 + j * 0.21,
        z + 0.21 * i,
        0.065,
        0.146,
        0.146,
        (j + i) % 2 ? '#387599' : '#a4c8b6',
        0,
        0,
        0.785,
      )
  b.box(x + s * 0.03, y + 1.21, z, 0.59, 0.11, 0.16, '#8c805b')
  if (scene) {
    const water = jets(scene, x, y, z)
    water.stream(0.29 * s, 1.16, 0, 0, -0.66, 0, 0.165, 36)
    water.build(1.5)
  }
}

// The south elevation has a projecting, three-sided entry. Estimate its
// depth and arch spring from Caltech's south lawn view, keeping the doors
// on the surveyed building line.
function southPorch(b, y) {
  const x = 55.88
  b.box(x, y + 5.94, -211.37, 5.44, 4.14, 4.08, stone)
  b.box(x, y + 8.03, -211.37, 5.59, 0.11, 4.19, trim)
  for (const s of sides) {
    for (const z of [-209.745, -213.005]) b.box(x + s * 2.22, y + 1.68, z, 1, 4.38, 0.83, stone)
    b.box(x + s * 0.56, y + 1.286, -213.233, 1.117, 2.572, 0.122, wood)
    b.box(x + s * 0.56, y + 1.417, -213.16, 0.918, 1.964, 0.041, '#333539')
    b.box(x + s * 0.123, y + 1.097, -213.084, 0.052, 0.414, 0.057, trim)
  }
  function vault(cx, z, angle, r, depth) {
    const { pt } = facade(b, cx, y, z, angle)
    const edge = (j, t, top) => {
      const a = (Math.PI * j) / 24
      return pt(r * Math.cos(a), top ? 3.9 : 2.15 + r * Math.sin(a), t * depth)
    }
    for (let j = 0; j < 24; j++) {
      for (const t of sides)
        b.quad(edge(j, t), edge(j, t, true), edge(j + 1, t, true), edge(j + 1, t), stone)
      b.quad(edge(j, -1), edge(j, 1), edge(j + 1, 1), edge(j + 1, -1), '#bdab8c')
    }
  }
  vault(x, -209.745, 0, 1.72, 0.415)
  for (const s of sides) vault(x + s * 2.22, -211.375, (s * Math.PI) / 2, 1.215, 0.5)
}

export function mooreCourt(b, ground, scene) {
  arcade(b, ground)
  southPorch(b, ground(55.88, -210.1))
  const y = ground(55.88, -227.4)
  portal(b, y)
  for (const s of sides) {
    stairs(b, y, s)
    // The low paired beds frame the fanlight without narrowing the tile path.
    const bed = 55.88 + s * 3.72
    b.contacts?.circle(bed, -230.78, 0.85, y - 0.07, y + 0.91)
    b.box(bed, y + 0.097, -230.78, 2.42, 0.24, 1.96, trim)
    b.box(bed, y + 0.213, -230.78, 2.23, 0.046, 1.77, '#73604c')
    grasses(b, () => y + 0.232, bed, -230.78, 1.95, 1.44, 32)
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        dx = Math.cos(a),
        dz = Math.sin(a)
      const r = 0.42 + (0.34 * (i % 3)) / 2
      const p = (u, v, t) => [bed + dx * u - dz * t, y + v, -230.78 + dz * u + dx * t]
      b.quad(
        p(0, 0.42, 0),
        p(r / 2, 0.955, -0.083),
        p(r, 1.35 - r * 0.67, 0),
        p(r / 2, 0.955, 0.083),
        i % 2 ? '#476734' : '#345532',
      )
    }
    const x = 55.88 + s * 11.81
    fountain(b, x, ground(x, -237.4), -237.4, -s, scene)
    for (const side of sides) {
      const z = -237.4 + side * 4.28,
        u = 55.88 + s * 7.44,
        h = ground(u, z)
      b.box(u, h + 0.14, z, 9.85, 0.44, 2.34, '#b4ab98')
      b.box(u, h + 0.34, z, 9.56, 0.09, 2.12, '#66563d')
      grasses(b, () => h + 0.36, u, z, 9.32, 1.92, 140)
      const seat = 55.88 + s * 5.43,
        v = z - side * 1.59
      b.bench?.(seat, v + side * 0.2, h + 0.485, 1.99, 0.48, side > 0 ? Math.PI : 0)
      for (let j = 0; j < 5; j++) b.box(seat, h + 0.45, v + side * j * 0.093, 1.99, 0.07, 0.08, wood)
      for (let j = -7; j <= 7; j++)
        b.box(seat + j * 0.13, h + 0.72, v + side * 0.42, 0.089, 0.57 - 0.004 * j * j, 0.077, wood)
      for (const d of sides) b.box(seat + d * 0.8, h + 0.2, v + side * 0.22, 0.1, 0.49, 0.49, steel)
      for (const X of [55.88 + s * 3.31, x - s * 0.66]) {
        const Z = -237.4 + side * 1.98,
          H = ground(X, Z)
        b.cyl(X, H + 0.24, Z, 0.29, 0.49, '#ad5939')
        b.contacts?.circle(X, Z, 0.34, H - 0.05, H + 0.54)
        b.cyl(X, H + 0.48, Z, 0.34, 0.11, '#c06c48')
        grasses(b, () => H + 0.52, X, Z, 0.31, 0.31, 27)
      }
    }
  }
}
