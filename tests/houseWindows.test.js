import { expect, test } from 'vitest'
import { facadeBay } from '../src/world/houses/facades'
import data from '../public/data/campus.json'

function sample(code) {
  const house = data.buildings.find(b => b.code === code)
  const boxes = []
  facadeBay({}, {...house,base:0}, 18, () => {}, (...args) => boxes.push(args),
    (u,v,d) => [u,v,d], () => .5, () => 0, 7)
  return boxes
}

test.each(['057','058','059','060'])('%s has narrow eight-pane casements', code => {
  const boxes = sample(code)
  const panes = boxes.filter(b => b[6] === '#374955')
  expect(panes.length).toBeGreaterThan(0)
  for (const [x,y,w,h] of panes) {
    expect(w).toBeCloseTo(.71)
    expect(h).toBeGreaterThan(1.4)
    const bars = boxes.filter(b => b[0]===x && Math.abs(b[1]-y)<h/2 && b[4]===.17)
    expect(bars).toHaveLength(4)
  }
  if (code==='060') expect(boxes.some(b => b[5]===.84 && b[2]>1.8)).toBe(true)
})

test.each(['053','054','055'])('%s has wide gray surrounds and projecting AC units', code => {
  const boxes = sample(code)
  const panes = boxes.filter(b => b[6]==='#415c6b')
  expect(panes.length).toBeGreaterThan(0)
  expect(panes.every(b => b[2]>b[3])).toBe(true)
  expect(boxes.filter(b => b[6]==='#dfded7')).toHaveLength(panes.length)
})

test('the Page courtyard leaves five ground floor windows west of the new door and one east', () => {
  const house = data.buildings.find(b => b.code === '053')
  const [x,z]=house.p[8], [X,Z]=house.p[9]
  const boxes = []
  facadeBay({}, {...house,base:0}, Math.hypot(X-x,Z-z), () => {}, (...args)=>boxes.push(args),
    (u,v,d)=>[x+u,v,z+d], () => .5,()=>0,8)
  const sash = boxes.filter(p=>p[6]==='#415c6b')
  const xs = upper=>sash.filter(p=>(p[1]>4)===upper).map(p=>x+p[0])
  expect(xs(false)).toHaveLength(6)
  expect(xs(false).filter(X=>X<175)).toHaveLength(5)
  expect(xs(false).every(X=>Math.abs(X-176.66)>2.58)).toBe(true)
  // QTBy8gjLvgM 1238.84 and 1240.04 both show plaster above the awning.
  expect(xs(true)).toEqual(xs(false))
  expect(xs(true).every(X=>Math.abs(X-176.66)>2.58)).toBe(true)
  const skirt = boxes.filter(p=>p[1]===.32 && p[3]===.5 && p[5]===.25)
  expect(skirt).toHaveLength(2)
  expect(skirt.every(([u,,w])=>Math.abs(x+u-176.66)>w/2+.97)).toBe(true)
})
