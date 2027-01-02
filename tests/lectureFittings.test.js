import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { stubRoomCanvas } from './roomCanvas'
import { roomKit } from '../src/interiors/roomKit'
import { lecture, auditorium } from '../src/world/lectures/lectureRooms'
import { lectureHeight, lectureTiers } from '../src/world/lectures/lectureTiers'

const dimensions = {
  '046': [5.7, 4.9],
  '072': [7, 7.5],
  '074': [8.3, 6.25],
  '077': [7.8, 6.75],
  '096': [5.9, 3.82],
}
let kit
beforeEach(stubRoomCanvas)
afterEach(() => {
  kit?.dispose()
  vi.unstubAllGlobals()
})

function hall(code) {
  kit = roomKit(+code)
  const [w, h] = dimensions[code]
  const { d } = lectureTiers[code]
  const dayPanes = []
  const box = vi.fn(kit.box), panel = vi.fn(kit.panel), drum = vi.fn(kit.drum)
  const build = ['072', '074'].includes(code) ? lecture : auditorium
  build({ ...kit, code, w, d, h, dayPanes, box, panel, drum })
  return { dayPanes, box: box.mock.calls, panel: panel.mock.calls, drum: drum.mock.calls, d, w, h }
}

test('Von Kármán glazing and its sill clear all eight treads', () => {
  const { dayPanes, w } = hall('046')
  expect(dayPanes.length).toBeGreaterThan(0)
  for (const { geometry, position } of dayPanes) {
    const { width, height } = geometry.parameters
    const highEnd = lectureHeight('046', w, position.z + width / 2)
    expect(position.y - height / 2 - 0.045).toBeGreaterThanOrEqual(highEnd)
  }
})

test('both Von Kármán door leaves are clear of boards and chalk rails', () => {
  const { box, d } = hall('046')
  const boards = box.filter(([, y, z, width]) => width > 2 && y > .7 && y < 3.6 && z < -d + .35)
  expect(boards.length).toBeGreaterThanOrEqual(4)
  for (const [x,,,width] of boards) expect(x - width / 2).toBeGreaterThan(-4.53 + .429 + .833 / 2)
})

test('the lecture wall leaves exposed plaster between the exit pair and the left slate',()=>{
  const {box,panel,d}=hall('046')
  const doors=box.filter(([,y,z,w])=>w>.8 && w<.9 && y>1 && y<1.1 && z<.16-d)
  expect(doors).toHaveLength(2)
  const end=Math.max(...doors.map(([x,,,w])=>x+w/2))
  const boards=panel.filter(([,y,z,w,h])=>w>3 && h>1 && y<3 && z<.25-d)
  expect(boards).toHaveLength(4)
  expect(Math.min(...boards.map(([x,,,w])=>x-w/2))-end).toBeGreaterThan(.5)
  const mid=boards.reduce((sum,[x])=>sum+x,0)/boards.length
  const divider=box.find(([x,,z,w,h])=>w>.3 && w<.5 && z<.2-d && h>3.6 && Math.abs(x)<1)
  expect(divider[0]).toBeCloseTo(mid,3)
})

test('Broad side door starts at the upper tread and has a landing trim and lit exit', () => {
  const { box, w } = hall('096')
  const door = box.find(([x,,,,,,color]) => x < -w + .26 && color === '#223347')
  const [, y, z,,, span] = door
  const tread = lectureHeight('096', -w, z + span / 2)
  expect(y - door[4] / 2).toBeCloseTo(tread)
  expect(box.some(([x,cy,cz,,,,,finish]) => x < -w + .28 && cy > 2 && cz === z && finish === 'light')).toBe(true)
  expect(box.some(([x,cy,cz,,,depth]) => x < -w + .28 && cy <= tread && cz === z && depth >= span)).toBe(true)
})

test('Noyes uses one slate texture per visit for all nine panels', () => {
  const { panel } = hall('072')
  const boards = panel.filter(([,,,w,h]) => w === 2.64 && h === 1.55)
  expect(boards).toHaveLength(9)
  expect(new Set(boards.map(args => args[5])).size).toBe(1)
})

test('Noyes recessed lights meet the ceiling and the two side doors have hardware', () => {
  const { box, drum, h, d } = hall('072')
  const lights = drum.filter(a => a[7] === 'light')
  expect(lights.length).toBeGreaterThanOrEqual(15)
  for (const a of lights) expect(a[1]+a[4]/2).toBeGreaterThanOrEqual(h)
  for (const s of [-1, 1]) {
    expect(box.some(([x,y,z,w,,,,finish]) =>
      x*s > 4 && y > .8 && y < 1.2 && z < -d + .45 && w > .7 && finish === 'metal',
    )).toBe(true)
  }
})

test('the Von Kármán divider, speakers, marker and panel cases reach the front wall', () => {
  const { box, d } = hall('046')
  const pieces = box.filter(([, y, z,,, depth]) => y > .9 && z < -d + .23 && depth > .05)
  expect(pieces.length).toBeGreaterThanOrEqual(8)
  for (const [,,z,,,depth] of pieces)
    expect.soft(z-depth/2).toBeLessThanOrEqual(-d+.001)
})

test('Broad threshold covers the riser without a shimmering face in the upper tread', () => {
  const { box, w } = hall('096')
  const step = lectureHeight('096', -w, 1.7)
  const sill = box.find(([x,y,z,,,span]) => x < -w+.3 && y < step && z===1.247 && span>1)
  expect(sill[1]+sill[4]/2).toBeGreaterThan(step+.005)
})

test('both sets of Noyes acoustic returns have a continuous support, including their signs', () => {
  const { box, d } = hall('072')
  for(const s of [-1,1]) {
    const stack = box.filter(([x]) => x === s * 5.32)
    const back = stack.find(([,y,z,,h,depth]) =>
      y-h/2 <= 2.51 && y+h/2 >= 5.28 && z - depth/2 <= -d+.143 && z+depth/2 >= -d+.5,
    )
    const sign = stack.find(([,y]) => y===2.631)
    expect.soft(back).toBeDefined()
    expect.soft(sign[2]-sign[5]/2).toBeLessThanOrEqual(-d+.715)
  }
})
