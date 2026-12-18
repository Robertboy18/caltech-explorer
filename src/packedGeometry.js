import * as T from 'three'

// Non-indexed, flat-shaded triangles. Compute one face normal and write it
// three times without allocating a campus-sized floating point scratch buffer.
function faceNormals(p) {
  const out = new Int16Array(p.length)
  for (let i = 0; i < p.length; i += 9) {
    const ux = p[i + 3] - p[i],
      uy = p[i + 4] - p[i + 1],
      uz = p[i + 5] - p[i + 2]
    const vx = p[i + 6] - p[i],
      vy = p[i + 7] - p[i + 1],
      vz = p[i + 8] - p[i + 2]
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx
    const scale = 32767 / (Math.sqrt(x * x + y * y + z * z) || 1)
    out[i] = out[i + 3] = out[i + 6] = Math.round(scale * x)
    out[i + 1] = out[i + 4] = out[i + 7] = Math.round(scale * y)
    out[i + 2] = out[i + 5] = out[i + 8] = Math.round(scale * z)
  }
  return new T.BufferAttribute(out, 3, true)
}

// Finish a static batch once. The night light rasterizer still reads p and
// count. Preserve full position precision and drop spare builder capacity.
export function packBatch(batch, lit) {
  const g = new T.BufferGeometry()
  const { count, c, lamps, trim, panes } = batch
  const n = count * 3
  const p = (batch.p = batch.p.slice(0, n))
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  g.setAttribute('normal', faceNormals(p))
  // Half precision keeps highlights above white and the subtle gradients
  // in the dark storefronts that an 8-bit linear palette would lose.
  const color = new T.Float16BufferAttribute(n, 3)
  for (let i = 0; i < n; i++)
    color.array[i] =
      i >= 3 && c[i] === c[i - 3] ? color.array[i - 3] : T.DataUtils.toHalfFloat(c[i])
  g.setAttribute('color', color)
  if (lit) {
    g.userData.trim = trim
    const lamp = new T.Float16BufferAttribute(count, 1)
    // Fill the final buffer directly. Authored bulbs and window values
    // take precedence even when they are surrounded by lit masonry.
    for (const [start, end, intensity] of batch.uplights ?? [])
      for (let i = start; i < end; i++) {
        const j = i * 3
        lamp.setX(i, intensity(p[j], p[j + 1], p[j + 2], c[j]))
      }
    for (const [i, length, glow] of lamps)
      lamp.array.fill(T.DataUtils.toHalfFloat(glow), i, i + length)
    g.setAttribute('lamp', lamp)
    g.setAttribute('glazing', new T.BufferAttribute(panes.slice(0, count), 1))
  }
  batch.c = batch.panes = batch.lamps = batch.uplights = null
  return g
}

// Use the existing cylinder vertices for an octagonal silhouette at range.
// Match the upper and lower caps separately from the vertical faces. This
// does not depend on a particular Three.js triangle or group ordering.
export function cylinderLOD(fine) {
  const coarse = new T.CylinderGeometry(1, 1, 1, 8)
  function key(geometry, index) {
    const { position, normal } = geometry.attributes
    return [
      Math.round(position.getX(index) * 10000),
      position.getY(index),
      Math.round(position.getZ(index) * 10000),
      normal.getY(index),
    ].join(',')
  }
  const corners = new Map()
  fine.index.array.forEach((v, i) => corners.set(key(fine, v), i))
  const simplified = Array.from(coarse.index.array, (v) => corners.get(key(coarse, v)))
  if (simplified.includes(undefined)) throw Error('Incompatible cylinder tessellation')
  return { count: fine.index.count, simplified }
}
