import { IcosahedronGeometry } from 'three'
const crown = new IcosahedronGeometry(1, 0)
const greens = ['#334a27', '#3a5127', '#294525', '#2e4b29']

// Keep the clipped top level across changes in the ground.
export function hedge(b, ground, x, z, w, d, top) {
  b.contacts?.box(x, z, w, d, 0, ground(x, z) - 0.41, top)
  if (!b.shape) return
  const n = Math.ceil(w / 0.9),
    m = Math.ceil(d / 0.9)
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const u = x + w * ((i + 0.5) / n - 0.5),
        v = z + d * ((j + 0.5) / m - 0.5)
      const y = ground(u, v),
        a = 4 * i + 2.88 * j
      const h = top + 0.079 * Math.sin(a) - y
      b.shape(crown, u, y + h * 0.42, v, 0.5, h * 0.625, 0.5, greens[(i + j * 3) % 4], a)
      // Keep the leaves at bush scale even on the tall side of the bank.
      const width = 1.09 + 0.11 * Math.cos(a)
      if (i === 0 || j === 0 || i === n - 1 || j === m - 1)
        b.steps?.shrubs?.push([u, y - 0.08, v, h * 0.69, width])
      b.steps?.shrubs?.push([u, y + h * 0.41, v + 0.05 * Math.sin(a), h * 0.57, width + 0.04])
    }
  }
}
