import { expect, test } from 'vitest'
import { createContacts } from '../src/contacts'
import { courtArcades, courtPlantings } from '../src/residenceArcades'
import { averyBarrier } from '../src/avery'
import { averyTables, patioFurniture } from '../src/terrace'
import { grid } from './terrainFixture'

const at = [159.4, -293.8]
const nearAvery = ([x, z]) => x > 135 && x < 204 && z > -301 && z < -271

const boxes = []
const contacts = createContacts()
const batch = new Proxy(
  { contacts, box: (...args) => boxes.push(args), steps: { shrubs: [] } },
  { get: (target, name) => target[name] ?? (() => {}) },
)
courtArcades(batch, grid.elevation)
const y = grid.elevation(...at)
const hits = (x, z, radius) => contacts.hits(x, z, radius, y - 1, y + 2)

test('one mature broadleaf tree stands beyond the Avery terrace', () => {
  const trees = courtPlantings.filter(nearAvery)
  expect(trees).toHaveLength(1)
  const [x, z, type, height, , , , spread] = trees[0]
  expect([x, z, type, height]).toEqual([...at, 0, 9.7])
  expect(Number.isFinite(spread)).toBe(true)
})

test('the tree has a low solid well', () => {
  const soil = boxes.find(([x, , z, w]) => x === at[0] && z === at[1] && w > 1)
  expect(soil[4]).toBeLessThan(0.6)
  expect(hits(...at, 0)).toBe(true)
  expect(contacts.hits(...at, 0, y + 0.3, y + 2)).toBe(false)
})

test('the well alone leaves the entire centre corridor clear', () => {
  const centre = (159.38 + 168.51) / 2
  for (let z = -300; z <= -278; z += 0.25) expect(hits(centre, z, 0.5)).toBe(false)
})

test('the actual aisle between the northern table pair fits a bicycle with the planter in place',()=>{
  const full=createContacts()
  const site=new Proxy({contacts:full,steps:{shrubs:[]}},{
    get:(target,name)=>target[name]??(()=>{}),
  })
  courtArcades(site,grid.elevation)
  patioFurniture(site,grid.elevation,averyTables)
  expect(averyBarrier(163.945,-300,0,.36)).toBe(true)
  expect(full.hits(165,-290,.36,y-1,y+2)).toBe(true)
  for (let z=-299.5;z<=-278;z+=.05) {
    const bottom=grid.elevation(161,z)
    expect(averyBarrier(161,z,0,.36)).toBe(false)
    expect(full.hits(161,z,.36,bottom,bottom+2.1),String(z)).toBe(false)
  }
})
