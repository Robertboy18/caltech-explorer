// Tiled west stair of the Beckman Mall arcade, with its two handrails and
// the lantern in the bay behind it. mallArcade still owns the four treads.
import { level, timber, top } from './galleryPlan'
export const westTile = '#a45336'
const nose = '#d9c4a5',
  joint = '#cb8968',
  iron = '#151515'
const x0 = -40.22,
  z0 = 50.25,
  run = 0.9,
  half = 1.69
const tops = [0.93, 1.08, 1.23, 1.38]
const railHeight = 0.81,
  railEnd = 53.85

function tiles(b, top, z) {
  const front = z - 0.46,
    back = z + 0.46,
    n = 11
  const flat = (x, z, X, Z) =>
    b.quad(
      [x, top + 0.005, z],
      [x, top + 0.005, Z],
      [X, top + 0.005, Z],
      [X, top + 0.005, z],
      joint,
    )
  for (let i = 1; i < n; i++) {
    const x = x0 - half + (2 * half * i) / n,
      l = x - 0.006,
      r = x + 0.006
    flat(l, front + 0.07, r, back)
    // The foot of each riser runs into the tread or ground below.
    b.quad(
      [l, top - 0.24, front - 0.004],
      [l, top - 0.04, front - 0.004],
      [r, top - 0.04, front - 0.004],
      [r, top - 0.24, front - 0.004],
      joint,
    )
  }
  for (const u of [0.35, 0.63])
    flat(x0 - half + 0.005, front + u, x0 + half - 0.005, front + u + 0.012)
}

// Sweep one flat bar through the turned end, the slope and the level return.
// Each station pairs the upper edge with the mitred lower edge, as [z, y].
function handrail(b, x) {
  const radius = 0.075,
    thick = 0.034,
    w = 0.021
  const low = tops[0] + railHeight,
    high = tops.at(-1) + railHeight,
    knee = z0 + 3 * run
  const normal = Math.atan2(knee - z0, low - high),
    c = Math.cos(normal),
    s = Math.sin(normal)
  const path = []
  // The low end turns under and dies into the first post.
  for (let i = 0; i <= 6; i++) {
    const a = 2 * Math.PI - normal + ((normal - Math.PI) * i) / 3
    path.push(
      [radius, radius - thick].map((r) => [
        z0 + r * Math.cos(a) - radius * c,
        low + r * Math.sin(a) - radius * s,
      ]),
    )
  }
  path.push(
    [
      [knee, high],
      [knee - (thick * c) / (1 + s), high - thick],
    ],
    [
      [railEnd, high],
      [railEnd, high - thick],
    ],
  )
  const at = (side, [z, y]) => [x + side * w, y, z]
  for (let i = 1; i < path.length; i++) {
    const [p, q] = path[i - 1],
      [P, Q] = path[i]
    b.quad(at(-1, p), at(-1, P), at(1, P), at(1, p), iron)
    b.quad(at(-1, q), at(1, q), at(1, Q), at(-1, Q), iron)
    b.quad(at(1, p), at(1, P), at(1, Q), at(1, q), iron)
    b.quad(at(-1, q), at(-1, Q), at(-1, P), at(-1, p), iron)
  }
  for (const [p, q] of [path[0], path.at(-1)])
    b.quad(at(-1, p), at(1, p), at(1, q), at(-1, q), iron)

  for (const [i, top] of tops.entries()) {
    const bottom = top - 0.02,
      head = top + railHeight - thick / 2
    b.cyl(x, (bottom + head) / 2, z0 + i * run, 0.014, head - bottom, iron)
  }
  // An 11 cm return reaches the pier shaft, then beds 6 cm into it.
  const out = Math.sign(x - x0),
    inner = x - out * w,
    outer = x + out * 0.17
  b.box((inner + outer) / 2, high - thick / 2, railEnd, Math.abs(outer - inner), thick, 0.036, iron)
}

function pendant(b) {
  const z = 55,
    beam = level + timber.y - timber.h / 2,
    cap = 5.2,
    link = 0.075
  for (let i = 0; i < 5; i++) {
    const y = cap + link / 2 + ((beam - cap - link) * i) / 4,
      turned = i % 2
    b.box(x0, y, z, turned ? 0.008 : 0.03, link, turned ? 0.03 : 0.008, iron)
  }
  b.cyl(x0, 5.14, z, 0.14, 0.12, iron)
  b.cyl(x0, 4.83, z, 0.14, 0.5, '#ffd698')
  b.cyl(x0, 4.56, z, 0.12, 0.04, iron)
  // Continue the contact to the roof so nothing lands on the lantern.
  b.steps?.solids.circle(x0, z, 0.14, 4.54, level + top)
}

export function galleryWest(b) {
  for (const [i, top] of tops.entries())
    b.box(x0, top - 0.0165, z0 + i * run - 0.4275, 3.37, 0.047, 0.077, nose)
  b.fine?.(() => {
    for (const [i, top] of tops.entries()) tiles(b, top, z0 + i * run)
  })
  for (const x of [-41.72, -38.72]) {
    handrail(b, x)
    for (const [i, top] of tops.entries())
      b.steps?.solids.box(x, z0 + (i + 0.5) * run, 0.036, run, 0, top - 0.2, top + railHeight)
  }
  // Start the contact at the first post. Any earlier catches passing bikes.
  b.steps?.flight(x0, z0, 0, 1, 3.6, 3.13, true, { pave: false })
  pendant(b)
}
