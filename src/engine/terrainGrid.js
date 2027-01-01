import { complete } from './loadSlices'
import { BufferAttribute, BufferGeometry } from 'three'

// Build the survey directly in its final buffers. PlaneGeometry allocates
// four large JS arrays for a flat grid which the survey then overwrites.
export function terrainBuffers(xs, zs, ground, inset) {
  return complete(terrainRows(xs, zs, ground, inset))
}

export function* terrainRows(xs, zs, ground, inset) {
  const columns = xs.length, rows = zs.length, regular = columns * rows
  // Disjoint local grades share the same survey, attributes and tiles.
  const areas = inset ? [].concat(inset) : []
  const patches = []
  let count = regular, added = 0
  for (const area of areas) {
    const patch = patchGrid(xs, zs, area, count)
    if (patches.some(p => p.x0 < patch.x1 && p.x1 > patch.x0 &&
        p.z0 < patch.z1 && p.z1 > patch.z0))
      throw Error('Overlapping terrain insets')
    count += patch.vertices
    added += patch.added
    patches.push(patch)
  }
  const mesh = new BufferGeometry()
  mesh.parameters = { widthSegments: columns - 1, heightSegments: rows - 1 }
  const positions = new Float32Array(3 * count)
  const uv = new Float32Array(2 * count)
  const Index = count > 65535 ? Uint32Array : Uint16Array
  const faces = new Index(6 * ((columns - 1) * (rows - 1) + added))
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
  // Build every perimeter from the unchanged survey. Adjacent courts
  // can meet at an edge without borrowing each other's interior grade.
  if (patches.length) {
    const grid = terrainGrid(mesh)
    // Every height callback can read the original survey, including a
    // neighboring terrace. Defer writes to shared vertices until then.
    const elevations = []
    let used = regular
    for (let i = 0; i < patches.length; i++) {
      next = fillPatch(mesh, grid, patches[i], areas[i], next, elevations, used)
      used += patches[i].vertices
    }
    for (let k = 0; k < elevations.length; k += 2) positions[elevations[k]] = elevations[k+1]
    // Expose only the retained geometry to Three, including normal and
    // bounds calculations. The upper-bound buffers need no second copy.
    mesh.setAttribute('position', new BufferAttribute(positions.subarray(0, used*3), 3))
    mesh.setAttribute('uv', new BufferAttribute(uv.subarray(0, used*2), 2))
    mesh.setIndex(new BufferAttribute(faces.subarray(0, next), 1))
    mesh.parameters.insets = patches
  }
  surveyNormals(mesh)
  return mesh
}

// The two height meshes are indexed, with contiguous float XYZ positions.
// Keep Three's face order, cross product and float32 accumulation, but avoid
// reading and writing six Vector3s through attribute accessors per face.
export function surveyNormals(mesh) {
  const p = mesh.attributes.position.array,
    faces = mesh.index.array
  const n = mesh.attributes.normal?.array ?? new Float32Array(p.length)
  if (mesh.attributes.normal) n.fill(0)
  for (let i = 0; i < faces.length; i += 3) {
    const a = 3 * faces[i],
      b = 3 * faces[i + 1],
      c = 3 * faces[i + 2]
    const u = p[c] - p[b],
      v = p[c + 1] - p[b + 1],
      w = p[c + 2] - p[b + 2]
    const h = p[a] - p[b],
      k = p[a + 1] - p[b + 1],
      l = p[a + 2] - p[b + 2]
    const x = v * l - w * k,
      y = w * h - u * l,
      z = u * k - v * h
    n[a] += x
    n[a + 1] += y
    n[a + 2] += z
    n[b] += x
    n[b + 1] += y
    n[b + 2] += z
    n[c] += x
    n[c + 1] += y
    n[c + 2] += z
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i],
      y = n[i + 1],
      z = n[i + 2]
    const inv = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] *= inv
    n[i + 1] *= inv
    n[i + 2] *= inv
  }
  // Pin boundary normals to the original survey, even where two
  // terraces meet. Then interpolate at the inserted edge samples.
  for (const patch of mesh.parameters.insets ?? [])
    for (const {at, slope} of patch.seam) if (slope) n.set(slope, at)
  for (const patch of mesh.parameters.insets ?? []) for (const {at, a, b, t} of patch.seam) {
    if (at === a) continue
    const x = n[a]   + (n[b]   - n[a])   * t
    const y = n[a+1] + (n[b+1] - n[a+1]) * t
    const z = n[a+2] + (n[b+2] - n[a+2]) * t
    const length = Math.hypot(x, y, z) || 1
    n[at] = x / length
    n[at+1] = y / length
    n[at+2] = z / length
  }
  if (mesh.attributes.normal) mesh.attributes.normal.needsUpdate = true
  else mesh.setAttribute('normal', new BufferAttribute(n, 3))
}

