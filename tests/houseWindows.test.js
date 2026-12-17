import { expect, test } from 'vitest'
import { facadeBay } from '../src/facades'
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
