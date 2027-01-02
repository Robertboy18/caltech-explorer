// Records what a roof builder draws, so a test can compare the visible
// surface with the height that flight and rain use.
const area = ring => Math.abs(ring.reduce((sum, [x, z], i) => {
  const [X, Z] = ring[(i + 1) % ring.length]
  return sum + x * Z - X * z
}, 0)) / 2

// Height of a triangle over a point, or undefined outside it or on edge.
function height([a, b, c], x, z) {
  const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
  if (Math.abs(det) < 1e-9) return
  const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det
  const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det
  const w = 1 - u - v
  if (Math.min(u, v, w) < -1e-9) return
  return u * a[1] + v * b[1] + w * c[1]
}

export function drawnRoof(draw) {
  const points = [], quads = [], boxes = []
  draw({
    vertex(x, y, z) { points.push([x, y, z]) },
    quad(...args) { quads.push(args.slice(0, 4)) },
    box(x, y, z, w, h, d) {
      boxes.push({ left: x - w / 2, right: x + w / 2, bottom: y - h / 2, top: y + h / 2,
        north: z - d / 2, south: z + d / 2 })
    },
  })
  const triangles = [
    ...Array.from({ length: points.length / 3 }, (_, i) => points.slice(i * 3, i * 3 + 3)),
    ...quads.flatMap(([a, b, c, d]) => [[a, b, c], [a, c, d]]),
  ]
  // Highest drawn surface over a point.
  const top = (x, z) => {
    let highest = -Infinity
    for (const t of triangles) {
      const y = height(t, x, z)
      if (y > highest) highest = y
    }
    for (const b of boxes)
      if (x >= b.left && x <= b.right && z >= b.north && z <= b.south) highest = Math.max(highest, b.top)
    return highest
  }
  // Plan area of the triangle soup lying flat at one height.
  const flat = y => {
    let total = 0
    for (let i = 0; i < points.length; i += 3)
      if (points[i][1] === y) total += area(points.slice(i, i + 3).map(([x, , z]) => [x, z]))
    return total
  }
  return { points, quads, boxes, triangles, top, flat }
}

// Highest triangle of finished batches over a point, bucketed in two metre
// plan cells so a whole building can be sampled.
export function batchTop(...batches) {
  const cells = new Map()
  const cell = v => Math.floor(v / 2)
  for (const { p, count } of batches)
    for (let n = 0; n < count * 3; n += 9) {
      const t = [0, 3, 6].map(k => [p[n + k], p[n + k + 1], p[n + k + 2]])
      const xs = t.map(v => v[0]), zs = t.map(v => v[2])
      for (let i = cell(Math.min(...xs)); i <= cell(Math.max(...xs)); i++)
        for (let j = cell(Math.min(...zs)); j <= cell(Math.max(...zs)); j++) {
          const key = i * 4096 + j
          if (!cells.has(key)) cells.set(key, [])
          cells.get(key).push(t)
        }
    }
  return (x, z) => {
    let highest = -Infinity
    for (const t of cells.get(cell(x) * 4096 + cell(z)) ?? []) {
      const y = height(t, x, z)
      if (y > highest) highest = y
    }
    return highest
  }
}
