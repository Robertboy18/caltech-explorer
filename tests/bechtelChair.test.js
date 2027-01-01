import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import * as T from 'three'
import { OBB } from 'three/addons/math/OBB.js'
import { roomKit } from '../src/interiors/roomKit'
import { bench } from '../src/interiors/roomFurniture'
import { armchair } from '../src/world/bechtel/bechtelChair'

import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

const plain = () => new T.MeshBasicMaterial()
const kit = () => roomKit(29, { finishes: { wood: plain, upholstery: plain } })

// Read back the instances the room would draw, including rounded corners.
function build(width, x = 0, z = 0, yaw = 0) {
  const k = kit()
  armchair(k, x, z, width, yaw)
  const group = new T.Group()
  k.finish(group)
  const parts = group.children.flatMap((mesh) =>
    Array.from({ length: mesh.count }, (_, i) => {
      const matrix = new T.Matrix4()
      mesh.getMatrixAt(i, matrix)
      const { position } = mesh.geometry.attributes
      const points = Array.from({ length: position.count }, (_, j) =>
        new T.Vector3().fromBufferAttribute(position, j).applyMatrix4(matrix))
      const obb = new OBB(new T.Vector3(), new T.Vector3(0.5, 0.5, 0.5)).applyMatrix4(matrix)
      return { name: mesh.name, points, obb, bounds: new T.Box3().setFromPoints(points) }
    }))
  const wood = parts.filter((p) => p.name.endsWith('wood'))
  const [cushion, back] = parts
    .filter((p) => p.name.endsWith('upholstery'))
    .sort((a, b) => a.obb.center.y - b.obb.center.y)
  const legs = wood.filter((p) => p.obb.halfSize.y > 0.2)
  const arms = wood.filter((p) => p.obb.halfSize.z > 0.37)
  return { k, parts, wood, cushion, back, legs, arms }
}

function resized({ obb }, by) {
  return new OBB(obb.center.clone(), obb.halfSize.clone().addScalar(by), obb.rotation.clone())
}
const overlap = (a, b, by) => resized(a, by).intersectsOBB(resized(b, by))

function axes({ obb }) {
  const basis = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  obb.rotation.extractBasis(...basis)
  return basis
}

// Smallest offset between faces of two parts that point the same way.
function faceGap(a, b) {
  const between = b.obb.center.clone().sub(a.obb.center)
  let gap = Infinity
  axes(a).forEach((u, i) => axes(b).forEach((v, j) => {
    if (Math.abs(u.dot(v)) < 0.999) return
    for (const s of [-1, 1]) {
      const offset = s * between.dot(u) + b.obb.halfSize.getComponent(j) - a.obb.halfSize.getComponent(i)
      gap = Math.min(gap, Math.abs(offset))
    }
  }))
  return gap
}

