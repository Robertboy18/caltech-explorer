import { test } from 'vitest'
import assert from 'node:assert/strict'
import { averyCurtain } from '../src/world/avery/averyCurtain.js'

const rows = [-4.86, -0.84, 3.18, 7.2]

function collect() {
  const parts = [],
    solids = []
  const add =
    (shape) =>
    (x, y, z, w, h, d, color, finish = 'matte') =>
      parts.push({ shape, x, y, z, w, h, d, color, finish })
  const k = {
    w: 5.7,
    d: 8.55,
    h: 8.1,
    box: add('box'),
    drum: add('drum'),
    solid: (x, z, w, d) => solids.push({ x, z, w, d }),
  }
  averyCurtain(k, rows, 5.51)
  return { k, parts, solids }
}

test('Avery east wall stays within its budget and envelope', () => {
  const { k, parts } = collect()
  assert.ok(parts.length < 190)
  for (const p of parts) {
    assert.ok(p.x - p.w / 2 >= 5.1, 'keeps x<5.1 clear')
    assert.ok(p.x + p.w / 2 <= k.w + 1e-9, 'stays inside the wall')
    assert.ok(Math.abs(p.z) + p.d / 2 <= k.d, 'stays inside the room length')
    if (p.y - p.h / 2 < 2.4)
      assert.ok(k.w - (p.x - p.w / 2) <= 0.35 + 1e-9, 'shallow at walking height')
  }
})

test('Avery pilasters reach the trusses and have matching solids', () => {
  const { k, parts, solids } = collect()
  assert.equal(solids.length, rows.length)
  rows.forEach((z, i) => {
    assert.equal(solids[i].z, z)
    assert.ok(Math.abs(solids[i].x - solids[i].w / 2 - (k.w - 0.34)) < 1e-9)
    assert.equal(solids[i].d, 0.53)
    const top = Math.max(...parts.filter((p) => p.z === z).map((p) => p.y + p.h / 2))
    assert.ok(Math.abs(top - 6.13) < 1e-9)
  })
})

test('Avery has four drapes, and only pilasters project past 0.14 at walking height', () => {
  const { k, parts } = collect()
  const bays = [-k.d, ...rows]
  rows.forEach((end, i) => {
    const folds = parts.filter((p) => p.shape === 'drum' && p.h > 2 && p.z > bays[i] && p.z < end)
    assert.ok(folds.length >= 10)
    assert.ok(folds.every((p) => p.y + p.h / 2 > 2.8 && p.y + p.h / 2 < 3))
  })
  for (const p of parts) {
    if (p.y - p.h / 2 >= 2.4 || rows.includes(p.z)) continue
    assert.ok(k.w - (p.x - p.w / 2) <= 0.14 + 1e-9)
  }
})

test('soft pleats have different widths and drape below the rail without hitting the floor', () => {
  const folds = collect().parts.filter((p) => p.shape === 'drum' && p.h > 2)
  assert.ok(new Set(folds.map((p) => p.d.toFixed(3))).size > 8)
  assert.ok(folds.every((p) => p.y - p.h / 2 > 0 && p.y - p.h / 2 < 0.09))
})
