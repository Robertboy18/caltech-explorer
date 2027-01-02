import { facade } from '../kit/campus'
import { mooreDeck } from './mooreRoof'
import {
  portals,
  flanks,
  wingTop,
  terrace,
  rim,
  hood,
  shadeHeight,
  spring,
  ceiling,
  landing,
  doorZ,
  sideZ,
  sideRadius,
  bayRadius,
} from './mooreSouthPlan'
import { mooreBeds, westPlanting } from './mooreBeds'
import { laneFixtures } from './mooreLane'
import { mooreElevation } from './mooreElevation'

const stone = '#e3d5bc',
  band = '#cfc1ac',
  shade = '#c1a98b',
  cap = '#eae1cf',
  metal = '#454345'
const signs = [-1, 1]

// A full-depth arch. The edge of the soffit follows the same circular
// profile as the clearance under the front and side openings.
function arch(b, x, z, angle, r, d) {
  const { pt, box } = facade(b, x, 0, z, angle)
  for (let j = 0; j < 16; j++) {
    const point = (k, s, top) => {
      const a = (Math.PI * k) / 16
      return pt(r * Math.cos(a), top ? ceiling : spring + r * Math.sin(a), (s * d) / 2)
    }
    for (const s of signs) {
      const i = s === 1 ? j : j + 1,
        k = s === 1 ? j + 1 : j
      b.quad(
        point(i, s),
        point(i, s, true),
        point(k, s, true),
        point(k, s),
        s === 1 ? stone : shade,
      )
    }
    b.quad(point(j, -1), point(j, 1), point(j + 1, 1), point(j + 1, -1), shade)
  }
  for (const s of signs) {
    box(s * (r + 0.37), spring - 0.065, 0, 0.83, 0.124, d + 0.13, cap)
    box(s * (r + 0.37), spring - 0.23, 0, 0.79, 0.052, d + 0.094, band)
  }
}

function windowBay(b, x, z, y, w = 1.57, h = 1.64, panes = 2) {
  b.box(x, y, z + 0.021, w + 0.096, h + 0.09, 0.072, '#4c453d')
  b.box(x, y, z + 0.063, w, h, 0.024, '#39424d')
  b.fine(() => {
    for (let j = 1; j < panes; j++)
      b.box(x + w * (j / panes - 0.5), y, z + 0.081, 0.042, h, 0.039, metal)
    b.box(x, y + 0.08, z + 0.085, w, 0.042, 0.04, metal)
    b.box(x, y - h / 2 - 0.04, z + 0.085, w + 0.12, 0.067, 0.184, band)
  })
}

// There is no clear view of the leaves inside either entrance.
// Retain the glazed timber doors used on the former centre porch.
function doorway(b, x) {
  b.box(x, landing + 1.35, doorZ - 0.035, 2.36, 2.7, 0.075, '#584238')
  for (const side of signs) {
    b.box(x + side * 0.55, landing + 1.29, doorZ + 0.014, 1.077, 2.58, 0.048, '#986239')
    b.box(x + side * 0.55, landing + 1.47, doorZ + 0.051, 0.88, 1.93, 0.046, '#333539')
    b.box(x + side * 0.122, landing + 1.11, doorZ + 0.086, 0.047, 0.47, 0.068, cap)
  }
}

function vestibule(b, p) {
  const { x, side, half, front, back } = p
  const mid = (back + front) / 2,
    depth = front - back
  const post = half - bayRadius,
    full = half * 2
  const upright = (u, z, w, d) => {
    const low = landing - 2
    b.box(u, (ceiling + low) / 2, z, w, ceiling - low, d, stone)
  }
  for (const s of signs) upright(x + s * (half - post / 2), front - 0.315, post, 0.63)
  arch(b, x, front - 0.315, 0, bayRadius, 0.63)
  const sideWall = x + side * (half - 0.31)
  const length = front - 0.63 - sideZ - sideRadius
  upright(sideWall, front - 0.63 - length / 2, 0.62, length)
  arch(b, sideWall, sideZ, (side * Math.PI) / 2, sideRadius, 0.62)
  upright(x, (doorZ + back) / 2, full, doorZ - back)
  upright(x - side * (half - 0.22), (front - 0.63 + doorZ) / 2, 0.44, front - 0.63 - doorZ)
  doorway(b, x)
  // Stone storey and window above the opening, with an open corner
  // terrace behind the L-shaped parapet. Return both tall walls to the tile.
  b.box(x, (ceiling + terrace) / 2, mid, full, terrace - ceiling, depth, stone)
  b.box(x, 8.439, front + 0.018, full, 0.034, 0.036, band)
  windowBay(b, x, front, 10.04)
  for (const [v, h, c] of [
    [(rim + terrace - 0.065) / 2, rim - terrace - 0.065, stone],
    [rim - 0.0325, 0.065, metal],
  ]) {
    b.box(x, v, front - 0.16, full, h, 0.32, c)
    b.box(x + side * (half - 0.16), v, mid - 0.16, 0.32, h, depth - 0.32, c)
  }
  const top = (mooreDeck + terrace) / 2
  b.box(x, top, back - 0.024, full, mooreDeck - terrace, 0.048, stone)
  b.box(x - side * (half + 0.023), top, mid, 0.046, mooreDeck - terrace, depth, stone)
}

function westShade(b) {
  const { x0, x1, z0, z1 } = hood
  const corners = [
    [x0, z1],
    [x1, z1],
    [x1, z0],
    [x0, z0],
  ]
  const point = (i, offset) => {
    const [x, z] = corners[i % 4]
    return [x, shadeHeight(x, z) + offset, z]
  }
  b.quad(...[0, 1, 2, 3].map((i) => point(i, 0)), '#994432')
  b.quad(...[3, 2, 1, 0].map((i) => point(i, -0.07)), '#773727')
  for (let i = 0; i < 4; i++)
    b.quad(point(i, -0.07), point(i + 1, -0.07), point(i + 1, 0), point(i, 0), '#763826')
  for (const z of [z0 + 0.07, z1 - 0.06]) {
    const h = shadeHeight(x0, z) - terrace
    b.box(x0 + 0.038, terrace + h / 2, z, 0.058, h, 0.058, metal)
  }
}

function flankingWall(b, [l, r, z], west) {
  const x = (l + r) / 2,
    w = r - l
  b.box(x, (mooreDeck + 1) / 2, z - 0.071, w, mooreDeck - 1, 0.142, stone)
  b.box(x, 17, z + 0.284, w, 0.28, 0.72, '#b7afa2')
  b.box(x, (wingTop + mooreDeck) / 2, z - 0.42, w, wingTop - mooreDeck, 0.84, stone)
  b.box(x, wingTop - 0.11, z + 0.02, w, 0.19, 0.21, cap)
  b.box(x, 8.44, z + 0.02, w, 0.041, 0.043, band)
  for (let i = 0; i < 4; i++) {
    const u = l + ((i + 0.5) * w) / 4
    const wide = west && i === 0
    windowBay(b, u, z, wide ? 5.47 : 5.64, wide ? 2.59 : 1.59, wide ? 2.41 : 1.71, wide ? 3 : 2)
    windowBay(b, u, z, 10.04)
    windowBay(b, u, z, 14.27)
  }
}

export function southMoore(b, o, ground) {
  mooreElevation(b, o)
  for (const p of portals) vestibule(b, p)
  westShade(b)
  flanks.forEach((face, i) => flankingWall(b, face, i === 0))
  mooreBeds(b, ground)
  westPlanting(b, ground)
  laneFixtures(b,ground)
}
