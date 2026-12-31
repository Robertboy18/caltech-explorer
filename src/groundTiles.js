import { Box3, BufferAttribute, BufferGeometry, Mesh, Sphere } from 'three'
import { indexedRuns } from './faceRuns'

// The survey is a rectangular grid with extra samples at grade breaks. Keep
// high-density tiles small enough to cull, even in the narrow courtyard views.
function cuts(axis) {
  const out = [0]
  for (let i = 1; i < axis.length - 1; i++) {
    const start = out.at(-1)
    if (i - start >= 80 || axis[i] - axis[start] >= 240) out.push(i)
  }
  out.push(axis.length - 1)
  return out
}

const span = 4
// Bound the difference between *both* triangulations. Every vertex must
// lie within 1 cm of one plane, so by linear interpolation the surfaces
// differ by at most 2 cm anywhere, including across the old diagonals.
function planar(p, start, stride) {
  const a = 3 * start,
    b = a + 3 * span,
    c = a + 3 * span * stride
  const dx = p[b] - p[a],
    dz = p[c + 2] - p[a + 2]
  if (!(dx > 0 && dz > 0)) return false
  const sx = (p[b + 1] - p[a + 1]) / dx,
    sz = (p[c + 1] - p[a + 1]) / dz
  for (let row = 0; row <= span; row++) {
    const offset = a + 3 * row * stride
    const y = p[a + 1] + sz * (p[offset + 2] - p[a + 2])
    for (let i = offset; i <= offset + 3 * span; i += 3)
      if (Math.abs(y + sx * (p[i] - p[a]) - p[i + 1]) > 0.01) return false
  }
  return true
}

// A center fan retains every perimeter edge. Adjacent patches always meet
// at the same vertices, even across a tile switching detail independently.
function fan(dst, offset, start, stride) {
  const center = start + ((stride + 1) * span) / 2
  let v = start
  for (const step of [stride, 1, -stride, -1]) {
    for (let i = 0; i < span; i++) {
      dst[offset++] = center
      dst[offset++] = v
      v += step
      dst[offset++] = v
    }
  }
  return offset
}

export function groundTiles(scene, mesh, grid) {
  const { stride, xs, zs, index, insets } = grid,
    p = grid.p.array
  const columns = cuts(xs),
    rows = cuts(zs)
  for (let j = 1; j < rows.length; j++)
    for (let i = 1; i < columns.length; i++) {
      const x = columns[i - 1],
        z = rows[j - 1],
        width = columns[i] - x,
        depth = rows[j] - z
      // Append local triangles to their owning tile, common to all
      // quality levels, without another material or draw call.
      const cutsHere = insets.filter(c => x < c.x1 && x+width > c.x0 && z < c.z1 && z+depth > c.z0)
      const extra = cutsHere.flatMap(c => c.ranges.filter(r =>
        r.i >= x && r.i < x+width && r.j >= z && r.j < z+depth))
      const added = extra.reduce((n,r) => n + r.end - r.start, 0)
      const full = width * depth * 6 + added,
        simple = []
      let bottom = Infinity,
        top = -Infinity
      for (let r = 0; r <= depth; r++) {
        const first = 3 * ((z + r) * stride + x) + 1
        for (let k = first; k <= first + 3 * width; k += 3) {
          bottom = Math.min(bottom, p[k])
          top = Math.max(top, p[k])
        }
      }
      for (let r = 0; r + span <= depth; r += span)
        for (let col = 0; col + span <= width; col += span) {
          const first = (z + r) * stride + x + col
          if (cutsHere.length && cutsHere.some(c => x+col < c.x1 && x+col+span > c.x0 &&
              z+r < c.z1 && z+r+span > c.z0)) continue
          if (planar(p, first, stride)) simple.push(first)
        }
      // One GPU buffer per tile. The two draw ranges overlap on every
      // unchanged cell. The original index remains intact for physics.
      const prefix = simple.length * span * 12
      const array = new index.constructor(prefix + full)
      let coarse = 0,
        common = prefix,
        detail = prefix + full - simple.length * span * span * 6,
        next = 0
      const reduced = detail
      if (cutsHere.length) {
        for (const {start,end} of extra) {
          array.set(index.subarray(start, end), common)
          common += end-start
        }
        for (const inset of cutsHere) for (let k = inset.start; k < inset.start + inset.vertices; k++) {
          bottom = Math.min(bottom, p[k*3+1])
          top = Math.max(top, p[k*3+1])
        }
      }
      for (let r = 0; r < depth; r += span) {
        const h = Math.min(span, depth - r)
        for (let col = 0; col < width; col += span) {
          const first = (z + r) * stride + x + col
          const simplify = simple[next] === first
          if (simplify) {
            next++
            coarse = fan(array, coarse, first, stride)
          }
          const count = 6 * Math.min(span, width - col)
          let offset = 6 * ((z + r) * (stride - 1) + x + col)
          for (let k = 0; k < h; k++) {
            array.set(index.subarray(offset, offset + count), simplify ? detail : common)
            if (simplify) detail += count
            else common += count
            offset += 6 * (stride - 1)
          }
        }
      }
      const tile = new BufferGeometry()
      for (const [name, attr] of Object.entries(mesh.geometry.attributes))
        tile.setAttribute(name, attr)
      tile.setIndex(new BufferAttribute(array, 1))
      tile.setDrawRange(prefix, full)
      const bounds = (tile.boundingBox = new Box3())
      bounds.min.set(xs[x], bottom, zs[z])
      bounds.max.set(xs[x + width], top, zs[z + depth])
      tile.boundingSphere = bounds.getBoundingSphere(new Sphere())
      const m = new Mesh(tile, mesh.material)
      m.userData.staticTile = true
      m.receiveShadow = mesh.receiveShadow
      m.matrixAutoUpdate = false
      // The frustum can change between detail updates. Always trim from the
      // full range for the selected level, never from a previous camera.
      const clip = indexedRuns(tile, prefix, reduced)
      let near = true
      if (clip) m.userData.clip = view => clip(view, near ? prefix : 0, near ? full : reduced)
      if (prefix) {
        m.userData.range = (eye, low, maximum) => {
          near = maximum || bounds.distanceToPoint(eye) < (low ? 95 : 150) + (near ? 9 : -9)
          tile.setDrawRange(near ? prefix : 0, near ? full : reduced)
        }
      }
      scene.add(m)
    }
}
