import { MathUtils } from 'three'

// Surface 1448 faces the plaque between the low Bridge windows.
// B23: upper court median -.015 m, service road -.90 m. Hold the
// existing elevations at the Arms crossing and the south junction.
const middle = 146.59,
  top = -0.02
const road = (z) => -0.894 - 0.0104 * (z - middle)
const lip = -113.95,
  first = -114.43,
  lane = -112.32
const rise = (top - road(middle)) / 6,
  step = 0.34
const { lerp, smoothstep, clamp } = MathUtils

export function bridgeRoad(survey) {
  return {
    left: -116,
    right: -104,
    north: 129,
    south: 165,
    xs: [first, lane],
    zs: [],
    height(x, z) {
      const old = survey(x, z, false)
      const court = smoothstep(z, 141, 144) * (1 - smoothstep(z, 150, 153))
      const cross = clamp((x - first) / (lane - first), 0, 1)
      const low =
        z < 141
          ? lerp(survey(x, 129, false), road(141), (z - 129) / 12)
          : lerp(road(z), old, smoothstep(z, 156, 165))
      const bank = lerp(lerp(old, top, court), low, cross)
      return lerp(old, bank, smoothstep(x, -116, first) * (1 - smoothstep(x, -107, -104)))
    },
  }
}

// Six estimated rises between the two grades. The short level grip
// before the first nose and the two black end posts show in the walk.
export function bridgeDescent(b, ground) {
  // Follow the fall of the red curb beneath the low sills, including
  // the change in pitch at the north end of the service road.
  const x = -106.946
  let a = 127.4
  for (const z of [129, 132, 135, 138, 141, 144, 147, 150, 153, 156, 159, 162, 165, 166.37]) {
    const start = ground(x, a),
      end = ground(x, z)
    // Keep the sides vertical so the top surfaces meet exactly where
    // the pitch changes. A rotated box pulls its ends off the joints.
    const red = '#b02e2a',
      h = start + 0.172,
      H = end + 0.172
    b.steps.add(
      x,
      (h + H) / 2 - 0.118,
      (a + z) / 2,
      z - a,
      0.236,
      0.27,
      red,
      -Math.PI / 2,
      (H - h) / (z - a),
    )
    if (b.quad) {
      const p = [x - 0.135, h, a],
        q = [x - 0.135, H, z],
        r = [x + 0.135, H, z],
        s = [x + 0.135, h, a]
      const down = ([u, y, v]) => [u, y - 0.245, v]
      b.quad(p, q, r, s, red)
      b.quad(down(p), down(q), q, p, red)
      b.quad(down(r), down(s), s, r, red)
      if (a === 127.4) b.quad(down(s), down(p), p, s, red)
      if (z === 166.37) b.quad(down(q), down(r), r, q, red)
    }
    a = z
  }
  const width = 2.18,
    to = lip + 5 * step
  b.steps.flight(first, middle, 1, 0, to - first, width, false, { pave: false })
  for (let i = 0; i < 6; i++) {
    const a = i ? lip + (i - 1) * step : first,
      end = lip + i * step
    const y = top - rise * i
    b.tread((a + end) / 2, y - 0.5, middle, end - a, 1, width, '#dbd1bf')
    b.box(end - 0.025, y + 0.002, middle, 0.045, 0.006, width - 0.016, '#b1a594')
  }
  for (const s of [-1, 1]) {
    const z = middle + s * 1.175,
      rail = middle + s * 1.025,
      iron = '#29262a'
    b.box(-113.23, -0.51, z, 2.22, 1.16, 0.184, '#d4c9b8')
    b.box(-113.23, 0.096, z, 2.22, 0.068, 0.21, '#eee3d4')
    b.steps.solids.box(-113.23, z, 2.22, 0.21, 0, -1.02, 0.13)
    for (const x of [-114.42, to + 0.08]) {
      const y = x < lip ? top : road(middle)
      b.box(x, y + 0.453, rail, 0.046, 0.941, 0.046, iron)
    }
    b.box((lip - 114.45) / 2, top + 0.912, rail, lip + 114.45, 0.052, 0.052, iron)
    b.box(
      (lip + to + 0.08) / 2,
      (top + road(middle)) / 2 + 0.912,
      rail,
      Math.hypot(to + 0.08 - lip, 6 * rise) + 0.04,
      0.052,
      0.052,
      iron,
      0,
      -Math.atan2(6 * rise, to + 0.08 - lip),
    )
    for (let i = 0; i < 7; i++) {
      const x = lip - 0.33 + step * i
      b.steps.solids.box(x, rail, step, 0.054, 0, -1.02, 0.93 - rise * Math.max(i - 1, 0))
    }
  }
}
