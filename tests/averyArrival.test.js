import { expect, test } from 'vitest'
import { Ray, Vector3 } from 'three'
import data from '../public/data/campus.json'
import { avery, averyBarrier } from '../src/world/avery/avery'
import { Batch } from '../src/engine/build'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex } from '../src/gameplay/geo'
import { isBulb } from '../src/engine/lighting'
import { createWorld } from '../rooms/world'
import { acceptMove } from '../rooms/motion'
import { canRide, ride } from '../src/gameplay/motion'
import { obstruction } from '../src/gameplay/navigation'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { waterEdges } from '../src/gameplay/water'
import { grid, survey } from './terrainFixture'

const pitch = 55.6 / 13
const steps = stepIndex()
const boxes = [], faces = []
const y = grid.elevation(159, -274)
avery({
  steps,
  box: (...args) => boxes.push(args),
  quad: (...args) => faces.push(args.slice(0, 4)),
}, grid.elevation, () => {})
const house = structuredClone(data.buildings.find(o => o.code === '099'))
placeBuilding(house, grid.elevation)
const ground = walkingSurface(survey, grid.elevation, steps)
const at = buildingIndex([house]), wet = waterEdges(data)
const blocked = (x, z, wheel) => obstruction(at, wet, ground, x, z, undefined, !wheel, wheel)

test('the Moore Walk arch faces are flush and leave the eastern window wall exposed', () => {
  const arches = faces.flat().filter(([x, , z]) => x > 142 && x < 197 && z > -278 && z < -272)
  const south = arches.filter(([, , z]) => z > -275)
  expect(Math.max(...south.map(([, , z]) => z))).toBeCloseTo(-273.52 + .37)
  expect(Math.max(...south.map(([, h]) => h)) - y).toBeCloseTo(4.4)
  for (let i = 0; i < 13; i++) {
    const center = 141.8 + (i + .5) * pitch
    const crown = Math.min(...south.filter(([x]) => Math.abs(x - center) < .001).map(([, h]) => h)) - y
    expect(crown).toBeCloseTo(2.25 + pitch / 2 - .46)
    expect(averyBarrier(center, -273.52, crown - .02, 0)).toBe(false)
    expect(averyBarrier(center, -273.52, crown + .02, 0)).toBe(true)
  }
  expect(arches.some(([x, , z]) => z < -275 && x > 172)).toBe(false)
})

test('the last courtyard pier meets the wall without a second row of obstacles ahead of the windows', () => {
  expect(averyBarrier(141.8 + 7 * pitch, -277.28, 1.6, .22)).toBe(true)
  for (let i = 8; i <= 12; i++) {
    const x = 141.8 + i * pitch
    expect(averyBarrier(x, -277.28, 1.6, .22)).toBe(false)
    expect(at(x, -277.9, y + 1.6)).toBe(house)
    expect(blocked(x, -277.9, false)).toBeTruthy()
    expect(averyBarrier(x, -273.52, 1.6, .22)).toBe(true)
  }
})

test('the lanterns face into the arcade within the pier faces, with clearance beneath the beams', () => {
  const lights = boxes.filter(b => isBulb(b[6]))
  for (const [row, count] of [[-273.52, 12], [-277.28, 7]]) {
    const lamps = lights.filter(([, , z]) => Math.abs(z - row) < .37)
    expect(lamps).toHaveLength(count)
    for (const [x, h, z, , height, depth] of lamps) {
      expect(Math.abs(z + 275.4)).toBeLessThan(1.6)
      expect(Math.abs(z - row) + depth / 2).toBeLessThanOrEqual(.37)
      expect(h + height / 2 - y).toBeLessThan(2.25)
      expect(averyBarrier(x, z, h - y, 0)).toBe(true)
    }
  }
  const x = 141.8 + 10 * pitch
  expect(steps.solids.hits(x, -275.4, .05, y, y + 4)).toBeFalsy()
  expect(steps.solids.hits(x, -275.4, .05, y + 4.3, y + 4.4)).toBeTruthy()
})

