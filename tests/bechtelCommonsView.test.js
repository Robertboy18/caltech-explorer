import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Raycaster, ShaderLib, Vector3 } from 'three'
import { bechtelSpaces } from '../src/world/bechtel/bechtelRooms'
import { daylight } from '../src/world/bechtel/bechtelFixtures'
import { roomKit } from '../src/interiors/roomKit'
import { campusRoom } from '../src/interiors/campusRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

test.each([[1, 2], [2, 3], [3, 2]])('floor %i looks into a shared court above grade through tall screens', (level, count) => {
  const [, w, d, h, build] = bechtelSpaces[level]
  const kit = { ...roomKit(14), w, d, h, code: '014', dayPanes: [] }
  let dispose
  try {
    build(kit)
    expect(kit.dayPanes).toHaveLength(count)
    const maps = new Set(kit.dayPanes.map(p => p.material.map))
    expect(maps.size).toBe(1)
    dispose = vi.spyOn([...maps][0], 'dispose')
    for (const panel of kit.dayPanes) {
      expect(panel.position.y + panel.geometry.parameters.height / 2).toBeGreaterThan(2.78)
      const shader = { ...ShaderLib.basic, uniforms: {} }
      panel.material.onBeforeCompile(shader)
      expect(shader.vertexShader).toContain('cameraPosition')
      expect(shader.uniforms.courtRise.value).toBeCloseTo((level - 1) * 3.34)
      expect(shader.uniforms.courtDepth.value).toBeGreaterThan(12)
      expect(shader.fragmentShader).toContain('depthToWalk')
      expect(panel.position.z + d).toBeLessThan(.061)
    }
  } finally {
    kit.dispose()
  }
  expect(dispose).toHaveBeenCalledOnce()
})

test('a bay offset in the fixture keeps its view inside the frame', () => {
  const kit = { ...roomKit(14), h: 3.08, dayPanes: [] }
  try {
    daylight(kit)(kit.fixture(-3.25, -2, 0), 1.75, 2, .11)
    expect(kit.dayPanes[0].position.x).toBeCloseTo(-1.5)
  } finally {
    kit.dispose()
  }
})

test('day and night use the same glass, without an opaque panel crossing the upper sash', () => {
  const room = campusRoom('014', 1)
  room.scene.updateMatrixWorld(true)
  const forward = (x, y) => new Raycaster(new Vector3(x, y, -5.73),
    new Vector3(0, 0, -1), 0, .32).intersectObject(room.scene)
  try {
    const panes = [-3.17, 3.17].map(x => {
      const hits = forward(x, 2.724)
      expect(hits[0].object.material.name).toBe('glass')
      const behind = hits.find(hit => !hit.object.material.transparent).object
      expect(behind.material.map?.isCanvasTexture).toBe(true)
      expect(behind.isInstancedMesh).toBeFalsy()
      return behind
    })
    room.light(.97, false)
    const noon = panes[0].material.color.r
    room.light(0, true)
    expect(panes[1].material.color.r).toBeLessThan(noon * .2)
    expect(panes[1].material.map).toBe(panes[0].material.map)
  } finally {
    room.dispose()
  }
})
