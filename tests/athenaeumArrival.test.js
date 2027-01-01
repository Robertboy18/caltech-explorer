import * as T from 'three'
import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { athenaeum } from '../src/world/athenaeum/east'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { isWindow } from '../src/materials/glazing'
import { ride } from '../src/gameplay/motion'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { waterEdges } from '../src/gameplay/water'
import { grid, survey } from './terrainFixture'

const club = structuredClone(data.buildings.find(o => o.code === '061'))
placeBuilding(club, grid.elevation)
const base = club.base, at = buildingIndex([club]), wet = waterEdges(data)
const contacts = createContacts(), steps = stepIndex()
const batch = new Batch({ add: steps.add, shrubs: [], blooms: [], contacts }, [])
athenaeum(batch, club, grid.elevation)
const ground = walkingSurface(survey, grid.elevation, steps)
ground.contacts = contacts
const blocked = (x, z, bike = false, wheel = false) =>
  !!obstruction(at, wet, ground, x, z, undefined, bike, wheel)
const geometry = new T.BufferGeometry()
geometry.setAttribute('position', new T.BufferAttribute(batch.p.slice(0, batch.count * 3), 3))
const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))

// Heights in these sight lines are above the club datum, not above the lawn.
function sight(x, height, z, direction = [1, 0, 0]) {
  const ray = new T.Raycaster(new T.Vector3(x, base + height, z), new T.Vector3(...direction).normalize())
  const [hit] = ray.intersectObject(mesh)
  if (!hit) return {}
  const i = hit.face.a
  return {
    closeOnly: batch.trim.some((start, k) => k % 2 === 0 && i >= start && i < batch.trim[k + 1]),
    glass: isWindow(batch.panes[i]),
    color: new T.Color().fromArray(batch.c, i * 3).getHexString(),
    x: hit.point.x, h: hit.point.y - base,
  }
}

test('the distant mesh retains the glass without subpixel grille lines', () => {
  for (const [x, h, z] of [[292, 4.04, 108.355], [325, 13.7, 95.5]]) {
    expect(sight(x, h, z).closeOnly).toBe(true)
    expect(sight(x, h, z + 0.12)).toMatchObject({ glass: true, closeOnly: false })
  }
})

test('five separate stepped clerestory lights clear the arcade from the west lawn', () => {
  const x = 290.5, eye = grid.elevation(x, 95.5) - base + 1.65
  for (let i = -2; i <= 2; i++) {
    const z = 95.5 + 2.2 * i
    const light = sight(x, eye, 95.5, [330 - x, 13.7 - eye, z + 0.16 - 95.5])
    expect(light.glass).toBe(true)
    expect(light.x).toBeCloseTo(330, 0)
    expect(sight(325, 14.42, z + 0.8).color).toBe('f1e7d1')
    expect(sight(325, 14.42, z + 0.16).glass).toBe(true)
    expect(sight(325, 13.7, z + 1.1).color).toBe('f1e7d1')
  }
})

test('the raised west roof blocks flight and labels while the entry underneath stays clear', () => {
  const edge = sight(329.68, 22, 95.5, [0, -1, 0])
  expect(edge.h).toBeCloseTo(15.1, 0)
  const crosses = (x, y) => contacts.hits(x, 95.5, 0.08, base + y - 0.08, base + y + 0.08)
  for (const x of [329.68, 330.25, 331.5, 332.85, 333.3]) {
    const roof = sight(x, 22, 95.5, [0, -1, 0]).h
    expect(crosses(x, roof)).toBe(true)
    expect(crosses(x, roof + 0.45)).toBe(false)
  }
  expect(contacts.blocksView({ x: 326, z: 95.5, y: base + 13.4 },
    { x: 342, z: 95.5, y: base + 13.4 })).toBe(true)
  for (const x of [329, 330.5, 332]) expect(crosses(x, 3.65)).toBe(false)
})