// The horizon is built after ground tiling. Copy the four edges in clockwise
// order, preserving the original Float32 samples, without retaining tile data.
export function terrainEdge({ xs, zs, stride, p }) {
  const cols = xs.length - 1, rows = zs.length - 1
  const xyz = new Float32Array(6 * (cols + rows))
  let k = 0
  for (const [n,start,step] of [
    [cols,0,1], [rows,cols,stride],
    [cols,stride*rows+cols,-1], [rows,stride*rows,-stride],
  ]) {
    for (let j = 0, i = start; j < n; j++, i += step) {
      xyz[k++] = p.getX(i)
      xyz[k++] = p.getY(i)
      xyz[k++] = p.getZ(i)
    }
  }
  return { cols, rows, xyz }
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
  const coarse = sampler(xs, zs, p, 0)
  const insets = terrain.parameters.insets ?? []
  const grid = { p, index, stride, xs, zs, insets, ...coarse }
  if (insets.length) {
    const fine = insets.map(patch => sampler(patch.xs, patch.zs, p, patch.slots).elevation)
    grid.elevation = (x,z) => {
      for (let i = 0; i < insets.length; i++) {
        const patch = insets[i]
        if (x > xs[patch.x0] && x < xs[patch.x1] && z > zs[patch.z0] && z < zs[patch.z1])
          return fine[i](x,z)
      }
      return coarse.elevation(x,z)
    }
  }
  return grid
}

function sampler(xs, zs, p, slots) {
  const stride = xs.length
  // Height probes for lighting, planting and walkers use the same fixed
  // survey axes. Jump to the beginning of a small bucket, then compare
  // the original coordinates so grade breaks retain their exact boundary.
  function lookup(axis) {
    const last = axis.length - 2, start = axis[0]
    const buckets = new Uint32Array(axis.length * 4)
    const scale = buckets.length / (axis[last + 1] - start)
    let i = 0
    for (let j = 0; j < buckets.length; j++) {
      while (i < last && (axis[i+1] - start) * scale <= j) i++
      buckets[j] = i
    }
    return v => {
      const slot = Math.floor((v - start) * scale)
      if (!(slot >= 0)) return 0
      if (slot >= buckets.length) return last
      let i = buckets[slot]
      while (i < last && axis[i+1] <= v) i++
      return i
    }
  }
  const column = lookup(xs), row = lookup(zs)
  function cell(axis, v) {
    return axis === xs ? column(v) : row(v)
  }
  function elevation(x, z) {
    const i = column(x),
      j = row(z),
      k = i + j * stride
    const u = (x - xs[i]) / (xs[i + 1] - xs[i]),
      v = (z - zs[j]) / (zs[j + 1] - zs[j])
    const b = k + 1, c = k + stride
    if (slots) return u + v <= 1
      ? p.getY(slots[k]) * (1-u-v) + p.getY(slots[b])*u + p.getY(slots[c])*v
      : p.getY(slots[c+1])*(u+v-1) + p.getY(slots[c])*(1-u) + p.getY(slots[b])*(1-v)
    return u + v <= 1
      ? p.getY(k) * (1 - u - v) + p.getY(k + 1) * u + p.getY(k + stride) * v
      : p.getY(k + stride + 1) * (u + v - 1) +
          p.getY(k + stride) * (1 - u) +
          p.getY(k + 1) * (1 - v)
  }
  return { cell, elevation }
}

// Keep fine steps local. Adding an axis to the campus grid tessellates
// every street along its entire length and changes distant interpolation.
function patchGrid(x, z, area, start) {
  const { left, right, north, south } = area
  const x0 = x.indexOf(left), x1 = x.indexOf(right)
  const z0 = z.indexOf(north), z1 = z.indexOf(south)
  if (x0 < 0 || x1 <= x0 || z0 < 0 || z1 <= z0)
    throw Error('Terrain inset must meet existing grid edges')
  function axis(source, first, last, extra) {
    if (extra.some(v => !(v > source[first] && v < source[last])))
      throw Error('Terrain samples outside inset')
    return [...new Set([...source.slice(first, last+1), ...extra].map(Math.fround))].sort((a,b) => a-b)
  }
  const xs = axis(x,x0,x1,area.xs), zs = axis(z,z0,z1,area.zs)
  // Retain each existing survey vertex. Only a new axis crossing
  // needs an additional position, UV and normal in the shared buffers.
  const slots = new Uint32Array(xs.length * zs.length)
  // Fine coordinates and BufferAttribute values are float32. Align
  // decimal survey lines before looking them up (e.g. 123.7 metres).
  const columns = x.slice(x0,x1+1).map(Math.fround)
  const rows = z.slice(z0,z1+1).map(Math.fround)
  const original = xs.map(u=>columns.indexOf(u))
  let vertices = 0, pos = 0
  for (const v of zs) {
    const row = rows.indexOf(v)
    for (const column of original)
      slots[pos++] = row < 0 || column < 0 ? start + vertices++ : (row+z0)*x.length + column+x0
  }
  const added = (xs.length-1)*(zs.length-1) - (x1-x0)*(z1-z0)
  return { start, xs, zs, x0, x1, z0, z1, vertices, added, slots, ranges: [], seam: [] }
}

