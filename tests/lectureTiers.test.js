import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as T from 'three'
import { campusRoom } from '../src/interiors/campusRooms'
import { lectureBend, lectureHeight, lectureTiers } from '../src/world/lectures/lectureTiers'
import { stubRoomCanvas } from './roomCanvas'

const built = vi.hoisted(() => ({ boxes: [], deck: undefined }))

// Record the real geometry as the room is built, before the kit batches it.
vi.mock('../src/interiors/roomKit', async (original) => {
  const actual = await original()
  return {
    ...actual,
    roomKit(...args) {
      const kit = actual.roomKit(...args)
      return {
        ...kit,
        box(...box) {
          built.boxes.push(box)
          return kit.box(...box)
        },
        finish(assembly, ...rest) {
          built.deck = assembly.getObjectByName('Institute · curved risers')?.geometry.clone()
          return kit.finish(assembly, ...rest)
        },
      }
    },
  }
})

// Heights of the original halls at the stage, the middle and the back landing.
const surveyed = [
  ['046', 0, 0.652, 1.304],
  ['072', 0, 1.42, 2.84],
  ['074', 0, 0.985, 1.97],
  ['076', 0, 1.06, 2.385],
  ['077', 0, 1.404, 2.808],
  ['096', 0, 0.316, 0.711],
]

function renderedHeight(x, z) {
  if (built.deck) {
    const deck = new T.Mesh(built.deck, new T.MeshBasicMaterial({ side: T.DoubleSide }))
    const down = new T.Raycaster(new T.Vector3(x, 10, z), new T.Vector3(0, -1, 0))
    return down.intersectObject(deck)[0]?.point.y ?? 0
  }
  // Treads are the deep boxes that span the hall and stand on its floor.
  const tops = built.boxes
    .filter(
      ([cx, y, cz, wide, tall, deep]) =>
        cx === 0 && y === tall / 2 && wide > 11 && deep > 0.5 && Math.abs(z - cz) <= deep / 2,
    )
    .map(([, y, , , tall]) => y + tall / 2)
  return Math.max(0, ...tops)
}

beforeAll(stubRoomCanvas)
afterAll(() => vi.unstubAllGlobals())
beforeEach(() => {
  built.boxes = []
  built.deck = undefined
})

describe('lecture hall tiers', () => {
  it.each(surveyed)('keeps the original heights in %s', (code, stage, middle, back) => {
    expect(lectureHeight(code, 0, -5.5)).toBeCloseTo(stage, 10)
    expect(lectureHeight(code, 0, 0)).toBeCloseTo(middle, 10)
    expect(lectureHeight(code, 0, 6.5)).toBeCloseTo(back, 10)
  })

  it('wraps only the Institute rows toward the lecturer', () => {
    for (const x of [-8, 8]) expect(lectureHeight('074', x, 0)).toBeCloseTo(1.182, 10)
    for (const [code] of surveyed.filter(([code]) => code !== '074'))
      expect(lectureHeight(code, 5, 0)).toBe(lectureHeight(code, 0, 0))
  })

  it.each(surveyed)('matches the rendered floor and eye height in %s', (code) => {
    const room = campusRoom(code)
    const { first, count, pitch } = lectureTiers[code]
    expect(Boolean(built.deck)).toBe(code === '074')
    // Both edges and the middle of every tread, from the stage to the landing.
    for (let row = -1; row <= count; row++)
      for (const part of [0.02, 0.5, 0.98])
        for (const x of [-5.3, -0.6, 0.1, 0.6, 5.3]) {
          const z = first + (row + part) * pitch - lectureBend(code, x)
          const height = lectureHeight(code, x, z)
          expect(renderedHeight(x, z), `${code} at ${x}, ${z}`).toBeCloseTo(height, 5)
          expect(room.eyeHeight(x, z)).toBe(height + 1.66)
        }
    room.dispose()
  })
})
