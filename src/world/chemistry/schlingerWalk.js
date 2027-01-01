import { bridgeHeight } from './schlingerEntry'
import { MathUtils } from 'three'

// The nine steps at the southeast fork and the raised walk to the doors.
// Locations follow the path edges, elevations the LA-B23 sections, and
// rail and tread proportions the tour at 775.64–792 s. Distances in m.
const { clamp, smoothstep, lerp } = MathUtils
const stone = '#c0b9ae',
  edge = '#ada99f',
  steel = '#a8adae',
  wire = '#969a9d'
const half = 0.095,
  ramp = 9.35,
  width = 2.63
const start = 2.91,
  end = bridgeHeight
const incline = (end - start) / ramp
const floor = (s) => start + Math.min(s, ramp) * incline

function axis(x, z, X, Z) {
  const length = Math.hypot(X - x, Z - z)
  const dx = (X - x) / length,
    dz = (Z - z) / length
  const point = (s, d = 0) => [x + dx * s + dz * d, z + dz * s - dx * d]
  return { x, z, length, dx, dz, yaw: Math.atan2(-dz, dx), point }
}

const stair = axis(-76.072, -22.411, -78.772, -23.721)
const bridge = axis(-82.45, -26.43, -84.1, -36.3)

// Blend the two approaches into the old relief without raising the bypass.
// The west arm climbs continuously. The east bank sits below the risers.
export function schlingerGrade(x, z, h) {
  if (x <= -110 || x >= -75 || z <= -32 || z >= -15) return h
  const apron =
    0.98 *
    smoothstep(x, -85, -83) *
    smoothstep(-x, 79, 80.1) *
    smoothstep(z, -28.4, -27) *
    smoothstep(-z, 23.5, 24.6)
  h = lerp(h, Math.max(h, 2.9), apron)
  if (x <= -82) {
    const lane = -25.73 + 0.16 * Math.max(-x - 94, 0) + 0.48 * Math.max(-x - 105, 0)
    const bank = 2.895 + 0.034 * (x + 83)
    const blend = smoothstep(x, -110, -106) * (1 - smoothstep(Math.abs(z - lane), 1.12, 3.42))
    return lerp(h, Math.max(h, bank), blend)
  }
  const a = x - stair.x,
    b = z - stair.z
  const s = a * stair.dx + b * stair.dz,
    v = a * stair.dz - b * stair.dx
  const bank =
    s < stair.length
      ? 1.35 + 1.35 * clamp(s / stair.length, 0, 1)
      : 2.79 + 0.114 * clamp((s - stair.length) / 3, 0, 1)
  return lerp(h, bank, (1 - smoothstep(Math.abs(v), 1.5, 3.55)) * smoothstep(-x, 75, 76.5))
}

// A tilted box is specified by the endpoints of its top. Shift its
// centre so the visible surface coincides with the walking plane.
function slab(b, line, s, t, d, y, Y, w, h, color) {
  const pitch = Math.atan2(Y - y, t - s)
  const [x, z] = line.point((s + t) / 2 + (Math.sin(pitch) * h) / 2, d)
  b.box(
    x,
    (y + Y) / 2 - (Math.cos(pitch) * h) / 2,
    z,
    Math.hypot(t - s, Y - y),
    h,
    w,
    color,
    line.yaw,
    pitch,
  )
}

