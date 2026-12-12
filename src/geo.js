export function local(lat, lon) {
  return [(lon + 118.1253) * 92240, (34.1377 - lat) * 110935]
}
export function sample({ h, n, step }, x, z) {
  const a = Math.max(0, Math.min(2 * n - 0.0001, n + x / step)),
    b = Math.max(0, Math.min(2 * n - 0.0001, n + z / step))
  const i = Math.floor(a),
    j = Math.floor(b),
    w = 2 * n + 1,
    k = j * w + i,
    u = a - i,
    v = b - j
  return (
    (1 - v) * (h[k] * (1 - u) + h[k + 1] * u) +
    v * (h[k + w] * (1 - u) + h[k + w + 1] * u)
  )
}
export function inside(p, x, z) {
  let odd = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
export function bounds(p) {
  const x = p.map((t) => t[0]),
    z = p.map((t) => t[1])
  return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]
}
export function occupied(bs, x, z, y = -Infinity) {
  return bs.find((b) => {
    const [l, t, r, d] = b.bounds
    return (
      x >= l &&
      x <= r &&
      z >= t &&
      z <= d &&
      y < b.top + 0.45 &&
      // The mapped upper floors cover public outdoor space below the arches.
      !(
        b.code === '051' &&
        x > 133.59 &&
        x < 144.7 &&
        z > 52.95 &&
        y < b.base + 3.5
      ) &&
      !(
        b.code === '061' &&
        z > 118 &&
        y < b.base + 3.5 &&
        !(
          Math.abs(x - 321) > 3.84 &&
          (Math.abs(z - 120.4) < 0.45 || z > 126.53)
        )
      ) &&
      inside(b.p, x, z) &&
      !b.holes.some((h) => inside(h, x, z))
    )
  })
}
export function move(player, dx, dz, blocked) {
  const n = Math.ceil(Math.hypot(dx, dz) / 0.38)
  for (let i = 0; i < n; i++) {
    if (!blocked(player.x + dx / n, player.z)) player.x += dx / n
    if (!blocked(player.x, player.z + dz / n)) player.z += dz / n
  }
}
