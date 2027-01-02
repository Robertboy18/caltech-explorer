import { test, expect } from 'vitest'
import { historicFront } from '../src/world/dabney/historicFronts'
import { stepIndex } from '../src/gameplay/stairs'
import { grid } from './terrainFixture'
import { frontageBarrier } from '../src/world/grounds/roadFronts'
import data from '../public/data/campus.json'

test('the two Parsons-Gates flights and Dabney steps climb to their landings', () => {
  const steps = stepIndex()
  const b = { box() {}, quad() {}, cyl() {}, tread: steps.add }
  const ground = (x, z) => grid.elevation(x, z)
  for (const code of ['031', '040']) {
    const o = data.buildings.find((o) => o.code === code)
    o.p.forEach((point, i) =>
      historicFront(
        b,
        { ...o, base: 0 },
        ...point,
        ...o.p[(i + 1) % o.p.length],
        ground,
      ),
    )
  }
  for (const s of [-1, 1]) {
    let previous = ground(-45.26, 36.23 + s * 6.85)
    for (let i = 0; i <= 10; i++) {
      const z = 36.23 + s * (6.67 - i * 0.36)
      const h = steps.height(-45.26, z, previous)
      expect(h - previous).toBeLessThan(0.22)
      previous = h
    }
    expect(previous).toBeCloseTo(ground(-47.06, 36.23) + 1.65)
  }
  expect(frontageBarrier(-43.78, 36, 0, 0.22)).toBe(true)
  expect(steps.height(-19, 36.86, 0)).toBeCloseTo(
    ground(-18.395, 36.865) + 0.73,
  )
})

test('Dabney keeps its low east wing and carries the west bays into the garden and south arcade',()=>{
  const o = data.buildings.find(o=>o.code==='040')
  const steps = stepIndex()
  const b = { box() {}, quad() {}, cyl() {}, tread: steps.add }
  const footprint = o.p.map(([x,z])=>[Math.min(x,18.5),z])
  const edges = footprint.map((point,i)=>historicFront(
    b,{...o,base:0},...point,...footprint[(i+1)%footprint.length],()=>0,
  ))
  expect(edges).toEqual([true,true,true,true,true,false])
  const heights = [8.12,8.5,8.88,9.4,16].map(z=>steps.height(-10.125,z,0))
  expect(heights.map(y=>Math.round(y*100))).toEqual([10,24,38,51,51])
})
