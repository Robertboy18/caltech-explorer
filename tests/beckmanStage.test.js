import { expect, test } from 'vitest'
import { move } from '../src/gameplay/geo'
import {
  orchestra,
  balcony,
  stage,
  seatPoint,
  seatBlocks,
  heightAt,
  aislePoint,
} from '../src/world/beckman/beckmanPlan'
import { auditoriumShell } from '../src/world/beckman/beckmanStage'

test('the official Beckman layout retains the four aisles, rear right opening and audio console', () => {
  const count = (rows) => rows.reduce((s, row) => s + row.blocks.reduce((n, b) => n + b.n, 0), 0)
  expect(count(orchestra)).toBe(836)
  expect(count(balcony)).toBe(300)
  expect(orchestra).toHaveLength(22)
  expect(balcony).toHaveLength(7)
  expect(orchestra.at(-1).blocks.map((b) => b.n)).toEqual([0, 13, 13, 0, 0])
  expect(balcony.at(-1).blocks[2].n).toBe(8)
  expect(stage.height).toBeCloseTo(0.4064, 5)
  expect(stage.width).toBeCloseTo(13.1064, 5)
  expect(stage.projector - stage.screen).toBeCloseTo(18.288, 5)
  expect(stage.booth - stage.screen).toBeCloseTo(27.432, 5)
})

test('the audience can follow each aisle all the way to the stage without walking through seats', () => {
  for (const row of orchestra) {
    for (const block of row.blocks)
      for (let i = 0; i < block.n; i++) {
        const [x, z] = seatPoint(row, block.start + (i + 0.5) * row.spacing)
        expect(Math.abs(x)).toBeLessThan(15.9)
        expect(seatBlocks(x, z), row.name).toBe(true)
        expect(heightAt(x, z)).toBeCloseTo(row.y, 4)
      }
  }
  for (let aisle = 0; aisle < 4; aisle++) {
    const [x, z] = aislePoint(orchestra.at(-1), aisle)
    const p = { x, z: z + 1.4 }
    for (const row of orchestra.toReversed()) {
      const [u, v] = aislePoint(row, aisle)
      move(p, u - p.x, v - p.z, seatBlocks)
      expect(p.x, row.name + ' aisle ' + aisle).toBeCloseTo(u, 3)
      expect(p.z, row.name + ' aisle ' + aisle).toBeCloseTo(v, 3)
    }
  }
})

test('the continuous gold canopy uses fewer than a third of the former 10368 triangles', () => {
  const { canopy, gallery } = auditoriumShell()
  expect(canopy.index.count / 3).toBeLessThan(3456)
  for (const geometry of [canopy, gallery]) {
    expect(geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
    expect(geometry.attributes.color.count).toEqual(geometry.attributes.position.count)
    geometry.dispose()
  }
})