test('each lawn-facing loggia has a barred casement on a projecting sill and a recessed centre light', () => {
  for (const [face, z, high] of [[302.34, 81.23, 9.4], [302.37, 108.355, 9.63]]) {
    expect(sight(292.5, 4.04, z + 0.12).glass).toBe(true)
    expect(sight(292.5, 4.04, z).color).toBe('272f2c')
    const sill = sight(face - 0.3, 3.3, z, [0, -1, 0])
    expect(sill.h).toBeCloseTo(2, 0)
    expect(contacts.hits(face - 0.3, z, 0.05, base + 1.89, base + 2.1)).toBe(true)
    expect(contacts.hits(face - 0.7, z, 0.08, base + 3.9, base + 4.15)).toBe(false)
    const middle = sight(292.5, high, z + 0.2)
    expect(middle.glass).toBe(true)
    expect(middle.x).toBeGreaterThan(face + 2.8)
  }
})

test('ivy flanks the south casement with the grille still visible between the stems', () => {
  for (const z of [106.8, 109.91]) {
    const leaf = sight(293, 3.82, z)
    const { r, g, b } = new T.Color('#' + leaf.color)
    expect(g).toBeGreaterThan(Math.max(r, b) * 1.15)
    expect(leaf.x).toBeGreaterThan(301.9)
  }
})

test('three doors and three small lights share the balcony west of the drive, with only two windows above', () => {
  const south = (x, h) => sight(x, h, 115, [0, 0, -1])
  for (const centre of [308.2, 310.2, 312.2]) {
    expect(south(centre + 0.13, 5.7).glass).toBe(true)
    expect(south(centre + 0.13, 2.55).glass).toBe(true)
  }
  expect(south(310.2, 9.7).color).toBe('f1e7d1')
  for (const x of [308.2, 312.2]) expect(south(x + 0.13, 9.7).glass).toBe(true)
})

test('the garden arch on the hall axis and the three bays on each side have matching columns and gaps', () => {
  const h = -0.67 - base + 1.5
  for (const x of [309.25, 312.55]) {
    for (const z of [89.929, 92.157, 94.386, 96.614, 98.843, 101.071]) {
      expect(sight(x - 0.8, h, z).x).toBeCloseTo(x - 0.19, 2)
      expect(blocked(x, z)).toBe(true)
      expect(blocked(x, z, true)).toBe(true)
      expect(flightBlocked(at, wet, ground, x, z, ground(x, z) + 1.65)).toBeTruthy()
    }
    for (const z of [88.814, 91.043, 93.271, 95.5, 97.729, 99.957, 102.186]) {
      expect(sight(x - 0.8, h, z).x ?? Infinity).toBeGreaterThan(x + 0.5)
      expect(blocked(x, z)).toBe(false)
      expect(blocked(x, z, true)).toBe(false)
    }
  }
})

test('the five garden steps and the open west drive lane ride cleanly in both directions', () => {
  for (const [start, end, z] of [[303, 327, 95.5], [313.7, 321.5, 123.9]]) {
    for (const [x, goal] of [[start, end], [end, start]]) {
      const p = { x, z, yaw: Math.sign(goal - x) * Math.PI / 2 }
      expect(ride(p, 0, Math.abs(goal - x), ground, (u, v, wheel) => blocked(u, v, !wheel, wheel))).toBe(true)
      expect(p.x).toBeCloseTo(goal, 4)
      expect(p.z).toBeCloseTo(z, 4)
    }
  }
})

test('the half-metre room survey still sees both rows of posts and the clear centre', () => {
  // Same four-corner decision as scripts/bake-room-motion.mjs.
  function solid(x, z) {
    return blocked(x, z) && blocked(x + 0.5, z) &&
      blocked(x, z + 0.5) && blocked(x + 0.5, z + 0.5)
  }
  for (const x of [309, 312.5]) {
    for (const z of [89.5, 92, 94, 96.5, 98.5, 101]) expect(solid(x, z), [x, z].join()).toBe(true)
    expect(solid(x, 95.5)).toBe(false)
  }
  for (const x of [303, 306.5])
    for (const z of [90, 92.5, 98, 100.5]) expect(solid(x, z)).toBe(false)
  expect(solid(316.5, 121.5)).toBe(true)
  expect(solid(316.5, 123.5)).toBe(false)
})

test('the distant garden columns keep their shafts without the small collars', () => {
  for (const x of [309.25, 312.55, 325.35]) {
    const z = x > 320 ? 93.94 : 94.386
    const foot = ground(x, z) - base
    expect(sight(x - 0.8, foot + 0.12, z).closeOnly).toBe(true)
    expect(sight(x - 0.8, foot + 1.5, z).closeOnly).toBe(false)
  }
})

