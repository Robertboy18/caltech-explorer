import { expect, test } from 'vitest'
import * as T from 'three'
import { clipped, ranges } from '../src/engine/distance'

// The planting tiles share a geometry and material. They are culled as tiles,
// but drawn by one mesh, which must submit what the tiles would have.
function grove({ casts = () => true, adjust, pool } = {}) {
  const scene = new T.Scene()
  const sun = new T.DirectionalLight()
  sun.castShadow = true
  sun.position.set(0, 100, 0)
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 300 })
  sun.shadow.camera.updateProjectionMatrix()
  scene.add(sun, sun.target)
  if (pool) {
    const water = new T.Mesh(new T.PlaneGeometry(40, 40))
    water.isReflector = true
    water.position.set(0, -3, -20)
    water.rotation.x = -Math.PI / 2
    scene.add(water)
  }
  const geometry = new T.BoxGeometry(),
    material = new T.MeshBasicMaterial()
  const tiles = []
  for (const [t, [x, z]] of [[0, -20], [-60, -20], [60, -20], [0, 40], [0, -100], [15, -10]].entries()) {
    const mesh = new T.InstancedMesh(geometry, material, 3)
    for (let i = 0; i < 3; i++) {
      mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(x + i * 2, t, z))
      mesh.setColorAt(i, new T.Color((t + 1) / 8, i / 3, 0.5))
    }
    mesh.castShadow = casts(t)
    mesh.receiveShadow = true
    scene.add(clipped(mesh, 200))
    tiles.push(mesh)
  }
  adjust?.(tiles)
  const cam = new T.PerspectiveCamera(60, 1, 0.1, 500)
  return { scene, sun, tiles, cam, update: ranges(scene) }
}

const outputs = (scene) => scene.children.filter((o) => o.userData.merged)
function view(camera) {
  camera.updateMatrixWorld()
  return new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  )
}
function instances(mesh) {
  const list = [],
    m = new T.Matrix4(),
    c = new T.Color()
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m)
    if (mesh.instanceColor) mesh.getColorAt(i, c)
    list.push([m.elements[12], m.elements[13], m.elements[14], c.r.toFixed(3), c.g.toFixed(3)].join())
  }
  return list
}
// What Three submits: visible meshes whose bounds meet the pass frustum.
const submitted = (meshes, frustum, prepare) =>
  meshes
    .filter((m) => m.visible && m.intersectsFrustum(frustum))
    .flatMap((m) => {
      prepare?.(m)
      return instances(m)
    })
    .sort()
const main = (world) => submitted(outputs(world.scene), view(world.cam), (m) => m.onBeforeRender(null, world.scene, world.cam))
const expected = (world) => submitted(world.tiles, view(world.cam))
function shadow(world) {
  world.sun.updateMatrixWorld()
  world.sun.target.updateMatrixWorld()
  world.sun.shadow.updateMatrices(world.sun)
  const frustum = world.sun.shadow.getFrustum()
  return {
    merged: submitted(outputs(world.scene).filter((m) => m.castShadow), frustum, (m) => m.onBeforeShadow()),
    tiles: submitted(world.tiles.filter((m) => m.castShadow), frustum),
  }
}

test('tiles that share a geometry and material are drawn by one mesh', () => {
  const world = grove()
  expect(world.scene.children.filter((o) => world.tiles.includes(o))).toEqual([])
  world.update(world.cam.position, false, world.cam)
  expect(outputs(world.scene).filter((m) => m.visible)).toHaveLength(1)
  const [mesh] = outputs(world.scene)
  expect(mesh.geometry).toBe(world.tiles[0].geometry)
  expect(mesh.material).toBe(world.tiles[0].material)
  expect(mesh.receiveShadow).toBe(true)
  expect(mesh.matrixAutoUpdate).toBe(false)
})

test('the direct view submits exactly the instances the tiles would, through turns and moves', () => {
  const world = grove()
  for (const [x, z, yaw] of [[0, 0, 0], [0, 0, 0.6], [0, 0, -1.2], [0, 0, Math.PI], [30, 10, 0.3], [0, 0, 0], [0, 400, 0]]) {
    world.cam.position.set(x, 1, z)
    world.cam.rotation.y = yaw
    world.update(world.cam.position, false, world.cam)
    expect(main(world)).toEqual(expected(world))
  }
})

test('a shadow rebuild casts from the same instances without adding them to the view', () => {
  const world = grove({ casts: (t) => t !== 5 })
  world.cam.position.set(0, 1, 0)
  world.update(world.cam.position, false, world.cam, true)
  const cast = shadow(world)
  expect(cast.tiles.length).toBeGreaterThan(0)
  expect(cast.merged).toEqual(cast.tiles)
  expect(main(world)).toEqual(expected(world))
  // Facing away, casters under the light still shade the ground.
  world.cam.rotation.y = Math.PI
  world.update(world.cam.position, false, world.cam, true)
  const behind = shadow(world)
  expect(behind.merged).toEqual(behind.tiles)
  expect(main(world)).toEqual(expected(world))
})

test('a tile that stops casting, like a distant car park, leaves the shadow map', () => {
  let casting = true
  const world = grove({
    adjust: ([first]) => {
      first.userData.range = () => (first.castShadow = casting)
    },
  })
  const near = () => shadow(world).merged.filter((s) => s.startsWith('0,0,-20'))
  world.cam.position.set(0, 1, 0)
  world.update(world.cam.position, false, world.cam, true)
  expect(near()).toHaveLength(1)
  casting = false
  world.update(world.cam.position.set(0, 1, 4), false, world.cam, true)
  expect(near()).toHaveLength(0)
  expect(main(world)).toEqual(expected(world))
})

