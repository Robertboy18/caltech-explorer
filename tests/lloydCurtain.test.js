import { describe, expect, it, vi } from 'vitest'
import { lloyd } from '../src/world/houses/houseRooms'

// Stub the helpers so the layout can be checked without a canvas.
vi.mock('../src/interiors/roomFurniture', async load => ({
  ...(await load()),
  table: vi.fn(),
  foosball: vi.fn(),
  chair: vi.fn(),
  bench: vi.fn(),
  chandelier: vi.fn(),
}))
vi.mock('../src/interiors/roomKit', () => ({ painted: vi.fn() }))
vi.mock('../src/world/houses/northPorch', () => ({ pageLandings: {} }))
vi.mock('../src/interiors/roomDetails', () => ({
  gardenWindow: vi.fn(),
  sides: [-1, 1],
  bronze: '',
  cream: '',
  walnut: '',
  steel: '',
  coffer: vi.fn(),
  circle: vi.fn(),
}))

// Room size is chosen to suit the surveyed wall at x = -4.69.
const room = { w: 4.75, d: 5.6, h: 3.2 }
const wall = -4.69

function drums() {
  const drum = vi.fn()
  const part = { solid() {}, box() {}, rounded() {}, drum() {} }
  lloyd({ ...room, ...part, drum, panel() {}, fixture: () => part, random: () => 0.5 })
  return drum.mock.calls.map(([x, y, z, sx, sy, sz]) => ({ x, y, z, sx, sy, sz }))
}

describe('Lloyd side curtain', () => {
  const pleats = drums()
    .filter((p) => p.x < -4.4 && p.sz === 0.21)
    .sort((a, b) => a.z - b.z)

  it('runs from the back corner to about z = -2.6 at the back curtain pitch', () => {
    expect(pleats).toHaveLength(20)
    expect(pleats[0].z).toBeCloseTo(-5.4)
    expect(pleats.at(-1).z).toBeCloseTo(-2.607)
    for (let i = 1; i < pleats.length; i++) expect(pleats[i].z - pleats[i - 1].z).toBeCloseTo(0.147)
  })

  it('is full height and stays within 0.22 m of the wall', () => {
    expect(pleats.length).toBeGreaterThan(0)
    for (const p of pleats) {
      expect(p.sy).toBe(room.h)
      expect(p.y).toBe(room.h / 2)
      expect(p.x - p.sx / 2).toBeGreaterThanOrEqual(wall)
      expect(p.x + p.sx / 2).toBeLessThanOrEqual(wall + 0.22)
    }
  })
})
