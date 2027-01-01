import { afterEach, expect, test, vi } from 'vitest'
import { Matrix4, Vector3 } from 'three'
import { stubRoomCanvas } from './roomCanvas'
import { fairchildRoom } from '../src/world/fairchild/fairchildRoom'
import { libraryEntry, libraryExit, libraryOrigin, transferAt } from '../src/world/fairchild/fairchildPlan'
import { libraryWalk, libraryRail } from '../src/world/fairchild/libraryWalk'
import { stepIndex } from '../src/gameplay/stairs'
import { isBulb } from '../src/engine/lighting'

afterEach(() => vi.unstubAllGlobals())

function terrace() {
  const deck = stepIndex(), slabs = [], boxes = []
  libraryWalk({
    box: (...args) => boxes.push(args),
    tread(...args) {
      slabs.push(args)
      deck.add(...args)
    },
    fine: draw => draw(),
    quad() {},
  }, () => -0.65)
  return { deck, slabs, boxes }
}

test('the red east landing meets both pale walks flush and the mat clears the door piers', () => {
  const { deck, slabs, boxes } = terrace()
  const { z } = libraryOrigin
  const landing = slabs.find(a => Math.abs(a[2] - z) < a[5] / 2)
  expect(landing[6]).not.toBe('#d7ccba')
  expect(slabs.filter(a => a[6] === '#d7ccba')).toHaveLength(2)
  const mat = boxes.find(a => a[2] === z && a[4] < 0.02 && a[3] > 1 && a[5] > 2)
  expect(mat).toBeDefined()
  expect(mat[1] + mat[4] / 2).toBeGreaterThan(-0.65)
  expect(mat[1] + mat[4] / 2).toBeLessThan(-0.63)
  expect(mat[5] / 2).toBeLessThan(1.535 - 0.417 / 2)
  expect(libraryEntry({ x: mat[0], z })).toBe('main')
  for (const [, , middle, , , depth] of slabs) {
    for (const d of [-depth / 2, 0, depth / 2]) {
      for (const x of [53.4, mat[0], 55.1, 57.04]) {
        expect(deck.height(x, middle + d, -3)).toBeCloseTo(-0.65)
      }
    }
  }
})

test('the inward-facing lamps follow the rail without encroaching on the east walk', () => {
  const { boxes } = terrace()
  const lamps = boxes.filter(a => isBulb(a[6]))
  expect(lamps.length).toBeGreaterThanOrEqual(3)
  for (const [x, , z] of lamps) {
    expect(x).toBeLessThan(57.5)
    expect(libraryRail(x, z, 0, 0)).toBe(true)
    expect(libraryRail(56.9, z, 0, 0.23)).toBe(false)
  }
  // The rail remains visible when the lower floor hides the building
  // shell. Its curb must not hang down into the basement window bays.
  for (const [x, y, z, , h] of boxes) {
    if (x === 57.5 && z > 28 && z < 50.5)
      expect(y - h / 2).toBeGreaterThanOrEqual(-0.65 - 0.61)
  }
})

test('door markers stay on the glass and the trailing planter stays behind the stair transfer', () => {
  stubRoomCanvas()
  const room = fairchildRoom(1)
  try {
    const positions = name => {
      const mesh = room.scene.getObjectByName(name)
      const matrix = new Matrix4()
      return Array.from({ length: mesh?.count ?? 0 }, (_, i) => {
        mesh.getMatrixAt(i, matrix)
        return new Vector3().setFromMatrixPosition(matrix)
      })
    }
    for (const side of [-1, 1]) {
      const decals = positions('drum matte').filter(p => p.x * side > 7.4 && p.y > 1.2 && Math.abs(p.z) < 1)
      expect(decals).toHaveLength(2)
      expect(decals[0].z).toBeCloseTo(-decals[1].z)
      expect(room.blocked(side * 7, 0)).toBe(false)
      expect(libraryExit({ x: side * 7, z: 0 })).toBeDefined()
    }
    const pot = positions('drum matte').find(p => p.z > 4.51 && p.z < 6 && Math.abs(p.x) < 0.8)
    expect(pot).toBeDefined()
    expect(room.blocked(pot.x, pot.z)).toBe(true)
    expect(room.blocked(pot.x, 4.1)).toBe(false)
    expect(transferAt(1, { x: pot.x, z: 4.1 })).toBe('stairs')
  } finally {
    room.dispose()
  }
})