function southSteps(b) {
  const { x, z, length, dx, dz, yaw, point } = stair
  b.steps.flight(x, z, dx, dz, length, 2.22, true, { pave: false })
  for (let i = 0; i < 9; i++) {
    const w = length / 9 + (i === 8 ? 0.6 : 0)
    const [a, c] = point((i * length) / 9 + w / 2)
    b.tread(a, 1.44 + 0.15 * (i + 1) - 0.2, c, w + 0.002, 0.4, 2.22, stone, yaw)
  }
  // The slope ends over the first and last treads. Return the grip to
  // a post on each flat, leaving the corner free for the crossing.
  for (const side of [-1.045, 1.045]) {
    function tube(s, t, y, Y, r = 0.024) {
      const [a, c] = point((s + t) / 2, side)
      b.rail?.(
        a,
        (y + Y) / 2,
        c,
        r,
        Math.hypot(t - s, Y - y) + 0.012,
        steel,
        yaw,
        Math.atan2(s - t, Y - y),
      )
    }
    const high = 3.73,
      low = 2.38
    tube(-0.16, -0.16, 1.25, low)
    tube(-0.16, 0.1, low, low)
    tube(0.1, length + 0.1, low, high)
    tube(length + 0.1, length + 0.37, high, high)
    tube(length + 0.37, length + 0.37, 2.69, high)
    const mid = length / 2 + 0.1
    tube(mid, mid, 2.12, (high + low) / 2, 0.022)
  }
}

function crossing(b) {
  const { x, z, dx, dz, yaw, point } = bridge
  // Keep the level support under the closed corner. The two rail runs
  // stop separately at their intersections with the angled walls.
  b.steps.flight(x, z, dx, dz, 11.95, width, true, { pave: false })
  const [a, c] = point(ramp / 2)
  b.steps.add(a, (start + end) / 2 - half, c, ramp + 0.012, half * 2, width, stone, yaw, incline)
  slab(b, bridge, 0, ramp, 0, start, end, width, 2 * half, stone)
  const [u, v] = point(11.58)
  b.steps.add(u, end - half, v, 4.49, half * 2, width, stone, yaw)
  // A portion of this slab meets the wall past the farthest visible
  // point on the centreline. Its ends are hidden within the masonry.
  slab(b, bridge, ramp, 13.51, 0, end, end, width, 2 * half, stone)
  for (const s of [3.1, 7.62, 10.9]) {
    const [x, z] = point(s)
    const y = floor(s) - half * 2
    b.box(x, (y + 1) / 2, z, 0.26, y - 1, width - 0.35, edge, yaw)
  }
  for (const side of [-1.25, 1.25]) {
    const length = side > 0 ? 11.13 : 11.74
    for (let i = 0; i < 8; i++) {
      const [u, v] = point((i + 0.5) * 1.5, side)
      b.steps.solids.box(u, v, 1.51, 0.058, yaw, 1.08, floor((i + 1) * 1.5) + 1.05)
    }
    for (let i = 0; i <= 8; i++) {
      const s = 0.045 + ((length - 0.09) * i) / 8
      const [x, z] = point(s, side)
      b.box(x, floor(s) + 0.475, z, 0.052, 1.09, 0.055, steel, yaw)
    }
    // Continuous rail with eight thin tensioned cables, drawn near the viewer.
    for (const [s, t] of [
      [0, ramp],
      [ramp, length],
    ]) {
      slab(b, bridge, s, t, side, floor(s) + 1.05, floor(t) + 1.05, 0.068, 0.059, steel)
      b.fine?.(() => {
        for (let j = 1; j <= 8; j++)
          slab(
            b,
            bridge,
            s,
            t,
            side,
            floor(s) + 0.112 * j,
            floor(t) + 0.112 * j,
            0.012,
            0.012,
            wire,
          )
      })
    }
  }
}

export function schlingerWalk(b) {
  southSteps(b)
  crossing(b)
}

// The low name wall in the bed below the south face, P_-DLp0cdXI at
// 137–142 s: tan masonry with a red-brown band and pale lettering, turned to
// meet people coming up from the southwest. Size, place and angle are
// estimates from that footage, set forward far enough to clear the tree behind.
// yaw turns as Batch.box does.
export const schlingerSign = { x: -116.89, z: -22.79, yaw: -0.45, length: 6.4, height: 1.12, depth: 0.3 }
const plain = 0.75,
  band = { height: 0.62, drop: 0.09 }

