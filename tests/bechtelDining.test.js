import { readFileSync } from 'node:fs'
import { fromCampus } from '../src/world/bechtel/pavilionPlan'
import { Raycaster, Vector3, Matrix4 } from 'three'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { campusRoom } from '../src/interiors/campusRooms'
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
  const trunks = [], racks = [], steps = [], sofas = [], tops = [], north = []
  const matrix = new Matrix4()
  try {
    room.scene.traverse(mesh => {
      if (!mesh.isInstancedMesh || !mesh.geometry.isBufferGeometry) return
      for (let i=0; i<mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const {x, y, z} = new Vector3().setFromMatrixPosition(matrix)
        const size = new Vector3().setFromMatrixScale(matrix)
        if (Math.hypot(x,z) < 10) continue
        if (size.y > 10.6 && size.x > 2 && size.x < 5 && size.z < .16) north.push([x,z])
        if (Math.abs(size.x-.29)<.001 && Math.abs(size.z-1.38)<.001 && size.y<.2) steps.push([x,z])
        if (Math.abs(size.x-1.79)<.001 && Math.abs(size.z-.75)<.001) sofas.push([x,z])
        if (Math.abs(size.x-.89)<.001 && Math.abs(size.z-.89)<.001) tops.push([x,z])
        if (Math.abs(size.x-.138)<.001 && size.y>1.2 && Math.abs(size.z-.138)<.001)
          trunks.push([x,z])
        if (Math.abs(size.z-1.22)<.001 && Math.abs(y-.70)<.001 && size.x<.06)
          racks.push([x,z])
      }
    })
    return {trunks, racks, steps, sofas, tops, north}
  } finally {
    room.dispose()
  }
}

test('the west run and garden furniture stay in place when entering the hall', () => {
  const {steps, sofas, tops} = patioGeometry()
  expect(steps).toHaveLength(24)
  for (const [x,z] of [fromCampus(51.0975,-289.8),fromCampus(47.9625,-289.8),fromCampus(51.0975,-288.42),fromCampus(47.9625,-288.42)])
    expect(steps.some(([u,v])=>Math.hypot(x-u,z-v)<.01)).toBe(true)
  expect(sofas).toHaveLength(2)
  expect(tops).toHaveLength(2)
  for (const [parts, x, zs] of [[sofas,11.42,[2.48,5.48]], [tops,11.43,[-4.35,-.87]]])
    for (const z of zs) expect(parts.some(([u,v])=>Math.hypot(x-u,z-v)<.01)).toBe(true)
})

test('one tree occupies each entrance planting spot from both sides of the glass', () => {
  const {trunks} = patioGeometry()
  for (const at of [[65.91,-273.19],[67.06,-269.1]]) {
    const [x,z] = fromCampus(...at)
    expect(trunks.filter(([a,b]) => Math.hypot(a-x,b-z)<.5)).toHaveLength(1)
  }
})

test('the west window looks out on the same ten bike hoops as the exterior', () => {
  const {racks} = patioGeometry()
  expect(racks).toHaveLength(10)
  for (let i=0; i<10; i++) {
    const [x,z] = fromCampus(47.14+i*.93,-293.37)
    expect(racks.some(([u,v]) => Math.hypot(x-u,z-v)<.01)).toBe(true)
  }
})

test('the central lounges remain visible in the two banks of windows across the lawn', () => {
  const {north} = patioGeometry()
  expect(north).toHaveLength(10)
  for (const [x,z] of [fromCampus(58.3,-318.73),fromCampus(87.6,-324.59)])
    expect(north.some(([u,v]) => Math.hypot(x-u,z-v)<.35)).toBe(true)
})

test('the glazed north link closes the sight line between the two residence wings', () => {
  const room = campusRoom('014', 0)
  try {
    room.scene.updateMatrixWorld()
    const [x, z] = fromCampus(73.135, -325.1)
    const ray = new Raycaster(new Vector3(0, 5.2, z), new Vector3(1, 0, 0))
    const link = ray.intersectObject(room.scene).filter(hit =>
      !hit.object.material.transparent && Math.abs(hit.point.x - x) < .45)
    expect(link.length).toBeGreaterThan(0)
  } finally {
    room.dispose()
  }
})

test('the three window walls share one reflection of the pendant runs', () => {
  const room = campusRoom('014', 0)
  try {
    const glass = []
    room.scene.traverse(mesh => {
      const mat = mesh.material
      if (mat?.transparent && mat.depthWrite === false && mat.map && mesh.geometry?.isBufferGeometry &&
          mesh.geometry.type === 'PlaneGeometry' && mesh.geometry.parameters.width > 8)
        glass.push(mat)
    })
    expect(glass).toHaveLength(3)
    expect(new Set(glass.map(mat => mat.map)).size).toBe(1)
    for (const material of glass) {
      const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <map_fragment>' }
      material.onBeforeCompile(shader)
      expect(shader.fragmentShader).toContain('reflect(')
      expect(shader.fragmentShader).toContain('cameraPosition')
      // A visitor by the east wall can see the furthest strip at a
      // grazing angle. Unfold the line across the west glazing, z=-10.
      const rise = 4.7 - .911 - 1.66
      const rayY = rise / Math.hypot(rise, 8.72 + 20 + 7.5)
      const fade = /smoothstep\(([^,]+),([^,]+),reflected\.y\)/.exec(shader.fragmentShader)
      expect(Number(fade[1])).toBeGreaterThanOrEqual(0)
      expect(Number(fade[2])).toBeLessThan(rayY)
    }
  } finally {
    room.dispose()
  }
})

test('trees across the north paths stay in the same beds when seen from dining', () => {
  const {trunks} = patioGeometry()
  for (const at of [[40.26,-312.48],[56.9,-315],[64.88,-314.7],[83.9,-319.75],[95.87,-321.16]]) {
    const [x,z] = fromCampus(...at)
    expect(trunks.filter(([a,b]) => Math.hypot(a-x,b-z)<.3), at.join()).toHaveLength(1)
  }
})
