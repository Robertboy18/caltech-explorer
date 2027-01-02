import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { createContacts } from '../src/gameplay/contacts'
import { inside } from '../src/gameplay/geo'
import {
  olivePlanter,
  oliveRow,
  oliveTreeLevel,
  plantOlive,
  oliveFurniture,
} from '../src/world/grounds/oliveWalk'
import { walk } from './terrainFixture'

const planters = data.surfaces.filter(([k, p]) => k === 'Raised planters' && olivePlanter(p))
function layout() {
  const contacts = createContacts()
  const b = {
    contacts,
    steps: { shrubs: [] },
    vertex() {},
    quad() {},
    box() {},
    cyl() {},
    shape() {},
  }
  for (const [, p] of planters) plantOlive(b, p)
  oliveFurniture(b, walk)
  return (x, z, pad = 0.52, lo = 0) =>
    contacts.hits(x, z, pad, walk(x, z) + lo, walk(x, z) + 2.1 + lo)
}

test('the surveyed Olive Walk planters each carry a single olive at soil level', () => {
  expect(planters).toHaveLength(14)
  expect(oliveRow).toHaveLength(14)
  for (const [, ring] of planters) {
    const members = oliveRow.filter(([x, z]) => inside(ring, x, z))
    expect(members).toHaveLength(1)
    const [x, z, k, h, , , forked] = members[0]
    expect(k).toEqual(3)
    expect(h).toBeGreaterThan(5.8)
    expect(forked).toBe('olive')
    const y = oliveTreeLevel(x, z)
    expect(y).toBeGreaterThanOrEqual(walk(x, z) - 0.05)
    expect(y).toBeLessThan(walk(x, z) + 0.48)
  }
  expect(oliveTreeLevel(170, 89)).toBeUndefined()
})

test('curbs and lamps clear the five residential map arrivals and both approaches', () => {
  const blocked = layout()
  for (const [x, z] of oliveRow) expect(blocked(x, z, 0.18)).toBe(true)
  for (const x of [177, 185, 217, 226, 246]) expect(blocked(x, 94, 0.82), String(x)).toBe(false)
  for (let x = 147; x < 267; x += 0.15)
    for (const z of [91.4, 92.65, 93.72, 94]) expect(blocked(x, z), String([x, z])).toBe(false)
  for (const x of [199.41, 235.1])
    for (let z = 94; z < 104.6; z += 0.14) expect(blocked(x, z), String([x, z])).toBe(false)
  // Short palms mark the two ends of the south arcade.
  for (const [x, z] of [
    [205.855, 101.393],
    [230.54, 102.57],
  ])
    expect(blocked(x, z)).toBe(true)
  for (const [x, z] of [
    [201.636, 88.203],
    [201.636, 86.873],
    [205.99, 103],
    [235.22, 103.46],
  ])
    expect(blocked(x, z)).toBe(false)
  // The top landing cuts into the mapped Page planter. It is never a tree well.
  for (let x = 194.42; x < 200.7; x += 0.1) expect(blocked(x, 84.409, 0.55), String(x)).toBe(false)
  expect(blocked(193, 97.5, 0.22, 0.93)).toBe(false)
})

test('the continuous Fleming hedge ends clear of the west approach and the cannon',()=>{
  const blocked=layout()
  for(let x=168.51;x<196.15;x+=.24) expect(blocked(x,104.353,.22)).toBe(true)
  for(let x=163;x<199;x+=.137) expect(blocked(x,107.05,.52)).toBe(false)
  for(const x of [167.44,199.14]) expect(blocked(x,104.353)).toBe(false)
})