describe.each([0.86, 0.861, 0.88, 0.923, 0.925])('Bechtel lounge chair, %s m wide', (width) => {
  it('stays within the part budget and existing finishes', () => {
    const { parts, legs, arms } = build(width)
    expect(parts.length).toBeLessThan(22)
    expect(new Set(parts.map((p) => p.name)))
      .toEqual(new Set(['box wood', 'rounded wood', 'rounded upholstery']))
    expect(parts.filter((p) => p.name === 'rounded upholstery')).toHaveLength(2)
    expect(legs).toHaveLength(4)
    expect(arms).toHaveLength(2)
  })

  it('fits the footprint and stands on all four feet', () => {
    const { parts, legs } = build(width)
    for (const { bounds } of parts) {
      expect(Math.max(-bounds.min.x, bounds.max.x)).toBeLessThanOrEqual(width / 2)
      expect(Math.max(-bounds.min.z, bounds.max.z)).toBeLessThanOrEqual(0.43)
      expect(bounds.min.y).toBeGreaterThan(-1e-5)
    }
    for (const { bounds } of legs) expect(bounds.min.y).toBeCloseTo(0, 4)
  })

  it('splays each leg out and away from the seat', () => {
    for (const leg of build(width).legs) {
      const up = axes(leg)[1]
      const { x, z } = leg.obb.center
      expect(up.x * Math.sign(x)).toBeLessThan(-0.02)
      expect(up.z * Math.sign(z)).toBeLessThan(-0.05)
      expect(up.y).toBeGreaterThan(0.98)
    }
  })

  it('has a low cushion and a raked back up to the shoulders', () => {
    const { cushion, back } = build(width)
    expect(cushion.bounds.max.y).toBeCloseTo(0.44, 3)
    expect(back.bounds.max.y).toBeCloseTo(0.84, 2)
    expect(back.bounds.max.x - back.bounds.min.x).toBeCloseTo(0.7, 3)
    const up = axes(back)[1]
    expect(up.z).toBeLessThan(-0.12)
    expect(up.z).toBeGreaterThan(-0.3)
  })

  it('buries every wooden joint so nothing floats', () => {
    const { wood } = build(width)
    const joined = new Set([wood[0]])
    for (const a of joined) for (const b of wood) if (overlap(a, b, -0.003)) joined.add(b)
    expect(joined.size).toBe(wood.length)
  })

  it('rests the upholstery on its rails without cutting into anything', () => {
    const { parts, wood, cushion, back } = build(width)
    for (const pad of [cushion, back]) {
      for (const p of parts) if (p !== pad) expect(overlap(pad, p, -0.0005)).toBe(false)
      expect(wood.filter((p) => overlap(pad, p, 0.0005))).toHaveLength(2)
    }
  })

  it('has no coincident faces where parts meet', () => {
    const { parts } = build(width)
    parts.forEach((a, i) => {
      for (const b of parts.slice(i + 1))
        if (overlap(a, b, 0.0005)) {
          const pair = [a,b].map(p=>p.name+' '+p.obb.center.toArray().map(n=>n.toFixed(3))).join(' vs ')
          expect(faceGap(a, b), pair).toBeGreaterThan(0.001)
          expect(faceGap(b, a), pair).toBeGreaterThan(0.001)
        }
    })
  })

  it('is open between the armrests and the seat rails', () => {
    const { parts, arms } = build(width)
    for (const arm of arms)
      for (const y of [0.35, 0.45, 0.55]) {
        const point = new T.Vector3(arm.obb.center.x, y, 0)
        expect(parts.some((p) => p.obb.containsPoint(point))).toBe(false)
      }
  })
})

describe('Bechtel lounge chair placement', () => {
  const x = 3.2, z = -1.7, width = 0.861

  it.each([0, 1.26, -1.88])('keeps the bench eye, footprint and shadow at yaw %s', (yaw) => {
    const { k } = build(width, x, z, yaw)
    const old = kit()
    bench(old, x, z, width, yaw, '#ac613f', 1)
    expect(k.seats).toHaveLength(1)
    expect(k.seats).toEqual(old.seats)
    expect(k.contacts).toHaveLength(1)
    expect(k.contacts).toEqual(old.contacts)
    for (let u = -0.9; u <= 0.9; u += 0.15)
      for (let v = -0.9; v <= 0.9; v += 0.15)
        expect(k.blocked(x + u, z + v)).toBe(old.blocked(x + u, z + v))
  })

  it.each([1.26, -1.88])('turns the front from +z toward +x at yaw %s', (yaw) => {
    const flat = build(width), turned = build(width, x, z, yaw)
    const turn = new T.Matrix4().makeRotationY(yaw).setPosition(x, 0, z)
    flat.parts.forEach((part, i) => {
      const expected = part.obb.center.clone().applyMatrix4(turn)
      expect(turned.parts[i].obb.center.distanceTo(expected)).toBeLessThan(1e-5)
    })
    const front = turned.cushion.obb.center.clone().sub(turned.back.obb.center).setY(0).normalize()
    expect(front.x).toBeCloseTo(Math.sin(yaw), 4)
    expect(front.z).toBeCloseTo(Math.cos(yaw), 4)
  })
})
