import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { Group, Matrix4, Color, Quaternion, Vector3 } from 'three'
import { brown } from '../src/world/athletics/brownGym'
import { roomKit } from '../src/interiors/roomKit'
import { stubRoomCanvas } from './roomCanvas'

// Room bounds assumed for this check. The end wall is at z = -15.
const w = 12, d = 15, h = 10
const orange = 'ce4d20'

describe('Brown Gym climbing end', () => {
  let k, room, boxes

  beforeAll(() => {
    stubRoomCanvas()
    k = Object.assign(roomKit(7), { w, d, h })
    room = brown(k)
    const target = new Group()
    k.finish(target)
    boxes = target.children
      .filter(mesh => mesh.name.startsWith('box '))
      .flatMap(mesh => Array.from({ length: mesh.count }, (_, i) => {
        const matrix = new Matrix4(), color = new Color()
        const position = new Vector3(), size = new Vector3()
        mesh.getMatrixAt(i, matrix)
        mesh.getColorAt(i, color)
        matrix.decompose(position, new Quaternion(), size)
        return { position, size, color }
      }))
  })

  afterAll(() => {
    k.dispose()
    vi.unstubAllGlobals()
  })

  const near = (x, z) => boxes.filter(({ position }) =>
    Math.abs(position.x - x) < 1.15 && Math.abs(position.z - z) < .25)
  const leaves = list => list.filter(({ color, size }) =>
    color.getHexString() === orange && size.y > 2)

  it.each([3.1, 8])('places an orange double door with dark vision insets at x %s', x => {
    const door = near(x, -d)
    const insets = door.filter(({ color, size }) =>
      color.r + color.g + color.b < .15 && size.x < .4 && size.y > .4 && size.y < 1)
    expect(leaves(door)).toHaveLength(2)
    expect(insets).toHaveLength(2)
    for (const { position, size } of insets)
      expect(position.z + size.z / 2).toBeGreaterThan(
        leaves(door)[0].position.z + leaves(door)[0].size.z / 2)
    // Nothing shares the wall plane or passes behind it.
    for (const { position, size } of door)
      expect(position.z - size.z / 2).toBeGreaterThan(-d)
  })

  it('wraps a lower orange return round the +x corner toward the x 8 door', () => {
    const panel = boxes.find(({ position, size, color }) =>
      color.getHexString() === orange && position.z < -d + .2 && position.x > 9 && size.x > 1)
    expect(panel).toBeDefined()
    const { position, size } = panel
    expect(position.x - size.x / 2).toBeGreaterThan(9.15)
    expect(position.x + size.x / 2).toBeCloseTo(w - .097, 3)
    expect(position.z - size.z / 2).toBeGreaterThan(-d)
    expect(position.y + size.y / 2).toBeLessThan(4)
  })

  it('keeps the +z exit, the arrival pose and a clear aisle', () => {
    expect(room.customDoor).toBe(true)
    expect(room.spawn).toEqual({ x: -2.9, z: 11.52, yaw: .21, pitch: .16 })
    expect(leaves(near(0, d))).toHaveLength(2)
    for (const x of [3.1, 8]) expect(k.blocked(x, -d + 1)).toBe(false)
  })
})
