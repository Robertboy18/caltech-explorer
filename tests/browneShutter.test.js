import { afterEach, expect, test, vi } from 'vitest'
import { roomKit } from '../src/interiors/roomKit'
import { servery } from '../src/world/browne/servery'
import { stubRoomCanvas } from './roomCanvas'

afterEach(() => vi.unstubAllGlobals())

const run = { left: -7.081, front: -16.427, bay: 11.324 / 14 }
const channels = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
const span = ([x, y, z, w, h, d]) => ({
  x: [x - w / 2, x + w / 2],
  y: [y - h / 2, y + h / 2],
  z: [z - d / 2, z + d / 2],
})

// Fixtures draw through their own frame, so record the hanging screens separately.
function build() {
  stubRoomCanvas()
  const kit = roomKit(52129)
  const [box, drum, cone] = ['box', 'drum', 'cone'].map((name) => vi.spyOn(kit, name))
  const screens = []
  const mount = kit.fixture
  vi.spyOn(kit, 'fixture').mockImplementation((x, z, yaw) => {
    const f = mount(x, z, yaw)
    if (z !== -17.614) return f
    const draw = (...args) => {
      const [, y, , w, h, d] = args
      const reachX = (w * Math.abs(Math.cos(yaw)) + d * Math.abs(Math.sin(yaw))) / 2
      const reachZ = (w * Math.abs(Math.sin(yaw)) + d * Math.abs(Math.cos(yaw))) / 2
      screens.push({
        x: [x - reachX, x + reachX],
        y: [y - h / 2, y + h / 2],
        z: [z - reachZ, z + reachZ],
      })
      f.box(...args)
    }
    return { ...f, box: draw }
  })
  try {
    servery(kit)
  } finally {
    kit.dispose()
  }
  return { boxes: box.mock.calls, drums: drum.mock.calls, cones: cone.mock.calls, screens }
}

test('a gray ribbed shutter closes the left rear station between its counter and monitor', () => {
  const { boxes, drums, screens } = build()
  const wall = span(boxes.find(([x, , z]) => x === -8.227 && z === -17.488))
  const slabs = boxes.filter(([x, , , , , , , finish]) => x === -8.171 && finish === 'granite')
  const counter = Math.max(...slabs.map((part) => span(part).y[1]))
  const parts = boxes.filter(([x, y, z]) => x < -7.2 && x > -9.2 && y > 0.9 && z > -17.43 && z < -17.39)
  const sheet = parts.find(([, , , , h]) => h > 1)
  const ribs = parts.filter((part) => part !== sheet).sort((a, b) => a[1] - b[1])
  const curtain = span(sheet)

  expect(curtain.x[0]).toBeCloseTo(-9.18)
  expect(curtain.x[1]).toBeCloseTo(-7.24)
  expect(curtain.y[1]).toBeCloseTo(2.33)
  expect(curtain.z[0]).toBeCloseTo(wall.z[1], 4)
  // The case runs back through this plane. Start on its worktop, not inside it.
  expect(curtain.y[0]).toBeGreaterThanOrEqual(counter)
  expect(curtain.y[0] - counter).toBeLessThan(0.005)
  expect(screens).toHaveLength(4)
  for (const screen of screens) expect(curtain.y[1]).toBeLessThan(screen.y[0])

  expect(ribs.length).toBeGreaterThanOrEqual(10)
  expect(parts.length).toBeLessThanOrEqual(16)
  const pitch = ribs[1][1] - ribs[0][1]
  for (const [i, rib] of ribs.entries()) {
    const { x, y, z } = span(rib)
    expect(x).toEqual(curtain.x)
    expect(z[0]).toBeCloseTo(curtain.z[1], 4)
    expect(y[0]).toBeGreaterThan(curtain.y[0])
    expect(y[1]).toBeLessThan(curtain.y[1])
    if (!i) continue
    expect(rib[1] - ribs[i - 1][1]).toBeCloseTo(pitch, 4)
    expect(y[0]).toBeGreaterThan(span(ribs[i - 1]).y[1])
  }
  for (const [, , , , , , color] of parts) {
    const rgb = channels(color)
    expect(Math.max(...rgb) - Math.min(...rgb)).toBeLessThan(10)
    expect(rgb[0]).toBeGreaterThan(0x60)
    expect(rgb[0]).toBeLessThan(0xb8)
  }

  const plates = drums.filter(([x, , z]) => x < -7.2 && z === -16.904)
  expect(plates).toHaveLength(48)
  const face = Math.max(...parts.map((part) => span(part).z[1]))
  for (const plate of plates) expect(span(plate).z[0]).toBeGreaterThan(face + 0.2)
})