test('a mirrored pass also receives tiles seen only in the water', () => {
  const world = grove({ pool: true })
  // Looking down at the water, the tile five metres up is above the frame.
  world.cam.position.set(0, 3, 0)
  world.cam.rotation.x = -0.55
  world.update(world.cam.position, false, world.cam)
  const wanted = world.tiles.filter((m) => m.visible).flatMap(instances).sort()
  expect(main(world)).toEqual(expected(world))
  expect(main(world).length).toBeLessThan(wanted.length)
  const mirrored = world.cam.clone()
  const drawn = outputs(world.scene).filter((m) => m.visible).flatMap((m) => {
    m.onBeforeRender(null, world.scene, mirrored)
    return instances(m)
  })
  expect(drawn.sort()).toEqual(wanted)
})

test('tiles kept only for their shadows stay out of the mirrored pass', () => {
  const world = grove({ pool: true })
  world.cam.position.set(0, 3, 0)
  world.cam.rotation.x = -0.55
  const mirrored = () => outputs(world.scene).filter((m) => m.visible).flatMap((m) => {
    m.onBeforeRender(null, world.scene, world.cam.clone())
    return instances(m)
  }).sort()
  world.update(world.cam.position, false, world.cam)
  const usual = mirrored()
  world.update(world.cam.position, false, world.cam, true)
  const cast = shadow(world)
  expect(cast.merged).toEqual(cast.tiles)
  expect(cast.tiles.length).toBeGreaterThan(0)
  // The same tiles reflect, now with every instance in them.
  const tiles = (list) => [...new Set(list.map((s) => s.split(',').slice(1, 3).join()))].sort()
  expect(tiles(mirrored())).toEqual(tiles(usual))
})

test('an unchanged view does not upload the instances again', () => {
  const world = grove()
  world.cam.position.set(0, 1, 0)
  world.update(world.cam.position, false, world.cam)
  const [mesh] = outputs(world.scene)
  const versions = [mesh.instanceMatrix.version, mesh.instanceColor.version]
  world.update(world.cam.position, false, world.cam)
  expect([mesh.instanceMatrix.version, mesh.instanceColor.version]).toEqual(versions)
  world.cam.rotation.y = 0.9
  world.update(world.cam.position, false, world.cam)
  expect(mesh.instanceMatrix.version).toBeGreaterThan(versions[0])
  expect(mesh.instanceMatrix.updateRanges).toHaveLength(1)
})

test('a mesh with no partner is left as it was', () => {
  const scene = new T.Scene()
  const alone = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 2)
  scene.add(clipped(alone, 100))
  ranges(scene)
  expect(scene.children).toEqual([alone])
})

test('a shadow refresh leaves off-screen groves outside the sun volume compacted', () => {
  const world = grove()
  const [underSun, farWest, farEast] = world.tiles
  const westOriginal = instances(farWest).sort()
  world.cam.position.set(0, 1, 0)
  world.cam.rotation.y = Math.PI
  world.update(world.cam.position, false, world.cam)
  expect([underSun.count, farWest.count, farEast.count]).toEqual([0, 0, 0])
  const before = main(world)
  world.update(world.cam.position, false, world.cam, true)
  expect(underSun.count).toBe(3)
  expect(farWest.count).toBe(0)
  expect(farEast.count).toBe(0)
  expect(main(world)).toEqual(before)
  // If the sun moves, restore the newly lit tile even behind the camera.
  world.sun.target.position.set(-60, 0, -20)
  world.sun.position.set(-60, 100, -20)
  world.update(world.cam.position, false, world.cam, true)
  expect(farWest.count).toBe(3)
  expect(shadow(world).merged).toEqual(westOriginal)
  expect(farEast.count).toBe(0)
  expect(main(world)).toEqual(before)
  const cast = shadow(world)
  expect(cast.tiles.length).toBeGreaterThan(0)
  expect(cast.merged).toEqual(cast.tiles)
})

test('missing shadow information restores every caster, even after compaction', () => {
  const world = grove()
  const originals = world.tiles.map(instances)
  world.sun.castShadow = false
  world.update(world.cam.position, false, world.cam)
  expect(world.tiles.some(m => m.count === 0)).toBe(true)
  world.update(world.cam.position, false, world.cam, true)
  expect(world.tiles.map(instances)).toEqual(originals)
})

test('a grove visible only in water is not clipped to the shadow volume', () => {
  const world = grove({ pool:true })
  world.cam.position.set(0, 3, 0)
  world.cam.rotation.x = -.55
  world.sun.target.position.set(110, 0, 110)
  world.sun.position.set(110, 100, 110)
  const reflected = () => outputs(world.scene).filter(o => o.visible).flatMap(m => {
    m.onBeforeRender(null, world.scene, world.cam.clone())
    return instances(m)
  }).sort()
  world.update(world.cam.position, false, world.cam)
  const wanted = reflected()
  expect(wanted.length).toBeGreaterThan(main(world).length)
  world.update(world.cam.position, false, world.cam, true)
  expect(reflected()).toEqual(wanted)
  expect(shadow(world).merged).toEqual([])
})
