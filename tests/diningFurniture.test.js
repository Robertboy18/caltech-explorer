import { expect, test } from 'vitest'
import { Matrix4, Scene, Vector3 } from 'three'
import { diningCrowd } from '../src/gameplay/diningCrowd'
import { diningFurniture } from '../src/world/browne/diningFurniture'
import { roomKit } from '../src/interiors/roomKit'

function lunch() {
  const kit = roomKit(52)
  const pieces = []
  for (const shape of ['box', 'rounded', 'drum']) {
    kit[shape] = (x, y, z, w, h, d) =>
      pieces.push({ shape, x, z, w, d, top: y + h / 2, base: y - h / 2 })
  }
  const { patrons, chairs } = diningFurniture(kit)
  expect(chairs).toHaveLength(44)
  const scene = new Scene()
  diningCrowd(scene, patrons, [])(1)
  const tables = pieces.filter((o) => o.w > 1 && o.d > 1 && o.top > 0.75 && o.top < 0.8)
  const trays = pieces.filter(
    (o) => o.shape === 'box' && o.w > 0.3 && o.d > 0.3 && o.top > 0.78 && o.top < 0.8,
  )
  return { tables, trays, pieces, people: scene.children[0], seats: kit.seats }
}

function inside(p, o) {
  const a = Math.abs(p.x - o.x),
    b = Math.abs(p.z - o.z)
  if (o.shape === 'drum') return o.w / 2 - Math.hypot(a, b)
  return Math.min(o.w / 2 - a, o.d / 2 - b)
}

test('all Browne diners have both hands on their table and both shoes on the floor', () => {
  const { tables, trays, people, seats } = lunch()
  expect([tables.length, trays.length, seats.length]).toEqual([13, 8, 33])
  const m = new Matrix4(),
    p = new Vector3(),
    radius = new Vector3()
  let hands = 0,
    feet = 0
  for (let i = 0; i < people.count; i++) {
    people.getMatrixAt(i, m)
    p.setFromMatrixPosition(m)
    radius.setFromMatrixScale(m)
    // The figure's scale varies across the room. Use the ellipsoid proportions.
    if (Math.abs(radius.z / radius.y - 0.147 / 0.031) < 1e-4) {
      expect(p.y - radius.y).toBeCloseTo(0, 4)
      feet++
    }
    if (
      Math.abs(radius.z / radius.y - 2) > 1e-4 ||
      Math.abs(radius.x / radius.y - 0.046 / 0.036) > 1e-4
    )
      continue
    const table = tables.find((o) => inside(p, o) >= 0.02)
    expect(table).toBeDefined()
    expect(p.y - radius.y).toBeCloseTo(table.top, 2)
    for (const tray of trays) expect(inside(p, tray)).toBeLessThan(-radius.z - 0.006)
    hands++
  }
  expect([hands, feet]).toEqual([22, 22])
})

test('trays and drinks rest on the laminate, away from each other and the edge', () => {
  const { tables, trays, pieces } = lunch()
  // Only count the outer vessels. The drink inside a clear cup is a second cylinder.
  const glasses = pieces.filter(
    (o) => o.shape === 'drum' && [0.089, 0.082].includes(o.w) && o.top > 0.9,
  )
  expect(glasses).toHaveLength(11)
  for (const o of [...trays, ...glasses]) {
    const table = tables.find((t) => inside(o, t) > 0)
    expect(table).toBeDefined()
    expect(o.base).toBeCloseTo(table.top, 4)
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        expect(inside({ x: o.x + (i * o.w) / 2, z: o.z + (j * o.d) / 2 }, table)).toBeGreaterThan(
          0.02,
        )
  }
  for (const cup of glasses)
    for (const tray of trays) expect(inside(cup, tray)).toBeLessThan(-cup.w / 2)
})
