import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { stairTower } from '../src/world/annenberg/annenberg'

test('Annenberg corner infill and soffits clear the continuous roof deck', () => {
  const base = 3.25
  const roof = base + data.buildings.find(o => o.code === '016').h
  const caps = []
  const batch = {
    quad() {},
    box(x, y, z, w, h, d) {
      if (w > 1 && d > 1 && y + h / 2 > roof - .5)
        caps.push([x, z, y + h / 2])
    },
  }
  stairTower(batch, batch, () => base)
  for (const east of [true, false])
    for (const north of [true, false])
      expect(caps.some(([x,z]) => (x > 133) === east && (z < -230) === north)).toBe(east || north)
  for (const [x,z,top] of caps)
    expect(top, `roof clearance at ${x}, ${z}`).toBeLessThan(roof - .05)
})

test('the upper west wall stays flush above the foot of the stairs', () => {
  const projections = []
  const batch = {
    quad() {},
    box(x, y, z, w, h, d) {
      if (x < 108.6 && z >= -221.88 && z <= -219.56 && y + h / 2 > 3.5)
        projections.push([x, y, z])
    },
  }
  stairTower(batch, batch, () => 0)
  expect(projections).toEqual([])
})
