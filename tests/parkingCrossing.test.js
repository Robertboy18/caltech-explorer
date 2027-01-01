import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { grid, walk } from './terrainFixture'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { garageFront } from '../src/world/athletics/p3'

test('the low refuge on the P3 drive tops out at the B23 concrete returns',()=>{
  const b = new Batch()
  garageFront(b,grid.elevation)
  const mesh = new Mesh(new BufferGeometry(),new MeshBasicMaterial({side:DoubleSide}))
  mesh.geometry.setAttribute('position',new BufferAttribute(b.p.subarray(0,3*b.count),3))
  const down = (x,z)=>new Raycaster(new Vector3(x,-3,z),new Vector3(0,-1,0)).intersectObject(mesh)[0]?.point.y
  const dry=()=>false
  // Independent B23 returns. The curved lips and change of camber are estimates.
  for(const [x,z,h] of [[-53.48,404.01,-4.14],[-53.21,403.59,-4.15],
    [-52.42,403.58,-4.10],[-51.97,404.02,-4.08],[-50.72,403.34,-4.04]]) {
    expect(Math.abs(walk(x,z)-h),[x,z].join()).toBeLessThan(.04)
    expect(down(x,z)).toBeCloseTo(walk(x,z),4)
    expect(walk(x,z)-grid.elevation(x,z)).toBeGreaterThan(.055)
    expect(walk(x,z)-grid.elevation(x,z)).toBeLessThan(.12)
    for(const ride of [false,true]) expect(!!obstruction(dry,dry,walk,x,z,undefined,ride)).toBe(false)
    expect(!!flightBlocked(dry,dry,walk,x,z,-2.46)).toBe(false)
  }
  for(const x of [-54.25,-53,-52,-51,-50.5,-50.25])
    for (const z of [402.22,404.52]) expect(walk(x,z)).toBeCloseTo(grid.elevation(x,z),5)
  // The bars cross the walking strip. Drain grate on the road side and
  // detectable panels at both ends. Every paint patch follows grade.
  const paint=(x,z)=>{
    const offset=down(x,z)-grid.elevation(x,z)
    expect(offset,[x,z].join()).toBeGreaterThan(.003)
    expect(offset,[x,z].join()).toBeLessThan(.035)
  }
  for(const z of [397.49,400.12,404.31,407.11]) paint(-48.69,z)
  for(const z of [397.33,409.19]) paint(-50,z)
  for (const z of [397.33,409.19]) for(let i=0;i<11;i++) {
    const x=-50.4+.127*i
    for (const dz of [-.204,-.068,.068,.204]) {
      const hits=new Raycaster(new Vector3(x,-3,z+dz), new Vector3(0,-1,0)).intersectObject(mesh)
      const levels=[...new Set(hits.map(h=>h.point.y.toFixed(4)))]
      expect(levels,[x,z+dz].join()).toHaveLength(2)
      expect(+levels[0]-Number(levels[1]),[x,z+dz].join()).toBeCloseTo(.007,3)
    }
  }
  for(let z=398.04;z<408.2;z+=.1) paint(-50.34,z)
  for(let i=0;i<8;i++) {
    paint(-49.78,398.57+i*1.29)
    for(let x=-50.24;x< -49;x+=.03) paint(x,398.57+i*1.29+.38*(x+49.78)/1.282)
  }
})
