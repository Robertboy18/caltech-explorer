import { describe, expect, test } from 'vitest'
import { engineeringDoors } from '../src/world/engineering/engineeringDoor'
import { reflects, isWindow } from '../src/materials/glazing'
import { isBulb } from '../src/engine/lighting'

const base = 10, wall = 199.61, floors = [base, base + 4]

// Record the calls. The doors use unrotated solids, so centre ± half size
// gives exact bounds.
function draw() {
  const parts = []
  function add(kind, x, y, z, w, h, d, color, triangles) {
    parts.push({ kind, x, y, z, w, h, d, color, triangles })
  }
  engineeringDoors({
    box(x, y, z, w, h, d, color, ...turn) {
      expect(turn).toEqual([])
      add('box', x, y, z, w, h, d, color, 12)
    },
    shape(g, x, y, z, w, h, d, color, ...turn) {
      expect(turn).toEqual([])
      const triangles = (g.index ?? g.attributes.position).count / 3
      add('globe', x, y, z, 2 * w, 2 * h, 2 * d, color, triangles)
    },
  }, base)
  return parts
}

const low = (p, a, s) => p[a] - p[s] / 2
const high = (p, a, s) => p[a] + p[s] / 2
const span = (list, a, s) => [
  Math.min(...list.map((p) => low(p, a, s))),
  Math.max(...list.map((p) => high(p, a, s))),
]
function near(actual, expected) {
  expect(actual).toHaveLength(expected.length)
  actual.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 6))
}
const onFloor = (list, y) => list.filter((p) => p.y > y && p.y < y + 3.9)

describe('engineering double doors', () => {
  const parts = draw()
  const glass = parts.filter((p) => isWindow(reflects(p.color)))
  const transoms = glass.filter((p) => Math.abs(p.h - .68) < 1e-6)
  const leaves = glass.filter((p) => Math.abs(p.h - 2.15) < 1e-6)
  const handles = parts.filter((p) => p.color === '#bbb9b1' && p.h > .4)
  const frame = parts.filter((p) => p.color === '#c6c8c4')
  const globes = parts.filter((p) => p.kind === 'globe')

  test('has a transom, two leaves and a handle pair on each floor', () => {
    expect(transoms).toHaveLength(2)
    expect(leaves).toHaveLength(4)
    expect(handles).toHaveLength(4)
    for (const y of floors) {
      expect(onFloor(transoms, y)).toHaveLength(1)
      expect(onFloor(leaves, y)).toHaveLength(2)
      expect(onFloor(handles, y)).toHaveLength(2)
    }
  })

  test('repeats the same door 4 m higher', () => {
    const door = (y) => onFloor([...frame, ...glass, ...handles], y)
      .map((p) => [p.x, p.y - y, p.z, p.w, p.h, p.d].map((v) => v.toFixed(5)).join())
    expect(door(floors[1])).toEqual(door(floors[0]))
  })

  test('keeps exact frame extents', () => {
    for (const y of floors) {
      const f = onFloor(frame, y)
      near(span(f, 'z', 'd'), [-188.12, -186.56])
      near(span(f, 'y', 'h'), [y + .01, y + 3.02])
      near(span(f, 'x', 'w'), [199.62, 199.7])
    }
  })

  test('stays clear of the wall plane and faces east', () => {
    for (const p of parts) expect(low(p, 'x', 'w')).toBeGreaterThan(wall)
    for (const p of handles)
      expect(low(p, 'x', 'w')).toBeGreaterThan(Math.max(...glass.map((g) => high(g, 'x', 'w'))))
  })

  test('hangs a glowing globe on a stem in front of each door', () => {
    expect(globes).toHaveLength(2)
    globes.forEach((p, i) => {
      expect(isBulb(p.color)).toBe(true)
      near([p.x, p.y, p.z], [200.7, floors[i] + 3.37, -187.37])
      const stem = parts.find((s) => s.kind === 'box' && s.x === p.x && s.y > p.y && s.y < p.y + 1)
      expect(low(stem, 'y', 'h')).toBeLessThan(high(p, 'y', 'h'))
      expect(high(stem, 'y', 'h')).toBeCloseTo(floors[i] + 3.83, 6)
    })
  })

  test('adds one plaque north of the lower door', () => {
    const north = parts.filter((p) => high(p, 'z', 'd') < -188.12)
    expect(north).toHaveLength(1)
    expect(north[0].y).toBeLessThan(base + 2)
  })

  test('stays within the triangle budget', () => {
    expect(parts.reduce((n, p) => n + p.triangles, 0)).toBeLessThan(1250)
  })
})
