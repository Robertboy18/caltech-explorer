import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import * as T from 'three'
import { roomKit } from '../src/interiors/roomKit'
import { commons } from '../src/world/bechtel/bechtelCommons'
import { bechtelSpaces } from '../src/world/bechtel/bechtelRooms'

import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

const [, w, d, h] = bechtelSpaces[1]
const shell = { w, d, h }

// Read back the instances the room would draw.
function build(level) {
  const k = Object.assign(roomKit(29), shell)
  commons(k, () => {}, level)
  const group = new T.Group()
  k.finish(group)
  const color = new T.Color()
  const parts = group.children.flatMap((mesh) =>
    Array.from({ length: mesh.count }, (_, i) => {
      const matrix = new T.Matrix4()
      mesh.getMatrixAt(i, matrix)
      mesh.getColorAt(i, color)
      mesh.geometry.computeBoundingBox()
      const bounds = mesh.geometry.boundingBox.clone().applyMatrix4(matrix)
      const rotation = new T.Quaternion()
      matrix.decompose(new T.Vector3(), rotation, new T.Vector3())
      // How far the local up axis leans from vertical.
      const lean = new T.Vector3(0, 1, 0).applyQuaternion(rotation)
      return {
        name: mesh.name,
        color: '#' + color.getHexString(),
        bounds,
        lean,
        center: bounds.getCenter(new T.Vector3()),
        size: bounds.getSize(new T.Vector3()),
      }
    }),
  )
  return { k, parts }
}

const sink = { x: 4.84, z: -1.48, w: 0.42, d: 0.7, top: 1.0815 }
const pale = '#e6dfd2'
const inside = (p, x, y, z) => p.bounds.containsPoint(new T.Vector3(x, y, z))
const nearSink = (p) => Math.abs(p.center.x - sink.x) < 0.35 && Math.abs(p.center.z - sink.z) < 0.4
const chevrons = (parts) =>
  parts.filter(
    (p) => p.name === 'box matte' && Math.abs(p.lean.z) > 0.3 && p.center.x > shell.w - 0.12,
  )