test('the west drive has two low screened openings, two supports and one open carriage bay', () => {
  const x = 316.61
  for (const z of [118.642, 122.158]) {
    expect(sight(315.8, 2.6, z).x).toBeCloseTo(x - 0.2, 1)
    expect(contacts.hits(x, z, 0.06, base + 2.5, base + 2.7)).toBe(true)
    expect(blocked(x, z)).toBe(true)
  }
  for (const z of [116.883, 120.4, 121.5]) {
    expect(sight(315.8, 0.7, z).x).toBeCloseTo(x - 0.21, 1)
    expect(sight(315.8, 2.6, z).x ?? Infinity).toBeGreaterThan(317.5)
    expect(contacts.hits(x, z, 0.06, base + 0.3, base + 0.8)).toBe(true)
    expect(contacts.hits(x, z, 0.06, base + 2.5, base + 2.7)).toBe(false)
    expect(blocked(x, z)).toBe(true)
  }
  for (const z of [123.1, 123.9, 124.6]) {
    expect(blocked(x, z)).toBe(false)
    expect(blocked(x, z, true)).toBe(false)
    expect(flightBlocked(at, wet, ground, x, z, ground(x, z) + 1.65)).toBeFalsy()
  }
})

test('flight passes over the two low west parapets, avoiding the pots and upright columns', () => {
  for (const z of [116.883,120.4]) {
    for (let x=315.99; x<317.93; x+=.07) {
      expect(flightBlocked(at,wet,ground,x,z,base+2.97),x+','+z).toBeFalsy()
    }
    expect(flightBlocked(at,wet,ground,316.61,z,base+1.99)).toBeTruthy()
    expect(flightBlocked(at,wet,ground,316.61,z+.65,base+2.38)).toBeTruthy()
  }
  for (const z of [118.642,122.158])
    expect(flightBlocked(at,wet,ground,316.61,z,base+2.97)).toBeTruthy()
  expect(flightBlocked(at,wet,ground,325.38,120.4,base+2.97)).toBeTruthy()
  expect(flightBlocked(at,wet,ground,316.61,126.5,base+3.1)).toBeTruthy()
})

test('both shallow flights support a landing from above and stay accessible from the drive',()=>{
  for(const x of [317.55,324.45]){
    let y=ground(x,118.6)
    for(let z=118.58; z>114.35; z-=.05){
      const h=ground(x,z)
      expect(Math.abs(h-y),x+','+z+' previous '+(y-base)).toBeLessThan(.238)
      expect(blocked(x,z),x+','+z).toBe(false)
      y=h
    }
    for(let i=0;i<7;i++)
      expect(ground(x,117.92-.32*i)-base).toBeCloseTo(.177*(i+1),2)
    expect(y-base).toBeCloseTo(1.24)
  }
  expect(ground(317.2,116.883)-base).toBeCloseTo(.708)
  expect(blocked(321,115.71)).toBe(true)
  expect(blocked(318.19,117)).toBe(true)
  expect(blocked(323.83,117)).toBe(true)
  expect(flightBlocked(at,wet,ground,317.2,116.883,base+2.97)).toBeFalsy()
})

test('the west patio has a glazed end to the lobby and clear centre passage', () => {
  for (const z of [94.71, 95.14, 95.86, 96.29]) {
    const pane = sight(326.56, -0.67 - base + 1.52, z)
    expect(pane.glass).toBe(true)
    expect(pane.x).toBeGreaterThan(332.56)
    expect(pane.closeOnly).toBe(false)
  }
  for (let x = 326; x < 328; x += .2) expect(blocked(x, 95.5)).toBe(false)
})

test('the three arcade rows carry flared capitals with a square abacus and shaded throat', () => {
  const floor = -.67 - base
  for (const x of [309.25, 312.55, 325.35]) {
    const z = x > 320 ? 93.94 : 94.386
    const neck = sight(x - 1, floor + 2.52, z)
    const flare = sight(x - 1, floor + 2.838, z)
    expect(flare.x).toBeLessThan(neck.x - .066)
    expect(flare.closeOnly).toBe(true)
    expect(flare.color).not.toBe(neck.color)
    const corners = [-.26, .26].map(v => sight(x - 1, floor + 3.006, z + v))
    for (const end of corners) {
      expect(end.x).toBeCloseTo(x - .327, 2)
      expect(end.closeOnly).toBe(true)
    }
  }
})

