import { describe, expect, it } from 'vitest'
import * as T from 'three'
import { PAGE_AWNING, pageAwning, pageAwningY } from '../src/world/page/pageAwning'

const X = 176.66

// World bounds of each box, using the same rotation order as Batch.shape.
function draw() {
  const boxes = []
  const b = {
    box(x, y, z, w, h, d, color, yaw = 0, roll = 0, pitch = 0) {
      const at = new T.Vector3(x, y, z)
      const turn = new T.Euler(pitch, yaw, roll, 'YXZ')
      const bounds = new T.Box3()
      for (const u of [-w, w])
        for (const v of [-h, h])
          for (const s of [-d, d])
            bounds.expandByPoint(new T.Vector3(u / 2, v / 2, s / 2).applyEuler(turn).add(at))
      boxes.push({ x, y, z, w, h, d, color, pitch, bounds })
    },
  }
  pageAwning(b, X)
  return boxes
}
const boxes = draw()
const size = PAGE_AWNING
const board = boxes.find((v) => v.w === size.width && v.pitch)
const ribs = boxes.filter((v) => v.w === size.ribWidth)

describe('Page courtyard awning', () => {
  it('spans its world width and depth', () => {
    expect(size.width).toBe(3.19)
    expect(board.x).toBe(X)
    expect(board.bounds.min.z).toBeCloseTo(58.88, 1)
    expect(board.bounds.max.z).toBeCloseTo(60.5, 1)
    expect(Math.min(...boxes.map((v) => v.bounds.min.z))).toBeGreaterThan(58.86)
  })

  it('slopes down away from the wall with head room', () => {
    expect(pageAwningY(58.88)).toBeCloseTo(2.48)
    expect(pageAwningY(60.5)).toBeCloseTo(2.05)
    expect(board.pitch).toBeGreaterThan(0)
    expect(board.y).toBeCloseTo(pageAwningY(board.z))
    const front = boxes.filter((v) => v.bounds.max.z > 60)
    expect(Math.min(...front.map((v) => v.bounds.min.y)) - size.grade).toBeGreaterThan(2.35)
  })

  it('raises fifteen ribs proud of the board, one on centre', () => {
    expect(ribs).toHaveLength(15)
    expect(ribs.some((v) => v.x === X)).toBe(true)
    for (const rib of ribs) {
      expect(rib.pitch).toBe(board.pitch)
      expect(rib.y - pageAwningY(rib.z)).toBeGreaterThan(board.h / 2)
      expect(Math.abs(rib.x - X)).toBeLessThan(size.width / 2)
    }
  })

  it('centres two leaves on a sill at landing grade', () => {
    const leaves = boxes.filter((v) => v.color === '#415c6b')
    expect(leaves).toHaveLength(2)
    expect((leaves[0].x + leaves[1].x) / 2).toBeCloseTo(X)
    expect(leaves[0].w).toBe(leaves[1].w)
    const door = boxes.filter((v) => !v.pitch && v.bounds.max.z < 59.2)
    expect(Math.min(...door.map((v) => v.bounds.min.y))).toBeCloseTo(-0.45)
    // No deep glazing that would read as a tunnel.
    for (const leaf of leaves) expect(leaf.d).toBeLessThan(0.02)
  })
})