describe('Bechtel ground-floor island sink', () => {
  it('cuts an open basin out of a pale waterfall counter', () => {
    const { parts } = build(1)
    for (const u of [-0.45, 0, 0.45])
      for (const v of [-0.45, 0, 0.45])
        for (const y of [1.02, 1.075])
          expect(parts.some((p) => inside(p, sink.x + u * sink.w, y, sink.z + v * sink.d))).toBe(
            false,
          )
    for (const [x, z] of [
      [4.45, -1.48],
      [5.17, -1.48],
      [4.84, -1.95],
      [4.84, -1.0],
    ])
      expect(parts.some((p) => p.color === pale && inside(p, x, 1.03, z))).toBe(true)
    for (const z of [-3.444, 0.336])
      expect(parts.some((p) => p.color === pale && inside(p, 4.744, 0.02, z))).toBe(true)
  })

  it('lines the opening in steel up to the counter top', () => {
    const { parts } = build(1)
    const metal = parts.filter((p) => p.name === 'box metal' && nearSink(p))
    const steel = metal.filter((p) => p.center.y < sink.top)
    const handle = metal.filter((p) => p.center.y >= sink.top)
    expect(handle).toHaveLength(1)
    expect(handle[0].bounds.min.y).toBeGreaterThan(sink.top)
    expect(handle[0].bounds.max.y).toBeLessThan(1.25)
    const bounds = steel.reduce((b, p) => b.union(p.bounds), new T.Box3())
    expect(steel).toHaveLength(5)
    expect(bounds.max.y).toBeCloseTo(sink.top, 4)
    expect(bounds.min.y).toBeCloseTo(0.8775, 4)
    expect(bounds.min.x).toBeCloseTo(sink.x - sink.w / 2, 4)
    expect(bounds.max.x).toBeCloseTo(sink.x + sink.w / 2, 4)
    expect(bounds.min.z).toBeCloseTo(sink.z - sink.d / 2, 4)
    expect(bounds.max.z).toBeCloseTo(sink.z + sink.d / 2, 4)
  })

  it('shelters the deeper bowl and drain behind the island return with leg space toward the stools', () => {
    const { parts } = build(1)
    const basin = parts.find(
      (p) => p.name === 'box metal' && nearSink(p) && p.size.x > 0.39 && p.size.z > 0.67,
    )
    expect(sink.top - basin.bounds.max.y).toBeGreaterThan(0.16)
    expect(
      parts.some(
        (p) =>
          p.name === 'drum matte' &&
          nearSink(p) &&
          Math.abs(p.bounds.min.y - basin.bounds.max.y) < 0.001 &&
          p.size.x > 0.06,
      ),
    ).toBe(true)
    expect(parts.some((p) => inside(p, 4.59, 0.65, sink.z))).toBe(true)
    expect(parts.some((p) => inside(p, 4.45, 0.65, sink.z))).toBe(false)
  })

  it('arches a tap over the basin, clear of the pendant', () => {
    const { parts } = build(1)
    const tap = parts.filter((p) => p.name === 'drum metal' && nearSink(p) && p.center.y < 1.6)
    const bounds = tap.reduce((b, p) => b.union(p.bounds), new T.Box3())
    expect(bounds.min.y).toBeCloseTo(sink.top, 3)
    expect(bounds.max.y).toBeGreaterThan(1.33)
    expect(bounds.max.y).toBeLessThan(1.6)
    expect(bounds.max.x).toBeGreaterThan(sink.x + sink.w / 2)
    expect(bounds.min.x).toBeLessThan(sink.x + 0.12)
    expect(tap.filter((p) => Math.abs(p.lean.x) > 0.1).length).toBeGreaterThan(4)
    const joined = new Set([tap[0]])
    for (const a of joined) for (const b of tap) if (a.bounds.intersectsBox(b.bounds)) joined.add(b)
    expect(joined.size).toBe(tap.length)
  })

  it('moves the fruit along the counter', () => {
    const { parts } = build(1)
    const fruit = parts.filter(
      (p) => p.name === 'oval matte' && Math.abs(p.center.x - 4.753) < 0.3 && p.center.y < 1.4,
    )
    expect(fruit).toHaveLength(10)
    const bounds = fruit.reduce((b, p) => b.union(p.bounds), new T.Box3())
    expect(bounds.getCenter(new T.Vector3()).z).toBeCloseTo(-0.63, 2)
    expect(bounds.min.z).toBeGreaterThan(sink.z + sink.d / 2)
  })

  it('keeps the island footprint and stool seats', () => {
    const { k } = build(1)
    expect(k.contacts).toContainEqual([4.744, -1.554, 0.91, 3.864, 0.36, 0])
    expect(k.seats.filter((s) => s.x === 3.971)).toHaveLength(4)
  })
})

