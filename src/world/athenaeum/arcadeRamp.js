// The Facilities walk (#1172) and 7.9% rise in B23 run under the south
// return of the north wing. The as-built centre is uncertain. Shift the
// camera path about a metre south of the plan to fit the fixed garden wall
// and hedge seen in C30. Leave the five steps beside it independent.
const toe = 299.4,
  head = 308.9
const low = -1.42,
  high = -0.67
const back = 85.25,
  edge = 87.7,
  east = 312
const soffit = 5.42,
  turn = 308.48,
  lower = 3.925
const sections = [
  [toe, low, head, high],
  [head, high, east, high],
]

// Use the same two planes for both triangles and footsteps. Neither
// requires adding a column or a row to the rest of the terrain.
export function rampSteps(steps) {
  for (const [x, y, X, Y] of sections)
    steps.add(
      (x + X) / 2,
      (y + Y) / 2 - 0.08,
      (back + edge) / 2,
      X - x,
      0.16,
      edge - back,
      undefined,
      0,
      (Y - y) / (X - x),
    )
}

export function underReturn(x, z, y) {
  return z > back && z <= edge && x < east && (x < 302.34 || y < (x < turn ? soffit : lower))
}

// Continue the upper storey but set back the ground floor. Both the
// loggia and the main wing share the same plaster soffit.
export function northReturn(b, l, r, t, d, bottom, top, plaster) {
  const fill = (a, c, u, v, h) =>
    b.box((a + c) / 2, (h + top) / 2, (u + v) / 2, c - a, top - h, v - u, plaster)
  fill(l, r, t, back, bottom)
  if (l < turn) fill(l, Math.min(r, turn), back, d, soffit)
  if (r > turn) fill(turn, Math.min(r, east), back, d, lower)
  if (r > east) fill(east, r, back, d, bottom)
}

// Occupancy is a point test. These thin faces catch overhead clearances,
// the projecting column collars and the reveals beside the turn.
function returnWalls(box) {
  box(305.41, 86.47, 6.14, 2.44, 0, soffit, 5.65)
  box(310.24, 86.47, 3.52, 2.44, 0, lower, 4.01)
  box(310.455, 87.6, 3.09, 0.2, 0, 3.895, lower)
  for (const x of [309.25, 312.55]) box(x, 87.7, 0.52, 0.52, 0, -1.6, 4.01)
  box(310.5, 85.38, 1.7, 0.28, 0, -1.2, 2.1)
  box(312.16, 86.7, 0.32, 2.3, 0, -1.4, 2.2)
  box(306.15, 85.46, 2.5, 0.4, 0, -1.5, soffit)
}

// Reproduce the exposed upper walls lost in the metre-grid room survey.
// Flight sweeps a .37 m margin above the eye for solids, while room
// panels test the upper point at .25. Account for the difference here.
export function arcadeCeiling(solid, top) {
  solid(302.36, turn, back, 87.69, top, soffit - 0.12)
  solid(turn, east, back, 87.69, top, lower - 0.12)
  // The thin return reaches 22 cm past the projected soffit under the
  // local camera footprint. Keep a strip inside that clearance and span
  // the centimetre joint to the gallery so rounded points cannot slip in.
  solid(turn - 0.12, turn, back, 87.69, 4.01, lower - 0.12)
  solid(308.92, east, 87.69, edge, top, 3.34)
  solid(308.92, 328, 87.7, 103.23, top, 3.34)
}

export function arcadeRamp(b) {
  const stone = '#d5c1aa',
    plaster = '#f1e7d1'
  for (const [x, y, X, Y] of sections) {
    b.quad([x, y, back], [x, y, edge], [X, Y, edge], [X, Y, back], stone)
    b.quad([x, y, back], [X, Y, back], [X, -1.7, back], [x, -1.7, back], plaster)
    if (x === toe) b.quad([x, y, edge], [X, Y, edge], [X, -1.7, edge], [x, -1.7, edge], plaster)
  }
  b.quad([toe, low, edge], [toe, -1.7, edge], [toe, -1.7, back], [toe, low, back], plaster)
  for (const [l, r, s] of [
    [301.14, 306.96, 88.25],
    [306.96, 309.03, 88.11],
  ]) {
    b.box((l + r) / 2, -1.01, (s + 87.585) / 2, r - l, 0.89, s - 87.585, plaster)
    b.contacts?.box((l + r) / 2, (s + 87.585) / 2, r - l, s - 87.585, 0, -1.455, -0.565)
  }
  if (b.contacts) returnWalls(b.contacts.box)
}
