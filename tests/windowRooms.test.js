import { describe, expect, test } from 'vitest'
import { DataUtils } from 'three'
import { roomGlow, windowGlow } from '../src/engine/lighting'
import { reflects, isWindow } from '../src/materials/glazing'
import { pasadenaBays } from '../src/world/city/pasadenaBays'
import { historicFront } from '../src/world/dabney/historicFronts'
import { gymFacade } from '../src/world/braun/braunPlaza'
import { averyDoors, averyEntrance } from '../src/world/avery/averyBay'
import { browneExterior } from '../src/world/browne/browne'
import { jorgensen } from '../src/world/jorgensen/jorgensen'
import { lakeAvenue } from '../src/world/city/lakeAvenue'
import { officeCourt } from '../src/world/city/officeCourt'
import { Batch } from '../src/engine/build'
import { finishTable } from '../src/materials/finishTable'
import { grid } from './terrainFixture'
import campus from '../public/data/campus.json'

const glazed = (color) => isWindow(reflects(color))

// The shader's reading of a wide pane's value.
function rooms(glow) {
  const code = Math.round(-glow - 1)
  return { rooms: (code % 32) + 1, floors: (Math.floor(code / 32) % 8) + 1, seed: Math.floor(code / 256) }
}

// A builder which only keeps the room value handed to each window piece.
function recorder() {
  const panes = []
  const b = new Proxy({
    box: (x, y, z, w, h, d, color, ry, rz, rx, room) => {
      if (glazed(color)) panes.push({ x, y, z, w, h, d, color, room })
    },
    quad: (a, p, c, d, color, m, room) => {
      if (glazed(color))
        panes.push({ x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2, z: (a[2] + c[2]) / 2, a, b: p, c, d, color, room })
    },
    fine: (draw) => draw(),
    count: 0,
    contacts: undefined,
    steps: undefined,
  }, { get: (target, key) => (key in target ? target[key] : () => {}) })
  return { b, panes }
}

// Every pane of one opening carries the same value, and it is not left
// to each piece's own draw.
function expectOneRoom(panes) {
  expect(panes.length).toBeGreaterThan(1)
  expect(panes[0].room).toBeTypeOf('number')
  for (const pane of panes) expect(pane.room).toBe(panes[0].room)
}

describe('window lighting values', () => {
  test('a small pane keeps its own draw', () => {
    let lit = 0
    for (let i = 0; i < 400; i++) {
      const glow = windowGlow(i * 3.1, 4, i * -1.7, 1.2, 1.8)
      expect(glow).toBe(roomGlow(i * 3.1, 4, i * -1.7))
      if (glow) {
        expect(glow).toBeGreaterThanOrEqual(0.38)
        expect(glow).toBeLessThanOrEqual(0.85)
        lit++
      }
    }
    expect(lit / 400).toBeGreaterThan(0.3)
    expect(lit / 400).toBeLessThan(0.5)
  })

  test('wide and tall glazing asks for rooms spread over the opening', () => {
    expect(rooms(windowGlow(0, 5, 0, 12, 2.4))).toMatchObject({ rooms: 4, floors: 1 })
    expect(rooms(windowGlow(0, 5, 0, 1.4, 13))).toMatchObject({ rooms: 1, floors: 3 })
    expect(rooms(windowGlow(0, 5, 0, 200, 60))).toMatchObject({ rooms: 32, floors: 8 })
    const seeds = new Set()
    for (let i = 0; i < 300; i++) {
      const glow = windowGlow(i * 7.3, 5, i, 6 + (i % 60), 2 + (i % 30))
      expect(glow).toBeLessThanOrEqual(-1)
      // The finish table keeps half floats.
      expect(DataUtils.fromHalfFloat(DataUtils.toHalfFloat(glow))).toBe(glow)
      seeds.add(rooms(glow).seed)
    }
    expect(seeds.size).toBeGreaterThan(5)
  })

  test('an opening with room for only one is lit or dark as a whole', () => {
    for (let i = 0; i < 50; i++)
      expect(windowGlow(i, 3, -i, 1.4, 5.18)).toBe(roomGlow(i, 3, -i))
  })
})

