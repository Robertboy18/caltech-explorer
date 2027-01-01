import { expect, test } from 'vitest'
import { buildingSpaces, spaceAt, spaceKey } from '../src/interiors/buildingSpaces'
import { viewLink, parseView } from '../src/app/viewPose'
import { knownRoom, indoorBlock } from '../rooms/playfield'
import { roomPath } from '../src/wayfinding/indoors'

test('published building and space keys survive pose sharing, including the patio', () => {
  const keys = new Set()
  for (const [code, spaces] of Object.entries(buildingSpaces)) {
    expect(spaces).toHaveLength({ '014':9, '032':2, '040':3, '046':2, '051':10, '054':2, '099':2 }[code])
    expect(spaceKey(code, 0)).toBe(code)
    for (const [index, title] of spaces.entries()) {
      const key = spaceKey(code, index)
      expect(keys.has(key)).toBe(false)
      keys.add(key)
      expect(spaceAt(key)).toEqual({code, index, title})
      const pose = {room:key, entry:code === '051' ? 'patio' : 'main', x:1,z:-2,yaw:0,pitch:0}
      expect(parseView(viewLink('https://example.org/',pose).split('org/')[1])).toMatchObject(pose)
    }
  }
  for (const key of ['043-b','051-20','051-00','014-0','014-9','040-0','040-3','constructor']) expect(spaceAt(key)).toBeUndefined()
  expect(spaceAt('032')).toMatchObject({index:0,title:'Caltech Hall · 9th floor'})
  expect(spaceAt('032-1')).toMatchObject({index:1,title:'TechHub · First floor'})
  expect(spaceAt('032-2')).toBeUndefined()
  expect(spaceAt('040')).toMatchObject({index:0,title:'Dabney Hall east wing'})
  expect(spaceAt('040-1')).toMatchObject({index:1,title:'Dabney Library · Reading room'})
  expect(spaceAt('040-2')).toMatchObject({index:2,title:'Dabney Library · Basement stacks'})
  expect(spaceAt('046')).toMatchObject({index:0,title:'Von Kármán lecture hall'})
  expect(spaceAt('046-1')).toMatchObject({index:1,title:'CAST · Aerodrome lobby'})
  expect(spaceAt('046-2')).toBeUndefined()
  expect(spaceAt('054')).toMatchObject({index:0,title:'Lloyd billiards room'})
  expect(spaceAt('054-1')).toMatchObject({index:1,title:'Lloyd dining hall'})
  expect(spaceAt('054-2')).toBeUndefined()
  expect(spaceAt('099')).toMatchObject({index:0,title:'Avery dining room'})
  expect(spaceAt('099-1')).toMatchObject({index:1,title:'Avery House Library'})
  expect(spaceAt('099-2')).toBeUndefined()
  expect(parseView('#room=051-99,patio,1,2,0,0')).toBeUndefined()
})

test('the multiplayer survey knows every new room and its walls', () => {
  for (const [code, spaces] of Object.entries(buildingSpaces)) {
    for (const index of spaces.keys()) {
      const key = spaceKey(code, index)
      expect(knownRoom(key),key).toBe(true)
      expect(indoorBlock(key, 30, 30),key).toBe(true)
    }
  }
})

test('an offset suite door replaces the default central exit', () => {
  const room = {blocked: () => false, exit: 2, leaveAt:p => p.x > 2 && p.z > 2}
  expect(roomPath(room, [0,0], {position:[0,2.1]})).toBeTruthy()
  expect(roomPath(room, [0,0], {position:[2.1,2.1]})).toBeNull()
})