describe('Bechtel ground-floor wall kitchen', () => {
  it('recesses the dark tile above the uppers, with a storage cupboard over the fridge', () => {
    const { parts } = build(1)
    const at = (depth, y, u) => parts.filter(p => inside(p, w - depth, y, -1.948 + u))
    expect(at(.061, 2.39, .21).some(p => p.name === 'box metal')).toBe(true)
    expect(at(.212, 2.39, .21)).toHaveLength(0)
    expect(at(.34, 2.185, 0).some(p => p.name === 'box wood')).toBe(true)
    expect(at(.483, 2.233, -1.6).some(p => p.color === '#e6e8e2')).toBe(true)
    expect(at(.238, 2.673, 0).some(p => p.name === 'box wood')).toBe(true)
    const shelf = at(.34, 2.185, 0).find(p => p.name === 'box wood')
    const plates = parts.filter(p => p.name === 'drum matte' &&
      Math.abs(p.center.z - (-1.948 + 1.79)) < .01 && p.center.y > 2)
    expect(plates).toHaveLength(4)
    expect(Math.min(...plates.map(p => p.bounds.min.y))).toBeCloseTo(shelf.bounds.max.y, 4)
  })

  it('anchors the fridge pulls to the appliance face', () => {
    const { parts } = build(1)
    const door = parts.find(p => inside(p, w - .702, 1.03, -1.948 - 1.58))
    const pulls = parts.filter(p => p.color === '#928882')
    expect(pulls).toHaveLength(2)
    for (const pull of pulls) {
      expect(pull.bounds.intersectsBox(door.bounds)).toBe(true)
      expect(pull.bounds.max.x).toBeGreaterThanOrEqual(door.bounds.min.x)
      expect(pull.bounds.min.x).toBeLessThan(door.bounds.min.x)
    }
  })

  it('carries concrete form joints across the slab without burying the downlights', () => {
    const { parts } = build(1)
    const joints = parts.filter(p => p.center.y > h - .06 && p.name === 'box matte'
      && Math.min(p.size.x, p.size.z) < .026 && Math.max(p.size.x, p.size.z) > 10)
    expect(joints.filter(p => p.size.x > 10).length).toBeGreaterThanOrEqual(3)
    expect(joints.filter(p => p.size.z > 10).length).toBeGreaterThanOrEqual(5)
    const lights = parts.filter(p => p.name === 'drum light' && p.center.y > h - .06)
    expect(lights.length).toBeGreaterThan(4)
    for (const light of lights) for (const seam of joints)
      expect(seam.bounds.intersectsBox(light.bounds)).toBe(false)
  })

  it('has a chevron backsplash and keeps the wall sink and tap', () => {
    const { parts } = build(1)
    const strokes = chevrons(parts)
    expect(strokes.some((p) => p.lean.z > 0)).toBe(true)
    expect(strokes.some((p) => p.lean.z < 0)).toBe(true)
    for (const { bounds } of strokes) {
      expect(bounds.min.y).toBeGreaterThan(0.938)
      expect(bounds.max.y).toBeLessThan(1.491)
    }
    const z = -1.948 + 1.354
    expect(parts.some((p) => inside(p, shell.w - 0.382, 0.952, z))).toBe(true)
    expect(parts.some((p) => p.name === 'drum metal' && inside(p, shell.w - 0.132, 1.1, z))).toBe(
      true,
    )
  })

  it('has pale lower doors and timber uppers', () => {
    const { parts } = build(1)
    const wall = parts.filter((p) => p.center.x > shell.w - 0.8)
    expect(
      wall.filter((p) => p.color === pale && Math.abs(p.center.y - 0.476) < 0.01),
    ).toHaveLength(5)
    const uppers = wall.filter((p) => Math.abs(p.center.y - 1.83) < 0.01)
    expect(uppers).toHaveLength(6)
    expect(uppers.every((p) => p.name === 'box wood')).toBe(true)
  })

  it('sets the wall basin below the counter and runs the spout out over it', () => {
    const { parts } = build(1)
    const at = (u, y, v) => parts.filter(p => inside(p, w - v, y, -1.948 + u))
    for (const u of [1.037, 1.262]) for (const v of [.285, .489]) {
      for (const y of [.84, .907, .941]) expect(at(u, y, v)).toHaveLength(0)
      expect(at(u, .778, v).some(p => p.name === 'box metal')).toBe(true)
    }
    expect(at(1.163, 1.219, .334).some(p => p.name === 'drum metal')).toBe(true)
    expect(at(1.568, .942, .358).some(p => p.name === 'box metal')).toBe(true)
  })

  it('sits the oven window on metal with a raised range control panel behind the burners', () => {
    const { parts } = build(1)
    const center = (p, y, depth) => inside(p, w - depth, y, -1.948 + .098)
    const window = parts.find(p => p.name === 'box glass' && center(p, .451, .662))
    expect(window).toBeDefined()
    expect(parts.some(p => p.name === 'box metal' && center(p, .451, .65)
      && window.bounds.intersectsBox(p.bounds))).toBe(true)
    const panel = parts.find(p => p.name === 'box metal' && center(p, 1.022, .133))
    expect(panel).toBeDefined()
    const rings = parts.filter(p => p.name === 'drum metal' && Math.abs(p.center.y - .956) < .001
      && p.center.x > w - .66 && Math.abs(p.center.z + 1.85) < .32)
    expect(rings).toHaveLength(4)
    for (const ring of rings) {
      expect(ring.bounds.max.x).toBeLessThan(panel.bounds.min.x)
      expect(ring.bounds.min.x).toBeGreaterThan(w - .627)
    }
    expect(parts.filter(p => p.name === 'drum metal' && Math.abs(p.center.y - 1.031) < .008
      && p.center.x > w - .26 && Math.abs(p.center.z + 1.85) < .33)).toHaveLength(4)
  })

  it.each([2, 3])('leaves level %s without the new finishes', (level) => {
    const { parts } = build(level)
    expect(parts.filter((p) => p.color === '#3a3b3f' && Math.abs(p.lean.z) > 0.3)).toHaveLength(0)
    expect(parts.some((p) => p.color === '#f7f5ed' && Math.abs(p.center.y - 1.83) < 0.01)).toBe(
      true,
    )
    expect(parts.some((p) => p.color === pale && Math.abs(p.center.y - 0.476) < 0.01)).toBe(false)
  })
})