describe('one value for each opening', () => {
  test('both panes of a Pasadena bay agree, and bays and faces differ', () => {
    const draw = (face) => {
      const openings = new Map()
      const pitch = 22 / Math.floor(22 / 3.75)
      for (let lot = 0; lot < 3; lot++)
        pasadenaBays((u, v, w, h, s, color, m, room) => {
          const key = [lot, Math.floor(v / 3.2), Math.floor((u + w / 2) / pitch)].join()
          openings.set(key, [...(openings.get(key) ?? []), { room }])
        }, 22, 3, 3.2, lot * 31 - 400, 210, face)
      for (const panes of openings.values()) expectOneRoom(panes)
      return [...openings.values()].map((panes) => panes[0].room)
    }
    const front = draw(0)
    expect(front.filter(Boolean).length).toBeGreaterThan(5)
    expect(front.filter((room) => room === 0).length).toBeGreaterThan(15)
    expect(draw(3)).not.toEqual(front)
  })

  test('each Dabney double door lights both leaves together', () => {
    const { b, panes } = recorder()
    const o = campus.buildings.find((o) => o.code === '040')
    o.p.forEach((point, i) =>
      historicFront(b, { ...o, base: 0 }, ...point, ...o.p[(i + 1) % o.p.length], () => 0))
    const leaves = panes.filter((p) => [[0.66, 1.41], [0.73, 2.18]].some(([w, h]) =>
      Math.abs(p.w - w) < 0.001 && Math.abs(p.h - h) < 0.001))
    expect(leaves.length).toBeGreaterThanOrEqual(4)
    while (leaves.length) {
      const first = leaves.shift()
      const other = leaves.findIndex((p) => Math.hypot(p.x - first.x, p.z - first.z) < 1.2)
      expect(other).toBeGreaterThanOrEqual(0)
      expectOneRoom([first, ...leaves.splice(other, 1)])
    }
  })

  test('each Braun door shares its value with the fanlight above', () => {
    const { b, panes } = recorder()
    gymFacade(b, 0)
    const bays = new Map()
    for (const pane of panes.filter((p) => p.a && ['#29262a', '#494b4e'].includes(p.color))) {
      // Station along the north wall, from the middle door.
      const u = Math.cos(2.131) * (pane.x + 185.22) - Math.sin(2.131) * (pane.z - 407) + 0.78
      const bay = Math.round(u / 3.665)
      bays.set(bay, [...(bays.get(bay) ?? []), pane])
    }
    expect([...bays.keys()].sort((a, b) => a - b)).toEqual([-2, -1, 0, 1, 2])
    for (const pieces of bays.values()) {
      expect(new Set(pieces.map((p) => p.color)).size).toBe(2)
      expectOneRoom(pieces)
    }
  })

  test('each pair of Avery leaves lights together', () => {
    const stair = []
    averyDoors(8, 0, (u, v, w, h, s, color, m, room) => glazed(color) && stair.push({ v, room }), () => {})
    expect(stair).toHaveLength(4)
    for (const floor of [0, 1]) expectOneRoom(stair.filter((p) => (p.v > 2) === !!floor))

    const court = []
    averyEntrance({ u: 4, leaves: 2, width: 1.64 }, 0, 3.1,
      (u, v, w, h, s, color, m, room) => glazed(color) && court.push({ room }), () => {})
    expect(court.length).toBe(3)
    expectOneRoom(court)
  })

  test('the Browne west, porch and east doors each light as one', () => {
    const { b, panes } = recorder()
    browneExterior(b)
    const doors = (keep) => panes.filter((p) => !p.a && keep(p))
    // The porch pair and the transom over it.
    expectOneRoom(doors((p) => p.color === '#232323' && Math.abs(p.x - 163.9) < 0.3))
    // The east pair and its transom.
    expectOneRoom(doors((p) => p.color === '#38454a' && Math.abs(p.x - 184.6) < 0.6))
    // The west pair and its transom.
    expectOneRoom(doors((p) => p.color === '#38454a' && p.x < 160 && p.y < 2.9))
  })

  test('the Jorgensen lobby lights as one room', () => {
    const { b } = recorder()
    const glass = recorder()
    jorgensen(b, glass.b, { base: 0 }, () => 0)
    expect(glass.panes).toHaveLength(3)
    expectOneRoom(glass.panes)
    expect(glass.panes[0].room).toBeGreaterThan(0)
  })

  test('every Lake Avenue window quad has one value of its own', () => {
    const batch = new Batch()
    const panes = []
    const quad = batch.quad.bind(batch)
    batch.quad = (a, b, c, d, color, m, room) => {
      if (glazed(color)) panes.push(room)
      quad(a, b, c, d, color, m, room)
    }
    lakeAvenue(batch, grid.elevation, finishTable()).geometry.dispose()
    expect(panes.length).toBeGreaterThan(700)
    for (const room of panes) expect(room).toBeGreaterThanOrEqual(0)
    const lit = panes.filter(Boolean).length / panes.length
    expect(lit).toBeGreaterThan(0.3)
    expect(lit).toBeLessThan(0.5)
  })

  test('office ribbon rooms change at a fin and each floor has its own', () => {
    const batch = new Batch()
    const ribbons = [], fins = []
    const quad = batch.quad.bind(batch)
    batch.quad = (a, b, c, d, color, m, room) => {
      if (color === '#415c6b') ribbons.push({ a, b, room })
      if (color === '#faf7f1') fins.push([(a[0] + b[0]) / 2, (a[2] + b[2]) / 2])
      quad(a, b, c, d, color, m, room)
    }
    officeCourt(batch, grid.elevation, finishTable()).geometry.dispose()
    expect(ribbons.length).toBeGreaterThan(100)
    for (const { a, b, room } of ribbons) {
      expect(room).toBeLessThanOrEqual(-1)
      const grid = rooms(room)
      expect(grid.floors).toBe(1)
      const width = Math.hypot(b[0] - a[0], b[2] - a[2])
      expect(width / grid.rooms).toBeGreaterThan(2.8)
      expect(width / grid.rooms).toBeLessThan(4.3)
      // Fins stand in front of the glass, so compare stations along the face.
      const along = [(b[0] - a[0]) / width, (b[2] - a[2]) / width]
      const station = ([x, z]) => (x - a[0]) * along[0] + (z - a[2]) * along[1]
      const off = ([x, z]) => Math.abs((x - a[0]) * along[1] - (z - a[2]) * along[0])
      const near = fins.filter((p) => off(p) < 0.7).map(station)
      for (let k = 1; k < grid.rooms; k++)
        expect(Math.min(...near.map((s) => Math.abs(s - (k * width) / grid.rooms)))).toBeLessThan(0.02)
    }
    expect(new Set(ribbons.map((r) => r.room)).size).toBeGreaterThan(20)
  })
})

