// West walk past the last of the four athletics terraces. The back screen
// sits above the path which turns east at the foot of this ramp. Fit the
// low LA-B23 returns, not the playing surface above the retaining edge.
const mix = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t))
const profile = [
  [348, -2.93],
  [357, -3.32],
  [365.4, -3.44],
  [366.6, -3.48],
  [371.1, -3.82],
  [372.56, -3.89],
  [374, -3.95],
  [375, -3.98],
]

function walkHeight(z) {
  for (let i = 1; i < profile.length; i++) {
    const [v, high] = profile[i]
    if (z > v) continue
    const [u, low] = profile[i - 1]
    return mix(low, high, (z - u) / (v - u))
  }
  return profile.at(-1)[1]
}

export const tennisApproach = {
  left: -40,
  right: 4,
  north: 348,
  south: 375,
  xs: [-36.2, -33.8, -33.6, -30.4],
  zs: [364.85, 365.04, 366.6, 371.1],
  height(x, z, survey) {
    const y = survey(x, z),
      ramp = walkHeight(z)
    if (x <= -39) return y
    if (x <= -33.8) return mix(y, mix(survey(-39, z), ramp, (x + 39) / 2.8), (z - 348) / 4)
    // Align to the float32 vertices on the fence line.
    const high = mix(ramp, y, (x + 33.8) / 0.2)
    if (z <= Math.fround(364.85)) return x >= Math.fround(-33.6) ? y : high
    const low = -3.8 - 0.013 * Math.min(24, x + 29.16)
    const drive = mix(low, survey(x, 372), (z - 369) / 3)
    const turn = x <= -33.6 ? ramp : mix(ramp, drive, (x + 33.6) / 3.2)
    const slope = mix(turn, y, (z - 372) / 3)
    return mix(high, mix(slope, y, (x + 3) / 6.5), (z - 364.85) / 0.19)
  },
}
