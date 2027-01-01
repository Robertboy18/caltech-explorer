import { expect, test } from 'vitest'
import * as T from 'three'
import { Batch } from '../src/engine/build'
import { district, tileMesh } from '../src/engine/distance'
import { finishTable, finishShader } from '../src/materials/finishTable'
import { packBatch, shareCorners } from '../src/engine/packedGeometry'

const face = [[0, 0, 0], [3, 0, 1], [3, 2, 1], [0, 2, 0]]

function walls() {
  const b = new Batch()
  b.quad(...face, '#c7b69f', 0.83)
  b.box(8, 1, 2, 2, 2, 2, '#847360', 0.7)
  b.box(12, 1, 2, 2, 1.5, 0.05, '#415c6b', 0.3)
  return b
}

// Metal keeps a second, converted copy of every attribute whose stride or
// offset is not a multiple of four bytes.
const aligned = (a) =>
  ((a.data?.stride ?? a.itemSize) * a.array.BYTES_PER_ELEMENT) % 4 === 0 &&
  ((a.offset ?? 0) * a.array.BYTES_PER_ELEMENT) % 4 === 0

test('every attribute the campus shaders read starts and steps on four bytes', () => {
  const { geometry } = walls().mesh(finishTable())
  const { position, normal, finish } = geometry.attributes
  for (const a of [position, normal, finish]) expect(aligned(a)).toBe(true)
  // The shaders read the finish index and the glass flags as one pair.
  expect(finish.itemSize).toBe(2)
  const shader = { uniforms: {}, vertexShader: '#include <color_vertex>' }
  finishShader(shader, { value: null })
  expect(shader.vertexShader).toContain('attribute vec2 finish;')
  expect(shader.vertexShader).toContain('int(finish.x)')
})

test('padding keeps every normal, finish, glass flag and corner index exactly', () => {
  const packed = packBatch(walls(), finishTable())
  shareCorners(packed)
  const { geometry } = walls().mesh(finishTable())
  const want = packed.attributes,
    got = geometry.attributes
  expect(geometry.index.array).toEqual(packed.index.array)
  expect(got.position.array).toEqual(want.position.array)
  const count = want.position.count
  for (const name of ['normal', 'finish', 'glazing']) expect(got[name].count).toBe(count)
  for (let i = 0; i < count; i++) {
    for (const get of ['getX', 'getY', 'getZ'])
      expect(got.normal[get](i)).toBe(want.normal[get](i))
    expect(got.finish.getX(i)).toBe(want.finish.getX(i))
    expect(got.finish.getY(i)).toBe(want.glazing.getX(i))
    expect(got.glazing.getX(i)).toBe(want.glazing.getX(i))
  }
  expect(got.normal.normalized).toBe(true)
  expect(got.finish.data).toBe(got.glazing.data)
})

test('distance levels and tiles share the padded buffers', () => {
  const block = district(walls().mesh(finishTable()))
  const near = block.geometry.attributes
  block.userData.range(new T.Vector3(0, 0, 5000), true, false, 'low')
  expect(block.geometry.attributes.normal).toBe(near.normal)
  expect(block.geometry.attributes.finish).toBe(near.finish)
  const scene = new T.Scene()
  tileMesh(scene, walls().mesh(finishTable()), 1000, [], { count: 0, simplified: [] })
  for (const name of ['normal', 'finish'])
    expect(aligned(scene.children[0].geometry.attributes[name])).toBe(true)
})

test('a finish table past sixteen bits still pairs with its glass flags', () => {
  const table = finishTable()
  const count = 65538
  const c = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    c[i * 3] = (i >>> 10) / 64
    c[i * 3 + 2] = (i & 1023) / 1024
  }
  table.attribute(c, new Uint16Array(count))
  const b = walls()
  b.c.fill(0.9)
  const { finish, glazing } = b.mesh(table).geometry.attributes
  expect(finish.array).toBeInstanceOf(Float32Array)
  expect(aligned(finish)).toBe(true)
  for (let i = 0; i < finish.count; i++) {
    expect(finish.getX(i)).toBe(65538)
    expect(finish.getY(i)).toBe(glazing.getX(i))
  }
})

// Loose triangles share nothing, so they are never indexed.
test('a batch too sparse to index is padded all the same', () => {
  const b = new Batch()
  for (let i = 0; i < 12; i++) b.vertex(i, i % 3, i % 2, '#415c6b')
  const { geometry } = b.mesh(finishTable())
  const { normal, finish, glazing } = geometry.attributes
  expect(geometry.index).toBeNull()
  expect(aligned(normal) && aligned(finish)).toBe(true)
  expect(normal.count).toBe(12)
  expect(Math.abs(normal.getY(0))).toBeGreaterThan(0)
  expect(finish.getY(11)).toBe(glazing.getX(11))
  expect(glazing.getX(11)).toBeGreaterThan(0)
})
