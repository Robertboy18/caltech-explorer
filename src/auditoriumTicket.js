const white = '#f4f1e8',
  shadow = '#30363a',
  glass = '#b9cbd3',
  mullion = '#34424a'
// The casing is buried in the drum, so the curved wall never shows a gap.
const back = 17.89,
  sill = 0.99,
  head = 2.11

// Beckman Auditorium's three-pane box office on the west axis, estimated
// from video frames. u runs toward +z, y from the paving and r toward west.
export function westWindow(box) {
  // Each part runs from the shared back plane, or from a given start, to front.
  const slab = (u, low, high, w, front, tint, start = back) =>
    box(u, (low + high) / 2, (start + front) / 2, w, high - low, front - start, tint)
  slab(0, 0, 0.87, 2.8, 18.36, white)
  slab(0, 0.87, 0.91, 2.74, 18.3, shadow)
  slab(0, 0.91, sill, 2.8, 18.47, white)
  for (const u of [-1.305, -0.435, 0.435, 1.305])
    slab(u, sill, head, 0.11, 18.34, white)
  // Let the glazing shader reflect the moving view across all three bays.
  for (const u of [-.87,0,.87]) {
    slab(u, sill, head, 0.76, 18.17, glass)
    slab(u, 1.76, 1.805, 0.76, 18.2, mullion, 18.17)
  }
  slab(0, head, 2.23, 2.8, 18.42, white)
}