test('distant pier faces stay solid through the two recessed horizontal joints', () => {
  const x = 141.8 + 3 * pitch
  const post = new Batch()
  post.posts = []
  for (const box of boxes) {
    if (Math.abs(box[0] - x) < .46 && Math.abs(box[2] + 273.52) < .37) post.box(...box)
  }
  const far = new Set()
  for (let i = 0; i < post.count; i += 3) far.add(i)
  for (let j = 0; j < post.trim.length; j += 2)
    for (let i = post.trim[j]; i < post.trim[j + 1]; i += 3) far.delete(i)
  const v = i => new Vector3().fromArray(post.p, i * 3)
  for (const h of [.46, 2.25]) {
    const ray = new Ray(new Vector3(x + .24, y + h, -272), new Vector3(0, 0, -1))
    expect([...far].some(i => ray.intersectTriangle(v(i), v(i + 1), v(i + 2), false, new Vector3()))).toBe(true)
  }
})

test('riders clear the arcade lengthwise and enter and leave the courtyard in both directions', () => {
  for (const [x, z, yaw, length] of [[144, -275.4, Math.PI / 2, 51], [156.46, -270, 0, 10]]) {
    for (const reverse of [false, true]) {
      const dx = length * Math.sin(yaw), dz = -length * Math.cos(yaw)
      const p = { x: reverse ? x + dx : x, z: reverse ? z + dz : z, yaw: reverse ? yaw + Math.PI : yaw }
      ride(p, 0, length, ground, blocked)
      expect(p.x).toBeCloseTo(reverse ? x : x + dx)
      expect(p.z).toBeCloseTo(reverse ? z : z + dz)
    }
  }
})

test('tiled walks return to the bay along the west wing and across the north gallery', () => {
  for (const [x,z,roof] of [[147.1,-288,7.4],[147.7,-282,7.24],[154,-295.7,7.2],[157,-299.6,8.1]]) {
    expect(steps.solids.hits(x,z,.05,roof-.09,roof+.09),[x,z].join()).toBe(true)
    expect(steps.solids.hits(x,z,.1,ground(x,z),ground(x,z)+2.2)).toBe(false)
  }
  // The open gallery ends next to the west door without sealing it.
  expect(steps.solids.hits(148,-294.48,.22,4.1,6.25)).toBe(false)
  expect(steps.solids.hits(147.62,-285.87,.02,4.26,6.2)).toBe(true)
  expect(steps.solids.hits(157.2,-296,.02,4.26,6.2)).toBe(true)
})

test('walking and riding along the west gallery clears the wall and every column', () => {
  for (const x of [146.95,147.02]) {
    for (let j=0; j<=145; j++) {
      const z=-278.4-j*.1
      expect(obstruction(at,wet,ground,x,z),[x,z].join()).toBeFalsy()
      expect(blocked(x,z,false),[x,z].join()).toBeFalsy()
    }
    for (const sign of [1,-1]) {
      const p={x,z:sign===1 ? -279.05 : -292.45,yaw:sign===1 ? 0 : Math.PI}
      expect(ride(p,0,13.4,ground,blocked)).toBe(true)
    }
  }
})

test.each([[155.09,-272.54,-1.22,0], [144.71,-276.29,-.41,2]])('a displaced arrival clears the Avery pier near %s,%s', (x,z,yaw,mode)=>{
  const player = { id: 1 }, origin = {x,z,y:ground(x,z),yaw,pitch:0,room:'',mode}
  const world = createWorld(Date.UTC(2026,11,28))
  const s={players:[player,{id:2,pose:origin}],world,carts:[]}
  const {pose,correct}=acceptMove(s,player,{...origin},2000,true)
  expect(correct).toBe(true)
  expect(Math.hypot(pose.x-x,pose.z-z)).toBeGreaterThan(.58)
  expect(obstruction(at,wet,ground,pose.x,pose.z)).toBeFalsy()
  if (mode===2) expect(canRide(pose.x,pose.z,pose.yaw,ground,blocked)).toBe(true)
})
