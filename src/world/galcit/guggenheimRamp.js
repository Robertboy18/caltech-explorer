// West return ramp at Guggenheim, after the B30 film at 735.64–747.64 s.
// Local metres. All extents and levels are estimates.
const concrete = '#c7c2b9',
  silver = '#cbcaca'
const lo = -1.811,
  mid = -1.598,
  hi = -1.435
const thickness = 0.8,
  foot = -2.2,
  guard = 0.94,
  envelope = 0.056

// West, east, north, south, then the level at the north and south edges.
const decks = [
  [34.25, 35.6875, 118.625, 121.75, lo, mid],
  [35.6875, 37.45, 118.625, 120.25, hi, hi],
  [35.6875, 37.45, 120.25, 121.75, hi, mid],
  [34.625, 37.45, 121.75, 123, mid, mid],
]

// Handrail lines through [x, z, deck level]. The landing stays open to the
// east, and the side step to the west.
const lines = [
  [
    [34.25, 118.625, lo],
    [34.25, 121.75, mid],
    [34.64, 121.75, mid],
  ],
  [
    [35.6875, 118.625, hi],
    [35.6875, 120.25, hi],
    [35.6875, 121.75, mid],
  ],
  [
    [37.395, 120.25, hi],
    [37.395, 121.75, mid],
    [37.395, 123, mid],
  ],
  [
    [35.6875, 118.625, hi],
    [37.45, 118.625, hi],
  ],
  [
    [34.25, 123, mid],
    [37.45, 123, mid],
  ],
]

function deck(b, [west, east, north, south, yNorth, ySouth]) {
  const x = (west + east) / 2,
    run = south - north
  const slope = (ySouth - yNorth) / run,
    tilt = Math.atan(slope)
  b.steps?.add(
    x,
    (yNorth + ySouth - thickness) / 2,
    (north + south) / 2,
    run,
    thickness,
    east - west,
    concrete,
    -Math.PI / 2,
    slope,
  )
  // Shift the tilted slab so its top edges meet the neighbouring decks.
  b.box(
    x,
    (yNorth + ySouth - thickness * Math.cos(tilt)) / 2,
    (north + south + thickness * Math.sin(tilt)) / 2,
    run / Math.cos(tilt),
    thickness,
    east - west,
    concrete,
    -Math.PI / 2,
    tilt,
  )
}

function rail(b, [x, z, y], [X, Z, Y]) {
  const run = Math.hypot(X - x, Z - z),
    rise = Y - y
  const yaw = Math.atan2(z - Z, X - x),
    tilt = Math.atan2(rise, run)
  // Cross rails are slightly slimmer, so no faces coincide at a corner.
  const slim = x === X ? 0 : 0.004
  for (const [v, size] of [
    [guard - 0.025, 0.05],
    [0.5, 0.032],
  ])
    b.box(
      (x + X) / 2,
      (y + Y) / 2 + v,
      (z + Z) / 2,
      Math.hypot(run, rise),
      size - slim,
      size - slim,
      silver,
      yaw,
      tilt,
    )
  // Contacts have level tops. Step them closely along the slope.
  const n = Math.max(1, Math.ceil(Math.abs(rise) / 0.04))
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) / n,
      top = y + Math.max((rise * j) / n, (rise * (j + 1)) / n) + guard
    b.steps?.solids?.box(x + (X - x) * t, z + (Z - z) * t, run / n, envelope, yaw, foot, top)
  }
}

// Shared corners get one post. Each runs down into the concrete or soil.
function supports(b) {
  const posts = []
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const [x, z, y] = line[i - 1],
        [X, Z, Y] = line[i]
      const n = Math.ceil(Math.hypot(X - x, Z - z) / 1.8)
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          u = x + (X - x) * t,
          v = z + (Z - z) * t
        if (posts.some((p) => Math.hypot(p[0] - u, p[1] - v) < 0.08)) continue
        posts.push([u, v])
        const top = y + (Y - y) * t + guard - 0.025
        b.box(u, (foot + top) / 2, v, 0.036, top - foot, 0.036, silver)
      }
    }
}

export function guggenheimRamp(b, ground) {
  // One half-height step up from the walk on the west side.
  const step = (ground(34.235, 122.375) + mid) / 2
  for (const d of [...decks, [34.25, 34.625, 121.75, 123, step, step]]) deck(b, d)
  for (const line of lines) for (let i = 1; i < line.length; i++) rail(b, line[i - 1], line[i])
  supports(b)
}
