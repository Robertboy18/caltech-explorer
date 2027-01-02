// Three white shades in the court west of Tolman. Positions, radii and the
// folded height follow the LA-B23 returns. The open cantilever is from the
// campus film. Hem and apex heights, folds and fittings are estimates.
const cloth = '#f8f6ed',
  fold = '#e4e5df',
  iron = '#252529'
const sunk = 0.1,
  plate = 0.08

// A weighted round foot and a square pole, both set into the paving.
function stand(b, x, z, y, radius, width, top) {
  const bottom = y - sunk
  b.cyl(x, y + (plate - sunk) / 2, z, radius, plate + sunk, iron)
  b.box(x, (bottom + top) / 2, z, width, top - bottom, width, iron)
  b.contacts?.circle(x, z, radius, bottom, y + plate)
  b.contacts?.box(x, z, width, width, 0, bottom, top)
}

// The mast stands just outside the south hem. A level arm carries the hub
// from above, so nothing drops into the headroom over the tables.
function cantilever(b, ground) {
  const x = -95.58,
    z = -224.44,
    foot = -222.89,
    half = 1.5
  const corners = [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ].map(([s, t]) => [x + s * half, z + t * half])
  const y = ground(x, foot)
  // Measure the headroom from the highest paving below the square.
  const level = Math.max(y, ground(x, z), ...corners.map((p) => ground(...p)))
  const hem = level + 2.34,
    peak = level + 2.72
  const arm = { bottom: peak + 0.04, height: 0.15, width: 0.08, end: z - 0.1 }
  const top = arm.bottom + arm.height

  stand(b, x, foot, y, 0.415, 0.09, top)
  const length = foot - arm.end,
    middle = (foot + arm.end) / 2
  b.box(x, arm.bottom + arm.height / 2, middle, arm.width, arm.height, length, iron)
  b.contacts?.box(x, middle, arm.width, length, 0, arm.bottom, top)
  b.box(x, peak + 0.01, z, 0.12, 0.08, 0.12, iron)

  const apex = [x, peak, z]
  const rise = peak - hem,
    run = half * Math.SQRT2
  for (let i = 0; i < 4; i++) {
    const [u, v] = corners[i],
      [U, V] = corners[(i + 1) % 4]
    const points = [[u, hem, v], [U, hem, V], apex]
    b.vertex(...apex, cloth, 0.96)
    b.vertex(...points[0], cloth)
    b.vertex(...points[1], cloth)
    b.contacts?.canopy(
      points,
      points.map((p) => [p[0], p[2]]),
    )
    // Four thin ribs just below the seams, short of the corners.
    b.box(
      (x + u) / 2,
      (hem + peak) / 2 - 0.025,
      (z + v) / 2,
      Math.hypot(run, rise) * 0.96,
      0.024,
      0.024,
      iron,
      Math.atan2(v - z, x - u),
      Math.atan2(rise, run),
    )
  }
}

// One closed skin from the tied cap to the open hem. Ridges and valleys
// alternate, with the widest ridge on the surveyed radius.
function folded(b, ground, x, z, radius) {
  const y = ground(x, z),
    hem = 0.88,
    top = 2.58,
    n = 16
  const rings = [
    [hem, 0.84],
    [1.16, 1],
    [1.47, 0.6],
    [2.2, 0.36],
  ].map(([h, scale]) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n,
        r = radius * scale * (i % 2 ? 0.64 : 1)
      return [x + r * Math.sin(a), y + h, z + r * Math.cos(a)]
    }),
  )
  stand(b, x, z, y, radius * 0.85, 0.05, y + hem + 0.3)
  const cap = rings.at(-1)
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n,
      color = i % 2 ? fold : cloth
    for (let j = 1; j < rings.length; j++)
      b.quad(rings[j - 1][i], rings[j - 1][k], rings[j][k], rings[j][i], color, 0.92)
    b.vertex(...cap[i], color)
    b.vertex(...cap[k], color)
    b.vertex(x, y + top, z, color)
  }
  b.contacts?.circle(x, z, radius, y + hem, y + top)
}

export function tolmanShades(b, ground) {
  cantilever(b, ground)
  folded(b, ground, -95.58, -228.06, 0.33)
  folded(b, ground, -91.57, -228.95, 0.29)
}
