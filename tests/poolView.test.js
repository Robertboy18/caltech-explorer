import { expect, test } from 'vitest'
import * as T from 'three'
import { poolView } from '../src/engine/poolView'
import { pondLevel } from '../src/world/throop/garden'

const tile = (x, y, z) => {
  const g = new T.BoxGeometry(1, 1, 1).translate(x, y, z)
  g.computeBoundingBox()
  const m = new T.Mesh(g)
  m.userData.staticTile = true
  return m
}
function camera() {
  const eye = new T.PerspectiveCamera(72, 1.6, 0.2, 2000)
  eye.position.set(0, 4, 0)
  eye.updateMatrixWorld()
  return eye
}
test('a narrow pool omits unrelated side tiles and restores only the tiles it hid', () => {
  const center = tile(0, 6, -20),
    left = tile(-15, 6, -20),
    hidden = tile(14, 6, -20),
    crowd = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1)
  hidden.visible = false
  crowd.setMatrixAt(0, new T.Matrix4().makeTranslation(-17, 6, -20))
  const clip = poolView(new T.Box3(new T.Vector3(-1, 2, -13), new T.Vector3(1, 2, -5)))
  const scene = new T.Scene()
  scene.add(center, left, hidden, crowd)
  expect(() =>
    clip(scene, camera(), () => {
      expect(scene.children.map((m) => m.visible)).toEqual([true, false, false, true])
      throw Error('interrupt')
    }),
  ).toThrow('interrupt')
  expect(scene.children.map((m) => m.visible)).toEqual([true, true, false, true])
})
test('keep the complete pass across the eye plane', () => {
  const s = new T.Scene()
  s.add(tile(-19, 6, -20))
  const clip = poolView(new T.Box3(new T.Vector3(-1, 2, -5), new T.Vector3(1, 2, 5)))
  clip(s, camera(), () => expect(s.children[0].visible).toBe(true))
})

const narrow = () => poolView(new T.Box3(new T.Vector3(-1, 2, -13), new T.Vector3(1, 2, -5)))
const block = (x, y, z) => new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial()).translateX(x).translateY(y).translateZ(z)
// Which meshes are still drawn while the reflection renders.
function drawn(clip, scene, meshes) {
  let seen
  clip(scene, camera(), () => (seen = meshes.map((m) => m.visible)))
  expect(meshes.every((m) => m.visible)).toBe(true)
  return seen
}

test('plain meshes and parts of groups outside the water are left out', () => {
  const scene = new T.Scene()
  const ahead = block(0, 6, -20),
    aside = block(-15, 6, -20),
    part = block(0, 0, 0),
    group = new T.Group()
  group.position.set(15, 6, -20)
  group.add(part)
  scene.add(ahead, aside, group)
  expect(drawn(narrow(), scene, [ahead, aside, part])).toEqual([true, false, false])
  expect(group.visible).toBe(true)
})

test('meshes are judged where they stand and as they are shaped now', () => {
  const scene = new T.Scene()
  const door = block(0, 6, -20),
    limb = block(0, 6, -20)
  scene.add(door, limb)
  const clip = narrow()
  expect(drawn(clip, scene, [door, limb])).toEqual([true, true])
  door.position.x = -15
  limb.geometry.translate(-15, 0, 0)
  limb.geometry.attributes.position.needsUpdate = true
  expect(drawn(clip, scene, [door, limb])).toEqual([false, false])
})

test('everything wholly under the water is left out, even when the pool passes the eye', () => {
  const scene = new T.Scene()
  const drowned = block(0, 0.5, -20),
    awash = block(0, 1.8, -20),
    above = block(-15, 6, -20)
  const sunk = tile(0, 0, -20)
  scene.add(drowned, awash, above, sunk)
  const wide = poolView(new T.Box3(new T.Vector3(-1, 2, -5), new T.Vector3(1, 2, 5)))
  expect(drawn(wide, scene, [drowned, awash, above, sunk])).toEqual([false, true, true, false])
})

test('crowds, unbounded meshes and lines are never judged', () => {
  const scene = new T.Scene()
  const crowd = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1),
    loose = block(-15, 0, -20),
    spray = new T.Points(new T.BoxGeometry().translate(-15, 0, -20)),
    pool = block(-15, 0, -20)
  loose.frustumCulled = false
  pool.isReflector = true
  scene.add(crowd, loose, spray, pool)
  expect(drawn(narrow(), scene, [crowd, loose, spray, pool])).toEqual([true, true, true, true])
})