test('the two wall recesses face the lawn between the three patio windows', () => {
  const floor = -.67 - base
  for (const side of [-1, 1]) {
    const z = 95.5 + side * 3.12
    const oval = sight(326, floor + 1.84, z)
    expect(oval.glass).toBe(false)
    expect(oval.color).toBe('35332c')
    expect(oval.x).toBeGreaterThan(327.63)
    const lantern = sight(326.6, floor + 2.5, z, [0, 1, 0])
    expect(lantern.h).toBeGreaterThan(floor + 2.55)
    expect(lantern.h).toBeLessThan(floor + 3.2)
    const glass = sight(326, floor + 1.72, 95.5 + side * 6.24 + .32)
    expect(glass.glass).toBe(true)
  }
})

test('each recess holds a bust: a head on a neck above broader shoulders', () => {
  const floor = -.67 - base
  for (const side of [-1, 1]) {
    const z = 95.5 + side * 3.12
    const width = (h) => .02 * Array.from({ length: 31 }, (_, i) => z + .02 * (i - 15))
      .filter(at => sight(326, floor + h, at).color === '35332c').length
    const shoulders = width(1.8), neck = width(1.94), head = width(2.08)
    expect(shoulders).toBeGreaterThan(.33)
    expect(neck).toBeGreaterThan(.06)
    expect(neck).toBeLessThan(head - .05)
    expect(head).toBeGreaterThan(.15)
    expect(head).toBeLessThan(shoulders - .1)
    // Rounded rather than a block: the face curves back towards the sides.
    const nose = sight(326, floor + 2.065, z).x
    expect(sight(326, floor + 2.065, z + .075).x - nose).toBeGreaterThan(.02)
  }
})

test('the recessed centre opening meets both jambs above the spring of its arch', () => {
  const floor = -.67 - base
  for (const s of [-1, 1]) {
    const wall = sight(326.89, floor + 3.425, 95.5 + 1.25 * s)
    expect(wall.x).toBeCloseTo(327.75, 2)
    expect(wall.glass).toBe(false)
    expect(wall.closeOnly).toBe(false)
  }
})

test('the masonry supporting the patio roof survives when the carvings drop away', () => {
  for (const x of [309.25, 312.55, 325.35]) {
    const pier = sight(x - .65, -.67 - base + 3.48, x > 320 ? 93.94 : 94.386)
    expect(pier.x).toBeCloseTo(x - .27, 2)
    expect(pier.closeOnly).toBe(false)
  }
})

test('the chains stay with the patio lanterns in the far batch', () => {
  for (const [x, z] of [[310.9, 95.5], [326.6, 92.38], [326.6, 98.62]]) {
    const chain = sight(x - .6, -.67 - base + 4, z)
    expect(chain.x).toBeCloseTo(x - .017, 2)
    expect(chain.closeOnly).toBe(false)
  }
})

test('the capital leaves land on the bell and run into its square top', () => {
  let leaves = 0
  for (let i = 0; i < batch.count; i++) {
    const [x, y, z] = batch.p.subarray(i * 3, i * 3 + 3)
    if (Math.abs(x - 309.25) > .4 || Math.abs(z - 94.386) > .4) continue
    // Each leaf starts at its dark root. The third vertex is the lit tip.
    if (Math.abs(y + .67 - 2.67) > .001) continue
    if (new T.Color().fromArray(batch.c, i * 3).getHexString() !== 'c9b191') continue
    expect(Math.hypot(x - 309.25, z - 94.386)).toBeLessThan(.21)
    expect(batch.p[3 * (i + 2) + 1] + .67).toBeGreaterThanOrEqual(2.91)
    leaves++
    i += 5
  }
  expect(leaves).toBe(10)
})

test('the garden arch keeps its full silhouette but drops the 4 cm side faces in flight', () => {
  const floor = -.67 - base
  // A vertical ray underneath the projecting moulding hits the short return.
  const edge = sight(308.96, floor + 4.03, 95.5, [0, 1, 0])
  expect(edge.h).toBeCloseTo(floor + 4.2, 2)
  expect(edge.closeOnly).toBe(true)
  const face = sight(308.41, floor + 4.262, 95.5)
  expect(face.x).toBeCloseTo(308.94, 2)
  expect(face.closeOnly).toBe(false)
})
