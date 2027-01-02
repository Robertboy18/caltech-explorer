import { spaldingEastStair } from '../spalding/spaldingEastStair.js'
import { guggenheimRamp } from '../galcit/guggenheimRamp.js'

// Two small lab entrances, estimated from the walking film at B20–21
// (Spalding) and B95 (Gates–Thomas). Positions are fitted, not measured.
const stone = '#c9c4bc',
  cream = '#ede5da'

// Spalding west door. Three broad steps rise east to the threshold.
export function spaldingStoop(b, ground) {
  const north = 5.606,
    south = 8.9,
    thickness = 0.47
  const edges = [34.625, 35, 35.375, 36.684]
  for (const [i, top] of [-0.55, -0.43, -0.31].entries()) {
    const from = edges[i],
      to = edges[i + 1]
    b.tread(
      (from + to) / 2,
      top - thickness / 2,
      (north + south) / 2,
      to - from,
      thickness,
      south - north,
      stone,
    )
  }
  // The planter lip along the south edge is already drawn. Add only the
  // support beneath it, following the grade between its two ends.
  const [x, z, X, Z] = [35.22, 8.96, 36.69, 8.99]
  const length = Math.hypot(X - x, Z - z),
    lift = 0.165,
    depth = 0.2
  const start = ground(x, z) + lift,
    end = ground(X, Z) + lift
  b.steps.add(
    (x + X) / 2,
    (start + end) / 2 - depth / 2,
    (z + Z) / 2,
    length,
    depth,
    0.174,
    stone,
    -Math.atan2(Z - z, X - x),
    (end - start) / length,
  )
}

// Gates–Thomas, secondary south door. Four rises between low pale cheeks.
export function gatesStoop(b, ground) {
  const x = 91.405,
    nose = 77.625,
    wall = 75.834
  const pitch = 0.25,
    rise = 0.16,
    width = 2.05,
    height = 0.8,
    count = 4
  const base = ground(x, nose),
    { solids } = b.steps
  for (let i = 0; i < count; i++) {
    const front = nose - i * pitch,
      back = i === count - 1 ? wall : front - pitch
    const z = (front + back) / 2,
      depth = front - back,
      top = base + (i + 1) * rise
    b.tread(x, top - height / 2, z, width, height, depth, stone)
    // Stop the contact below the tread so bike wheels clear each nose.
    solids.box(x, z, width, depth, 0, top - height, top - 0.35)
  }
  const bottom = base - 0.12,
    top = base + 0.84,
    z = (nose + wall) / 2,
    depth = nose - wall
  for (const side of [-1, 1]) {
    const u = x + side * 1.145
    b.box(u, (bottom + top) / 2, z, 0.24, top - bottom, depth, cream)
    solids.wall(u, z, 0.24, depth, 0, bottom, top)
  }
}

// Replayed by the offline flight survey as well as the walking surface.
export function labApproaches(b, ground) {
  spaldingStoop(b, ground)
  spaldingEastStair(b, ground)
  eastPlanters(b, ground)
  gatesStoop(b, ground)
  guggenheimRamp(b, ground)
}

// Recess the south planter behind the stair turn. Its narrow return
// still reaches the end of the terracotta skirting in the east view.
function eastPlanters(b, g) {
  const north = g(102.26, 1.865)
  const south = g(102.26, 15.22)
  for (const [x, z, w, d, y, rise] of [
    [102.26, 1.865, 3.1, 0.45, north, 0.42],
    [102.16, 15.22, 2.9, 0.48, south, 0.72],
    [103.71, 14.86, 0.2, 1.2, south, 0.72],
  ]) {
    const bottom = y - 0.25,
      top = y + rise
    b.box(x, (top + bottom) / 2, z, w, top - bottom, d, '#ede6d8')
    b.steps.solids.wall(x, z, w, d, 0, bottom, top)
  }
}
