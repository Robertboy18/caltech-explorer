import { afterEach, expect, test, vi } from 'vitest'
import { Batch } from '../src/build'
import { tree } from '../src/grove'
import { stubRoomCanvas } from './roomCanvas'

afterEach(() => vi.unstubAllGlobals())

test.each([
  ['broadleaf',3,.084,60+8*(10+16)],
  ['palm',1,.33,88],
])('%s has a continuous trunk at the bend visible from the ground',(_,kind,y,limit)=>{
  stubRoomCanvas()
  const make=document.createElement
  document.createElement=()=>{
    const canvas=make()
    canvas.getContext('2d').quadraticCurveTo=()=>{}
    return canvas
  }
  const trunk=new Batch()
  let seed=837
  const {material,geometry}=tree(trunk,kind,()=> (seed=seed*16807%2147483647)/2147483647)
  material.map.dispose()
  material.dispose()
  geometry.dispose()
  // Pick edges at the join, allowing for tilted sections on either
  // side of it. Every outward face must have a reversed neighbour.
  const edges=[]
  const p=i=>Array.from(trunk.p.slice(i*3,i*3+3))
  for(let i=0;i<trunk.count;i+=3)for(let j=0;j<3;j++){
    const a=p(i+j), b=p(i+(j+1)%3)
    if(Math.abs(a[1]-y)>.01 || Math.abs(b[1]-y)>.01) continue
    const key=v=>v.map(n=>Math.round(n*1e6)).join(',')
    edges.push([key(a),key(b)])
  }
  expect(edges.length).toBeGreaterThanOrEqual(12)
  for (const [a,b] of edges) expect(edges.filter(([u,v])=>u===b&&v===a)).toHaveLength(1)
  expect(trunk.count/3).toBeLessThanOrEqual(limit)
})
