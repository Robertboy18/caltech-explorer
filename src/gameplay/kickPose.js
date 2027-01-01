// The kicking paw through one swing. The beaver faces its own -z, so a
// positive offset is behind it: draw back, strike through, return.
const rest = [-0.04, 0]
const frames = [[0, ...rest], [0.3, 0.3, 0.16], [0.55, -0.52, 0.3], [1, ...rest]]

/**
 * @param {number} t from 0 to 1 through the swing
 * @returns {[number, number]} how far back and how high the paw is, in metres
 */
export function kickFoot(t) {
  const next = frames.findIndex(([at]) => at >= t)
  if (next <= 0 || t >= 1) return [...rest]
  const [a, z0, y0] = frames[next - 1], [b, z1, y1] = frames[next]
  const k = (t - a) / (b - a), ease = k * k * (3 - 2 * k)
  return [z0 + (z1 - z0) * ease, y0 + (y1 - y0) * ease]
}
