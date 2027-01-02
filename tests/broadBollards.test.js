import { test, expect } from 'vitest'
import { Scene } from 'three'
import { broadCrossing } from '../src/world/grounds/broadWalk'
import { createContacts } from '../src/gameplay/contacts'
import { carts } from '../src/gameplay/carts'
import { obstruction } from '../src/gameplay/navigation'
import { clearance } from '../src/wayfinding/journey'
import { staticBlock, arrivalBlock } from '../rooms/playfield.js'
import { grid, walk } from './terrainFixture'

const x = -220,
  middle = -263.13,
  inner = 1.22,
  outer = 2.7
function approach() {
  const contacts = createContacts(),
    posts = []
  const ground = Object.assign((a, b) => walk(a, b), { contacts })
  broadCrossing(
    {
      contacts,
      bench() {},
      box() {},
      cyl(u, y, z, r, h) {
        if (u === x && h > 0.75) posts.push({ u, y, z, r, h })
      },
    },
    grid.elevation,
  )
  const free = () => false
  function blocked(a, b, ride = false, wheel = false) {
    return !!obstruction(free, free, ground, a, b, undefined, ride, wheel)
  }
  return { contacts, posts, blocked, ground }
}
test('metal posts at the Wilson end of Broad Walk follow grade and meet feet and handlebars', () => {
  const { contacts, posts, blocked } = approach()
  expect(posts).toHaveLength(4)
  for (const [i, { u, y, z, r, h }] of posts.entries()) {
    expect(z - middle).toBeCloseTo([-outer, -inner, inner, outer][i])
    expect(r).toBeCloseTo(0.075)
    const g = grid.elevation(u, z)
    expect(y - h / 2).toBeLessThanOrEqual(g + 0.05)
    expect(y + h / 2).toBeGreaterThan(g + 0.84)
    expect(contacts.hits(x, z, 0.02, g + 0.9, g + 1)).toBe(true)
    expect(contacts.hits(x, z, 0.02, g + 0.95, g + 1)).toBe(false)
    expect(blocked(x, z)).toBe(true)
    expect(blocked(x, z, true)).toBe(true)
  }
})
test('walkers and riders have three openings, while carts have the wide middle one', () => {
  const { blocked, ground } = approach()
  const fleet = carts(new Scene(), ground, blocked, true)
  const side = (inner + outer) / 2
  for (const dz of [0, -side, side]) {
    const z = middle + dz
    for (const bike of [false, true]) {
      const clear = clearance(
        { ground, blocked, bikeBlocked: (a, b, wheel) => blocked(a, b, !wheel, wheel) },
        bike,
      )
      for (const s of [-1, 1]) expect(clear([x + 3 * s, z], [x - 3 * s, z])).toBe(true)
    }
    for (const s of [-1, 1]) {
      if (dz) expect(fleet.blocked(x, z, (s * Math.PI) / 2)).toBe(true)
      else
        for (const off of [-0.2, 0, 0.2])
          for (const angle of [-15, 0, 15]) {
            const yaw = (s * Math.PI) / 2 + (angle * Math.PI) / 180
            for (let k = -70; k <= 70; k++)
              expect(
                fleet.blocked(
                  x + k * 0.05 * Math.sin(yaw),
                  z + off - k * 0.05 * Math.cos(yaw),
                  yaw,
                ),
              ).toBe(false)
          }
    }
  }
})
test('saved room movements and arrivals use the same four posts and three openings', () => {
  for (const dz of [-outer, -inner, inner, outer, 0, -1.96, 1.96]) {
    const z = middle + dz,
      solid = Math.abs(dz) === inner || Math.abs(dz) === outer
    expect(staticBlock(x, z)).toBe(solid)
    for (const riding of [false, true]) expect(arrivalBlock(x, z, riding)).toBe(solid)
  }
})
