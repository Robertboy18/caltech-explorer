import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  TetrahedronGeometry,
  Vector2,
} from 'three'

// The small south plaque stands in the planting bed west of the path.
// Keep the face and its two rows of lettering on the same datum.
export const keckPlaque = { x: -100.38, z: -210.32, height: 0.56 }
const slab = new BoxGeometry()
const pot = new LatheGeometry(
  [
    [0.27, -0.04], [0.39, 0.11], [0.454, 0.3],
    [0.46, 0.76], [0.402, 0.76], [0.402, 0.69],
  ].map(([r, h]) => new Vector2(r, h)),
  12,
)
const soil = new CircleGeometry(0.403, 12).rotateX(-Math.PI / 2)
const stem = new CylinderGeometry(0.65, 1, 1, 5, 1, true)
const post = new CylinderGeometry(1, 1, 1, 8)
const leaf = new IcosahedronGeometry(1, 0)
const flower = new TetrahedronGeometry(1, 0)

function plantedBowl(b, x, y, z, i) {
  b.shape(pot, x, y, z, 1, 1, 1, i % 2 ? '#b96e51' : '#ae6144')
  b.shape(soil, x, y + 0.7, z, 1, 1, 1, '#59452d')
  b.shape(stem, x, y + 1.13, z, 0.038, 0.92, 0.038, '#675139')
  b.contacts?.circle(x, z, 0.46, y - 0.04, y + 0.76)
  b.contacts?.circle(x, z, 0.038, y + 0.76, y + 1.59)
  b.steps.shrubs?.push([x, y + 0.68, z, 0.103, 0.65])
  // Small, open crowns with a little trailing growth on the middle pair.
  for (let j = 0; j < 3; j++) {
    const angle = i * 1.8 + j * 2.094,
      dx = 0.29 * Math.sin(angle),
      dz = 0.29 * Math.cos(angle),
      h = 1.59 + 0.11 * Math.cos(angle * 1.4)
    b.shape(stem, x + dx / 2, y + (1.25 + h) / 2, z + dz / 2, 0.016,
      Math.hypot(0.29, h - 1.25), 0.016, '#695339', angle, 0, Math.atan2(0.29, h - 1.25))
    b.shape(leaf, x + dx, y + h, z + dz, 0.318, 0.193, 0.298, '#495c31', angle)
    b.steps.shrubs?.push([x + dx, y + h - 0.17, z + dz, 0.395, 0.655, 0.19])
  }
  if (i === 1 || i === 2)
    b.steps.shrubs?.push([x - 0.27, y + 0.51, z + (i === 1 ? 0.32 : -0.23), 0.41, 0.58, 0.3])
}

export function keckApproach(b, ground, ramp) {
  // Broad Walk at Michigan. The May 2024 aerial shows four crowns in
  // line. The eastbound film resolves the adjacent set of three posts.
  // Pitch and dimensions are estimates. Leave the cycleway axis open.
  const x = -63.9
  for (let i = 0; i < 4; i++) {
    const z = -259.5 + 2.5 * i
    plantedBowl(b, x, ground(x, z), z, i)
  }
  for (const z of [-266.1, -264.16, -262]) {
    const y = ground(x, z)
    b.shape(post, x, y + 0.397, z, 0.109, 0.864, 0.109, '#dbd5c8')
    b.shape(post, x, y + 0.86, z, 0.112, 0.064, 0.112, '#988f80')
    b.contacts?.circle(x, z, 0.112, y - 0.035, y + 0.892)
  }
  // The four low marker lights flank the first stretch of the ramp.
  // Footings follow the terrain and the heads follow the sloping walk.
  for (const u of [-67, -64]) {
    const y = ramp(u)
    for (const z of [-248.47, -246.19]) {
      const base = ground(u, z) - 0.04
      b.box(u, (base + y + 0.29) / 2, z, 0.134, y + 0.29 - base, 0.134, '#78674e')
      const start = b.count
      b.box(u, y + 0.383, z, 0.14, 0.186, 0.14, '#efe9d9')
      b.uplight?.(start, () => 0.63)
      b.contacts?.box(u, z, 0.14, 0.14, 0, base, y + 0.476)
    }
  }
  for (let i = 0; i < 8; i++) {
    const u = -68.43 + i * 0.78,
      z = -249.48 + 0.09 * Math.sin(i * 5),
      y = ground(u, z)
    b.steps.shrubs?.push([u, y - 0.02, z, 0.398, 0.826])
    b.fine?.(() => {
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4 + i
        b.shape(flower, u + 0.23 * Math.cos(a), y + 0.32 + 0.048 * Math.cos(a * 3),
          z + 0.23 * Math.sin(a), 0.083, 0.066, 0.079, j % 2 ? '#f2a245' : '#ed7033', a)
      }
    })
  }

  const { x: cx, z, height } = keckPlaque
  const y = ground(cx, z) + height
  b.shape(slab, cx, y, z, 1.78, 0.464, 0.07, '#eee9dc')
  b.contacts?.box(cx, z, 1.78, 0.07, 0, y - 0.232, y + 0.232)
  for (const u of [cx - 0.608, cx + 0.608]) {
    const base = ground(u, z) - 0.04
    b.shape(slab, u, (base + y) / 2, z, 0.058, y - base, 0.057, '#d8d2c6')
    b.contacts?.box(u, z, 0.058, 0.057, 0, base, y)
  }
}
