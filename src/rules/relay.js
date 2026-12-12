export const depot = [177, 94],
  spots = [
    [67, 92],
    [105, 91],
    [134, 94],
  ]
export function patrols(t) {
  return [83, 123, 155].map((x, i) => [
    x + 4 * Math.cos(t * 0.83 + i),
    93 + 8 * Math.sin(t * 1.25 + 2 * i),
  ])
}
export function relay({ carrying, spot, elapsed, until }, x, z) {
  const distance = ([a, b]) => Math.hypot(a - x, b - z)
  if (until <= 0) return { result: 'Sunrise! Time ran out.' }
  if (patrols(elapsed).some((p) => distance(p) < 2.45))
    return { result: 'Tagged by a patrol.' }
  carrying = carrying || distance(spots[spot]) < 3.5
  const d = distance(carrying ? depot : spots[spot])
  if (carrying && d < 5) return { result: 'Back at Fleming before sunrise!' }
  return {
    carrying,
    d,
    signal: d > 68 ? 'Cold' : d > 35 ? 'Warm' : d > 15 ? 'Hot' : 'Very hot',
  }
}