// Draw on a real batch and report the value each call's vertices got.
function values(draw) {
  const batch = new Batch()
  const pieces = []
  const record = (call) => {
    const start = batch.count
    call()
    pieces.push(batch.lamps.find(([first]) => first === start)?.[2] ?? 0)
  }
  draw({
    // A pane centred u along a wall which runs towards +x.
    box: (u, y, w, h, z = 0) => record(() => batch.box(u, y, z, w, h, 0.05, '#415c6b')),
    quad: (u, y, w, h, z = 0) => record(() => batch.quad(
      [u - w / 2, y - h / 2, z], [u + w / 2, y - h / 2, z],
      [u + w / 2, y + h / 2, z], [u - w / 2, y + h / 2, z], '#415c6b')),
  })
  return pieces
}

describe('touching panes make one opening', () => {
  const lots = (draw) => Array.from({ length: 60 }, (_, i) => values((b) => draw(b, i * 11)))

  test.each(['box', 'quad'])('the second leaf of a door takes the first leaf value (%s)', (kind) => {
    const doors = lots((b, x) => {
      b[kind](x, 1.2, 0.9, 2.3)
      b[kind](x + 1, 1.2, 0.9, 2.3)
    })
    for (const [left, right] of doors) expect(right).toBe(left)
    expect(doors.filter(([left]) => left).length).toBeGreaterThan(10)
  })

  test('a transom over both leaves joins them', () => {
    for (const pieces of lots((b, x) => {
      b.box(x - 0.5, 1.2, 0.9, 2.3)
      b.box(x + 0.5, 1.2, 0.9, 2.3)
      b.box(x, 2.65, 1.9, 0.5)
    })) expect(new Set(pieces).size).toBe(1)
  })

  test('a light set into a glazed sheet takes the sheet value', () => {
    for (const [sheet, light] of lots((b, x) => {
      b.box(x, 1.5, 4.4, 2.9)
      b.box(x - 0.5, 1.2, 0.74, 1.9, 0.08)
    })) expect(light).toBe(sheet)
  })

  test('windows with wall between them, on other floors or faces, keep their own draws', () => {
    for (const apart of [
      (b, x) => { b.box(x, 1.2, 0.9, 2.3); b.box(x + 1.4, 1.2, 0.9, 2.3) },
      (b, x) => { b.box(x, 1.2, 0.9, 2.3); b.box(x, 4.9, 0.9, 2.3) },
      (b, x) => { b.box(x, 1.2, 0.9, 2.3); b.box(x + 1, 1.2, 0.9, 2.3, 0.6) },
    ]) expect(lots(apart).some(([a, b]) => a !== b)).toBe(true)
  })

  test('a long run of glazing is split into rooms no wider than an opening', () => {
    let mixed = 0
    for (const pieces of lots((b, x) => {
      for (let i = 0; i < 12; i++) b.box(x + i, 1.2, 0.94, 2.3)
    })) {
      // Three 0.94 m panes and their mullions fill one 3.6 m room.
      for (let i = 0; i < 12; i += 3) expect(new Set(pieces.slice(i, i + 3)).size).toBe(1)
      mixed += new Set(pieces).size > 1
    }
    expect(mixed).toBeGreaterThan(30)
  })
})
