import * as T from 'three'

// Each strip shares vertices across the entire curve. Baked colors approximate
// the fixed house lights without a texture lookup or extra lighting passes.
export function surface(cols, rows, sample) {
  const positions = [],
    colors = [],
    uv = [],
    indices = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const [x, y, z, color, u, v] = sample(i / cols, j / rows, i, j)
      positions.push(x, y, z)
      colors.push(...color)
      uv.push(u ?? i / cols, v ?? j / rows)
      if (i && j) {
        const p = j * (cols + 1) + i
        indices.push(p - cols - 2, p - 1, p, p - cols - 2, p, p - cols - 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}
