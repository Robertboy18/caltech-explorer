import { test, expect } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { passage } from '../src/world/chen/chen'
import { walkX } from '../src/world/chen/chenPlan'

function check() {
  const y = 3.15
  const contacts = createContacts()
  const boxes = [], cylinders = []
  passage({
    contacts,
    steps: { solids: contacts },
    box(...args) { boxes.push(args) },
    cyl(...args) { cylinders.push(args) },
    tread() {},
    fine(fn) { fn() },
  }, y)
  return {
    boxes, cylinders,
    hits: (x, z, r = .25, low = 0, high = 2.1) => contacts.hits(x, z, r, y + low, y + high),
  }
}

test('covered round tables flank the Chen walk without filling the shared aisle', () => {
  const { cylinders, hits } = check()
  const tops = cylinders.filter(([, , , r, h]) => r > .32 && r <= .46 && h < .1)
  expect(tops).toHaveLength(4)
  expect(tops.filter(([x]) => x < -165.75)).toHaveLength(3)
  for (const [x, , z] of tops) {
    expect(hits(x, z)).toBe(true)
    expect(hits(x, z, .15, 1.06, 2)).toBe(false)
  }
  for (let z = -306; z <= -280; z += .1)
    expect(hits(walkX, z, .72)).toBe(false)
  for (let x = -169.7; x < -166; x += .1)
    expect(hits(x, -292.9, .46)).toBe(false)
})

test('the real service ledge projects from the east wall and stops below the glass', () => {
  const { boxes, hits } = check()
  const edge = boxes.find(([x,y,z,w,h,d]) => x > -161.4 && x < -160.95 && z > -299 &&
    z < -295 && y > 4 && y < 4.45 && w > .32 && h < .12 && d > 1.3)
  expect(edge).toBeDefined()
  expect(hits(edge[0], edge[2], .07, .9, 1.1)).toBe(true)
  expect(hits(edge[0], edge[2], .07, 1.3, 2.1)).toBe(false)
})
