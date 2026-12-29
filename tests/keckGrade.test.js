import { expect, test } from 'vitest'
import { grid, walk } from './terrainFixture'
import { benchSpots } from '../rooms/playfield'
test('Keck paving follows the measured east fall without riding up the planting beds', () => {
  const g = grid.elevation
  expect(g(56.38, -71.31)).toBeCloseTo(0.60555, 4)
  for (const [x, h] of [
    [59, 0.57],
    [61, 0.51],
    [63, 0.44],
    [65, 0.37],
    [67, 0.3],
  ]) {
    for (let z = -77; z <= -66; z += 0.125) {
      expect(Math.abs(g(x, z) - h)).toBeLessThan(0.06)
      expect(Math.abs(walk(x, z) - walk(x, z + 0.1))).toBeLessThan(0.008)
    }
    // The planting bed behind the coping is higher than the path.
    if (x < 66) expect(g(x, -79) - h).toBeGreaterThan(0.3)
  }
})
test('the two Keck benches are present in the shared seat map', () => {
  const local = benchSpots.filter(([x, z]) => x > 58 && x < 66 && z > -77 && z < -75)
  expect(local).toHaveLength(2)
  for (const [x, z, y] of local) expect(y - walk(x, z)).toBeCloseTo(0.456, 3)
})
