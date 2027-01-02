import { expect, test } from 'vitest'
import * as T from 'three'
import { Batch } from '../src/engine/build'
import { parkedVehicle } from '../src/world/grounds/motorcourt'

const cars = [0, 1, 2].map((model) => parkedVehicle(Batch, model))

test('a single outward shell shades the paint without tinting the windows and trim', () => {
  const plain = new Batch()
  plain.box(0, 0, 0, 1, 1, 1, '#fff')
  const shared = plain.mesh().material
  expect(shared.side).toBe(T.DoubleSide)
  for (const { geometry, material } of cars) {
    const { position: p, normal: n, carFinish: tag, color } = geometry.attributes
    expect(material).not.toBe(shared)
    expect(material.side).toBe(T.FrontSide)
    expect(material.vertexColors).toBe(true)
    expect(color.count).toBe(p.count)
    expect(tag.normalized).toBe(true)
    expect(tag.array.byteLength).toBe(3 * p.count)
    expect(p.count / 3).toBeLessThan(600)
    let roof = 0,
      floor = 0,
      glass = 0,
      lenses = 0
    for (let i = 0; i < p.count; i += 3) {
      const tone = tag.getX(i)
      expect(tag.getX(i + 1)).toBe(tone)
      expect(tag.getX(i + 2)).toBe(tone)
      if (tone === 1 && p.getY(i) > 1.4 && Math.abs(n.getY(i)) > 0.999) {
        expect(n.getY(i)).toBeGreaterThan(0)
        roof++
      }
      if (Math.abs(p.getY(i) - 0.19) < 0.001 && Math.abs(n.getY(i)) > 0.999) {
        expect(n.getY(i)).toBeLessThan(0)
        floor++
      }
      if (tone > 0 && tone < 1) {
        expect(tone).toBeCloseTo(0.5, 2)
        expect(p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i)).toBeGreaterThan(0.1)
        glass++
      }
      if (tone === 0 && tag.getY(i) > 0.32) {
        expect(p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i)).toBeGreaterThan(1)
        lenses++
      }
    }
    expect([roof, floor, glass]).toEqual([6, 6, 8])
    expect(lenses).toBeGreaterThanOrEqual(22)
  }
})

test('the amber corner of each headlamp faces the outside of the vehicle', () => {
  for (const { geometry } of cars) {
    const { position: p, carFinish: tag } = geometry.attributes
    const corners = new Set()
    for (let i = 0; i < p.count; i++) {
      if (p.getZ(i) > -1.6 || tag.getX(i) !== 0 || tag.getZ(i) < 0.77) continue
      if (tag.getY(i) < 0.62 || tag.getY(i) > 0.78) continue
      const outside = Math.abs(p.getX(i)) > 0.9
      expect(tag.getY(i) > 0.7).toBe(outside)
      corners.add(Math.sign(p.getX(i)) * (outside ? 2 : 1))
    }
    expect(corners.size).toBe(4)
  }
})

test('door seams stay aligned across the body creases on each side', () => {
  for (const { geometry } of cars) {
    const { position: p, carFinish: tag } = geometry.attributes
    const points = new Map()
    let corners = 0
    for (let i = 0; i < p.count; i++) {
      if (tag.getX(i) !== 1 || tag.getY(i) === 0) continue
      const key = [p.getX(i), p.getY(i), p.getZ(i)].join()
      const uv = [tag.getY(i), tag.getZ(i)]
      if (points.has(key)) expect(uv).toEqual(points.get(key))
      points.set(key, uv)
      expect(uv[0] > 0.5).toBe(p.getZ(i) > 0)
      expect(uv[1]).toBeLessThan(0.3)
      corners++
    }
    expect(points.size).toBe(16)
    expect(corners).toBe(36)
  }
})

test('only the outer cap of each tire carries the mipmapped wheel face', () => {
  for (const { geometry } of cars) {
    const { position: p, normal: n, carFinish: tag } = geometry.attributes
    const hubs = new Map()
    for (let i = 0; i < p.count; i++) {
      if (tag.getY(i) === 0 || tag.getY(i) > 0.32 || tag.getX(i) !== 0) continue
      expect(p.getX(i) * n.getX(i)).toBeGreaterThan(0.96)
      expect(tag.getZ(i)).toBeGreaterThan(1 - 160 / 256)
      expect(tag.getZ(i)).toBeLessThan(1)
      const key = Math.sign(p.getX(i)) * 2 + Math.sign(p.getZ(i))
      hubs.set(key, (hubs.get(key) ?? 0) + 1)
    }
    expect([...hubs.values()]).toEqual([54, 54, 54, 54])
  }
})
