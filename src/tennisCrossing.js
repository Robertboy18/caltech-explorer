// The walk beside the tennis courts, from the A98 view south at 203 s.
// Positions come from that view. Tube, rib and stripe sizes are estimates.
export const crossingFinish = {
  metal: '#767877',
  white: '#fffef3',
  ochre: '#b29455',
  rib: '#90918c',
  groove: '#6d6f6c',
}

const rows = [-36.17, -33.6],
  bases = [365.67, 366.64, 367.61, 368.58, 369.55],
  upper = 0.93,
  lower = 0.65,
  radius = 0.025,
  bend = 0.12,
  sides = 8
const bars = [373.65, 374.48, 375.34, 376.12, 376.91, 377.66],
  breaks = [372.56, 375, 378, 378.66],
  inner = 0.97,
  outer = 1.15
const low = 0.008,
  high = 0.015

function heading([z, y], [Z, Y]) {
  const length = Math.hypot(Z - z, Y - y)
  return [(Z - z) / length, (Y - y) / length]
}

// A light tube along a [z, y] path at constant x. Mitred rings keep its outer
// face on one line through each bend, so a return cannot pass the end post.
export function tube(b, x, path, color = crossingFinish.metal) {
  const rings = path.map(([z, y], i) => {
    const before = heading(path[Math.max(0, i - 1)], path[Math.max(1, i)])
    const after = i < path.length - 1 ? heading(path[i], path[i + 1]) : before
    const [u, v] = heading([0, 0], [before[0] + after[0], before[1] + after[1]])
    const miter = radius / (before[0] * u + before[1] * v)
    return Array.from({ length: sides }, (_, k) => {
      const a = (k * Math.PI * 2) / sides,
        s = Math.sin(a) * miter
      return [x + Math.cos(a) * radius, y + s * u, z - s * v]
    })
  })
  for (let i = 1; i < rings.length; i++)
    for (let k = 0; k < sides; k++) {
      const n = (k + 1) % sides
      b.quad(rings[i - 1][k], rings[i - 1][n], rings[i][n], rings[i][k], color)
    }
}

function railing(b, ground, x) {
  const grade = bases.map((z) => ground(x, z))
  // The rails run straight between posts, even where the ground curves.
  const rail = (z, height) => {
    const i = bases.findIndex((v) => v > z) - 1
    const t = (z - bases[i]) / (bases[i + 1] - bases[i])
    return [z, grade[i] + t * (grade[i + 1] - grade[i]) + height]
  }
  const foot = (z) => [z, ground(x, z) - 0.02]
  const start = bases[0] + radius,
    end = bases.at(-1) - radius,
    middle = bases.slice(1, -1)
  const turn = (z, inward) => {
    const corner = rail(z, upper),
      along = rail(z + inward * bend, upper)
    return [0, 0.25, 0.5, 0.75, 1].map((t) => [
      z + t * t * (along[0] - z),
      corner[1] - (1 - t) ** 2 * bend + t * t * (along[1] - corner[1]),
    ])
  }
  // Each end post bends into the top rail as one continuous tube.
  tube(b, x, [
    foot(start),
    ...turn(start, 1),
    ...middle.map((z) => rail(z, upper)),
    ...turn(end, -1).reverse(),
    foot(end),
  ])
  tube(
    b,
    x,
    [start, ...middle, end].map((z) => rail(z, lower)),
  )
  for (const z of middle) tube(b, x, [foot(z), rail(z, upper)])
}

// Register the same finite spans with the movement index and the room.
export function crossingRails(ground, add) {
  for (const x of rows) {
    const grade = bases.map((z) => ground(x, z))
    for (let i = 1; i < bases.length; i++)
      add(
        x,
        (bases[i - 1] + bases[i]) / 2,
        0.055,
        bases[i] - bases[i - 1],
        0,
        Math.min(grade[i - 1], grade[i]),
        Math.max(grade[i - 1], grade[i]) + upper + radius,
      )
  }
}

function paint(b, ground) {
  const center = (z) => -35.065 + (0.085 * (z - 372.56)) / 6.1
  // Corners are [x, z], clockwise from above.
  const flat = (corners, lift, color) =>
    b.quad(...corners.map(([x, z]) => [x, ground(x, z) + lift, z]), color)
  // A piece of the crossing between two offsets from its shifting center.
  const stripe = (from, to, z, Z) =>
    flat(
      [
        [center(z) + from, z],
        [center(z) + to, z],
        [center(Z) + to, Z],
        [center(Z) + from, Z],
      ],
      high,
      crossingFinish.white,
    )
  for (let i = 1; i < breaks.length; i++) {
    stripe(-outer, -inner, breaks[i - 1], breaks[i])
    stripe(inner, outer, breaks[i - 1], breaks[i])
  }
  for (const z of bars) stripe(-inner, inner, z - 0.075, z + 0.075)

  // Flush ribs and grooves meet edge to edge, so the strip has no step.
  const pitch = 0.1,
    west = center(breaks[0]) - outer
  const strip = (x, X, color) =>
    flat(
      [
        [x, 371.55],
        [X, 371.55],
        [X, 372.53],
        [x, 372.53],
      ],
      low,
      color,
    )
  for (let i = 0; i < Math.round((2 * outer) / pitch); i++) {
    const x = west + i * pitch
    strip(x, x + 0.07, crossingFinish.rib)
    strip(x + 0.07, x + pitch, crossingFinish.groove)
  }

  // The driveway lines pass below the white paint.
  const line = (x) => 375.4 - 0.07 * (x + 35),
    left = -39,
    width = 7.3,
    count = Math.ceil(width / 0.75)
  for (const offset of [-0.09, 0.09])
    for (let i = 0; i < count; i++) {
      const x = left + (width * i) / count,
        X = left + (width * (i + 1)) / count
      flat(
        [
          [x, line(x) + offset - 0.03],
          [X, line(X) + offset - 0.03],
          [X, line(X) + offset + 0.03],
          [x, line(x) + offset + 0.03],
        ],
        low,
        crossingFinish.ochre,
      )
    }
}

export function tennisCrossing(b, ground) {
  for (const x of rows) railing(b, ground, x)
  if (b.contacts) crossingRails(ground, (...span) => b.contacts.box(...span))
  paint(b, ground)
}
