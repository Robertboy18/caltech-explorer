import * as T from 'three'

// Planting is culled a tile at a time, but tiles that share their geometry
// and material are drawn together. The tiles stay off the scene and supply
// the instances which survive their own range and frustum tests.

const identity = new T.Matrix4()

const key = (m) => [
  m.geometry.id, m.material.id, !!m.instanceColor,
  m.receiveShadow, m.renderOrder, m.layers.mask,
].join()

// One drawn mesh. The tiles seen directly come first, then those seen in
// water, then those kept only to cast shadows. Each pass submits a prefix.
function batch(scene, { sources, capacity }, castShadow, view) {
  const [first] = sources
  const mesh = new T.InstancedMesh(first.geometry, first.material, capacity)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  if (first.instanceColor) {
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  }
  mesh.name = first.name
  mesh.userData.merged = true
  mesh.castShadow = castShadow
  mesh.receiveShadow = first.receiveShadow
  mesh.renderOrder = first.renderOrder
  mesh.layers.mask = first.layers.mask
  mesh.matrixAutoUpdate = false
  mesh.boundingSphere = new T.Sphere()
  mesh.count = 0
  mesh.visible = false
  scene.add(mesh)

  const direct = [],
    water = [],
    unseen = [],
    lists = [direct, water, unseen],
    held = []
  let seen = 0,
    mirrored = 0,
    total = 0
  mesh.onBeforeRender = (renderer, scene, camera) => {
    mesh.count = camera === view.camera ? seen : mirrored
  }
  mesh.onBeforeShadow = () => {
    mesh.count = total
  }

  function write() {
    let n = 0,
      from = -1,
      slot = 0
    seen = mirrored = 0
    mesh.boundingSphere.makeEmpty()
    for (const list of lists) {
      for (const source of list) {
        const { count, instanceMatrix: matrix, instanceColor: color } = source
        const old = held[slot]
        if (from < 0 && !(old && old.source === source && old.count === count &&
          old.matrix === matrix.version && old.color === color?.version)) from = n
        if (from >= 0) {
          mesh.instanceMatrix.array.set(matrix.array.subarray(0, count * 16), n * 16)
          if (color) mesh.instanceColor.array.set(color.array.subarray(0, count * 3), n * 3)
          held[slot] = { source, count, matrix: matrix.version, color: color?.version }
        }
        mesh.boundingSphere.union(source.boundingSphere)
        n += count
        slot++
      }
      if (list === direct) seen = n
      if (list === water) mirrored = n
    }
    held.length = slot
    total = mesh.count = n
    mesh.visible = n > 0
    if (from < 0 || n <= from) return
    for (const attribute of [mesh.instanceMatrix, mesh.instanceColor]) {
      if (!attribute) continue
      // A batch out of view keeps its edits until the next upload.
      const size = attribute.itemSize
      const pending = attribute.updateRanges[0]
      const start = Math.min(from * size, pending?.start ?? Infinity)
      const end = Math.max(n * size, pending ? pending.start + pending.count : 0)
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(start, end - start)
      attribute.needsUpdate = true
    }
  }
  function clear() {
    for (const list of lists) list.length = 0
  }
  return { direct, water, unseen, clear, write }
}

// The meshes are removed from the scene when at least two can be drawn as one.
export function instanceGroups(scene, meshes) {
  const found = new Map()
  for (const mesh of meshes) {
    mesh.updateMatrix()
    if (!mesh.matrix.equals(identity)) continue
    const name = key(mesh)
    if (!found.has(name)) found.set(name, [])
    found.get(name).push(mesh)
  }
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow)
  const view = { camera: null }
  const groups = []
  for (const sources of found.values()) {
    if (sources.length < 2) continue
    scene.remove(...sources)
    for (const source of sources) if (!source.boundingSphere) source.computeBoundingSphere()
    const capacity = sources.reduce((sum, m) => sum + m.instanceMatrix.count, 0)
    groups.push({ sources, capacity, casting: null, plain: null })
  }

  const bounds = new T.Box3()
  // Without a frustum every visible tile is drawn.
  return function update(camera = null, frustum = null, shadow = false, inView) {
    view.camera = camera
    let light = null
    if (shadow && sun) {
      sun.updateMatrixWorld()
      sun.target.updateMatrixWorld()
      sun.shadow.updateMatrices(sun)
      light = sun.shadow.getFrustum()
    }
    for (const group of groups) {
      group.casting?.clear()
      group.plain?.clear()
      for (const source of group.sources) {
        if (!source.visible || !source.count) continue
        const sphere = source.boundingSphere
        // While the shadow map is rebuilt, only the tiles under the light cast.
        const casts = source.castShadow && (!light || light.intersectsSphere(sphere))
        const name = casts ? 'casting' : 'plain'
        const output = (group[name] ??= batch(scene, group, casts, view))
        const list = !frustum || frustum.intersectsSphere(sphere) ? output.direct
          : inView?.(sphere.getBoundingBox(bounds)) ? output.water : output.unseen
        list.push(source)
      }
      group.casting?.write()
      group.plain?.write()
    }
  }
}
