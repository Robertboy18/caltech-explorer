import { expect, test } from 'vitest'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, ShapeUtils, Vector2 } from 'three'
import { pondGeometry,pondRing,pondLevel } from '../src/world/throop/garden'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { inside } from '../src/gameplay/geo'

const ring = pondRing(data)
const water = pondGeometry(ring)

test('the survey triangles stay submerged along both pond banks', () => {
  let worst = -Infinity, seen = 0
  for (let i=0;i<380;i++) for (let j=0;j<365;j++) {
    const x = i/10-6.95, z = j/10+68.05
    if (!inside(ring,x,z)) continue
    worst = Math.max(worst,grid.elevation(x,z)-pondLevel(x))
    seen++
  }
  expect(seen).toBeGreaterThan(23000)
  expect(worst).toBeLessThan(-.008)
  // This corner formed a large visible blue triangle at the east turn.
  expect(grid.elevation(26.85,72.98)).toBeLessThan(pondLevel(26.85)-.015)
})

test('each change in grade follows the stream profile and holds its surveyed banks',()=>{
  const p=water.attributes.position
  let area=0, worst=0
  for(let i=0; i<water.index.count; i+=3) {
    const [a,b,c]=[0,1,2].map(j=>water.index.getX(i+j))
    const surface = ((p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-
      (p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a)))/2
    expect(surface).toBeGreaterThan(0)
    area += surface
    for(const [u,v] of [[a,b],[b,c],[c,a]]) {
      const x = 9+(p.getX(u)+p.getX(v))*.5
      const h = (p.getZ(u)+p.getZ(v))*.5-.52
      worst = Math.max(worst,Math.abs(h-pondLevel(x)))
    }
  }
  expect(area).toBeCloseTo(Math.abs(ShapeUtils.area(ring.map(q=>new Vector2(...q)))),3)
  expect(worst).toBeLessThan(.007)
  expect(water.index.count/3).toBeLessThan(1100)
})

test.each([
  ['upper',-2,84.7],['west deck',-1,84.7],['west bend',-.5,84.75],['cascade',1.5,85.3],
  ['east bend',13.5,92.85],['east deck',14.5,91.75],['outflow',15.5,90.65]
])('the %s channel stays wet across its centre line',(_,x,z)=>{
  const mesh=new Mesh(water,new MeshBasicMaterial({side:DoubleSide}))
  mesh.rotation.x = -Math.PI/2
  mesh.position.set(9,-.52,94)
  mesh.updateMatrixWorld()
  const ray = new Raycaster()
  ray.ray.origin.set(x,5,z)
  ray.ray.direction.set(0,-1,0)
  const height = ray.intersectObject(mesh)[0].point.y
  expect(height-grid.elevation(x,z)).toBeGreaterThan(.055)
  expect(Math.abs(height-pondLevel(x))).toBeLessThan(.007)
})
