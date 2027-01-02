import { test, expect } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { benchInReach } from '../src/gameplay/benchReach'
import { walk } from './terrainFixture'
import { staticBlock, benchSpots } from '../rooms/playfield.js'
import { isBulb } from '../src/engine/lighting'
import { broadWalk, broadBedHeight, broadTrees, broadAgaves } from '../src/world/grounds/broadWalk'

function draw() {
  const contacts = createContacts(),
    seats = [],
    cylinders = [],
    boxes = []
  broadWalk(
    {
      contacts,
      box: (...a) => boxes.push(a),
      cyl: (...a) => cylinders.push(a),
      bench(x, z, y, w, d, yaw, chair) {
        expect(chair).toBeFalsy()
        const seat = { x, y, z, w, d, yaw }
        seats.push(seat)
        contacts.box(x, z, w, d, yaw, y - 0.65, y + 0.05, seat)
      },
    },
    walk,
  )
  const solid = (x, z, r = 0.22) => contacts.hits(x, z, r, walk(x, z), walk(x, z) + 1.86)
  return { contacts, seats, cylinders, boxes, solid }
}

test('two low cast seats face the paths and can be taken from the clear side', () => {
  const { seats, boxes, solid, contacts } = draw()
  expect(seats).toHaveLength(2)
  for (const seat of seats) {
    const { x, y, z, w, d, yaw } = seat
    expect(x).toBeGreaterThan(-189.1)
    expect(w).toBeCloseTo(3.3)
    expect(d).toBeGreaterThanOrEqual(0.8)
    expect(y - walk(x, z)).toBeCloseTo(0.42)
    expect(
      boxes.some(
        ([u, v, t, W, H, D]) =>
          u === x && t === z && W === d && D === w && Math.abs(v + H / 2 - y) < 0.002,
      ),
    ).toBe(true)
    const X = x + Math.sin(yaw) * 1.18
    expect(solid(X, z)).toBe(false)
    expect(benchInReach(seats, { x: X, z }, walk(X, z), 1.65, () => false)).toBe(seat)
    expect(contacts.hits(x, z, 0.1, y - 0.21, y + 0.03)).toBe(true)
    expect(contacts.hits(x, z, 0.1, y + 0.12, y + 1.8)).toBe(false)
    for (const u of [x - 0.55, x, x + 0.55])
      for (const v of [z - 1.82, z, z + 1.82]) expect(broadBedHeight(u, v, 0.83)).toBe(0)
  }
})

test('tall disc lamps have a narrow upright, separate plinth and glowing underside', () => {
  const { contacts, cylinders } = draw()
  const lights = cylinders.filter((row) => isBulb(row[5]))
  expect(lights).toHaveLength(3)
  for (const [x, y, z, r] of lights) {
    const g = walk(x, z)
    expect(y - g).toBeGreaterThan(5)
    expect(r).toBeGreaterThan(0.3)
    expect(contacts.hits(x + 0.26, z, 0.02, g, g + 0.1)).toBe(true)
    expect(contacts.hits(x + 0.26, z, 0.02, g + 0.44, g + 4.27)).toBe(false)
    expect(contacts.hits(x, z, 0.1, g + 0.44, g + 4.27)).toBe(true)
    expect(contacts.hits(x + 0.46, z, 0.01, y, y + 0.05)).toBe(true)
    expect(contacts.hits(x, z, 0.02, g + 5.29, g + 6)).toBe(false)
    expect(broadBedHeight(x, z, 0.6)).toBe(0)
  }
})

test('Broad Walk, the central path and the cycleway stay clear of mature growth and fixtures', () => {
  const { solid } = draw()
  for (let i = 0; i <= 100; i++) {
    for (const x of [-193.3, -192, -190]) expect(solid(x, -261 + i * 0.1, 0.56)).toBe(false)
    expect(solid(-213 + i * 0.42, -261.7, 0.65)).toBe(false)
  }
  for (const [x, z, size] of broadAgaves) {
    const r = 0.62 * size
    expect(x + r <= -193.92 || x - r >= -189.24).toBe(true)
    expect(z - r).toBeGreaterThan(-260.27)
    expect(solid(x, z, r)).toBe(false)
  }
  const trees = [
    [-181.574, -258.166, 0, 8.65],
    [-210.927, -251.896, 0, 14],
    [-201, -263.8, 0, 12],
  ]
  broadTrees(trees, () => {})
  expect(trees[2]).toEqual([-201, -263.8, 0, 12])
  expect(trees.filter(([, z]) => z > -260 && z < -257)).toHaveLength(5)
  expect(trees.slice(0, 2).every(([, z, , h]) => z < -258 && h < 6.3)).toBe(true)
  expect(broadBedHeight(-191, -275, 0.81)).toBe(0.81)
})

