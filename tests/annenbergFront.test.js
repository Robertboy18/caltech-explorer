import { test, expect } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { staticBlock } from '../rooms/playfield'
import { northSign, stairBarrier, stairTower } from '../src/world/annenberg/annenberg'

const base = 3.25, grade = 3.1, wall = -243.05
const doors = [143.33, 154.53]
const ground = (x, z) => z < -230 ? grade : base

function record() {
  const boxes = []
  const batch = kind => ({
    quad() {},
    box(x, y, z, w, h, d, color, angle = 0) {
      // Keep the parts parallel to the north front, east of the west wing.
      if (Math.abs(Math.sin(angle)) > .01 || z > -242.9 || x < 137.25) return
      boxes.push({ kind, x, w, h, d, color, left: x - w / 2, right: x + w / 2,
        bottom: y - h / 2, top: y + h / 2, front: z - d / 2, back: z + d / 2 })
    },
  })
  stairTower(batch('solid'), batch('glass'), ground)
  return boxes
}
const boxes = record()
const solid = boxes.filter(o => o.kind === 'solid')
const fascia = solid.find(o => Math.abs(o.w - 19.2) < .01)
const columns = solid.filter(o => o.w < .2 && o.d < .2 && o.h > 3 && o.front < wall - .6)
const greens = solid.filter(o => o.color === '#526f56')

test('one fascia spans both entrances without reaching the stair', () => {
  expect(fascia.left).toBeGreaterThan(137.21)
  expect(fascia.right).toBeLessThan(156.53)
  expect(wall - fascia.front).toBeGreaterThan(.9)
  expect(wall - fascia.front).toBeLessThan(1)
  expect(fascia.bottom - grade).toBeGreaterThan(3)
  expect(fascia.bottom).toBeLessThan(base + 3.85)
  expect(fascia.top).toBeGreaterThan(base + 3.85)
  for (const o of boxes.filter(o => o.front < wall - .4 && o.left < 156.5))
    expect(o.right).toBeLessThan(156.531) // The existing bay canopy ends on the wall line.
})

test('the wordmark fits the fascia and sits in front of it', () => {
  // The sign helper sets its lettering .081 m outside the given z.
  const { x, y, z, width, height } = northSign, plane = z - .081
  expect(x - width / 2).toBeGreaterThan(fascia.left)
  expect(x + width / 2).toBeLessThan(fascia.right)
  expect(base + y - height / 2).toBeGreaterThan(fascia.bottom)
  expect(base + y + height / 2).toBeLessThan(fascia.top)
  expect(fascia.front - plane).toBeGreaterThan(.02)
  expect(fascia.front - plane).toBeLessThan(.05)
  for (const o of solid)
    if (o.right > x - width / 2 && o.left < x + width / 2 &&
        o.top > base + y - height / 2 && o.bottom < base + y + height / 2)
      expect(o.front).toBeGreaterThan(plane)
})

test('slim columns run from the terrain to the fascia, clear of the doors', () => {
  expect(columns.length).toBeGreaterThanOrEqual(4)
  for (const o of columns) {
    expect(o.bottom).toBeLessThan(grade)
    expect(o.top).toBeGreaterThan(fascia.bottom)
    expect(o.front).toBeGreaterThan(fascia.front)
    expect(stairBarrier(o.x, (o.front + o.back) / 2)).toBe(true)
    for (const x of doors) expect(Math.abs(o.x - x)).toBeGreaterThan(2)
  }
  for (let z = -246; z <= -243.1; z += .1) {
    for (const x of doors)
      for (const u of [-1.3, 0, 1.3]) expect(stairBarrier(x + u, z)).toBe(false)
    for (const x of [156.9, 157.78, 158.6]) expect(stairBarrier(x, z)).toBe(false)
  }
})

test('narrow green panels fill the storey between broad panes', () => {
  expect(greens.length).toBeGreaterThanOrEqual(4)
  const row = [...greens].sort((a, b) => a.x - b.x)
  for (const [i, o] of row.entries()) {
    expect(o.w).toBeLessThan(.7)
    expect(o.bottom).toBeLessThan(grade)
    expect(o.top).toBeGreaterThan(fascia.bottom)
    if (i) expect(o.left - row[i - 1].right).toBeGreaterThan(1.8)
  }
  // No wide opaque infill remains in the ground-floor glazing.
  expect(solid.filter(o => o.color === '#829f95' && o.top < base + 3.85)).toEqual([])
})

