import { test, expect } from 'vitest'
import { terraceFlight } from '../src/world/athenaeum/terraceFlight'

function build() {
  const treads = [],
    boxes = [],
    contacts = [],
    walls = []
  const shape = (x, y, z, w, h, d, c, yaw, roll, pitch = 0) => ({ x, y, z, w, h, d, c, pitch })
  const contact = (x, z, w, d, angle, bottom, top) => ({ x, z, w, d, angle, bottom, top })
  terraceFlight({
    tread: (...a) => treads.push(shape(...a)),
    box: (...a) => boxes.push(shape(...a)),
    cyl: () => {},
    steps: {
      solids: {
        box: (...a) => contacts.push(contact(...a)),
        wall: (...a) => walls.push(contact(...a)),
      },
    },
  })
  return { treads, boxes, contacts, walls }
}

const covers = (p, x, z) => Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2
const surface = (treads, x, z) => {
  const tops = treads.filter((p) => covers(p, x, z)).map((p) => p.y + p.h / 2)
  return tops.length ? Math.max(...tops) : null
}

test('four equal rises climb north across the whole flight', () => {
  const { treads } = build()
  expect(treads.length).toBe(4)
  for (const x of [296.885, 298, 299.115]) {
    for (const [z, y] of [
      [67.74, -1.2575],
      [67.385, -1.2575],
      [67.365, -1.115],
      [67.01, -1.115],
      [66.99, -0.9725],
      [66.635, -0.9725],
      [66.615, -0.83],
      [66.135, -0.83],
    ])
      expect(surface(treads, x, z), [x, z] + '').toBeCloseTo(y, 5)
  }
  for (const [x, z] of [
    [298, 67.76],
    [298, 66.115],
    [296.865, 67.5],
    [299.135, 67.5],
  ])
    expect(surface(treads, x, z), [x, z] + '').toBe(null)
})

test('pale treads overhang recessed supports that meet without a slot', () => {
  const { treads, boxes } = build()
  const supports = boxes.filter((p) => p.c === '#c9c4bc')
  expect(supports.length).toBe(4)
  for (const [i, p] of supports.entries()) {
    const tread = treads[i]
    expect(tread.c).toBe('#ede5da')
    expect(tread.z + tread.d / 2 - (p.z + p.d / 2)).toBeCloseTo(0.023, 5)
    expect(p.y + p.h / 2).toBeCloseTo(tread.y - tread.h / 2, 5)
    if (i) expect(p.z + p.d / 2).toBeCloseTo(supports[i - 1].z - supports[i - 1].d / 2, 5)
  }
  expect(supports[3].z - supports[3].d / 2).toBeCloseTo(66.125, 5)
})

test('each tread registers a contact held below its walking surface', () => {
  const { treads, contacts } = build()
  expect(contacts.length).toBe(4)
  for (const [i, c] of contacts.entries()) {
    const p = treads[i],
      top = p.y + p.h / 2
    expect([c.x, c.z, c.w, c.d, c.angle]).toEqual([p.x, p.z, p.w, p.d, 0])
    expect(c.top).toBeCloseTo(top - 0.35, 5)
    expect(c.bottom).toBeCloseTo(top - 0.8, 5)
  }
})

test('two dark rectangular rails stand on the flight and stop a rider', () => {
  const { boxes, walls } = build()
  expect(walls.length).toBe(2)
  for (const [i, x] of [296.94, 299.06].entries()) {
    const parts = boxes.filter((p) => p.c === '#222526' && p.x === x)
    const posts = parts.filter((p) => p.h > p.d).sort((a, c) => a.z - c.z)
    const bars = parts.filter((p) => p.d > p.h)
    expect(posts.length).toBe(4)
    expect(bars.length).toBe(3)
    bars.sort((a, c) => a.z - c.z)
    expect(posts[0].y - posts[0].h / 2).toBeCloseTo(-0.83, 5)
    expect(posts[3].y - posts[3].h / 2).toBeCloseTo(-1.4, 5)
    const grips = [bars[0].y, bars[0].y, bars[2].y, bars[2].y]
    expect(grips[0] - grips[3]).toBeCloseTo(0.57, 4)
    for (const [j, p] of bars.entries()) {
      const dz = (p.d / 2) * Math.cos(p.pitch),
        dy = (p.d / 2) * Math.sin(p.pitch)
      expect(p.z - dz).toBeCloseTo([66.125, 66.5, 67.75][j])
      expect(p.z + dz).toBeCloseTo([66.5, 67.75, 68.125][j])
      expect(p.y + dy).toBeCloseTo(grips[j])
      expect(p.y - dy).toBeCloseTo(grips[j + 1])
    }
    const handrail = grips[0] + 0.025
    for (const [i, p] of posts.entries()) expect(p.y + p.h / 2).toBeCloseTo(grips[i], 4)
    const wall = walls[i]
    expect(wall.x).toBe(x)
    expect(wall.z - wall.d / 2).toBeCloseTo(66.125, 5)
    expect(wall.z + wall.d / 2).toBeCloseTo(68.125, 5)
    expect(wall.bottom).toBeCloseTo(-1.4, 5)
    expect(wall.top).toBeCloseTo(handrail, 5)
  }
})
