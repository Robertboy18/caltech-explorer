export function inside(p, x, z) {
  let odd = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    // By index: destructuring would create two iterators for every edge.
    const u = p[i],
      v = p[j],
      a = u[0],
      b = u[1],
      c = v[0],
      d = v[1]
    if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
export function bounds(p) {
  const x = p.map((t) => t[0]),
    z = p.map((t) => t[1])
  return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]
}
