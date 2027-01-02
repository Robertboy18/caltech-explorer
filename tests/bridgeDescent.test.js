import { test, expect } from 'vitest'
import { grid, steps, walk, survey } from './terrainFixture'
import { staticBlock, arrivalBlock, ground } from '../rooms/playfield'

const z = 146.59
const byRail = (x, z) => steps.solids.hits(x, z, 0.04, walk(x, z) + 0.08, walk(x, z) + 1.71)
test('the service lane stays below the Bridge court and ties into both ends without new cross-campus rows', () => {
  expect(walk(-114.12, z)).toBeCloseTo(-0.02, 2)
  expect(walk(-109.7, z)).toBeCloseTo(-0.894, 2)
  for (const x of [-114.43, -112.32]) expect(grid.xs).not.toContain(Math.fround(x))
  for (const x of [-111.7, -109.68, -107.69]) {
    for (let v = 129; v < 165; v += 0.1)
      expect(Math.abs(walk(x, v + 0.1) - walk(x, v))).toBeLessThan(0.0175)
  }
  for (const v of [129, 165])
    for (const x of [-116, -113, -110, -107, -104])
      expect(grid.elevation(x, v)).toBeCloseTo(survey(x, v, false), 5)
})
test('six small rises carry a bike between the two narrow rails', () => {
  for (const offset of [-0.55, 0, 0.55]) {
    const v = z + offset
    let jumps = 0,
      last = walk(-114.37, v)
    for (let x = -114.35; x < -111.87; x += 0.02) {
      const y = walk(x, v)
      const drop = last - y
      if (drop > 0.05) jumps++
      expect(drop).toBeLessThan(0.17)
      expect(drop).toBeGreaterThan(-0.01)
      expect(byRail(x, v)).toBe(false)
      last = y
    }
    expect(jumps).toBe(6)
  }
  for (const s of [-1, 1])
    for (const x of [-114.28, -113.14, -112.23]) {
      expect(byRail(x, z + s * 1.025)).toBe(true)
      expect(byRail(x, z + s * 1.175)).toBe(true)
    }
})
test('the Bridge flight has the same height and rails in private rooms', () => {
  for (let x = -114.4; x < -111.8; x += 0.125) {
    const p = (Math.floor(x * 8) + 0.5) / 8
    expect(Math.abs(ground(p, z) - walk(p, z))).toBeLessThan(0.028)
  }
  for (const blocked of [staticBlock, arrivalBlock, (x, z) => arrivalBlock(x, z, true)]) {
    for (const s of [1, -1]) expect(blocked(-113.23, z + s * 1.025)).toBe(true)
    for (let x = -117; x < -107.8; x += 0.1) expect(blocked(x, z)).toBe(false)
  }
})

test('Bridge service lane keeps a red curb below the windows', () => {
  for (const z of [131.6, 136.5, 143.8, 151.7, 160.1, 165.81]) {
    const h = walk(-106.939, z) - grid.elevation(-106.939, z)
    expect(h).toBeGreaterThan(0.125)
    expect(h).toBeLessThan(0.234)
    expect(walk(-107.4, z)).toBeCloseTo(grid.elevation(-107.4, z), 5)
  }
})

test('the sloped red curb stays joined at every change of pitch', async () => {
  const { Batch } = await import('../src/engine/build')
  const { stepIndex } = await import('../src/gameplay/stairs')
  const { bridgeDescent } = await import('../src/world/bridge/bridgeLane')
  const { Raycaster, Vector3 } = await import('three')
  const b = new Batch(stepIndex(), [])
  bridgeDescent(b, grid.elevation)
  const mesh = b.mesh()
  const ray = new Raycaster()
  for (const joint of [129, 132, 135, 138, 141, 144, 150, 156, 162, 165])
    for (const z of [joint - 0.005, joint + 0.005]) {
      ray.set(new Vector3(-107, 6, z), new Vector3(0, -1, 0))
      const hit = ray.intersectObject(mesh)[0]
      expect(hit, 'curb at ' + z).toBeDefined()
      expect(hit.point.y).toBeCloseTo(walk(-107, z), 3)
    }
  mesh.geometry.dispose()
})
