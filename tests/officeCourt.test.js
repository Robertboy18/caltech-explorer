import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { finishTable } from '../src/materials/finishTable'
import { fringe } from '../src/world/city/valleyEdge'
import { valleyTexture } from '../src/world/city/valley'
import { lakeRoads } from '../src/world/city/lakePaving'
import terrain from '../public/data/terrain.json'
import { grid } from './terrainFixture'

test('both Lake and Cordova continue through the office block with clear approaches', () => {
  const endpoints = lakeRoads.flatMap(([points]) => points)
  expect(endpoints).toContainEqual([-573.39,-539.24])
  const corner = lakeRoads.filter(([points]) => points.some(([x,z]) =>
    Math.abs(x+649) < 1 && Math.abs(z+538) < 1))
  expect(corner).toHaveLength(2)
  const g = fringe(terrain.near, grid.elevation, valleyTexture().image.data)
  const p = g.attributes.position
  let overlaps = 0
  for (let i = 0; i < p.count; i += 4) {
    for (let j = 0; j <= 160; j++) {
      const t = j / 160
      const x = (1-t)*p.getX(i) + t*p.getX(i+2)
      const z = (1-t)*p.getZ(i) + t*p.getZ(i+2)
      if (x>=-793 && x<=-497 && z>=-546 && z<=-405) {
        overlaps++
        break
      }
    }
  }
  expect(overlaps).toBe(0)
  g.dispose()
})

test('three measured rooflines surround an open stepped plaza in one scenery draw', async () => {
  const { officeCourt } = await import('../src/world/city/officeCourt')
  const mesh = officeCourt(new Batch(), grid.elevation, finishTable())
  const g = mesh.geometry
  const p = g.attributes.position
  const top = (x1,x2,z1,z2) => {
    let y = -Infinity
    for (let i=0; i<p.count; i++) {
      const x = p.getX(i), z = p.getZ(i)
      if (x>=x1 && x<=x2 && z>=z1 && z<=z2) y = Math.max(y,p.getY(i))
    }
    return y
  }
  for (const [x,z,w,d,h] of [
    [-700,-425,65,30,45],[-701,-501,65,24,43],[-758,-469,32,49,54.6],
  ]) {
    const roof = top(x-w/2,x+w/2,z-d/2,z+d/2) - grid.elevation(x,z)
    expect(Math.abs(roof-h)).toBeLessThan(1.25)
  }
  const court = top(-733,-665,-482,-456)-grid.elevation(-695,-466)
  expect(court).toBeGreaterThan(5)
  expect(court).toBeLessThan(12)
  expect(top(-657,-639,-535,-405)).toBe(-Infinity)
  expect(g.boundingBox.max.x).toBeLessThan(-500)
  expect(g.boundingBox.min.z).toBeGreaterThan(-530)
  expect(g.index.count/3).toBeLessThan(5450)
  expect(g.groups).toHaveLength(0)
  expect(mesh.castShadow).toBe(false)
  expect(mesh.receiveShadow).toBe(false)
  g.dispose()
})

test('west lobby stays continuous at the setbacks without double glazing through the block', async () => {
  const { officeCourt } = await import('../src/world/city/officeCourt')
  const batch = new Batch()
  const blocks = [], panels = []
  const box = batch.box.bind(batch), quad = batch.quad.bind(batch)
  batch.box = (...args) => { blocks.push(args); box(...args) }
  batch.quad = (...args) => { panels.push(args); quad(...args) }
  const mesh = officeCourt(batch,grid.elevation,finishTable())
  const lobby = blocks.filter(([x,y,,w,h]) => x < -748 && y-h/2 < 11 && y+h/2 > 16 && w > 15)
  for (let z=-495; z < -445; z+=.1) {
    if (!lobby.some(([x,,c,w,,d]) => Math.abs(c-z) < d/2+.001 && Math.abs(x+761)<w/2))
      throw Error('Missing lobby at ' + z)
  }
  for (const [a,b,,d] of panels) {
    if (a[1] < 16 || a[0] > -740 || Math.abs(d[1]-a[1]) < 1) continue
    // North-facing panes at internal cuts may span only the exposed step.
    if (a[2] === b[2] && a[2] > -495 && a[2] < -481)
      expect(Math.abs(b[0]-a[0])).toBeLessThan(5)
  }
  const tall = panels.filter(([a,,,d]) => a[0] < -740 && d[1]-a[1] > 37)
  const returns = tall.filter(([a,b]) => Math.abs(Math.hypot(b[0]-a[0],b[2]-a[2])-.2)<.001)
  expect(returns.length).toBeGreaterThan(120)
  mesh.geometry.dispose()
})
