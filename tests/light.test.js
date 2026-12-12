import { test, expect } from 'vitest'
import * as T from 'three'
import { pondRing, pondGeometry, pondLevel, bank } from '../src/garden'
import { district, ranges } from '../src/distance'
import { grain } from '../src/grain'
import data from '../public/data/campus.json'

test('Turtle Pond uses the mapped shore and two level basins', () => {
  const r = pondRing(data)
  expect(r.length).toBeGreaterThan(50)
  expect(pondLevel(6)).toEqual(pondLevel(11))
  expect(pondLevel(22)).toEqual(pondLevel(25))
  expect(pondLevel(6)).toBeGreaterThan(pondLevel(22))
  const g = pondGeometry(r)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    expect(p.getZ(i) - 0.52).toBeCloseTo(pondLevel(p.getX(i) + 9), 4)
  }
  expect(bank(r, 8, 98, 4)).toBeLessThan(pondLevel(8))
  expect(bank(r, 9, 110, 4)).toBe(4)
})

test('distance simplification keeps large faces and restores trim on return', () => {
  const raw = new T.BufferGeometry()
  raw.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, 0, 5, 0, 0, 0, 3, 0, 0, 0, 0, 0.05, 0, 0, 0, 0.1, 0],
      3,
    ),
  )
  const s = new T.Scene()
  const m = district(
    new T.Mesh(raw, new T.MeshLambertMaterial()),
    new T.MeshBasicMaterial(),
  )
  s.add(m)
  const set = ranges(s)
  set(new T.Vector3(0, 0, 250), false)
  expect(m.geometry.index.count).toEqual(3)
  set(new T.Vector3(), false)
  expect(m.geometry).toBe(raw)
  set(new T.Vector3(0, 0, 800), false)
  expect(m.visible).toEqual(false)
  set(new T.Vector3(), true)
  expect(m.visible).toEqual(true)
})

test('grass, aggregate and wear share a repeatable mipmapped texture', () => {
  const t = grain()
  expect(t).toBe(grain())
  expect(t.generateMipmaps).toBe(true)
  expect(t.wrapS).toBe(T.RepeatWrapping)
  for (let i = 0; i < 4; i++) {
    const v = t.image.data.filter((_, j) => j % 4 === i).slice(0, 100)
    expect(Math.max(...v) - Math.min(...v)).toBeGreaterThan(30)
  }
})