test('each entrance has two dark leaves, silver pulls and glazed transoms', () => {
  for (const x of doors) {
    const near = boxes.filter(o => Math.abs(o.x - x) < 1.3 && o.front < wall - .15)
    const leaves = near.filter(o => o.color === '#1c272c')
    const pulls = near.filter(o => o.color === '#cfd3d2')
    const transoms = near.filter(o => o.kind === 'glass')
    for (const pair of [leaves, pulls, transoms]) {
      expect(pair).toHaveLength(2)
      expect((pair[0].x + pair[1].x) / 2).toBeCloseTo(x)
    }
    for (const o of leaves) {
      expect(o.bottom - grade).toBeGreaterThan(0)
      expect(o.bottom - grade).toBeLessThan(.1)
    }
    for (const o of pulls) {
      expect(o.w).toBeLessThan(.05)
      expect(o.front).toBeLessThan(leaves[0].front)
    }
    for (const o of transoms) {
      expect(o.bottom).toBeGreaterThan(leaves[0].top)
      expect(o.top).toBeLessThan(fascia.bottom)
      expect(o.h).toBeGreaterThan(.4)
    }
  }
})

test('overlapping parts of the entrance never share a front plane', () => {
  const parts = boxes.filter(o => o.front < wall - .08)
  for (const [i, a] of parts.entries())
    for (const b of parts.slice(i + 1)) {
      const overlap = Math.min(a.right, b.right) - Math.max(a.left, b.left) > .001 &&
        Math.min(a.top, b.top) - Math.max(a.bottom, b.bottom) > .001
      if (overlap) expect(Math.abs(a.front - b.front)).toBeGreaterThan(.01)
    }
})

test('the columns, low fascia and doorway glazing are physically present in flight and on a bicycle', () => {
  const contacts = createContacts()
  const panes = []
  const b = {
    contacts, box() {},
    quad(a,b,c,d,tint,shade,light) {
      if (Math.abs(a[2]+243.304)<.01 && c[1]-a[1]>1.9) panes.push({a,c,light})
    },
  }
  stairTower(b, { ...b }, ground)
  const terrain = Object.assign((x,z) => ground(x,z), {contacts})
  const empty=()=>false
  const fly=(x,z,y)=>!!flightBlocked(empty,empty,terrain,x,z,grade+y)
  const groundBlock=(x,z,bike)=>!!obstruction(empty,empty,terrain,x,z,undefined,bike)
  for(const {x} of columns) {
    expect(fly(x,-243.85,1.86)).toBe(true)
    expect(groundBlock(x+.4,-243.85,true)).toBe(true)
    expect(groundBlock(x+.5,-243.85,true)).toBe(false)
  }
  for(const x of doors) {
    expect(fly(x,-243.65,3.85)).toBe(true)
    expect(fly(x,-243.65,1.68)).toBe(false)
    for (const side of [-1, 1]) {
      expect(fly(x + side * .625,-243.304,1.93)).toBe(true)
      expect(groundBlock(x + side * .625,-243.304,true)).toBe(true)
    }
    expect(groundBlock(x,-244.25,true)).toBe(false)
    expect(groundBlock(x,-244.25,false)).toBe(false)
    expect(panes.filter(p=>Math.abs(p.a[0]-x)<1.52)).toHaveLength(2)
  }
})

test('the room mask keeps the columns solid without closing either entrance', () => {
  for(const {x} of columns) expect(staticBlock(x,-243.85),String(x)).toBe(true)
  for(const x of doors) expect(staticBlock(x,-244.4)).toBe(false)
})

test('the low tufts by the north stair stay in soil, clear of the concrete and both door paths', () => {
  const plants = []
  const b = {box(){}, quad(a,b,c,d) {
    if (a[2] < -246 && a[2] > -260 && c === d) plants.push([(a[0]+b[0])/2,(a[2]+b[2])/2])
  }}
  stairTower(b,b,ground)
  expect(plants.length).toBeGreaterThan(40)
  for (const [x,z] of plants) {
    expect(z < -251.52 || z > -249.95).toBe(true)
    expect(x < 141.46 || (x > 145.13 && x < 152.41)).toBe(true)
  }
})
