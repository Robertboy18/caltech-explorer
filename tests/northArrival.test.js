import { afterEach, expect, test, vi } from 'vitest'
import { Matrix4, Vector3 } from 'three'
import { northPorch, pageDoorAt, pageLandings, stairZ } from '../src/world/houses/northPorch'
import { stepIndex } from '../src/gameplay/stairs'
import { campusRoom } from '../src/interiors/campusRooms'
import { stubRoomCanvas } from './roomCanvas'

afterEach(() => vi.unstubAllGlobals())

test('the small two-row panel faces the Page approach without entering the stair lane', () => {
  const steps = stepIndex()
  const faces = []
  northPorch({
    steps,
    tread: steps.add,
    cyl() {},
    fine: draw => draw(),
    box(x, y, z, w, h, d) {
      if (x > 199 && x < 199.11 && z < 83 && d < 0.1) faces.push({ x, y, z, w, d })
    },
  }, () => 0)
  expect(faces).toHaveLength(14)
  expect(new Set(faces.map(p => p.y)).size).toBe(2)
  expect(new Set(faces.map(p => p.z)).size).toBe(7)
  for (const { x, z, w, d } of faces) {
    expect(x + w / 2).toBeLessThan(199.1)
    expect(z + d / 2).toBeLessThan(stairZ - 2.83 / 2)
    expect(steps.solids.hits(199.25, z, 0.23, 0, 1.8)).toBe(false)
  }
  for (let i = 0; i < 6; i++) {
    expect(steps.height(199.2 - i * 0.4, stairZ, 0)).toBeCloseTo(0.15 * (1 + i))
  }
  expect(pageDoorAt(pageLandings.porch)).toBe('porch')
})

test('the Lloyd saucer light and its recessed row clear the walking space beside the pool table', () => {
  stubRoomCanvas()
  const room = campusRoom('054')
  try {
    const disks = room.scene.getObjectByName('drum light')
    const m = new Matrix4()
    const lights = Array.from({ length: disks?.count ?? 0 }, (_, i) => {
      disks.getMatrixAt(i, m)
      return new Vector3().setFromMatrixPosition(m)
    })
    const pendant = lights.find(p => p.y < 3.1 && p.z > -1)
    expect(pendant).toBeDefined()
    expect(pendant.y).toBeGreaterThan(2.6)
    expect(lights.filter(p => p.y > 3.4).length).toBeGreaterThanOrEqual(4)
    expect(room.blocked(pendant.x, pendant.z)).toBe(false)
    expect(room.blocked(room.spawn.x, room.spawn.z)).toBe(false)
    expect(room.blocked(0, -2.93)).toBe(true)
    for (let z = 0; z < room.exit; z += 0.2) expect(room.blocked(0, z)).toBe(false)
    room.light(0, true)
    room.light(1, false)
  } finally {
    room.dispose()
  }
})
