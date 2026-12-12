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
