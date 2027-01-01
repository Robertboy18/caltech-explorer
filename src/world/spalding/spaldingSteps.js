// Spalding's east approach: three slate treads below the automatic door,
// a long pale landing open to the north, then one pale tread to the walk.
const slate = '#676063',
  stone = '#d6c6b2',
  bronze = '#3b3029'
const center = 231.57,
  depth = 5.34
const treads = [
  ...[0, 1, 2].map((i) => ({
    x: -142.35 + i * 0.5,
    width: 0.5,
    top: -0.57 - i * 0.13,
    height: 0.2,
    color: slate,
  })),
  { x: -139.275, width: 3.65, top: -0.96, height: 0.28, color: stone },
  { x: -137.225, width: 0.45, top: -1.065, height: 0.2, color: stone },
]
// Rail heights are the top of the tube, at the west and east ends.
const rails = [
  { from: -142.43, to: -140.72, head: 0.36, foot: -0.05 },
  { from: -137.8, to: -136.64, head: -0.04, foot: -0.25 },
]
const railZ = 228.96,
  radius = 0.0175,
  level = 0.22, // Horizontal grip before the rake.
  embed = 0.06
const curb = { from: -137.37, to: -133.53, z: 228.57, depth: 0.14, top: -0.56 }

export function spaldingSteps(b, terrain) {
  const solids = b.steps?.solids
  for (const { x, width, top, height, color } of treads)
    b.tread(x, top - height / 2, center, width, height, depth, color)

  const paving = (x) =>
    Math.max(
      terrain(x, railZ),
      ...treads.filter((t) => Math.abs(x - t.x) <= t.width / 2).map((t) => t.top),
    )
  function tube(x, y, X, Y) {
    b.rail?.(
      (x + X) / 2,
      (y + Y) / 2,
      railZ,
      radius,
      Math.hypot(X - x, Y - y),
      bronze,
      0,
      Math.atan2(x - X, Y - y),
    )
  }
  for (const { from, to, head, foot } of rails) {
    const knee = from + level
    const top = (x) => head + ((foot - head) * Math.max(0, x - knee)) / (to - knee)
    tube(from, head - radius, knee, head - radius)
    tube(knee, head - radius, to, foot - radius)
    for (const x of [from + radius, to - radius]) tube(x, paving(x) - embed, x, top(x) - radius)
    // Short bays keep the contact close to the sloping tube. They reach the
    // paving so a wheel cannot pass between the posts.
    function bay(a, c) {
      const x = (a + c) / 2
      solids?.box(x, railZ, c - a, 0.052, 0, Math.min(paving(a), paving(x), paving(c)), top(a))
    }
    bay(from, knee)
    const n = Math.ceil((to - knee) / 0.25),
      run = (to - knee) / n
    for (let i = 0; i < n; i++) bay(knee + i * run, knee + (i + 1) * run)
  }

  const x = (curb.from + curb.to) / 2,
    width = curb.to - curb.from
  const ground = Array.from({ length: 17 }, (_, i) => terrain(curb.from + (i * width) / 16, curb.z))
  const bottom = Math.min(...ground) - 0.08
  b.box(x, (curb.top + bottom) / 2, curb.z, width, curb.top - bottom, curb.depth, stone)
  solids?.box(x, curb.z, width, curb.depth, 0, bottom, curb.top)
}
