import { afterEach, expect, test, vi } from 'vitest'
import { roomKit } from '../src/interiors/roomKit'
import { servery } from '../src/world/browne/servery'
import { stubRoomCanvas } from './roomCanvas'

afterEach(() => vi.unstubAllGlobals())

test('the griddle has a dark rimmed catch tray, a seamed neck and three low food mounds', () => {
  stubRoomCanvas()
  const kit = roomKit(52129)
  const drum = vi.spyOn(kit, 'drum')
  const box = vi.spyOn(kit, 'box')
  const oval = vi.spyOn(kit, 'oval')
  const near = ([x, y, z]) => Math.hypot(x - 1.58, z + 19.45) <= 0.72 && y < 1.1
  const red = (color) => parseInt(color.slice(1, 3), 16)
  // Farthest footprint corner of a yawed box from the griddle axis.
  const reach = ([x, , z, w, , d, , , yaw = 0]) =>
    Math.max(
      ...[-1, 1].flatMap((i) =>
        [-1, 1].map((j) =>
          Math.hypot(
            x - 1.58 + (i * w * Math.cos(yaw) + j * d * Math.sin(yaw)) / 2,
            z + 19.45 + (j * d * Math.cos(yaw) - i * w * Math.sin(yaw)) / 2,
          ),
        ),
      ),
    )
  try {
    servery(kit)
    const drums = drum.mock.calls.filter(near)
    const boxes = box.mock.calls.filter(near)
    const ovals = oval.mock.calls.filter(near)
    // Four layers and the mat already existed.
    expect(drums.length + boxes.length + ovals.length - 5).toBeLessThanOrEqual(25)
    for (const [, y, , w, , , color] of drums)
      if (y > 0.7 && w >= 0.8) expect(red(color)).toBeLessThan(0x66)

    const rim = boxes.filter(([, y]) => y > 0.734 && y < 0.76)
    expect(rim.length).toBeGreaterThanOrEqual(12)
    for (const part of rim) expect(reach(part)).toBeLessThanOrEqual(0.71)

    const seams = boxes.filter(([, y]) => y > 0.76 && y < 0.86)
    expect(seams.length).toBeGreaterThanOrEqual(3)
    for (const [, y, , , h] of seams) {
      expect(y - h / 2).toBeGreaterThanOrEqual(0.734)
      expect(y + h / 2).toBeLessThanOrEqual(0.886)
    }

    expect(ovals).toHaveLength(3)
    for (const [x, y, z, w, h, d] of ovals) {
      expect(y - h / 2).toBeLessThanOrEqual(0.941)
      expect(y + h / 2).toBeGreaterThan(0.97)
      expect(y + h / 2).toBeLessThan(1.03)
      expect(Math.hypot(x - 1.58, z + 19.45) + Math.max(w, d) / 2).toBeLessThanOrEqual(0.55)
    }
    for (const part of boxes.filter(([, y]) => y > 0.94))
      expect(reach(part)).toBeLessThanOrEqual(0.55)
  } finally {
    kit.dispose()
  }
})

test('one freestanding griddle stands on its mat under the right extractor', () => {
  stubRoomCanvas()
  const kit = roomKit(52129)
  const drum = vi.spyOn(kit, 'drum')
  const box = vi.spyOn(kit, 'box')
  const at = ([x, , z]) => x === 1.58 && z === -19.45
  try {
    servery(kit)
    const layers = drum.mock.calls.filter(at).sort((a, b) => a[1] - b[1])
    expect(layers).toHaveLength(4)
    const expected = [
      { diameter: 0.76, bottom: 0, top: 0.686 },
      { diameter: 1.42, bottom: 0.686, top: 0.734 },
      { diameter: 0.8, bottom: 0.734, top: 0.886 },
      { diameter: 1.1, bottom: 0.886, top: 0.94 },
    ]
    for (const [i, [, y, , w, h, d]] of layers.entries()) {
      const { diameter, bottom, top } = expected[i]
      expect(w).toBe(diameter)
      expect(d).toBe(diameter)
      expect(y - h / 2).toBeCloseTo(bottom)
      expect(y + h / 2).toBeCloseTo(top)
    }
    const mats = box.mock.calls.filter(at)
    expect(mats).toHaveLength(1)
    const [, y, , w, h, d] = mats[0]
    expect(y - h / 2).toBeCloseTo(0)
    expect(h).toBeLessThan(0.02)
    // Wider than the base so it shows, with its corners inside the tray.
    expect(Math.min(w, d)).toBeGreaterThan(0.76)
    expect(Math.hypot(w, d)).toBeLessThanOrEqual(1.42)
  } finally {
    kit.dispose()
  }
})

test('only the monitor above the round griddle lists both rotating offerings', () => {
  stubRoomCanvas()
  const create = document.createElement
  const signs = []
  vi.spyOn(document, 'createElement').mockImplementation((...args) => {
    const canvas = create(...args)
    const ctx = canvas.getContext('2d')
    const text = []
    ctx.fillText = (word, x, y) => text.push({ word, x, y })
    canvas.words = text
    return canvas
  })
  const kit = roomKit(52129)
  const mount = kit.fixture
  vi.spyOn(kit, 'fixture').mockImplementation((x, z, yaw) => {
    const f = mount(x, z, yaw)
    if (z === -17.614) {
      const panel = f.panel
      f.panel = (...args) => {
        signs.push({ x, words: args[5].image.words })
        panel(...args)
      }
    }
    return f
  })
  try {
    servery(kit)
    expect(signs).toHaveLength(4)
    for (const { x, words } of signs) {
      const names = words.map((item) => item.word).join(' ')
      expect(/mongolian/i.test(names)).toBe(Math.abs(x - 1.58) < 1)
      expect(/plant.based/i.test(names)).toBe(Math.abs(x - 1.58) < 1)
      expect(words[0].y).toBeLessThan(80)
      expect(words.slice(1).every(({ y }) => y > 80)).toBe(true)
    }
  } finally {
    kit.dispose()
  }
})
