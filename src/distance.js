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
export function ranges(scene) {
  const changes = scene.children.map((o) => o.userData.range).filter(Boolean)
  let current = null
  const last = new T.Vector3()
  return (eye, low) => {
    if (current === low && eye.distanceToSquared(last) < 9) return
    current = low
    last.copy(eye)
    for (const change of changes) change(eye, low)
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
    m.matrixAutoUpdate = false
    scene.add(m)
  }
}
