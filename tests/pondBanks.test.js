import { expect, test } from 'vitest'
import * as T from 'three'
import { Batch } from '../src/engine/build'
import { rockGarden, pondLevel, pondRing, basking } from '../src/world/throop/garden'
import { pondDeck } from '../src/world/throop/pondBridges'
import { inside } from '../src/engine/polygons'
import data from '../public/data/campus.json'
import {grid} from './terrainFixture'

const b=new Batch({shrubs:[]}), ring=pondRing(data)
rockGarden(b,ring,grid.elevation)
const mesh=b.mesh()
mesh.material=new T.MeshBasicMaterial({side:T.DoubleSide})
function rise(x,z) {
  const ray=new T.Raycaster()
  ray.ray.origin.set(x,4,z)
  ray.ray.direction.set(0,-1,0)
  const hit=ray.intersectObject(mesh)[0]
  return hit?hit.point.y-pondLevel(x):-Infinity
}

test('the pond keeps a low continuous rim beside the east path and the two crossings open',()=>{
  let rim=0, samples=0
  for(let i=0;i<ring.length;i++){
    const [u,v]=ring[i],[X,Z]=ring[(i+1)%ring.length]
    if(u<22 || X<22 || v>88)continue
    const len=Math.hypot(u-X,v-Z)
    for(let a=.08;a<len;a+=.16) {
      const x=u+(X-u)*a/len, z=v+(Z-v)*a/len
      const y=rise(x,z)
      if(y>.035 && y<.25) rim++
      samples++
    }
  }
  expect(samples).toBeGreaterThan(80)
  expect(rim/samples).toBeGreaterThan(.79)
  for(const [x,z] of [[.4,84.83],[1.5,85.3],[3,86.84],[3,88.85],[13.5,92.85],
    [14.5,91.75],[15.5,90.65]]) {
    expect(inside(ring,x,z)).toBe(true)
    expect(rise(x,z),[x,z].join()).toBeLessThan(.02)
  }
})

test('the bank leaves both decks clear and the sunning rocks above the water',()=>{
  for (const [x,z] of basking) {
    expect(rise(x,z),[x,z].join()).toBeGreaterThan(.08)
    expect(rise(x,z),[x,z].join()).toBeLessThan(.31)
  }
  for(const [x,z] of [[-1.8,84.32],[-2.1,83.93],[14.5,91.44],[15,92.2]]){
    expect(pondDeck(x,z)).toBeDefined()
    expect(rise(x,z)).toBeLessThan(.01)
  }
})

test('the banks keep small pebbles and reed blades in the close range only',()=>{
  const faces = b.count/3
  const cut = b.trim.reduce((sum,n,i)=>sum+(i%2?n:-n),0)/3
  expect(faces).toBeLessThan(42000)
  expect(cut).toBeGreaterThan(3000)
  expect(faces-cut).toBeLessThan(18000)
})

function traceBank(){
  const surface=new Batch(), seams=new Map(), stones=[]
  rockGarden({
    fine:draw=>draw(),
    shape:(_,x,y,z,w,h)=>stones.push([x,y,z,w,h]),
    quad(a,u,v,d,color) {
      if (!['#c4b8a9','#948675','#978771'].includes(color)) return
      surface.quad(a,u,v,d,color)
      for(const [p,q] of [[a,u],[u,v],[v,d],[d,a]]) {
        if([p,q].every(([x,y])=>y<pondLevel(x))) continue
        const key = [p.join(),q.join()].sort().join('/')
        seams.set(key,(seams.get(key)??0)+(p.join()<q.join()?1:-1))
      }
    },
  },ring,grid.elevation)
  return {surface,seams,stones}
}

test('the cut faces at the two bridges close the exposed ends of the bank',()=>{
  const {seams}=traceBank()
  expect(seams.size).toBeGreaterThan(100)
  expect([...seams.values()].filter(Boolean)).toHaveLength(0)
})

test('each bank stone reaches aggregate or soil and each sunning slab reaches the pond bed',()=>{
  const {surface,stones}=traceBank()
  expect(stones.length).toBeGreaterThan(100)
  const rim=surface.mesh()
  rim.material=new T.MeshBasicMaterial({side:T.DoubleSide})
  const ray=new T.Raycaster()
  ray.ray.direction.set(0,-1,0)
  for(const [x,y,z,w,h] of stones) {
    ray.ray.origin.set(x,4,z)
    const ground=grid.elevation(x,z)
    const support=Math.max(ground,ray.intersectObject(rim)[0]?.point.y??-10)
    expect(y-h*.76,[x,z,w].join()).toBeLessThan(support+.001)
  }
})