test('the first four rear bays carry one checker of four columns and three rows', () => {
  const { boxes } = build()
  const right = run.left + 4 * run.bay
  const fronts = boxes.filter((part) => {
    const { x, y, z } = span(part)
    return (
      x[0] > run.left - 0.002 &&
      x[1] < right + 0.002 &&
      y[1] < 0.87 &&
      z[1] > run.front - 0.03 &&
      z[1] < run.front + 0.05
    )
  })
  // Twelve panels and two strips, with none of the narrow doors left behind.
  expect(fronts).toHaveLength(14)
  const strips = fronts.filter(([, , , w]) => w < 0.1).sort((a, b) => a[0] - b[0])
  const tiles = fronts.filter(([, , , w]) => w >= 0.1).sort((a, b) => b[1] - a[1] || a[0] - b[0])
  expect(strips).toHaveLength(2)
  expect(tiles).toHaveLength(12)
  for (const strip of strips) expect(Math.max(...channels(strip[6]))).toBeLessThan(0x40)
  expect(span(strips[0]).x[0]).toBeCloseTo(run.left, 4)
  expect(span(strips[1]).x[1]).toBeCloseTo(right, 4)

  const slab = boxes.find(([x, y, , , , , , finish]) => x === -1.419 && y < 0.92 && finish === 'granite')
  for (const [i, tile] of tiles.entries()) {
    const row = Math.floor(i / 4),
      column = i % 4
    const { x, y, z } = span(tile)
    expect(tile[3]).toBeCloseTo(tiles[0][3], 6)
    expect(tile[4]).toBeCloseTo(tiles[0][4], 6)
    expect(z[1]).toBeCloseTo(run.front, 4)
    // Panels meet edge to edge, against the strips and under the slab.
    expect(x[0]).toBeCloseTo(column ? span(tiles[i - 1]).x[1] : span(strips[0]).x[1], 4)
    if (column === 3) expect(x[1]).toBeCloseTo(span(strips[1]).x[0], 4)
    expect(y[1]).toBeCloseTo(row ? span(tiles[i - 4]).y[0] : span(slab).y[0], 4)
    if (row === 2) expect(y[0]).toBeCloseTo(0.16, 4)
    const [r, , b] = channels(tile[6])
    if ((row + column) % 2) expect(r - b).toBeGreaterThan(70)
    else {
      expect(b).toBeGreaterThan(0xb8)
      expect(r - b).toBeLessThan(60)
    }
  }
})

test('the other ten rear bays keep their alternating doors and inset plates', () => {
  const { boxes } = build()
  const at = (z, w) =>
    boxes
      .filter((part) => Math.abs(part[2] - z) < 1e-6 && Math.abs(part[3] - w) < 1e-6)
      .sort((a, b) => a[0] - b[0])
  const doors = at(run.front - 0.014, run.bay * 0.397)
  expect(doors).toHaveLength(10)
  for (const [i, door] of doors.entries()) {
    expect(door[0]).toBeCloseTo(run.left + (i + 4.5) * run.bay, 4)
    expect(door[6]).toBe(i % 2 ? '#f3e9cc' : '#d7ad75')
  }
  expect(at(run.front - 0.036, run.bay * 0.309)).toHaveLength(20)
  expect(at(run.front + 0.007, run.bay * 0.304)).toHaveLength(20)
})

test('two slim ochre pendants hang clear of the Browne screen and the left extractor', () => {
  const { boxes, drums, cones, screens } = build()
  expect(cones).toHaveLength(2)
  for (const shade of cones) {
    const [x, , z, w, h, d, color] = shade
    expect(Math.max(w, d)).toBeLessThanOrEqual(0.16)
    expect(h).toBeGreaterThan(w)
    const [r, g, b] = channels(color)
    expect(r).toBeLessThan(0xa0)
    expect(r).toBeGreaterThan(g)
    expect(g).toBeGreaterThan(b)

    const own = boxes.filter((part) => part[0] === x && part[2] === z)
    expect(own).toHaveLength(2)
    const cord = span(own.find((part) => part[4] > 1))
    expect(cord.y[0]).toBeCloseTo(span(shade).y[1], 4)
    // Underside of the dark ceiling in diningRooms.js.
    expect(cord.y[1]).toBeCloseTo(5.12, 4)
    const bulb = own.find((part) => part[7] === 'light')
    expect(span(bulb).y[1]).toBeCloseTo(span(shade).y[0], 4)

    const envelope = { ...span(shade), y: [span(bulb).y[0], cord.y[1]] }
    const clear = (other) =>
      ['x', 'y', 'z'].some(
        (axis) =>
          other[axis][0] > envelope[axis][1] + 0.25 || other[axis][1] < envelope[axis][0] - 0.25,
      )
    for (const part of [...boxes, ...drums].filter((part) => !own.includes(part)))
      expect(clear(span(part))).toBe(true)
    for (const screen of screens) expect(clear(screen)).toBe(true)
    // The widest canopy molding ends at x = -5.19.
    expect(envelope.x[1]).toBeLessThan(-5.3)
  }
})
