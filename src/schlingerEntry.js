// Schlinger southeast glass bay. u runs north along the 6.50 m edge. Sizes come
// from paired video frames (783.87–792 s) and GIS; pane tones are estimates.
const silver = '#b1b6b4',
  dark = '#333738',
  blade = '#474b4c',
  pale = '#d3d4ce'
const cool = '#405b65',
  warm = '#526357',
  doorGlass = '#384447',
  stone = '#dfcfb9'
export const bridgeHeight = 3.42
const shadePitch = 1.42
const columns = [
  [0.04, 1.22, cool],
  [1.22, 2.4, warm],
  [2.4, 3.58, cool],
  [3.58, 4.82, cool],
  [4.82, 5.93, warm],
]

// threshold, grade, top and height are v values, measured from the building base.
export function schlingerEntry({ plane, box, threshold, grade, top, height }) {
  const foot = grade - 0.3,
    lintel = threshold + 3,
    head = lintel + 0.28
  const span = (u0, u1, v0, v1, out, depth, color) =>
    box((u0 + u1) / 2, (v0 + v1) / 2, u1 - u0, v1 - v0, out, depth, color)

  // The bridge deck is built separately; glass carries on to grade behind it.
  for (const [u0, u1, tone] of columns) {
    const recess = u0 >= 3.58
    if (recess) {
      plane(u0, foot, u1 - u0, threshold - foot, 0.04, tone)
      plane(u0, lintel, u1 - u0, top - lintel, 0.04, tone)
    } else plane(u0, foot, u1 - u0, top - foot, 0.04, tone)
  }
  for (const u of [1.22, 2.4, 3.58]) span(u - 0.028, u + 0.028, foot, top, 0.08, 0.07, silver)
  span(4.792, 4.848, foot, threshold, 0.08, 0.07, silver)
  span(4.792, 4.848, head, top, 0.08, 0.07, silver)
  span(0.08, 5.89, threshold - 0.08, threshold, 0.11, 0.13, silver)
  span(0.08, 5.89, top - 0.09, top, 0.11, 0.13, silver)

  // Lettering goes on the front face of this member, at out=.445.
  span(0, 5.96, lintel, head, 0.245, 0.4, pale)
  for (let v = threshold + 3.06 + shadePitch; v < top - 0.2; v += shadePitch)
    span(0.09, 5.88, v - 0.035, v + 0.035, 0.23, 0.36, blade)

  for (const u of [0.04, 5.93]) span(u - 0.04, u + 0.04, foot, top, 0.13, 0.2, dark)
  span(5.98, 6.3, foot, height, 0.21, 0.4, stone)

  // Two dark glazed leaves in a single 1.8 m frame. The raised lintel
  // and pale edges follow the 788.19 s view from the bridge.
  plane(3.58, threshold, 2.35, 3, 0.02, '#10171a')
  for (const u of [3.98, 4.85]) plane(u, threshold + 0.12, 0.81, 2.33, 0.05, doorGlass)
  for (const u of [3.95, 4.82, 5.69])
    span(u - 0.03, u + 0.03, threshold, threshold + 2.45, 0.08, 0.05, dark)
  span(3.92, 5.72, threshold, threshold + 0.12, 0.085, 0.05, dark)
  span(3.92, 5.72, threshold + 2.45, threshold + 2.52, 0.09, 0.06, dark)
  for (const u of [3.6, 5.89]) span(u - 0.036, u + 0.036, threshold, lintel, 0.188, 0.314, silver)
  for (const u of [4.395, 5.245])
    span(u - 0.41, u + 0.41, threshold + 0.99, threshold + 1.04, 0.071, 0.05, blade)
  for (const u of [4.7, 4.94]) {
    span(u - 0.015, u + 0.015, threshold + 0.65, threshold + 1.55, 0.15, 0.04, silver)
    for (const v of [0.69, 1.51])
      span(u - 0.021, u + 0.021, threshold + v - 0.016, threshold + v + 0.016, 0.092, 0.096, silver)
  }
  for (const v of [1.12, 2.38])
    span(0.08, 3.58, threshold + v, threshold + v + 0.05, 0.186, 0.29, silver)
  // Small paper notices and the green exit fitting visible through the pane.
  span(4.19, 4.47, threshold + 1.32, threshold + 1.66, 0.058, 0.023, '#d7d7ce')
  span(4.21, 4.45, threshold + 1.34, threshold + 1.59, 0.075, 0.012, '#435367')
  span(4.26, 4.53, threshold + 2.01, threshold + 2.125, 0.059, 0.02, '#468467')
}

// The corner overlooks a raised pedestrian route. Keep flight below the
// inscription possible without passing a saved eye through a thin shade.
export function schlingerAwning(o, x, z, bottom, top) {
  const lintel = bridgeHeight + 3
  if (x < -87 || x > -84 || z < -40 || z > -33) return
  const [a, b] = o.p[2],
    [c, d] = o.p[3]
  const length = Math.hypot(c - a, d - b)
  const out = ((x - a) * (b - d) + (z - b) * (c - a)) / length
  const u = ((x - a) * (c - a) + (z - b) * (d - b)) / length
  if (out < 0 || out > 0.565 || u < -0.12 || u > 6.42) return
  // Stone at the return continues above the sign. Each metal jamb
  // stops at the lintel, leaving the centre of the landing open.
  if (u >= 5.86 && out <= 0.53 && bottom < o.base + o.h && top > o.base - 0.3) return o.base + o.h
  if (u > 6.08) return
  if (top < lintel) {
    if (
      top > bridgeHeight &&
      out <= 0.465 &&
      (Math.abs(u - 3.6) <= 0.156 || Math.abs(u - 5.89) <= 0.156)
    )
      return lintel
    return
  }
  const cap = lintel + 0.28
  if (bottom < cap) return cap
  if (out > 0.53 || u > 6) return
  for (
    let v = lintel + 0.06 + shadePitch;
    v < o.base + o.h - 0.58 && v - 0.035 <= top;
    v += shadePitch
  )
    if (bottom < v + 0.035) return v + 0.035
}
