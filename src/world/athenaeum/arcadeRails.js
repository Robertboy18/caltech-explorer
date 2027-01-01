// Iron handrails at the Athenaeum: two beside the east-rising ramp and a
// shorter one for the stair next to it. World coordinates in metres.
const iron = '#272f2c'
const thick = 0.05
const solidWidth = 0.06
const solidFoot = -1.6
const bury = 0.02

const west = 299.4,
  east = 308.9,
  columnFace = 309.21
const rampFoot = -1.42,
  rampHead = -0.67

const mix = (a, c, t) => a + (c - a) * t
const span = (n) => Array.from({ length: n }, (_, i) => i / (n - 1))

function bar(b, z, [x, y], [u, v]) {
  const run = u - x,
    rise = v - y
  b.box(
    (x + u) / 2,
    (y + v) / 2,
    z,
    Math.hypot(run, rise),
    thick,
    thick,
    iron,
    0,
    Math.atan2(rise, run),
  )
}

// The top stops on the bar's centre line, so the joint has no gap.
function post(b, x, z, foot, top) {
  const base = foot - bury
  b.box(x, (base + top) / 2, z, thick, top - base, thick, iron)
}

// Level boxes under a sloping bar, each as tall as its higher end.
function solid(b, z, [x, y], [u, v], slices) {
  const w = (u - x) / slices
  for (let i = 0; i < slices; i++) {
    const top = Math.max(mix(y, v, i / slices), mix(y, v, (i + 1) / slices)) + thick / 2
    b.contacts?.box(x + w * (i + 0.5), z, w, solidWidth, 0, solidFoot, top)
  }
}

function rampRail(b, z, height) {
  const low = [west, rampFoot + height],
    high = [east, rampHead + height]
  bar(b, z, low, high)
  solid(b, z, low, high, 8)
  for (const t of span(9))
    post(b, mix(west, east, t), z, mix(rampFoot, rampHead, t), mix(low[1], high[1], t))
}

// The south grip runs on, level, to the arcade column.
function gripReturn(b, z, height) {
  const from = [east, rampHead + height],
    to = [columnFace, rampHead + height]
  bar(b, z, from, to)
  solid(b, z, from, to, 1)
}

function stairRail(b, z) {
  const low = [306.99, -0.47],
    high = [309.13, 0.14]
  bar(b, z, low, high)
  solid(b, z, low, high, 5)
  // Each foot is the top of the step under that post.
  for (const [x, foot] of [
    [low[0], -1.27],
    [308.06, -0.97],
    [high[0], -0.67],
  ])
    post(b, x, z, foot, mix(low[1], high[1], (x - low[0]) / (high[0] - low[0])))
}

export function arcadeRails(b) {
  rampRail(b, 85.5, 0.88)
  rampRail(b, 87.56, 0.758)
  gripReturn(b, 87.56, 0.758)
  stairRail(b, 88.16)
}