// A stair cut needn't continue through a whole courtyard. Fold only
// across an inserted line where all three parallel profiles agree.
// Both strips meeting at the vertex then have zero slope along the
// fold, so every original triangle still lies on the same plane. Keep
// the perimeter and never allow two fold directions on one triangle.
function flatRuns(patch, h) {
  const { slots, xs, zs, start } = patch
  const w = xs.length
  const offset = new Uint32Array(slots.length)
  function flat(k, step, across) {
    for (let n = k - across; n <= k + across; n += across) {
      if (h[n-step] !== h[n] || h[n+step] !== h[n]) return false
      if (step === w &&
          (offset[n-step] === 1 || offset[n] === 1 || offset[n+step] === 1)) return false
    }
    return true
  }
  // Along the first row and column, a new slot identifies a new
  // coordinate. Leave all original survey lines in place.
  for (let i = 1; i < w-1; i++) if (slots[i] >= start)
    for (let k = i+w; k < slots.length-w; k += w)
      if (flat(k,1,w)) offset[k] = 1
  for (let j = 1; j < zs.length-1; j++) if (slots[j*w] >= start)
    for (let k = j*w+1; k < j*w+w-1; k++)
      if (flat(k,w,1)) offset[k] = w
  return offset
}

// Replace the first triangle pair of each covered cell in place, appending
// its remaining pairs to the shared index. The perimeter interpolates the
// original edges, even where the terrain has a non-uniform sample spacing.
function fillPatch(mesh, grid, patch, area, next, elevations, start) {
  const { p, index, stride, xs, zs, elevation, cell } = grid
  const uv = mesh.attributes.uv
  const columns = patch.xs.length
  const {slots} = patch
  const h = new Float32Array(slots.length)
  let pos = 0
  for (const z of patch.zs) for (const x of patch.xs) {
    const edge = x === xs[patch.x0] || x === xs[patch.x1] ||
      z === zs[patch.z0] || z === zs[patch.z1]
    h[pos++] = edge ? elevation(x,z) : area.height(x,z,elevation)
  }
  const offset = flatRuns(patch, h)
  pos = 0
  let used = start
  for (const z of patch.zs) for (const x of patch.xs) {
    const at = pos++
    if (offset[at]) {
      slots[at] = slots[at-offset[at]]
      continue
    }
    if (slots[at] >= patch.start) slots[at] = used++
    const k = slots[at]
    const vertical = x === xs[patch.x0] || x === xs[patch.x1]
    const edge = vertical || z === zs[patch.z0] || z === zs[patch.z1]
    if (edge) {
      const axis = vertical ? zs : xs, v = vertical ? z : x
      const i = cell(axis, v), t = (v - axis[i]) / (axis[i+1] - axis[i])
      const a = vertical ? i * stride + (x === xs[patch.x0] ? patch.x0 : patch.x1)
        : (z === zs[patch.z0] ? patch.z0 : patch.z1) * stride + i
      const seam = { at: 3*k, a: 3*a, b: 3*(a + (vertical ? stride : 1)), t }
      if (k < start) {
        const l = x === xs[0] ? k : k-1, r = x === xs.at(-1) ? k : k+1
        const n = z === zs[0] ? k : k-stride, s = z === zs.at(-1) ? k : k+stride
        const dx = (p.getY(l)-p.getY(r))/(p.getX(r)-p.getX(l))
        const dz = (p.getY(n)-p.getY(s))/(p.getZ(s)-p.getZ(n))
        const inv = 1 / Math.hypot(dx,1,dz)
        seam.slope = [dx*inv, inv, dz*inv]
      }
      patch.seam.push(seam)
    }
    if (k < start) {
      if (!edge) elevations.push(3*k + 1, h[at])
    } else {
      p.setXYZ(k, x, h[at], z)
      uv.setXY(k, .5 + x / 2000, .5 - z / 2000)
    }
  }
  patch.start = start
  patch.vertices = used - start
  const firstExtra = next
  for (let j = patch.z0; j < patch.z1; j++) for (let i = patch.x0; i < patch.x1; i++) {
    const u0 = patch.xs.indexOf(xs[i]), u1 = patch.xs.indexOf(xs[i+1])
    const v0 = patch.zs.indexOf(zs[j]), v1 = patch.zs.indexOf(zs[j+1])
    const extra = next
    const base = 6 * (j * (stride-1) + i)
    let count = 0
    function triangle(a,b,c) {
      if (a === b || a === c || b === c) return
      const at = count < 6 ? base + count : next
      index[at] = a
      index[at+1] = b
      index[at+2] = c
      if (count >= 6) next += 3
      count += 3
    }
    for (let v = v0; v < v1; v++) for (let u = u0; u < u1; u++) {
      const at = v * columns + u
      triangle(slots[at],slots[at+columns],slots[at+1])
      triangle(slots[at+columns],slots[at+columns+1],slots[at+1])
    }
    if (next > extra) patch.ranges.push({ i, j, start: extra, end: next })
  }
  patch.added = (next - firstExtra)/6
  return next
}
