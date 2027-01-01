import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flemingLights } from '../src/world/fleming/flemingDining'
import { fleming } from '../src/world/houses/houseRooms'
import { gardenWindow, walnut } from '../src/interiors/roomDetails'
import { roomKit } from '../src/interiors/roomKit'
import { stubRoomCanvas } from './roomCanvas'

vi.mock('../src/interiors/roomDetails', async (importOriginal) => {
  const original = await importOriginal()
  return { ...original, gardenWindow: vi.fn(original.gardenWindow) }
})

const size = { w: 5.9, d: 11.2, h: 5.7 }
const openings = [-8.42, -4.21, 0, 4.21, 8.42]

describe('Fleming tall windows', () => {
  let box, drum, oval

  beforeEach(() => {
    stubRoomCanvas()
    const kit = roomKit(57)
    box = vi.fn(kit.box)
    drum = vi.fn(kit.drum)
    oval = vi.fn(kit.oval)
    fleming({ ...kit, ...size, dayPanes: [], code: '057', box, drum, oval })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('glazes ten bays down to a low sill', () => {
    const windows = vi.mocked(gardenWindow).mock.calls
    expect(windows).toHaveLength(10)
    for (const call of windows) expect(call.slice(5, 7)).toEqual([0.08, 4.21])
    for (const y of [1, 3.4])
      expect(box.mock.calls.filter((c) => c[1] === y && c[5] === 2.44)).toHaveLength(10)
  })

  it('keeps the walnut wainscot clear of every opening', () => {
    const wainscot = box.mock.calls.filter(
      (c) => c[6] === walnut && Math.abs(c[0]) === size.w - 0.05,
    )
    expect(wainscot.length).toBeGreaterThan(0)
    for (const [, , z, , , length] of wainscot) {
      expect(length).toBeGreaterThan(0)
      for (const center of openings)
        expect(Math.abs(z - center)).toBeGreaterThanOrEqual(1.22 + length / 2 - 1e-9)
    }
  })

  it('hangs a ball-ended rod above each pair of curtains', () => {
    const rods = drum.mock.calls.filter((c) => c[1] === 4.48 && c[3] === 0.035)
    expect(rods).toHaveLength(10)
    expect(oval.mock.calls.filter((c) => c[1] === 4.48 && c[3] === 0.08)).toHaveLength(20)
  })
})

describe('Fleming high fittings', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('sets a raised ivory block letter into the upper left and caps the end wainscot', () => {
    stubRoomCanvas()
    const kit = roomKit(57),
      box = vi.fn(kit.box)
    fleming({ ...kit, ...size, dayPanes: [], code: '057', box })
    const parts = box.mock.calls.filter(([x, y, z]) => x < -3 && y > 2.8 && y < 5.2 && z < -10.95)
    expect(parts.length).toBeGreaterThanOrEqual(5)
    const connected = new Set([parts[0]])
    for (const a of connected)
      for (const b of parts) {
        if (a === b) continue
        const dx = Math.abs(a[0] - b[0]) - (a[3] + b[3]) / 2
        const dy = Math.abs(a[1] - b[1]) - (a[4] + b[4]) / 2
        expect(Math.max(dx, dy)).toBeGreaterThanOrEqual(-1e-6)
        if (Math.max(dx, dy) < 1e-6 && Math.min(dx, dy) < -0.01) connected.add(b)
      }
    expect(connected.size).toBe(parts.length)
    const stem = parts.find(([, , , w, h]) => w < 0.35 && h > 1.25)
    expect(stem[0]).toBeLessThan(-3.7)
    expect(Math.max(...parts.map(([x, , , w]) => x + w / 2))).toBeLessThan(-3.25)
    expect(
      box.mock.calls.some(([x, y, z, w, h]) => x === 0 && y < 1 && z < -11 && w > 10 && h > 1),
    ).toBe(true)
  })
  it('casts warm light from the chandeliers as well as the recessed ceiling lights', () => {
    stubRoomCanvas()
    function field(on) {
      const kit = roomKit(57)
      try {
        const oval = (...args) => {
          if (!on && args[7] === 'light') args[7] = 'matte'
          kit.oval(...args)
        }
        flemingLights({ ...kit, ...size, oval })
        kit.finish()
        return kit.field.roomField.value.image.data
      } finally {
        kit.dispose()
      }
    }
    const bright = field(true), dim = field(false)
    expect(bright.length).toEqual(dim.length)
    let warm = 0
    for (let i = 1; i < bright.length; i += 4) if (bright[i] > dim[i]) warm++
    expect(warm).toBeGreaterThan(100)
  })

  it('uses two tiers of small suspended lamps under a ceiling of recessed lights', () => {
    stubRoomCanvas()
    const kit = roomKit(57),
      oval = vi.fn(kit.oval),
      drum = vi.fn(kit.drum)
    fleming({ ...kit, ...size, dayPanes: [], code: '057', oval, drum })
    const lamps = oval.mock.calls.filter(([, y, , , , , , finish]) => y > 3 && finish === 'light')
    expect(lamps).toHaveLength(36)
    expect(new Set(lamps.map((p) => p[1])).size).toBe(2)
    expect(drum.mock.calls.filter(([, y, , , , , , f]) => y > 5.4 && f === 'light')).toHaveLength(
      28,
    )
  })
})
