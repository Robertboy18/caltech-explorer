// Low curved returns from the Athenaeum gate piers toward San Pasqual. The
// centre lines are fitted to the film, and all sizes are estimates.
// Finishes match the piers in athenaeumGate.
const stucco = '#e9dec8',
  capstone = '#f3ecdd'

// Each line starts at the pier centre, which hides the open end of the wall.
const east = [
  [289.31, 0.46],
  [289.42, -0.64],
  [289.85, -1.65],
  [290.65, -2.3],
  [291.3, -2.47],
]
const west = [
  [285.11, 0.46],
  [284.96, -0.95],
  [284.65, -1.85],
  [284.05, -2.36],
]
const half = 0.18,
  overhang = 0.04,
  footing = 0.4
// The coping is level in campus coordinates, whatever the ground does.
const top = 1,
  soffit = top - 0.08,
  lap = soffit + 0.02
const steps = 4,
  spacing = 0.17

// Continue the curve one point past its end, so the end spans are quadratic.
const extend = ([a, b, c]) => a.map((v, k) => 3 * (v - b[k]) + c[k])

// Catmull-Rom curve through every fitted point.
function smooth(points) {
  const line = [extend(points), ...points, extend(points.slice(-3).reverse())]
  const at = (i, t) =>
    [0, 1].map((k) => {
      const [a, b, c, d] = line.slice(i, i + 4).map((p) => p[k])
      return b + (t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))) / 2
    })
  const spans = points
    .slice(1)
    .flatMap((_, i) => Array.from({ length: steps }, (_, j) => at(i, j / steps)))
  return [...spans, points.at(-1)]
}

// Cross sections square to the line. Neighbours share them, so no joint opens.
function sections(line, ground) {
  return line.map(([x, z], i) => {
    const [u, v] = line[Math.max(0, i - 1)],
      [r, q] = line[Math.min(line.length - 1, i + 1)]
    const run = Math.hypot(r - u, q - v)
    return {
      foot: ground(x, z) - footing,
      at: (s, y) => [x - (s * (q - v)) / run, y, z + (s * (r - u)) / run],
    }
  })
}

function contacts(b, ground, line) {
  const stations = line.slice(1).flatMap(([u, v], i) => {
    const [x, z] = line[i],
      n = Math.ceil(Math.hypot(u - x, v - z) / spacing)
    return Array.from({ length: n }, (_, j) => [x + ((u - x) * j) / n, z + ((v - z) * j) / n])
  })
  for (const [x, z] of [...stations, line.at(-1)])
    b.contacts?.circle?.(x, z, half, ground(x, z) - footing, top)
}

function cheek(b, ground, points) {
  const line = smooth(points),
    cuts = sections(line, ground),
    edge = half + overhang
  // An upright strip of wall and coping. Lap the wall into the coping.
  const upright = (p, q, s, t) => {
    b.quad(
      p.at(s * half, p.foot),
      q.at(t * half, q.foot),
      q.at(t * half, lap),
      p.at(s * half, lap),
      stucco,
    )
    b.quad(
      p.at(s * edge, soffit),
      q.at(t * edge, soffit),
      q.at(t * edge, top),
      p.at(s * edge, top),
      capstone,
    )
  }
  const level = (p, q, s, y) =>
    b.quad(p.at(s, y), q.at(s, y), q.at(-s, y), p.at(-s, y), capstone)
  for (let i = 1; i < cuts.length; i++) {
    const p = cuts[i - 1],
      q = cuts[i]
    upright(p, q, 1, 1)
    upright(q, p, -1, -1)
    level(p, q, edge, top)
    level(p, q, -edge, soffit)
  }
  const end = cuts.at(-1)
  upright(end, end, 1, -1)
  contacts(b, ground, line)
}

export function gateCheeks(b, ground) {
  for (const points of [east, west]) cheek(b, ground, points)
}
