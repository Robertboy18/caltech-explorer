// Beckman Institute, covered east and west patios. Positions and directions
// follow the March 2026 paving plan. Heights are estimated from the public
// patio photograph, with six risers between the floor and the transom door.
const plaster = '#ebe2d4',
  tile = '#af6751',
  iron = '#2b2b29'
const cx = -131,
  cz = -166.14

// A sparse mesh on the plaster carries the two lantern pools. Place
// vertices closer together near a lamp and let the dusk uniform fade the
// lighting. The same masonry remains visible during the day.
export function patioWall(b, point, side, base) {
  const start = b.count
  const along = [
    0, 0.94, 2.25, 3.44, 4.1, 4.59, 5.06, 5.55, 6.06, 6.57, 7.06, 7.53, 8, 8.67, 9.84, 11.6, 13.2,
    15.45, 17.7,
  ]
  const rows = [-0.63, 0.24, 1.22, 1.89, 2.36, 2.78, 3.21, 3.74, 4.5, 5.53]
  const at = (i, j) => point(side * 13.382, rows[j], -along[i])
  for (let i = 1; i < along.length; i++)
    for (let j = 1; j < rows.length; j++) {
      const l = side < 0 ? i - 1 : i,
        r = 2 * i - 1 - l
      b.quad(at(l, j - 1), at(r, j - 1), at(r, j), at(l, j), plaster)
    }
  const x = cx + Math.sign(point(0, 0, 0)[0] - cx) * 19.54
  b.uplight?.(start, (X, Y) => {
    const d = (Math.abs(X - x) - 1.47) ** 2 + 0.88 * (Y - base - 2.77) ** 2
    return 0.027 + 0.5 / (1 + 2.19 * d)
  })
}

function doorway(b, x, y, wall, dir, east) {
  const start = b.count
  function slab(u, v, w, h, d, t, c) {
    b.box(x + u, y + v, wall - dir * d, w, h, t, c)
  }
  // The leaves and transom look into the same lobby. Avoid assigning
  // a different room light to every pane at dusk.
  function pane(u, v, w, h, d, c) {
    const p = (i, j) => [x + u - (dir * i * w) / 2, y + v + (j * h) / 2, wall - dir * d]
    b.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), c, 1, 0.183)
  }
  // Reveal and glazed transom. A narrow pair of lanterns straddles
  // the opening, hung on the face of the wall rather than the ceiling.
  slab(0, 1.491, 1.91, 3.01, 0.044, 0.318, '#cabbab')
  b.steps.solids.box(x, wall - dir * 0.113, 1.91, 0.36, 0, y - 0.03, y + 3)
  b.steps.solids.box(x, wall - dir * 0.331, 0.237, 0.106, 0, y + 0.905, y + 1.367)
  slab(0, 1.464, 1.68, 2.943, 0.208, 0.033, '#50443d')
  pane(0, 2.618, 1.522, 0.477, 0.251, '#38454a')
  for (const side of [-1, 1]) {
    // The July 16, 2026 repair photos show nine-light casements above
    // the east ramp and outer return. Their size and setback are estimates.
    if (east) {
      const center = side * 2.57
      slab(center, 1.92, 1.22, 1.51, 0.018, 0.084, iron)
      slab(center, 1.15, 1.28, 0.058, 0.043, 0.139, '#d6cbbb')
      for (let col = -1; col <= 1; col++)
        for (let row = -1; row <= 1; row++)
          pane(center + col * 0.38, 1.92 + row * 0.477, 0.341, 0.435, 0.073, '#38454a')
    }
    const u = side * 0.39
    slab(u, 1.162, 0.742, 2.293, 0.235, 0.041, '#3a332d')
    pane(u, 1.353, 0.625, 1.684, 0.2895, '#415c6b')
    slab(u, 0.291, 0.612, 0.289, 0.275, 0.018, '#62554a')
    slab(side * 0.103, 1.137, 0.031, 0.456, 0.351, 0.059, '#c89c62')
    const a = side * 1.47
    slab(a, 2.18, 0.213, 0.61, 0.007, 0.334, iron)
    b.steps.solids.box(x + a, wall - dir * 0.243, 0.34, 0.712, 0, y + 1.733, y + 2.685)
    slab(a, 2.493, 0.062, 0.089, 0.24, 0.503, iron)
    slab(a, 2.458, 0.327, 0.081, 0.422, 0.327, iron)
    slab(a, 2.575, 0.171, 0.175, 0.422, 0.16, iron)
    slab(a, 2.176, 0.234, 0.48, 0.422, 0.232, '#f9f3da')
    for (const dx of [-0.123, 0.123])
      for (const dz of [-0.123, 0.123]) {
        slab(a + dx, 2.176, 0.032, 0.502, 0.422 + dz, 0.032, iron)
      }
    slab(a, 1.907, 0.287, 0.069, 0.422, 0.287, iron)
    slab(a, 1.789, 0.083, 0.214, 0.422, 0.081, iron)
  }
  // Soft spill on the reveal and panels at dusk.
  b.uplight?.(start, (X, Y, Z) => {
    const d = (Math.abs(X - x) - 1.47) ** 2 + (Y - y - 2.18) ** 2 + (Z - wall) ** 2
    return 0.024 + 0.127 * Math.exp(-0.68 * d)
  })
}

