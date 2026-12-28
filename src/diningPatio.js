// Outdoor tables, clipped garden and open west gate at the Athenaeum.
// Facilities paving, C31 at 620–637 s. Furniture spacing is estimated.
// Work in world metres for the paving, drawing and room projections.
export const hedges = [
  [307.7, 46, 307.7, 49.1],
  [282, 46, 307.7, 46],
  [282, 46, 282, 62],
  [282, 64.4, 282, 69.8],
  [282, 69.8, 295.4, 69.8],
]
export const tables = []
for (const x of [285, 289.5, 294, 300.4, 304.7])
  for (const z of [49.5, 54.2, 59]) {
    if (x === 300.4 && z === 59) continue // planted box tree beside the aisle
    tables.push([x, x === 304.7 && z === 59 ? 60.25 : z])
  }

export const folded = [
  [299.35, 65.11],
  [299.3, 60.47],
  [299.36, 52.03],
  [296.1, 56.73],
  [296.34, 51.13],
  [291.12, 61.1],
  [285.77, 56.71],
]

export function shadeBases(g, circle) {
  for (const [x, z] of folded) {
    const y = g(x, z)
    circle(x, z, 0.22, y - 0.03, y + 2.88)
  }
}

// B23 canopy fits around the terrace, C31 garden views. Species,
// widths, the small tree in its planter and the mulch circle are estimates.
export const patioCanopy = [
  [292.42, 65.82, 0, 30.78, 0, 0, 'redwood', 0.836],
  [311.91, 43.21, 0, 19.04, 0, 0, 'redwood', 0.722],
  [281.04, 57.33, 3, 12.04, 0, 0, false, 0.822],
  [285.29, 43, 3, 8.08, 0, 0, false, 0.742],
  [310.4, 68.14, 3, 12.45, 0, 0, false, 0.754],
  [300.95, 61.21, 0, 4.62, 0, 0, 'olive', 0.99],
]
export function diningShade(trees, shade) {
  trees.push(...patioCanopy)
  shade(292.42, 65.82, 4.8, '#31241f83', '#31241f40')
  shade(311.91, 43.21, 3.65, '#31241f76', '#31241f37')
  for (const [x, z] of [
    [281.04, 57.33],
    [285.29, 43],
    [310.4, 68.14],
  ])
    shade(x, z, 3.3, '#31241f74', '#31241f31')
  shade(300.95, 61.21, 2.75, '#31241f61', '#31241f2b')
  for (const [x, z] of tables) shade(x, z, 1.54, '#38271975', '#38271945')
  for (const [x, z] of folded) shade(x, z, 0.45, '#38271991', '#38271957')
}

// Preserve the wide aisle in front of the pavilion's glass doors.
export function terraceStone(c) {
  c.beginPath()
  c.arc(292.42, 65.82, 1.32, 0, 2 * Math.PI)
  c.fillStyle = '#745339'
  c.fill()
  // Alternating pale limestone and darker buff slabs visible at 630 s.
  // Dimensions and irregular pattern inferred from door widths.
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 26; j++) {
      const slab = (i * 17 + j * 53 + i * j * 7) % 13
      c.fillStyle = slab < 4 ? '#e2d8c8' : slab < 9 ? '#c5b7a7' : '#b6a595'
      c.fillRect(299.57 + i * 0.817, 49.1 + j * 0.56, 0.807, 0.55)
    }
}
