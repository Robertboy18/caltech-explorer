import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { grid } from './terrainFixture'

// On a short wing, the camera itself can be clear while the lower
// collision probe still intersects the parapet allowance.
test.each([
  ['051', 115, 27, 10.4],
  ['001', -110, 420, 5],
])(
  'the restored lower probe clears the %s wing without jumping to the main roof',
  (code, x, z, alt) => {
    const b = structuredClone(data.buildings.find((b) => b.code === code))
    const g = grid.elevation
    placeBuilding(b, g)
    const at = buildingIndex([b]),
      y = g(x, z) + alt
    expect(at(x, z, y)).toBeUndefined()
    expect(at(x, z, y - 1)).toBe(b)
    const height = settledAltitude(at, g, { x, z, alt })
    expect(height).toBeGreaterThan(alt)
    expect(g(x, z) + height).toBeLessThan(b.top)
    expect(flightBlocked(at, () => false, g, x, z, g(x, z) + height)).toBeFalsy()
    expect(settledAltitude(at, g, { x, z, alt: height })).toBeCloseTo(height, 6)
  },
)