test('the matrices are settled once for the judged pass', () => {
  const scene = new T.Scene()
  const mesh = block(0, 6, -20)
  scene.add(mesh)
  narrow()(scene, camera(), () => {
    expect(scene.matrixWorldAutoUpdate).toBe(false)
    expect(mesh.matrixWorld.elements[14]).toBe(-20)
  })
  expect(scene.matrixWorldAutoUpdate).toBe(true)
})

test('the reflection scissor is mirrored, padded and restored after an interrupted draw', () => {
  const scene = new T.Scene(), cam = camera()
  const target = new T.WebGLRenderTarget(768, 480)
  target.scissor.set(3, 7, 400, 250)
  const original = target.scissor.clone()
  const clip = poolView(new T.Box3(new T.Vector3(2, 2, -16), new T.Vector3(4, 2, -11)))
  expect(() => clip(scene, cam, () => {
    const rect = target.scissor
    expect(target.scissorTest).toBe(true)
    expect(rect.x + rect.z).toBeLessThan(384)
    for (const x of [2,4]) for (const z of [-16,-11]) {
      const p = new T.Vector3(x,2,z).project(cam)
      const u = (1 - p.x) * 384, v = (1 + p.y) * 240
      expect(u).toBeGreaterThan(rect.x + 20)
      expect(u).toBeLessThan(rect.x + rect.z - 20)
      expect(v).toBeGreaterThan(rect.y + 12)
      expect(v).toBeLessThan(rect.y + rect.w - 12)
    }
    throw Error('interrupt')
  }, target)).toThrow('interrupt')
  expect(target.scissorTest).toBe(false)
  expect(target.scissor).toEqual(original)
})

test('the bridge view keeps the visible strip of water across the eye plane', () => {
  const cam = camera(), target = new T.WebGLRenderTarget(768,480)
  const clip = poolView(new T.Box3(new T.Vector3(-8,2,-20),new T.Vector3(8,2,12)))
  clip(new T.Scene(), cam, () => {
    expect(target.scissorTest).toBe(true)
    expect(target.scissor.x).toBe(0)
    expect(target.scissor.y).toBe(0)
    expect(target.scissor.z).toBe(768)
    expect(target.scissor.w).toBeGreaterThan(215)
    expect(target.scissor.w).toBeLessThan(240)
  }, target)
})

test('a stepped stream keeps both basins and clips below the local mirror', () => {
  const cam = camera(), target = new T.WebGLRenderTarget(768, 480)
  const box = new T.Box3(new T.Vector3(-1, -1.18, -21), new T.Vector3(21, 1.34, -9))
  const clip = poolView(box, pondLevel)
  const scene = new T.Scene()
  // A low rock on the far edge of the eastern basin. A midpoint mirror
  // would discard it even when standing right next to the water.
  const rock = block(20, -.74, -14)
  rock.scale.y = .16
  scene.add(rock)
  for (const x of [20, 10, 0]) {
    cam.position.set(x, 2, 0)
    cam.updateMatrixWorld()
    clip(scene, cam, () => {
      const rect = target.scissor
      expect(rock.visible).toBe(x === 20)
      for (const u of [-1, 10, 21]) {
        const p = new T.Vector3(u, pondLevel(u), -12).project(cam)
        if (Math.abs(p.x)>1) continue
        const v = (1+p.y)*240
        expect(v).toBeGreaterThan(rect.y + 5)
        expect(v).toBeLessThan(rect.y + rect.w - 5)
      }
    }, target)
    expect(rock.visible).toBe(true)
  }
})

test('reusing the last water texture keeps the drawn sample rectangle across camera turns', () => {
  const scene = new T.Scene(), cam = camera(), target = new T.WebGLRenderTarget(768,480)
  const view = narrow()
  view(scene, cam, () => {
    const {x,y,z,w} = target.scissor
    expect(view.sampleBounds.toArray()).toEqual([x/768,y/480,(x+z)/768,(y+w)/480])
  }, target)
  const before = view.sampleBounds.clone()
  cam.rotateY(.1)
  cam.updateMatrixWorld()
  view.reflectedFrustum(cam)
  expect(view.sampleBounds.equals(before)).toBe(true)
  view(scene, cam, () => {}, undefined)
  expect(view.sampleBounds.toArray()).toEqual([0,0,1,1])
})
