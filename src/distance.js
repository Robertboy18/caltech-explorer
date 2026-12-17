import * as T from 'three'

// Static blocks share position and colour buffers across distance levels.
// Only the compact list of indices changes. Drop trim smaller than a few
// pixels at the second level, while retaining the footprint and fenestration.
export function district(mesh, farMaterial) {
  const g = mesh.geometry
  g.computeBoundingSphere()
  const index = [],
    p = g.attributes.position.array
  for (let i = 0; i < p.length; i += 9) {
    const x = p[i + 3] - p[i],
      y = p[i + 4] - p[i + 1],
      z = p[i + 5] - p[i + 2]
    const a = p[i + 6] - p[i],
      b = p[i + 7] - p[i + 1],
      c = p[i + 8] - p[i + 2]
    if (
      (y * c - z * b) ** 2 + (z * a - x * c) ** 2 + (x * b - y * a) ** 2 >
      0.81
    )
      index.push(i / 3, i / 3 + 1, i / 3 + 2)
  }
  const far = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(g.attributes))
    far.setAttribute(name, attribute)
  far.setIndex(index)
  far.boundingSphere = g.boundingSphere
  const center = g.boundingSphere.center,
    r = g.boundingSphere.radius
  const nearMat = mesh.material
  mesh.userData.range = (eye, low) => {
    const dist = eye.distanceTo(center) - r
    const near = dist < (low ? 73 : 166)
    mesh.geometry = near ? g : far
    mesh.material = near ? nearMat : farMaterial
    mesh.visible = dist < (low ? 435 : 735)
    mesh.castShadow = dist < (low ? 85 : 330)
  }
  return mesh
}
export function clipped(mesh, max, lowMax = max * 0.72) {
  mesh.computeBoundingSphere()
  const { center, radius } = mesh.boundingSphere
  mesh.userData.range = (eye, low) => {
    mesh.visible = eye.distanceTo(center) - radius < (low ? lowMax : max)
  }
  return mesh
}
// Foliage tiles can straddle both sides of the camera. Keep one immutable
// source per attribute, including trees whose crowns share trunk transforms.
function visibleInstances(meshes) {
  const first = meshes[0],
    count = first.count
  const attributes = new Map(),
    local = new T.Box3(),
    matrix = new T.Matrix4()
  for (const m of meshes) {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
    local.union(m.geometry.boundingBox)
    for (const attr of [m.instanceMatrix, m.instanceColor]) {
      if (!attr || attributes.has(attr)) continue
      attributes.set(attr, attr.array.slice())
      attr.setUsage(T.DynamicDrawUsage)
    }
  }
  const bounds = Array.from({ length: count }, (_, i) => {
    first.getMatrixAt(i, matrix)
    return local.clone().applyMatrix4(matrix)
  })
  const slots = Int32Array.from(bounds, (_, i) => i)
  const tile = new T.Box3()
  for (const box of bounds) tile.union(box)
  return (frustum, shadow) => {
    if (!meshes.some((m) => m.visible)) return
    // Retain even off-screen casters when rebuilding the shadow map.
    const all = shadow && meshes.some((m) => m.castShadow)
    let n = 0,
      dirty = false
    if (all || frustum.intersectsBox(tile)) {
      for (let i = 0; i < count; i++) {
        if (!all && !frustum.intersectsBox(bounds[i])) continue
        if (slots[n] !== i) {
          slots[n] = i
          for (const [attr, source] of attributes) {
            const stride = attr.itemSize
            for (let k = 0; k < stride; k++)
              attr.array[n * stride + k] = source[i * stride + k]
          }
          dirty = true
        }
        n++
      }
    }
    if (dirty) for (const attr of attributes.keys()) attr.needsUpdate = true
    for (const mesh of meshes) mesh.count = n
  }
}

export function ranges(scene) {
  const changes = [],
    groups = new Map(),
    tiles = []
  for (const m of scene.children) {
    if (m.userData.range) changes.push(m.userData.range)
    if (m.isInstancedMesh && m.userData.range) {
      if (!groups.has(m.instanceMatrix)) groups.set(m.instanceMatrix, [])
      groups.get(m.instanceMatrix).push(m)
    }
    if (m.userData.staticTile) tiles.push(m)
  }
  const batches = Array.from(groups.values(), visibleInstances)
  const mirrors = scene.children.filter((o) => o.isReflector)
  const reflection = new T.Box3()
  let lowPlane, highPlane
  // A tree behind the visible shoreline may still appear in a pool.
  // Include the union of mirrored bounds for all in-view water heights.
  const view = {
    intersectsBox(box) {
      if (frustum.intersectsBox(box)) return true
      if (lowPlane > highPlane) return false
      reflection.copy(box)
      reflection.min.y = 2 * lowPlane - box.max.y
      reflection.max.y = 2 * highPlane - box.min.y
      return frustum.intersectsBox(reflection)
    },
  }
  const frustum = new T.Frustum(),
    projection = new T.Matrix4()
  let current = null
  const last = new T.Vector3()
  return (eye, low, cam, shadow = false) => {
    if (current !== low || eye.distanceToSquared(last) >= 9) {
      current = low
      last.copy(eye)
      for (const change of changes) change(eye, low)
    }
    if (!cam) return
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    lowPlane = Infinity
    highPlane = -Infinity
    for (const m of mirrors) {
      m.updateMatrixWorld()
      if (!frustum.intersectsObject(m)) continue
      lowPlane = Math.min(lowPlane, m.position.y)
      highPlane = Math.max(highPlane, m.position.y)
    }
    for (const update of batches) update(view, shadow)
    for (const m of tiles)
      m.visible =
        (shadow && m.castShadow) || view.intersectsBox(m.geometry.boundingBox)
  }
}

// Tile existing triangles, sharing all vertex attributes. The camera and
// shadow frusta can reject whole tiles without simplifying the surface.
export function tileMesh(scene, mesh, size) {
  const g = mesh.geometry,
    p = g.attributes.position.array,
    index = g.index?.array
  const bins = new Map()
  for (let i = 0; i < (index?.length ?? p.length / 3); i += 3) {
    const a = index ? index[i] : i,
      b = index ? index[i + 1] : i + 1,
      c = index ? index[i + 2] : i + 2
    const key =
      Math.floor(p[3 * a] / size) * 1000 + Math.floor(p[3 * a + 2] / size)
    let bin = bins.get(key)
    if (!bin) {
      bin = { indices: [], bounds: new T.Box3() }
      bins.set(key, bin)
    }
    bin.indices.push(a, b, c)
    const { min, max } = bin.bounds
    for (let j = i; j < i + 3; j++) {
      const k = 3 * (index ? index[j] : j)
      min.x = Math.min(min.x, p[k])
      min.y = Math.min(min.y, p[k + 1])
      min.z = Math.min(min.z, p[k + 2])
      max.x = Math.max(max.x, p[k])
      max.y = Math.max(max.y, p[k + 1])
      max.z = Math.max(max.z, p[k + 2])
    }
  }
  for (const { indices, bounds } of bins.values()) {
    const tile = new T.BufferGeometry()
    for (const [name, attr] of Object.entries(g.attributes))
      tile.setAttribute(name, attr)
    tile.setIndex(indices)
    tile.boundingBox = bounds
    tile.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
    const m = new T.Mesh(tile, mesh.material)
    m.receiveShadow = mesh.receiveShadow
    m.castShadow = mesh.castShadow
    m.userData.staticTile = true
    m.matrixAutoUpdate = false
    scene.add(m)
  }
}
