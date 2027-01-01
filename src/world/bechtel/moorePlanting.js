import { gardenTile } from '../grounds/planting'
import { studyPosts } from '../grounds/pathLamps'

// Bechtel, from Moore Walk at 1204–1212 s in eEnDLCdxopk. Heights and
// crown sizes follow the B23 clusters. Individual stems and low light
// positions are estimated from the two approach angles.
const lights = [
  [98.95, -274.98],
  [102.17, -270.24],
  [102.23, -267.06],
  [107.34, -274.47],
  [111.94, -274.55],
]
const fixtures = [...lights, ...studyPosts]
const young = [
  [108.78, -267.39, 4.05],
  [115.06, -267.44, 4.55],
]
const iron = '#403835'

export function studyTrees(trees, shade) {
  for (const [x, z, h] of young) {
    trees.push([x, z, 0, h, 0, 0, false, 0.96])
    shade(x, z, h * 0.41, '#34291384', '#31261a38')
  }
}
export function studyLights(b, ground) {
  for (const [x, z] of lights) {
    const y = ground(x, z)
    b.cyl(x, y + 0.345, z, 0.087, 0.746, iron)
    b.cyl(x, y + 0.753, z, 0.082, 0.07, '#fff3d4')
    b.cyl(x, y + 0.824, z, 0.091, 0.072, iron)
    b.contacts.circle(x, z, 0.091, y - 0.028, y + 0.86)
  }
}

// Preserve grass by the head of the steps. A strip of decomposed
// granite opens out under the crowns on the east side.
export function studyBedHeight(x, z, h) {
  if (x < 89.5 || x > 119.55 || z < -277 || z > -266.16) return h
  for (const [u, v] of fixtures) if (Math.hypot(x - u, z - v) < 0.63) return 0
  if (x >= 106.24 && z > -270.02) return 0
  if (x < 102.61 && z > -272.16) return z > -268.9 ? 0 : h * 0.52
  if (x > 106.25 && z > -272.24) return h * 0.58
  return h
}

export function studySoil(ctx) {
  ctx.save()
  ctx.fillStyle = '#c8b395ed'
  ctx.beginPath()
  ctx.moveTo(106.27, -270.04)
  ctx.lineTo(119.53, -270.2)
  ctx.lineTo(119.53, -266.24)
  ctx.lineTo(106.27, -266.16)
  ctx.fill()
  ctx.fillStyle = '#758149e6'
  ctx.fillRect(89.7, -268.82, 12.85, 2.62)
  ctx.restore()
}

export function studyGroundCover(tiles, ground) {
  // Loose tufts above the open bed, not a screen across the cross path.
  for (let i = 0; i < 23; i++) {
    const p = i * 17,
      x = 106.76 + i * 0.555 + 0.16 * Math.sin(p),
      z = -271.22 + 0.64 * Math.cos(p * 0.94)
    const tile = (tiles[gardenTile(x, z)] ??= [])
    const h = 0.425 + 0.147 * Math.cos(x * 1.19) + 0.052 * Math.cos(p)
    tile.push([x, ground(x, z), z, h, { turn: p * 0.273, rise: 1.09, tint: [1.38, 1.62, 1.03] }])
  }
  for (let i = 0; i < 29; i++)
    for (let j = 0; j < 6; j++) {
      const p = i * 43 + j * 17
      const x = 89.96 + i * 0.438 + 0.079 * Math.sin(p),
        z = -268.63 + j * 0.449 + 0.08 * Math.cos(p * 0.72)
      if (fixtures.some(([u, v]) => Math.hypot(x - u, z - v) < 0.46)) continue
      const h = 0.278 + 0.112 * Math.sin(0.87 * p) + 0.054 * Math.sin(x * 1.97 + z * 0.78)
      const tone = 0.345 * Math.cos(3.2 * p)
      const tile = (tiles[gardenTile(x, z)] ??= [])
      tile.push([
        x,
        ground(x, z),
        z,
        h,
        { turn: p * 0.914, rise: 0.97, tint: [1.87 + tone, 2.22 + tone, 1.71 + tone] },
      ])
    }
}
