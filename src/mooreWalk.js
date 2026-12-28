// The public arcade has nineteen openings in the outdoor model. The
// dining room draws the same row at lower detail behind the patio glass.
export const mooreArcade = {
  left: 18.1, right: 94.1, axis: -246.25, pitch: 4, bays: 19,
  // Section through the middle arch, relative to the pavement.
  base: 3.44, deck: 4.66, rim: 5.26,
}

// Use the same protected edge for lateral flight and restoring the camera.
// The walkway slab is lower between the two parapets.
export function arcadeLid(x,z,pad=.22) {
  const { left, right, axis, deck, rim } = mooreArcade
  const across = Math.abs(z-axis)
  if (x < left-.38-pad || x > right+.38+pad || across>2.35+pad) return
  return across > 1.65-pad ? rim : deck
}

// Tree groups on the May 2024 aerial, checked against B23 crown returns
// and the two walkthroughs. Trunk positions and canopy sizes are estimates.
// Keep the centre approach to the arches and the crosswalk clear.
export const mooreTrees = [
  [20.68,-254.41,7.5], [27.67,-255.08,8.34], [34.22,-254.67,9.41],
  [43.78,-254.93,8.21], [50.44,-254.61,7.93],
  [65.08,-254.4,7.55], [72.45,-255.16,8.81], [79.42,-254.96,9.59],
]
// Across Moore Walk, the three larger crowns on the residence side
// were already distinct in May 2024. Heights from upper B23 returns.
// Stems and spread are estimated from each cluster. The gate planting
// takes over near x=55.
export const residenceTrees = [
  [19.81,-267.13,4.84], [25.27,-272.95,9.72],
  [37.45,-271.6,11.21], [46.55,-270.89,10.93],
]
export const annenbergTrees = [
  [100.26,-254.54,6.33], [106.47,-254.87,6.14], [113.14,-254.32,5.63],
  [118.84,-254.76,5.82], [126.62,-254.41,6.13], [132.28,-254.57,5.65],
  [139.19,-251.07,6.28], [147.04,-252.49,6.64], [150.14,-247.3,6.85],
  [162.27,-251.09,8.7],
]

// Append to completed planting. Reserving these beds before scatter would
// move other trees and change the collision radii even on distant streets.
export function plantMooreWalk(trees, shade) {
  function row(points, kind, shape, spread) {
    for (const [x,z,h] of points) {
      if (trees.some(([a,b,,height])=> (x===a && z===b) || (height>5 && (x-a)**2+(z-b)**2<6.25))) continue
      trees.push([x,z,kind,h,0,0,shape,spread])
      shade(x,z,h*.41,'#34291392','#31261a3d')
    }
  }
  row(mooreTrees, 3, true, .86)
  row(annenbergTrees, 0, 'olive', .52)
  row(residenceTrees, 0, 'olive', .72)
}

// Concrete fingers lead from the brick walk to both glass entrances
// and to the outside stair. Low planted strips run up to the columns.
export function annenbergPaving(c, atlas) {
  c.fillStyle = atlas ? '#648048' : '#967b56'
  c.fillRect(137.5,-258.9,23.41,15.85)
  c.fillStyle = atlas ? '#fff9e9' : '#d7c8b4'
  c.fillRect(141.46,-259.03,3.67,16)
  c.fillRect(152.48,-259.03,4.06,16)
  c.fillRect(156.19,-259.03,3.12,17.81)
  c.fillRect(138.06,-245.5,19.75,2.54)
  c.fillRect(139.68,-251.52,19.59,1.57)
  c.fillRect(152.41,-248.52,8.19,7.33)
}
