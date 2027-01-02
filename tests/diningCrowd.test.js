import { expect, test } from 'vitest'
import { PerspectiveCamera, Scene } from 'three'
import { diningCrowd } from '../src/gameplay/diningCrowd'

function guests() {
  const scene = new Scene()
  const places = [0, -6, 6, 10, -10, 14, -14].map((x) => [x, -5, 0, 0.455, 0.767])
  const draw = diningCrowd(scene, places, [[0, 4, 0]])
  const camera = new PerspectiveCamera(34, 1, 0.035, 60)
  camera.position.y = 1.6
  const [round, cloth] = scene.children
  return { camera, draw, round, cloth }
}

function attributes(mesh) {
  return [mesh.instanceMatrix, mesh.instanceColor].map((a) =>
    a.array.slice(0, mesh.count * a.itemSize),
  )
}

test('turning in a dining room skips hidden seats without moving the batch sort centers', () => {
  const { camera, draw, round, cloth } = guests()
  draw(1)
  const all = [round, cloth].map(attributes)
  const bounds = [round, cloth].map((o) => o.boundingSphere.clone())
  draw(1, camera)
  const center = attributes(round)
  expect(round.count).toBeGreaterThan(0)
  expect(center[0].length).toBeLessThan(all[0][0].length / 2)
  expect([round.boundingSphere, cloth.boundingSphere]).toEqual(bounds)
  const version = round.instanceMatrix.version
  camera.rotation.y = 0.014
  draw(1, camera)
  expect(round.instanceMatrix.version).toBe(version)

  camera.rotation.x = Math.PI / 2
  draw(1, camera)
  expect([round.count, cloth.count]).toEqual([0, 0])
  camera.rotation.x = 0
  draw(1, camera)
  expect(attributes(round)).toEqual(center)
  // A camera-free request from the street or reflection probe sees all seats.
  draw(1)
  expect([round, cloth].map(attributes)).toEqual(all)
})

test('the floor can show someone whose whole body is above the field of view', () => {
  const { camera, draw, round } = guests()
  draw(1)
  draw(1, camera)
  const center = attributes(round)
  camera.fov = 7
  camera.updateProjectionMatrix()
  camera.lookAt(0, -1.3, -5)
  draw(1, camera)
  expect(attributes(round)).toEqual(center)
})

test('daylight can change the seating plan while the camera faces away', () => {
  const { camera, draw, round } = guests()
  draw(1)
  const occupied = round.count
  camera.rotation.y = Math.PI
  draw(1, camera)
  const atWork = attributes(round)
  draw(0, camera)
  expect(attributes(round)).toEqual(atWork)
  draw(0)
  const night = round.count
  draw(0.4)
  expect(round.count).toBeGreaterThan(night)
  expect(round.count).toBeLessThan(occupied)
  draw(1)
  expect(round.count).toBe(occupied)
})
