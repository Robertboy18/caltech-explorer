import { test, expect } from 'vitest'
import { hallBarrier } from '../src/world/hall/hallArcades'
import { flightBlock, staticBlock, nearDetail } from '../rooms/playfield'
import { packPose } from '../src/together/protocol'
import { hallSteps } from '../src/world/hall/hallSteps'
import { grid, walk } from './terrainFixture'

const pose = (x, z, y) => packPose({ x, z, y, yaw: 0, pitch: 0, room: '', mode: 1 })
test('the piers continue to their outside faces, past the last arch centre', () => {
  for (const [x, z] of [
    [3.55, 124.1],
    [6.1, 59.62],
  ]) {
    expect(hallBarrier(x, z, 1.7, 0.23), x + '').toBe(true)
    expect(hallBarrier(x, z, 1.7, 0.23, 1.8, 3.17)).toBe(true)
    expect(flightBlock(pose(x, z, 2.8))).toBe(true)
  }
  expect(nearDetail(4.2, 124.2, 0)).toBeTruthy()
  expect(staticBlock(4.2, 124.2)).toBe(true)
})
test('packed flight stops at gallery spandrels and clears the caps and central walk', () => {
  for (const [x, z, cap] of [
    [5, 125.94, 5.385],
    [5.67, 57.975, 6.315],
    [-6.405, 125.94, 5.385],
    [-6.42, 57.9, 6.315],
  ]) {
    expect(flightBlock(pose(x, z, 2.75)), x + ' lower').toBe(false)
    expect(flightBlock(pose(x, z, 5.5)), x + ' soffit').toBe(true)
    expect(flightBlock(pose(x, z, cap + 0.963)), x + ' lip').toBe(true)
    expect(flightBlock(pose(x, z, cap + 1.01)), x + ' clear').toBe(false)
  }
  expect(flightBlock(pose(5, 125.94, 4.33))).toBe(true)
  expect(flightBlock(pose(5.67, 57.975, 4.61))).toBe(true)
})
test('Kellogg descends directly from the upper door to the east path', () => {
  expect(hallSteps[0]).toMatchObject({ foot: 13, head: 7, width: 3.3, z: 125.76 })
  expect(walk(6.7, 125.76)).toBeCloseTo(1.16, 2)
  for (let x = 13.5; x <= 20; x += 0.25) {
    expect(Math.abs(grid.elevation(x, 125.76) + 0.62)).toBeLessThan(0.11)
  }
})

test('the projecting half piers terminate each straight and returning gallery', () => {
  for (const [x, z] of [
    [-18.65, 59.7],
    [-46.4, 58.9],
    [-162.34, 110.7],
    [-142.02, 110.7],
    [-158, 127.7],
  ]) {
    expect(hallBarrier(x, z, 1.7, 0), [x, z] + '').toBe(true)
    expect(hallBarrier(x, z, 1.7, 0.23, 1.8, 3.17), [x, z] + '').toBe(true)
    expect(flightBlock(pose(x, z, 2.8)), [x, z] + '').toBe(true)
  }
})
test('the two corner soffits meet the return, with one final beam on Bridge', () => {
  for (const [x, z, y] of [
    [-102.5, 126, 5.22],
    [-102.5, 57, 5.36],
  ]) {
    expect(hallBarrier(x, z, 1.7, 0.23, y - 0.5, y)).toBe(true)
    expect(hallBarrier(x, z, 1.7, 0.23, y + 0.13, y + 0.8)).toBe(false)
    expect(flightBlock(pose(x, z, y - 0.2))).toBe(true)
  }
  expect(hallBarrier(-99.98, 126, 1.7, 0.23, 3.53, 4.9)).toBe(true)
  expect(hallBarrier(-100.8, 126, 1.7, 0.23, 3.53, 4.9)).toBe(false)
})
