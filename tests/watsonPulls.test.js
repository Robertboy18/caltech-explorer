import * as T from 'three'
import { expect, test } from 'vitest'
import { slidingDoors } from '../src/world/spalding/spalding'
import { lobbyDoors } from '../src/world/watson/watson'

const floor = 3
const front = lobbyDoors[0]

function worldPoints(mesh) {
  const position = mesh.geometry.getAttribute('position')
  return Array.from({ length: position.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld),
  )
}

test('Watson front sliding leaves each carry an arched steel pull', () => {
  const scene = new T.Scene()
  const update = slidingDoors(scene, () => floor, lobbyDoors)
  const isFront = (leaf) =>
    Math.abs(leaf.position.x - front.x) < front.half &&
    Math.abs(leaf.position.z - front.z) < 0.2
  const leaves = [...scene.children]
  const frontLeaves = leaves.filter(isFront)
  const curved = (leaf) =>
    leaf.children.filter((part) => part.geometry.type !== 'BoxGeometry')

  expect(frontLeaves).toHaveLength(2)
  for (const leaf of leaves.filter((leaf) => !isFront(leaf))) {
    expect(leaf.children).toHaveLength(6)
    expect(curved(leaf)).toHaveLength(0)
  }
  // Eight leaves of six boxes, plus at most one new mesh per front leaf.
  expect(leaves.flatMap((leaf) => leaf.children).length).toBeLessThanOrEqual(50)

  for (const open of [false, true]) {
    if (open) update({ x: front.x, z: front.z }, 0.1)
    scene.updateMatrixWorld(true)
    for (const leaf of frontLeaves) {
      expect(curved(leaf)).toHaveLength(1)
      const pull = curved(leaf)[0]
      const points = worldPoints(pull)
      const bounds = new T.Box3().setFromPoints(points)
      if(open) expect(bounds.max.z).toBeLessThan(front.z - .04)
      const side = Math.sign(leaf.position.x - front.x)
      // Leaf glass is 0.03 m thick; the south face is its outside.
      const face = leaf.position.z + 0.015
      const edge = leaf.position.x - side * 0.5375 * leaf.scale.z
      const inset = side * ((bounds.min.x + bounds.max.x) / 2 - edge)
      const reach = (list) => Math.max(...list.map((p) => p.z)) - face

      expect(inset).toBeGreaterThan(0)
      expect(inset).toBeLessThan(0.2)
      expect(bounds.max.x - bounds.min.x).toBeLessThan(0.08)
      expect(Math.abs(bounds.min.y - floor - 0.92)).toBeLessThan(0.03)
      expect(Math.abs(bounds.max.y - floor - 1.36)).toBeLessThan(0.03)

      // Ends return to the glass while the middle bows out from it.
      const ends = points.filter(
        (p) => p.y < bounds.min.y + 0.025 || p.y > bounds.max.y - 0.025,
      )
      const middle = points.filter((p) => Math.abs(p.y - floor - 1.14) < 0.06)
      expect(bounds.min.z - face).toBeGreaterThan(-0.02)
      expect(bounds.min.z - face).toBeLessThan(0.02)
      expect(reach(ends)).toBeLessThan(0.07)
      expect(reach(middle)).toBeGreaterThan(0.09)
      expect(reach(middle)).toBeLessThan(0.15)

      expect(pull.material.metalness).toBeGreaterThanOrEqual(0.5)
      expect(pull.material.roughness).toBeGreaterThanOrEqual(0.25)
    }
  }
})

test('each lobby entrance has the same tinted glass under the canopy',()=>{
  const scene=new T.Scene()
  slidingDoors(scene,()=>floor,lobbyDoors)
  const glass=scene.children.map(leaf=>leaf.children.find(part=>part.material.transparent))
  expect(glass.length).toBe(8)
  expect(new Set(glass.slice(2).map(part=>part.material)).size).toBe(1)
  expect(glass[0].material.color.getHexString()).toBe('58808a')
  expect(glass[2].material).not.toBe(glass[0].material)
})
