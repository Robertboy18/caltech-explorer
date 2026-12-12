export const meter = (t) => 1 - Math.abs(1 - (t % 2))
export function shot(power, t) {
  const v = 4.2 + power * 2.6
  return [0, 1.78 + v * t - 4.905 * t * t, 5 - 5 * t]
}
export const made = (power) => Math.abs(shot(power, 1)[1] - 3.05) < 0.24
