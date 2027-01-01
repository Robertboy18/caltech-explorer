import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { roomKit } from '../src/interiors/roomKit'
import { bechtelSpaces } from '../src/world/bechtel/bechtelRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

function bedroomParts(level) {
  const [, w, d, h, build] = bechtelSpaces[level]
  const k = { ...roomKit(14), w, d, h, code: '014', dayPanes: [] }
  const boxes = [], fixture = k.fixture
  k.fixture = (...args) => {
    const f = fixture(...args), draw = f.box
    f.box = (...p) => {
      const [x,y,z,w,h,d,color,finish] = p
      boxes.push({x,y,z,w,h,d,color,finish})
      draw(...p)
    }
    return f
  }
  try {
    build(k)
    const panes = k.dayPanes.filter(p => p.geometry.parameters.width < 2)
    return { boxes, panes }
  } finally { k.dispose() }
}

test.each([4,5,6,7,8])('view %i has one narrow shaded light per bedroom', level => {
  const { boxes, panes } = bedroomParts(level)
  expect(panes).toHaveLength([1,4,6,8,12][level-4])
  for (const p of panes) {
    const {width,height} = p.geometry.parameters
    expect(width).toBeCloseTo(1.78/2,1)
    expect(height).toBeGreaterThan(1.7)
    expect(p.position.y + height/2).toBeCloseTo(2.78)
  }
  const shades = boxes.filter(b => b.y > 2.3 && b.h < .04 && b.finish === 'metal' && b.w > .8 && b.w < 1)
  expect(shades).toHaveLength(3 * panes.length)
})

test('six-bedroom plan pairs the lights at shared desk partitions', () => {
  const { panes } = bedroomParts(6)
  for (const i of [0,2,4]) {
    const gap = panes[i+1].position.x - panes[i].position.x - panes[i].geometry.parameters.width
    expect(gap).toBeGreaterThan(.1)
    expect(gap).toBeLessThan(.3)
  }
})

test('the bedroom desk has wood rails framing its inset pinboard and a shallow apron', () => {
  const { boxes } = bedroomParts(4)
  const board = boxes.find(b => b.finish === 'upholstery' && b.w > 1)
  const rails = boxes.filter(b => b.finish === 'wood' && b.w > 1 && b.w < 1.18 && b.d < .08)
  for (const sign of [-1,1])
    expect(rails.some(r => Math.abs(r.y - board.y - sign*(r.h + board.h)/2) < .003)).toBe(true)
  expect(rails.some(r => r.y < .72 && r.y - r.h/2 >= .64 && r.z > .2)).toBe(true)
})
