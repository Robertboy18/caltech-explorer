import { complete } from './loadSlices'
import { BufferAttribute, BufferGeometry } from 'three'

// Build the survey directly in its final buffers. PlaneGeometry allocates
// four large JS arrays for a flat grid which the survey then overwrites.
export function terrainBuffers(xs, zs, ground) {
  return complete(terrainRows(xs, zs, ground))
}

export function* terrainRows(xs, zs, ground) {
  const columns = xs.length, rows = zs.length, count = rows * columns
  const mesh = new BufferGeometry()
  mesh.parameters = { widthSegments: columns - 1, heightSegments: rows - 1 }
  const positions = new Float32Array(3 * count)
  const uv = new Float32Array(2 * count)
  const Index = count > 65535 ? Uint32Array : Uint16Array
  const faces = new Index(6 * (columns - 1) * (rows - 1))
  let next = 0
  for (let j = 0; j < rows; j++) {
    if (j && j % 16 === 0) yield
    for (let i = 0; i < columns; i++) {
      const x = xs[i], z = zs[j], k = j * columns + i
      positions[3*k] = x
      positions[3*k+1] = ground(x, z, false)
      positions[3*k+2] = z
      uv[2*k] = 0.5 + x / 2000
      uv[2*k+1] = 0.5 - z / 2000
      if (i + 1 === columns || j + 1 === rows) continue
      // The diagonal must agree with elevation() below.
      faces[next++] = k
      faces[next++] = k + columns
      faces[next++] = k + 1
      faces[next++] = k + columns
      faces[next++] = k + columns + 1
      faces[next++] = k + 1
    }
  }
  mesh.setAttribute('position', new BufferAttribute(positions, 3))
  mesh.setAttribute('uv', new BufferAttribute(uv, 2))
  mesh.setIndex(new BufferAttribute(faces, 1))
  yield
  mesh.computeVertexNormals()
  return mesh
}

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
