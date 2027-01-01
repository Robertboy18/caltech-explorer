import { BufferAttribute, BufferGeometry } from 'three'
import { sample } from '../../gameplay/geo'
import { terrainGrid } from '../../engine/terrainGrid'

// Keep the regular 200 m grid for distant height probes. Replace its centre
// with a square opening and connect the first exposed row to every real
// campus edge, including sub-metre samples. There is no overlapping skirt.
export function valleyGrid({ near, far: { n, h, step } }, edge) {
  const cells = n * 2, width = cells + 1, first = width * width
  const radius = 1000 / step + 1, side = radius * 2
  const count = edge.xyz.length / 3
  const xyz = new Float32Array(first * 3 + edge.xyz.length)
  const triangles = 2 * (cells * cells - side * side) + count + side * 4
  const ids = new Uint32Array(triangles * 3)
  let next = 0
  function face(a,b,c) {
    ids[next++] = a
    ids[next++] = b
    ids[next++] = c
  }
  const datum = sample(near, 0, 0)
  for (let j = -n, i = 0; j <= n; j++) {
    for (let k = -n; k <= n; k++, i++) {
      const x = k * step, z = j * step
      // Unreferenced inner vertices only participate in elevation probes
      // for distant tree profiles near the seam.
      xyz[3*i] = x
      xyz[3*i+1] = Math.max(Math.abs(k),Math.abs(j)) < radius ?
        sample(near, x, z) - datum : h[i] - 237
      xyz[3*i+2] = z
      if (j === n || k === n ||
          (j >= -radius && j < radius && k >= -radius && k < radius)) continue
      face(i, i+width, i+1)
      face(i+width, i+width+1, i+1)
    }
  }

  // Advance the inner chain to the closest outer vertex. Each step uses
  // exactly one edge from one of the chains. Share each corner on both sides.
  xyz.set(edge.xyz, 3 * first)
  const seams = []
  let inner = first, outer = (n-radius) * (width+1)
  for (const [length,stride,axis,sign] of [
    [edge.cols,1,0,1], [edge.rows,width,2,1],
    [edge.cols,-1,0,-1], [edge.rows,-width,2,-1],
  ]) {
    seams.push({ start: next / 3, length: length + side, axis, sign })
    let j = 0
    for (let i = 0; i < length; i++) {
      const end = inner + 1 === first + count ? first : inner + 1
      const midpoint = sign * (xyz[3*inner+axis] + xyz[3*end+axis]) / 2
      while (j < side && (j + .5 - radius) * step < midpoint) {
        face(inner, outer+stride, outer)
        outer += stride
        j++
      }
      face(inner, end, outer)
      inner = end
    }
    while (j++ < side) {
      face(inner, outer+stride, outer)
      outer += stride
    }
  }
  const mesh = new BufferGeometry()
  mesh.parameters = { widthSegments: cells, heightSegments: cells, seams, step }
  mesh.setAttribute('position', new BufferAttribute(xyz, 3))
  mesh.setIndex(new BufferAttribute(ids, 1))
  return mesh
}

// Every joining triangle starts with its inner vertex and ends with its
// outer vertex. The line between them marks a sorted cross section at each
// distance from the campus edge, even where the inner samples bunch up.
export function valleyFloor(mesh) {
  const { step, seams } = mesh.parameters
  const { elevation } = terrainGrid(mesh)
  const ids = mesh.index.array, xyz = mesh.attributes.position.array
  return (x, z) => {
    const depth = Math.max(Math.abs(x),Math.abs(z)) - 1000
    if (depth < 0 || depth >= step) return elevation(x,z)
    const side = Math.abs(z) >= Math.abs(x) ? (z < 0 ? 0 : 2) : (x > 0 ? 1 : 3)
    const { start, length, axis, sign } = seams[side]
    const t = depth / step, u = axis ? z : x
    let low = start, high = start + length
    while (low + 1 < high) {
      const i = (low + high) >>> 1
      const inner = xyz[3*ids[3*i]+axis], outer = xyz[3*ids[3*i+2]+axis]
      if (sign*(inner + t*(outer-inner) - u) <= 0) low = i
      else high = i
    }
    const a = 3*ids[3*low], b = 3*ids[3*low+1], c = 3*ids[3*low+2]
    const x0 = xyz[a+axis] * (1-t) + xyz[c+axis] * t
    const y0 = xyz[a+1] * (1-t) + xyz[c+1] * t
    // b advances either the inner or the outer edge. Their slopes are
    // parallel to this cross section, so use the one in the chosen face.
    const base = xyz[b+2-axis] === xyz[a+2-axis] ? a : c
    return y0 + (u-x0) * (xyz[b+1]-xyz[base+1]) / (xyz[b+axis]-xyz[base+axis])
  }
}
