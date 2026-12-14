export function terrainGrid(terrain) {
  const p = terrain.getAttribute('position'),
    index = terrain.index.array
  const stride = terrain.parameters.widthSegments + 1
  // Terrain is a rectilinear grid. Look up the supporting cell instead
  // of raycasting every wheel against the whole parking lot.
  const xs = Array.from({ length: stride }, (_, i) => p.getX(i))
  const zs = Array.from(
    { length: terrain.parameters.heightSegments + 1 },
    (_, i) => p.getZ(i * stride),
  )
  function cell(axis, v) {
    let lo = 0,
      hi = axis.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (axis[mid] <= v) lo = mid
      else hi = mid
    }
    return lo
  }
  function elevation(x, z) {
    const i = cell(xs, x),
      j = cell(zs, z),
      k = i + j * stride
    const u = (x - xs[i]) / (xs[i + 1] - xs[i]),
      v = (z - zs[j]) / (zs[j + 1] - zs[j])
    return u + v <= 1
      ? p.getY(k) * (1 - u - v) + p.getY(k + 1) * u + p.getY(k + stride) * v
      : p.getY(k + stride + 1) * (u + v - 1) +
          p.getY(k + stride) * (1 - u) +
          p.getY(k + 1) * (1 - v)
  }
  return { p, index, stride, xs, zs, cell, elevation }
}
