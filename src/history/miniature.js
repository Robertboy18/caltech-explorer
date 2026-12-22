import * as T from 'three'

// One instanced draw per shape, one vertex-colour mesh for the custom faces.
// A miniature owns every buffer that reaches its renderer. In particular, the
// sculpted panels also use shapes from the walking scene, which must stay live.
export function miniature() {
  const group = new T.Group()
  const unit = new T.BoxGeometry()
  const cylinder = new T.CylinderGeometry(1, 1, 1, 12)
  const crown = new T.IcosahedronGeometry(1, 0)
  const detailed = new T.IcosahedronGeometry(1, 1)
  const batches = new Map()
  const materials = new Map()
  const positions = [],
    colors = []
  const paint = new T.Color()
  const transform = new T.Object3D()
  const local = new Set([unit, cylinder, crown, detailed])

  function instance(geometry, tint) {
    if (!batches.has(geometry)) batches.set(geometry, { matrices: [], tints: [] })
    const { matrices, tints } = batches.get(geometry)
    transform.updateMatrix()
    transform.matrix.toArray(matrices, matrices.length)
    paint.set(tint).toArray(tints, tints.length)
  }
  function shape(geo, x, y, z, w, h, d, tint, yaw = 0, roll = 0, pitch = 0) {
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(pitch, yaw, roll, 'YXZ')
    instance(geo, tint)
  }
  function box(...args) {
    shape(unit, ...args)
  }
  function cyl(x, y, z, r, h, color, yaw = 0) {
    shape(cylinder, x, y, z, r, h, r, color, yaw)
  }
  function oval(...args) {
    shape(detailed, ...args)
  }
  function leaf(...args) {
    shape(crown, ...args)
  }
  function foliage(geometry, material) {
    local.add(geometry)
    materials.set(geometry, material)
    return (...args) => shape(geometry, ...args)
  }
  const axis = new T.Vector3(0, 1, 0)
  const v = new T.Vector3()
  function beam([x, y, z], [X, Y, Z], w, tint, depth = w, round = false) {
    v.set(X - x, Y - y, Z - z)
    const h = v.length()
    if (h < 1e-6) return
    transform.position.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2)
    transform.scale.set(w, h, depth)
    transform.quaternion.setFromUnitVectors(axis, v.normalize())
    instance(round ? cylinder : unit, tint)
  }
  function triangle(a, b, c, tint, shade = 1) {
    positions.push(...a, ...b, ...c)
    paint.set(tint).multiplyScalar(shade)
    for (let i = 0; i < 3; i++) paint.toArray(colors, colors.length)
  }
  function quad(a, b, c, d, tint, shade = 1) {
    triangle(a, b, c, tint, shade)
    triangle(a, c, d, tint, shade)
  }
  function mesh(geometry, material, casts = true) {
    const obj = new T.Mesh(geometry, material)
    obj.castShadow = casts
    obj.receiveShadow = true
    group.add(obj)
    return obj
  }
  function finish() {
    const surface = new T.MeshLambertMaterial()
    for (const [geo, { matrices, tints }] of batches) {
      const m = new T.InstancedMesh(
        local.has(geo) ? geo : geo.clone(),
        materials.get(geo) ?? surface,
        tints.length / 3,
      )
      m.instanceMatrix.array.set(matrices)
      m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(tints), 3)
      m.receiveShadow = m.castShadow = true
      group.add(m)
    }
    if (!positions.length) return group
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.computeVertexNormals()
    mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    return group
  }
  return { shape, box, cyl, oval, leaf, foliage, beam, quad, triangle, mesh, finish }
}

export function disposeModel(group) {
  group.removeFromParent()
  const materials = new Set()
  for (const m of group.children) {
    m.geometry.dispose()
    if (m.isInstancedMesh) m.dispose()
    materials.add(m.material)
  }
  for (const m of materials) {
    m.map?.dispose()
    m.dispose()
  }
  group.clear()
}