// Along the wall from its middle, then out from the middle of its thickness.
function onSign(u, w) {
  const { x, z, yaw } = schlingerSign
  return [x + u * Math.cos(yaw) + w * Math.sin(yaw), z - u * Math.sin(yaw) + w * Math.cos(yaw)]
}

// Sprigs stay clear of the lettering and out of the wall itself.
export function inSchlingerSign(x, z) {
  const { length, yaw } = schlingerSign
  const a = x - schlingerSign.x,
    b = z - schlingerSign.z
  const u = a * Math.cos(yaw) - b * Math.sin(yaw),
    w = a * Math.sin(yaw) + b * Math.cos(yaw)
  return Math.abs(u) < length / 2 + 0.45 && w > -0.65 && w < 2.4
}

function lettering(c, w, h) {
  c.textAlign = 'left'
  c.font = '600 ' + Math.round(0.29 * h) + 'px sans-serif'
  c.fillText('WARREN AND KATHARINE SCHLINGER LABORATORY', 0.025 * w, 0.34 * h, 0.95 * w)
  c.textAlign = 'right'
  c.font = Math.round(0.23 * h) + 'px sans-serif'
  c.fillText('Chemistry and Chemical Engineering', 0.975 * w, 0.73 * h, 0.7 * w)
}

export function schlingerMarker(b, ground, sign) {
  const { x, z, yaw, length, height, depth } = schlingerSign
  // The bed rises and falls, so the level top takes its height from the middle.
  const top = ground(x, z) + height
  b.box(x, top - (height + 0.3) / 2, z, length, height + 0.3, depth, '#a8946f', yaw)
  b.box(x, top + 0.025, z, length + 0.04, 0.05, depth + 0.04, '#bcaa86', yaw)
  b.steps.solids.box(x, z, length, depth, yaw, top - height - 0.3, top + 0.05)
  const wide = length - plain,
    middle = top - band.drop - band.height / 2
  const [u, v] = onSign(plain / 2, depth / 2)
  b.box(u, middle, v, wide, band.height, 0.03, '#7f4a39', yaw)
  // sign() sets its lettering 81 mm forward of its origin.
  const [a, c] = onSign(plain / 2, depth / 2 + 0.022 - 0.081)
  sign(a, c, middle - ground(a, c), wide, lettering, yaw, null, '#f1e6da', band.height, true)
}

// The two sloping mulch beds flank the walk in the 775–784 s sequence.
// Canopies follow the two separate clusters in B23. Trunk positions,
// foliage colour and spread are estimated from the tour and aerial.
export function schlingerBeds(trees, shade, line) {
  // Keep the upper walk out of the ground texture under the bridge.
  line(
    [
      [-83.74, -26.75],
      [-85.75, -37.34],
      [-83.18, -38.21],
      [-81.08, -26.36],
    ],
    '#76654e',
  )
  for (const p of [
    [
      [-76.19, -20.84],
      [-77.4, -21.81],
      [-80.46, -23.29],
      [-84.88, -24.63],
      [-87.96, -24.98],
      [-86.71, -21.7],
      [-84.18, -20.18],
      [-80.86, -19.79],
      [-78, -19.42],
    ],
    [
      [-81.08, -26.1],
      [-76.54, -23.88],
      [-75.95, -24.09],
      [-75.71, -24.5],
      [-76.76, -25.58],
      [-77.92, -26.76],
      [-79.6, -27.48],
      [-81.33, -27.26],
    ],
  ]) {
    line(p, '#926e53')
  }
  for (const [x, z, h, lean, pitch, spread] of [
    [-80.11, -21.04, 13.31, 0.064, 0.034, 0.734],
    [-76.91, -27.57, 6.38, -0.102, -0.041, 0.904],
  ]) {
    trees.push([x, z, 3, h, lean, pitch, true, spread])
    shade(x, z, h * 0.4, '#30221d82', '#33261539')
  }
}