export function guard(b, x, z, dx, dz, run, low, high, options = {}) {
  const { bottom = low - 1.29, cap = iron, centerRail = false } = options
  const yaw = Math.atan2(-dz, dx),
    rise = high - low
  const X = x + (dx * run) / 2,
    Z = z + (dz * run) / 2,
    mid = (high + low) / 2
  // The divider is a handrail on widely spaced posts. Its full length
  // still blocks both wheels and low flight between the posts.
  const count = centerRail ? 3 : Math.ceil(run / 0.148)
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      w = centerRail ? 0.034 : i % 7 && i !== count ? 0.021 : 0.042
    b.box(x + dx * t * run, low + t * rise + 0.462, z + dz * t * run, w, 1.008, w, iron)
  }
  b.box(
    X,
    mid + 0.965,
    Z,
    Math.hypot(run, rise) + 0.065,
    centerRail ? 0.038 : 0.064,
    centerRail ? 0.04 : 0.072,
    cap,
    yaw,
    Math.atan2(rise, run),
  )
  // Segment sloping guards to keep horizontal flight above the handrail
  // free, even near the bottom of a flight.
  const sections = Math.max(1, Math.ceil(Math.abs(rise) / 0.17))
  for (let i = 0; i < sections; i++) {
    const t = (i + 0.5) / sections
    b.steps.solids.box(
      x + dx * run * t,
      z + dz * run * t,
      run / sections,
      0.072,
      yaw,
      bottom,
      low + (rise * (i + 1)) / sections + 1,
    )
  }
}

function approach(b, x, z, dx, dz, width, low, top, split) {
  const n = 6,
    run = 2.1,
    step = run / n
  b.steps.flight(x, z, dx, dz, run, width, true, { pave: false, centerRail: split })
  for (let i = 0; i < n; i++) {
    const X = x + dx * step * (i + 0.5),
      Z = z + dz * step * (i + 0.5)
    const level = low + ((top - low) * (i + 1)) / n,
      h = level - low + 0.36
    const w = dx ? step : width,
      d = dz ? step : width
    b.tread(X, level - h / 2, Z, w, h, d, plaster)
    b.box(X, level - 0.028, Z, w + 0.026, 0.06, d + 0.026, tile)
    if (split) {
      // Tile returns around the nosing, leaving the side plaster exposed.
      const face = z + dz * (i * step - 0.006)
      const edge = dz * (w / 2 - 0.015),
        left = X + edge,
        right = X - edge,
        sill = level - (top - low) / n,
        lip = level - 0.051
      b.quad([left, sill, face], [right, sill, face], [right, lip, face], [left, lip, face], tile)
    }
  }
  const v = width / 2 - 0.065
  for (const d of split ? [-v, 0, v] : [-v, v])
    guard(b, x + dz * d, z - dx * d, dx, dz, run, low, top, { centerRail: d === 0 })
}

function sideRamp(b, side, dir, z, top, ground, width, depth) {
  const end = 19.54 - width / 2,
    foot = 10.78
  const x = cx + side * foot,
    L = end - foot,
    mid = x + (side * L) / 2
  const low = ground(x, z),
    rise = top - low,
    half = depth / 2
  // Use the rise over the *horizontal* run for wheel support. Draw
  // straight quads through these same endpoints, avoiding a second tilt.
  b.steps.add(mid, (low + top) / 2 - 0.1, z, L, 0.2, depth, tile, 0, (side * rise) / L)
  const point = (u, v, h) => [x + side * u, h, z + v]
  b.quad(
    point(0, -half * side, low),
    point(0, half * side, low),
    point(L, half * side, top),
    point(L, -half * side, top),
    tile,
  )
  for (const v of [-half, half]) {
    b.quad(
      point(0, v, low - 0.5),
      point(0, v, low),
      point(L, v, top),
      point(L, v, low - 0.5),
      plaster,
    )
  }
  guard(b, x, z - dir * (half - 0.065), side, 0, L, low, top)
}

export function coveredPatios(b, base, ground, dir) {
  const wall = cz + dir * 13.34,
    y = base + 0.59
  for (const side of [-1, 1]) {
    const x = cx + side * 19.54
    const width = side > 0 ? 4.04 : 3.24,
      depth = side > 0 ? 2.32 : 4.046
    const z = cz + dir * (13.375 - depth / 2)
    const front = z - (dir * depth) / 2
    doorway(b, x, y, wall, dir, side > 0)
    b.tread(x, y - 0.765, z, width, 1.53, depth, plaster)
    b.box(x, y - 0.027, z, width + 0.008, 0.059, depth + 0.013, tile)
    if (side > 0) {
      // East stairs face the courtyard aisle. West stairs approach
      // parallel to the wall from the outside arch.
      const foot = front - dir * 2.1
      approach(b, x, foot, 0, dir, width, ground(x, foot), y, true)
      guard(b, x + width / 2 - 0.065, front, 0, dir, depth, y, y)
      sideRamp(b, side, dir, z, y, ground, width, depth)
    } else {
      // The front stair rails stop short of the wall. They share the
      // first part of the landing, leaving the long, rear ramp clear.
      const stairs = 2.166,
        ramp = depth - stairs,
        center = front + (dir * stairs) / 2
      for (const s of [-1, 1]) {
        const foot = x - s * (width / 2 + 2.1)
        approach(b, foot, center, s, 0, stairs, ground(foot, center), y, false)
      }
      guard(b, x - width / 2, front + dir * 0.065, 1, 0, width, y, y)
      guard(b, x - width / 2 + 0.065, front + dir * stairs, 0, dir, ramp, y, y)
      sideRamp(b, side, dir, z + (dir * stairs) / 2, y, ground, width, ramp)
    }
  }
}