test('the shared room recognises both seats and all three plinths, with a clear approach', () => {
  for (const { x, z, y, yaw } of draw().seats) {
    expect(
      benchSpots.some(
        ([u, v, h]) => Math.abs(u - x) < 0.01 && Math.abs(v - z) < 0.01 && Math.abs(h - y) < 0.01,
      ),
    ).toBe(true)
    expect(staticBlock(x, z)).toBe(true)
    expect(staticBlock(x + Math.sin(yaw) * 1.18, z)).toBe(false)
  }
  for (const x of [-198.82, -187.73, -178.12]) expect(staticBlock(x, -259.74)).toBe(true)
})

test('the revised crowns stamp shadows only at their measured scale and location', () => {
  const shadows = []
  const trees = [
    [-181.573658, -258.16628, 0, 8.653],
    [-210.9271, -251.8955, 0, 13.995],
  ]
  broadTrees(trees, (...item) => shadows.push(item))
  expect(shadows).toHaveLength(5)
  for (const [x, z, , h] of trees) {
    const here = shadows.filter(([X, Z]) => Math.hypot(x - X, z - Z) < 0.01)
    expect(here).toHaveLength(1)
    expect(here[0][2]).toBeCloseTo(h * 0.39)
  }
})

test('the new agaves use only existing garden draws and stay in their own 65 m tiles', async () => {
  const { rosettes } = await import('../src/world/grounds/rosettes')
  const meshes = []
  const sites = [
    [-202.45, 0, -255.31, 0.63],
    [-186.12, 0, -255.31, 0.64],
  ]
  for (const p of sites) while (Math.sin(p[0] * 37 + p[2] * 23) <= 0.85) p[0] += 0.02
  rosettes({ add: (m) => meshes.push(m) }, { '-4,-4': [sites[0]], '-3,-4': [sites[1]] }, () => 0)
  expect(meshes).toHaveLength(6)
  expect(meshes[0].count + meshes[1].count).toBe(broadAgaves.length + 2)
  for (let k = 0; k < 2; k++) {
    const m = meshes[k]
    for (let i = 0; i < m.count; i++) {
      const x = m.instanceMatrix.array[i * 16 + 12]
      expect(Math.floor(x / 65)).toBe(k - 4)
    }
    expect(Array.from(m.instanceColor.array.slice(0, 3))).toEqual([1, 1, 1])
  }
})

test('low drifts fill the seams between the agaves and leave the fixtures, paths and other seeds alone', async () => {
  const { broadGroundCover } = await import('../src/world/grounds/broadWalk')
  const { plantLook, reach } = await import('../src/world/hameetman/marketGarden')
  const { solid } = draw()
  const tiles = { '-3,-4': [], '-4,-4': [], '0,0': [] }
  broadGroundCover(tiles, walk)
  expect(tiles['0,0']).toHaveLength(0)
  const plants = Object.values(tiles).flat()
  expect(plants.length).toBeGreaterThan(180)
  expect(plants.length).toBeLessThan(700)
  for (const p of plants) {
    const [x, y, z, h] = p,
      r = reach * h
    expect(y).toBe(walk(x, z))
    expect(x - r >= -189.25 || x + r <= -193.93).toBe(true)
    expect(x - r).toBeGreaterThan(-213.06)
    expect(x + r).toBeLessThan(-172.87)
    expect(z - r).toBeGreaterThan(-260.18)
    expect(z + r).toBeLessThan(-250.12)
    expect(solid(x, z, r)).toBe(false)
    const look = plantLook(p, () => {
      throw Error('consumed the next garden seed')
    })
    expect(h * look.rise).toBeLessThan(0.44)
  }
})
