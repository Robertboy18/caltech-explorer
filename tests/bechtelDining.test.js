import { readFileSync } from 'node:fs'
import { fromCampus } from '../src/pavilionPlan'
import { Raycaster, Vector3, Matrix4 } from 'three'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { campusRoom } from '../src/campusRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

test('the dining pavilion has views beyond the three glazed walls without adding a walking exit', () => {
  const room = campusRoom('014', 0)
  try {
    room.scene.updateMatrixWorld()
    const saved = JSON.parse(readFileSync('rooms/seatPositions.json', 'utf8'))['014']
    expect(
      room.seating.seats.map(({ x, z }) => [Math.round(x * 1000), Math.round(z * 1000)]),
    ).toEqual(saved)
    for (const [x, z, dx, dz, wall] of [
      [0.47, 0, 0, -1, 10],
      [0, 1.14, 1, 0, 7.2],
      [0, 1.14, -1, 0, 7.2],
    ]) {
      const ray = new Raycaster(new Vector3(x, 1.66, z), new Vector3(dx, 0, dz))
      const hits = ray.intersectObject(room.scene)
      expect(hits[0].distance).toBeCloseTo(wall, 2)
      expect(hits[0].object.material.transparent).toBe(true)
      expect(hits.find((hit) => !hit.object.material.transparent)?.distance).toBeGreaterThan(wall + 1)
      expect(room.blocked(x + dx * wall, z + dz * wall)).toBe(true)
    }
    expect(room.blocked(room.spawn.x, room.spawn.z)).toBe(false)
    expect(room.blocked(0, room.exit)).toBe(false)
  } finally {
    room.dispose()
  }
})

test('the courtyard follows day and night and releases its geometry and maps with the room', () => {
  const room = campusRoom('014', 0)
  const released = new Set()
  const resources = new Set()
  try {
    room.scene.traverse((mesh) => {
      if (!mesh.isMesh || mesh.isReflector) return
      resources.add(mesh.geometry)
      if (mesh.material.map) resources.add(mesh.material.map)
    })
    for (const resource of resources)
      resource.addEventListener('dispose', () => released.add(resource))
    room.light(1, true)
    const sky = room.scene.background.clone()
    room.light(0, false)
    expect(room.scene.background.b).toBeLessThan(sky.b * 0.25)
    room.light(1, false)
    expect(room.scene.background.equals(sky)).toBe(true)
  } finally {
    room.dispose()
  }
  expect(released.size).toBe(resources.size)
})

test('the angled courtyard retains an east wing and planting past the end of the lawn', () => {
  const room = campusRoom('014', 0)
  try {
    room.scene.updateMatrixWorld()
    // Two oblique lines from the main aisle out through the north window.
    for (const z of [0, 2]) {
      const ray = new Raycaster(new Vector3(0, 2.36, z), new Vector3(.57, 0, 1).normalize())
      const hits = ray.intersectObject(room.scene)
      const wing = hits.find(hit => !hit.object.material.transparent &&
        hit.point.z > 22 && hit.point.z < 35)
      expect(wing).toBeDefined()
    }
  } finally {
    room.dispose()
  }
})

function patioGeometry() {
  const room = campusRoom('014', 0)
  const trunks = [], racks = []
  const matrix = new Matrix4()
  try {
    room.scene.traverse(mesh => {
      if (!mesh.isInstancedMesh || !mesh.geometry.isBufferGeometry) return
      for (let i=0; i<mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const {x, y, z} = new Vector3().setFromMatrixPosition(matrix)
        const size = new Vector3().setFromMatrixScale(matrix)
        if (Math.hypot(x,z) < 10) continue
        if (Math.abs(size.x-.138)<.001 && size.y>1.2 && Math.abs(size.z-.138)<.001)
          trunks.push([x,z])
        if (Math.abs(size.z-.83)<.001 && Math.abs(y-.70)<.001 && size.x<.06)
          racks.push([x,z])
      }
    })
    return {trunks,racks}
  } finally {
    room.dispose()
  }
}

test('one tree occupies each entrance planting spot from both sides of the glass', () => {
  const {trunks} = patioGeometry()
  for (const at of [[60.15,-274.28],[63.16,-269.14]]) {
    const [x,z] = fromCampus(...at)
    expect(trunks.filter(([a,b]) => Math.hypot(a-x,b-z)<.5)).toHaveLength(1)
  }
})

test('the west window looks out on the same ten bike hoops as the exterior', () => {
  const {racks} = patioGeometry()
  expect(racks).toHaveLength(10)
  for (let i=0; i<10; i++) {
    const [x,z] = fromCampus(36.25+i*.92,-290.2)
    expect(racks.some(([u,v]) => Math.hypot(x-u,z-v)<.01)).toBe(true)
  }
})
